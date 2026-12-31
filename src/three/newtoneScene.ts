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
const MAX_INERTIA_SPEED = 3.2 // radians per second
const STOP_SPEED = .015
const FOLLOW_EPSILON = .0008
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
  let zoom = 1, horizontalShift = 0
  let frameWidth = 0, frameHeight = 0, focal = 1
  let cameraOffsetX = 0, cameraOffsetY = 0
  let envelope: {width: number; height: number; neutralHeight: number} | undefined
  let corners: Vector3[] = []
  const projectedCorner = new Vector3()
  const screenAxes = new Euler(0,0,0,'XYZ')
  const pose = new Quaternion()
  // Keep the approved neutral quaternion; apply vertical movement about
  // the viewer's X axis, not the book's already-yawed local X axis.
  function orientation(x: number, y: number) {
    return pose.setFromEuler(screenAxes.set(x - INITIAL.x,y - INITIAL.y,0,'XYZ')).multiply(frameRotation)
  }
  const verticalTangent = Math.tan(FIELD_OF_VIEW * Math.PI / 360)
  let pitch = INITIAL.x, yaw = INITIAL.y
  let targetPitch = pitch, targetYaw = yaw
  let active = false, reduced = false, interacted = false, holding = false
  let idlePeriod = 0, inertiaDecay = 0, returnDelay = 0, returnDuration = 0
  let dragResponse = 0, dragGain = 1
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

  function syncTarget() {
    targetPitch = pitch
    targetYaw = yaw
  }

  function addTarget(dx: number, dy: number) {
    targetYaw += dx
    const next = targetPitch + dy
    targetPitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, next))
    if (targetPitch !== next) vy = 0
  }

  function following() {
    return Math.hypot(targetYaw - yaw, targetPitch - pitch) > FOLLOW_EPSILON
  }

  function followTarget(dt: number) {
    const blend = dragResponse > 0 ? 1 - Math.exp(-dt / dragResponse) : 1
    yaw += (targetYaw - yaw) * blend
    pitch += (targetPitch - pitch) * blend
    if (!following()) {
      yaw = targetYaw % (2 * Math.PI)
      pitch = targetPitch
      syncTarget()
    }
  }

  function clearReturnTimer() {
    if (returnTimer !== undefined) window.clearTimeout(returnTimer)
    returnTimer = undefined
  }

  function resumeHint() {
    returning = undefined
    pitch = INITIAL.x; yaw = INITIAL.y
    syncTarget()
    interacted = false
    idleAge = idleElapsed = 0
    draw()
    schedule()
  }

  function queueReturn() {
    clearReturnTimer()
    if (!active || reduced || disposed || signal.aborted || holding || !interacted ||
        returning || following() || Math.hypot(vx, vy) > STOP_SPEED || returnDuration <= 0) return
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
      (following() || (!holding && ((!interacted && idlePeriod > 0) || !!returning || Math.hypot(vx, vy) > STOP_SPEED)))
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
      syncTarget()
    } else if (returning) {
      returning.elapsed += dt
      const t = Math.min(1, returning.elapsed / returnDuration)
      // C1-continuous, monotonic easing: the object settles into its original
      // pose rather than overshooting or snapping back.
      const eased = .5 - .5 * Math.cos(Math.PI * t)
      yaw = returning.yaw + returning.yawDelta * eased
      pitch = returning.pitch + (INITIAL.x - returning.pitch) * eased
      syncTarget()
      if (t >= 1) { resumeHint(); return }
    } else {
      if (!holding && inertiaDecay > 0 && Math.hypot(vx, vy) > STOP_SPEED) {
        const decay = Math.exp(-dt / inertiaDecay)
        const travel = inertiaDecay * (1 - decay)
        addTarget(vx * travel, vy * travel)
        vx *= decay; vy *= decay
        if (Math.hypot(vx, vy) <= STOP_SPEED) vx = vy = 0
      }
      followTarget(dt)
      if (!holding && !following() && Math.hypot(vx, vy) <= STOP_SPEED) queueReturn()
    }
    draw()
    if (shouldAnimate()) schedule()
    else lastFrame = 0
  }

  function cancelAutomaticMotion() {
    interacted = true
    vx = vy = 0
    syncTarget()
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
      syncTarget()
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
    dragResponse = tokens.dragResponse
    dragGain = tokens.dragGain
    returnDelay = tokens.returnDelay
    returnDuration = tokens.returnDuration
    if (reduced) {
      vx = vy = 0
      syncTarget()
      clearReturnTimer()
      returning = undefined
      stopFrame()
      if (!interacted) { idleAge = idleElapsed = 0; yaw = INITIAL.y; syncTarget(); draw() }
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

  function projectedBounds(rotation: Quaternion, distance: number) {
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity
    for (const corner of corners) {
      projectedCorner.copy(corner).applyQuaternion(rotation)
      const {x,y,z} = projectedCorner
      const factor = 1 / (distance - z)
      left = Math.min(left,x * factor)
      right = Math.max(right,x * factor)
      bottom = Math.min(bottom,y * factor)
      top = Math.max(top,y * factor)
    }
    return {left,right,bottom,top}
  }

  function rotationEnvelope(distance: number) {
    // Measured once for this mesh, independent of the current pointer pose.
    // The margin includes the interval between samples. No lens or distance
    // change during drag, coast, idle or automatic return.
    let width = 0, height = 0
    for (let i=0;i<=24;i++) {
      const x = -MAX_PITCH + i * 2 * MAX_PITCH / 24
      for (let j=0;j<72;j++) {
        const b = projectedBounds(orientation(x,-Math.PI + j * 2 * Math.PI / 72),distance)
        width = Math.max(width,b.right-b.left)
        height = Math.max(height,b.top-b.bottom)
      }
    }
    const neutral = projectedBounds(frameRotation,distance)
    return {width,height,neutralHeight:neutral.top-neutral.bottom}
  }

  function framePose() {
    if (zoom <= 1) return
    const b = projectedBounds(pivot.quaternion,camera.position.z)
    const inset = Math.min(frameWidth,frameHeight) * .025
    const desiredX = frameWidth * (.5 - horizontalShift)
    const desiredY = frameHeight * .5
    // A small screen-space pan only if a projected corner approaches the
    // safe edge. The camera's distance, focal length and object scale remain
    // absolutely constant; the book cannot zoom on vertical rotations.
    const cx = Math.max(inset - b.left*focal,Math.min(frameWidth-inset-b.right*focal,desiredX))
    const cy = Math.max(inset + b.top*focal,Math.min(frameHeight-inset+b.bottom*focal,desiredY))
    const nextX = frameWidth/2-cx, nextY = frameHeight/2-cy
    if (Math.abs(nextX-cameraOffsetX)>.01 || Math.abs(nextY-cameraOffsetY)>.01) {
      cameraOffsetX = nextX; cameraOffsetY = nextY
      camera.setViewOffset(frameWidth,frameHeight,nextX,nextY,frameWidth,frameHeight)
    }
  }

  function draw() {
    if (disposed || signal.aborted || !canvas.isConnected || document.hidden) return
    pivot.quaternion.copy(orientation(pitch,yaw))
    framePose()
    renderer.render(scene, camera)
  }
  function resize() {
    if (disposed || signal.aborted) return
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    frameWidth = width; frameHeight = height
    const aspect = width / height
    const style = getComputedStyle(canvas)
    zoom = Number(style.getPropertyValue('--newtone-model-zoom')) || 1
    horizontalShift = Number(style.getPropertyValue('--newtone-model-framing-shift')) || 0
    camera.aspect = aspect
    camera.near = Math.max(.001, radius * .03)
    camera.far = radius * 10
    camera.clearViewOffset()
    cameraOffsetX = cameraOffsetY = 0
    if (zoom > 1) {
      // A farther physical camera with a fixed crop reduces natural
      // perspective magnification at steep angles. The larger render
      // envelope preserves the enlarged neutral silhouette.
      const distance = radius * 2.35
      camera.position.z = distance
      envelope ??= rotationEnvelope(distance)
      const desiredHeight = height * .58 * zoom
      focal = Math.min(desiredHeight/envelope.neutralHeight,width*.92/envelope.width,height*.92/envelope.height)
      camera.zoom = focal * 2 * verticalTangent / height
    } else {
      const vertical = FIELD_OF_VIEW * Math.PI / 360
      const horizontal = Math.atan(verticalTangent * aspect)
      camera.position.z = radius * 1.04 / Math.sin(Math.min(vertical,horizontal))
      camera.zoom = 1
    }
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
        if (holding && active && !reduced && dragResponse > 0) {
          addTarget(dx * dragGain,dy * dragGain)
          schedule()
          return
        }
        // Direct keyboard and reduced-motion input must remain responsive.
        cancelAutomaticMotion()
        const gain = holding ? dragGain : 1
        addTarget(dx * gain,dy * gain)
        yaw = targetYaw % (2 * Math.PI); pitch = targetPitch
        syncTarget()
        draw()
        if (!holding) queueReturn()
      },
      release(dx, dy) {
        holding = false
        dx *= dragGain; dy *= dragGain
        const speed = Math.hypot(dx, dy)
        if (reduced || !active || inertiaDecay <= 0 || !Number.isFinite(speed) || speed <= STOP_SPEED) {
          if (following()) schedule()
          else queueReturn()
          return
        }
        const factor = Math.min(1, MAX_INERTIA_SPEED / speed)
        vx = dx * factor; vy = dy * factor
        schedule()
      },
      reset() { cancelAutomaticMotion(); pitch = INITIAL.x; yaw = INITIAL.y; syncTarget(); draw(); queueReturn() },
      dispose,
    }
  } catch (error) {
    dispose()
    throw error
  }
}
