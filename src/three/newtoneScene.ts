import {
  AmbientLight, Box3, CanvasTexture, Color, DirectionalLight, Group, Mesh,
  MeshStandardMaterial, PerspectiveCamera, RectAreaLight, Euler, Quaternion, Scene, SRGBColorSpace, Texture,
  Vector3, WebGLRenderer,
} from 'three'
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import {subscribeMotionPreferences} from '@/motion/preferences'
import {resolveMotionTokens} from '@/motion/tokens'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import modelUrl from '@/assets/models/newtone.glb?url'

// Physical model constants, not interface motion/spacing tokens.
const COVER_TEXTURE_LIMIT = 1536
// Match the supplied 70° perspective reference: top recedes, right edge
// approaches the viewer, with a slight counterclockwise roll.
const INITIAL = {x: -.18, y: -.29, z: .08}
const FIELD_OF_VIEW = 70
const IDLE_AMPLITUDE = .105 // radians, about six degrees either way
const MAX_INERTIA_SPEED = 4 // radians per second
const STOP_SPEED = .015
const MAX_PITCH = Math.PI * 0.42
let areaLightReady = false

export interface NewtoneScene {
  resize: () => void
  setActive: (active: boolean) => void
  beginInteraction: () => void
  pauseHint: () => void
  rotate: (dx: number, dy: number) => void
  release: (vx: number, vy: number) => void
  reset: () => void
  dispose: () => void
}

async function coverTexture(url: string, signal: AbortSignal) {
  // The optimizer currently omits ACAO; use the live CORS-enabled original
  // for WebGL only. Downsample once before uploading to the GPU (API #46).
  const response = await fetch(url, {signal, mode: 'cors', credentials: 'omit'})
  if (!response.ok) throw new Error('Magazine cover unavailable')
  const bitmap = await createImageBitmap(await response.blob())
  try {
    signal.throwIfAborted()
    const scale = Math.min(1, COVER_TEXTURE_LIMIT / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d', {willReadFrequently: true})
    if (!context) throw new Error('Cover canvas unavailable')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    // The spine and solid back match the edge adjacent to the binding.
    const edge = context.getImageData(0, 0, Math.max(1, Math.round(canvas.width * .035)), canvas.height).data
    let r = 0, g = 0, b = 0, weight = 0
    for (let i = 0; i < edge.length; i += 4) {
      const alpha = edge[i + 3] / 255
      r += edge[i] * alpha; g += edge[i + 1] * alpha; b += edge[i + 2] * alpha
      weight += alpha
    }
    const color = weight ? new Color().setRGB(r / weight / 255, g / weight / 255, b / weight / 255, SRGBColorSpace) : new Color('white')
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.flipY = false // glTF UV origin, including the Blender cover grain
    return {texture, color}
  } finally { bitmap.close() }
}

export async function createNewtoneScene(canvas: HTMLCanvasElement, cover: string, signal: AbortSignal): Promise<NewtoneScene> {
  const renderer = new WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'low-power'})
  renderer.setClearColor(0, 0)
  renderer.outputColorSpace = SRGBColorSpace
  const scene = new Scene()
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, .01, 10)
  const pivot = new Group()
  scene.add(pivot)
  // The actual Blender scene contains Softbox, Strip and Rim rectangular
  // emitters. Convert the source positions (Z-up -> Y-up), orientation and
  // dimensions; keep lights stationary while the user rotates the magazine.
  // Three's light units differ from Blender's: calibrate their radiance
  // together against the reference instead of copying watts as intensity.
  if (!areaLightReady) {
    RectAreaLightUniformsLib.init()
    areaLightReady = true
  }
  scene.add(new AmbientLight(0xffffff, .55))
  const diffuse = new DirectionalLight(0xffffff, 2.0)
  diffuse.position.set(2, 1, 3)
  scene.add(diffuse)
  const frameRotation = new Quaternion().setFromEuler(new Euler(INITIAL.x, INITIAL.y, INITIAL.z, 'YXZ'))
  const blenderToThree = new Quaternion().setFromAxisAngle(new Vector3(1,0,0), -Math.PI / 2)
  function studioLight(position: [number,number,number], angles: [number,number,number],
                       width: number, height: number, watts: number) {
    const light = new RectAreaLight(0xffffff, watts * .17 / (Math.PI * width * height), width, height)
    light.position.set(...position).applyQuaternion(blenderToThree).applyQuaternion(frameRotation)
    light.quaternion.setFromEuler(new Euler(...angles, 'ZYX')).premultiply(blenderToThree).premultiply(frameRotation)
    scene.add(light)
  }
  studioLight([-.21,-.37,.13], [1.239034,.457406,-.667210], .082,.42,4.19677)
  studioLight([.20,-.35,-.08], [1.779750,-.352809,.446007], .035,.36,1.01408)
  studioLight([.19,.29,.17], [1.081594,.357194,2.377557], .095,.40,3.63887)
  const materials = new Set<MeshStandardMaterial>()
  const textures = new Set<Texture>()
  let disposed = false
  let radius = 1
  let zoom = 1, horizontalShift = 0, preferredDistance = 1
  let corners: Vector3[] = []
  const projectedCorner = new Vector3()
  const verticalTangent = Math.tan(FIELD_OF_VIEW * Math.PI / 360)
  let pitch = INITIAL.x, yaw = INITIAL.y
  let active = false, reduced = false, interacted = false, holding = false
  let idlePeriod = 0, inertiaDecay = 0, returnDelay = 0, returnDuration = 0
  let idleElapsed = 0, idleAge = 0, lastFrame = 0, frame = 0
  let returnTimer: number | undefined
  let returning: {pitch: number; yaw: number; yawDelta: number; elapsed: number} | undefined
  let vx = 0, vy = 0
  let unsubscribe: (() => void) | undefined

  function stopFrame() {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    lastFrame = 0
  }

  function applyRotation(dx: number, dy: number) {
    yaw = (yaw + dx) % (2 * Math.PI)
    const next = pitch + dy
    pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, next))
    if (pitch !== next) vy = 0
  }

  function clearReturnTimer() {
    if (returnTimer !== undefined) window.clearTimeout(returnTimer)
    returnTimer = undefined
  }

  function resumeHint() {
    returning = undefined
    pitch = INITIAL.x; yaw = INITIAL.y
    interacted = false
    idleAge = idleElapsed = 0
    draw()
    schedule()
  }

  function queueReturn() {
    clearReturnTimer()
    if (!active || reduced || disposed || signal.aborted || holding || !interacted ||
        returning || Math.hypot(vx, vy) > STOP_SPEED || returnDuration <= 0) return
    returnTimer = window.setTimeout(() => {
      returnTimer = undefined
      if (!active || reduced || disposed || signal.aborted || holding) return
      const angle = INITIAL.y - yaw
      // Return via the shorter arc even after several full revolutions.
      const yawDelta = Math.atan2(Math.sin(angle), Math.cos(angle))
      if (Math.hypot(INITIAL.x - pitch, yawDelta) < .001) { resumeHint(); return }
      returning = {pitch, yaw, yawDelta, elapsed:0}
      schedule()
    }, returnDelay * 1000)
  }

  function shouldAnimate() {
    return active && !reduced && !disposed && !signal.aborted &&
      (!holding && ((!interacted && idlePeriod > 0) || !!returning || Math.hypot(vx, vy) > STOP_SPEED))
  }

  function schedule() {
    if (!frame && shouldAnimate()) frame = requestAnimationFrame(tick)
  }

  function tick(now: number) {
    frame = 0
    if (!shouldAnimate()) { lastFrame = 0; return }
    // No jump after the tab/observer was suspended or the GPU was busy.
    const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 0
    lastFrame = now
    if (!interacted) {
      idleElapsed = (idleElapsed + dt) % idlePeriod
      idleAge = Math.min(idlePeriod / 8, idleAge + dt)
      const ramp = Math.min(1, idleAge / (idlePeriod / 8))
      yaw = INITIAL.y + IDLE_AMPLITUDE * Math.sin(idleElapsed / idlePeriod * Math.PI * 2) * ramp * ramp * (3 - 2 * ramp)
    } else if (returning) {
      returning.elapsed += dt
      const t = Math.min(1, returning.elapsed / returnDuration)
      // C1-continuous, monotonic easing: the object settles into its original
      // pose rather than overshooting or snapping back.
      const eased = .5 - .5 * Math.cos(Math.PI * t)
      yaw = returning.yaw + returning.yawDelta * eased
      pitch = returning.pitch + (INITIAL.x - returning.pitch) * eased
      if (t >= 1) { resumeHint(); return }
    } else if (inertiaDecay > 0) {
      const decay = Math.exp(-dt / inertiaDecay)
      const travel = inertiaDecay * (1 - decay)
      applyRotation(vx * travel, vy * travel)
      vx *= decay; vy *= decay
      if (Math.hypot(vx, vy) <= STOP_SPEED) { vx = vy = 0; queueReturn() }
    }
    draw()
    if (shouldAnimate()) schedule()
    else lastFrame = 0
  }

  function cancelAutomaticMotion() {
    interacted = true
    vx = vy = 0
    clearReturnTimer()
    returning = undefined
    stopFrame()
  }

  function beginInteraction() {
    holding = true
    cancelAutomaticMotion()
  }

  function pauseHint() {
    if (holding) return
    cancelAutomaticMotion()
    queueReturn()
  }

  function setActive(next: boolean) {
    if (active === next) return
    active = next
    if (!active) {
      vx = vy = 0
      clearReturnTimer()
      stopFrame()
    } else {
      schedule()
      queueReturn()
    }
  }

  function syncMotion(next: {reduced: boolean}) {
    reduced = next.reduced
    const tokens = resolveMotionTokens(canvas).model
    idlePeriod = tokens.idlePeriod
    inertiaDecay = tokens.inertiaDecay
    returnDelay = tokens.returnDelay
    returnDuration = tokens.returnDuration
    if (reduced) {
      vx = vy = 0
      clearReturnTimer()
      returning = undefined
      stopFrame()
      if (!interacted) { idleAge = idleElapsed = 0; yaw = INITIAL.y; draw() }
    } else {
      schedule()
      queueReturn()
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    clearReturnTimer()
    stopFrame()
    unsubscribe?.()
    pivot.traverse(object => {
      if (object instanceof Mesh) object.geometry.dispose()
    })
    for (const material of materials) material.dispose()
    for (const texture of textures) {
      const source = texture.source.data
      if (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap) source.close()
      texture.dispose()
    }
    renderer.dispose()
    renderer.forceContextLoss()
  }

  function fitPose() {
    if (zoom <= 1) { camera.position.z = preferredDistance; return }
    // A tall viewport can fit the front cover much more tightly than a
    // conservative bounding sphere. Guarantee the projected box corners
    // remain inside the actual view for every drag/return pose. Most poses
    // use the preferred fixed distance; only extremes loosen the framing.
    const sideTangent = verticalTangent * camera.aspect
    const safe = .94
    let required = 0
    for (const corner of corners) {
      projectedCorner.copy(corner).applyQuaternion(pivot.quaternion)
      const {x,y,z} = projectedCorner
      const available = safe + (x >= 0 ? 2 * horizontalShift : -2 * horizontalShift)
      required = Math.max(required, z + Math.abs(x) / (sideTangent * available),
        z + Math.abs(y) / (verticalTangent * safe))
    }
    // Smooth maximum stays above both bounds and avoids a hard zoom
    // threshold while rotating, including during the idle/return animation.
    const blend = radius * .025
    const overlap = Math.max(0, blend - Math.abs(preferredDistance - required)) / blend
    camera.position.z = Math.max(preferredDistance, required) + overlap * overlap * blend / 4
  }

  function draw() {
    if (disposed || signal.aborted || !canvas.isConnected || document.hidden) return
    pivot.rotation.set(pitch, yaw, INITIAL.z, 'YXZ')
    fitPose()
    renderer.render(scene, camera)
  }
  function resize() {
    if (disposed || signal.aborted) return
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    const aspect = width / height
    const style = getComputedStyle(canvas)
    zoom = Number(style.getPropertyValue('--newtone-model-zoom')) || 1
    horizontalShift = Number(style.getPropertyValue('--newtone-model-framing-shift')) || 0
    camera.aspect = aspect
    const vertical = FIELD_OF_VIEW * Math.PI / 360
    const horizontal = Math.atan(verticalTangent * aspect)
    const fitAngle = zoom > 1 ? vertical : Math.min(vertical, horizontal)
    preferredDistance = radius * 1.04 / Math.sin(fitAngle) / zoom
    camera.near = Math.max(.001, radius * .03)
    camera.far = radius * 10
    if (horizontalShift) camera.setViewOffset(width,height,width * horizontalShift,0,width,height)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    draw()
  }

  try {
    const model = await fetch(modelUrl, {signal})
    if (!model.ok) throw new Error('Magazine model unavailable')
    const gltf = await new GLTFLoader().parseAsync(await model.arrayBuffer(), '')
    pivot.add(gltf.scene)
    const byName = new Map<string, MeshStandardMaterial>()
    gltf.scene.traverse(object => {
      if (!(object instanceof Mesh)) return
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (!(material instanceof MeshStandardMaterial)) continue
        materials.add(material)
        byName.set(material.name, material)
        for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value)
      }
    })
    signal.throwIfAborted()
    const front = byName.get('cover_front'), back = byName.get('cover_back'), spine = byName.get('spine')
    if (!front || !back || !spine || !byName.has('pages')) throw new Error('Magazine material contract invalid')
    const {texture, color} = await coverTexture(cover, signal)
    textures.add(texture)
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    front.map = texture
    front.color.set(0xffffff)
    front.needsUpdate = true
    back.color.copy(color)
    spine.color.copy(color)
    const bounds = new Box3().setFromObject(gltf.scene)
    const size = bounds.getSize(new Vector3())
    if (size.length() === 0) throw new Error('Magazine geometry empty')
    gltf.scene.position.sub(bounds.getCenter(new Vector3()))
    radius = size.length() / 2
    corners = [-.5,.5].flatMap(x => [-.5,.5].flatMap(y =>
      [-.5,.5].map(z => new Vector3(size.x*x,size.y*y,size.z*z))))
    if (renderer.getContext().isContextLost()) throw new Error('Magazine WebGL context lost')
    resize()
    unsubscribe = subscribeMotionPreferences(syncMotion)
    return {
      resize,
      setActive,
      beginInteraction,
      pauseHint,
      rotate(dx, dy) {
        cancelAutomaticMotion()
        applyRotation(dx, dy)
        draw()
        if (!holding) queueReturn()
      },
      release(dx, dy) {
        holding = false
        const speed = Math.hypot(dx, dy)
        if (reduced || !active || inertiaDecay <= 0 || !Number.isFinite(speed) || speed <= STOP_SPEED) {
          queueReturn()
          return
        }
        const factor = Math.min(1, MAX_INERTIA_SPEED / speed)
        vx = dx * factor; vy = dy * factor
        schedule()
      },
      reset() { cancelAutomaticMotion(); pitch = INITIAL.x; yaw = INITIAL.y; draw(); queueReturn() },
      dispose,
    }
  } catch (error) {
    dispose()
    throw error
  }
}
