import {
  AmbientLight, Box3, CanvasTexture, Color, DirectionalLight, Group, Mesh,
  MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace, Texture,
  Vector3, WebGLRenderer,
} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import modelUrl from '@/assets/models/newtone.glb?url'

// Physical model constants, not interface motion/spacing tokens.
const COVER_TEXTURE_LIMIT = 1536
const INITIAL = {x: 0.08, y: -0.32, z: -0.18}
const MAX_PITCH = Math.PI * 0.42

export interface NewtoneScene {
  resize: () => void
  rotate: (dx: number, dy: number) => void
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
  const camera = new OrthographicCamera(-1, 1, 1, -1, .01, 10)
  camera.position.set(0, 0, 3)
  const pivot = new Group()
  scene.add(pivot)
  scene.add(new AmbientLight(0xffffff, 1.15))
  const key = new DirectionalLight(0xffffff, 1.35)
  key.position.set(-3, 4, 3)
  scene.add(key)
  const fill = new DirectionalLight(0xffffff, .95)
  fill.position.set(2, 1, -4)
  scene.add(fill)
  const materials = new Set<MeshStandardMaterial>()
  const textures = new Set<Texture>()
  let disposed = false
  let radius = 1
  let pitch = INITIAL.x, yaw = INITIAL.y

  function dispose() {
    if (disposed) return
    disposed = true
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

  function draw() {
    if (disposed || signal.aborted || !canvas.isConnected || document.hidden) return
    pivot.rotation.set(pitch, yaw, INITIAL.z, 'YXZ')
    renderer.render(scene, camera)
  }
  function resize() {
    if (disposed || signal.aborted) return
    const width = canvas.clientWidth, height = canvas.clientHeight
    if (!width || !height) return
    const aspect = width / height
    const half = radius * 1.14 / Math.min(1, aspect)
    camera.left = -half * aspect
    camera.right = half * aspect
    camera.top = half
    camera.bottom = -half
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
    if (renderer.getContext().isContextLost()) throw new Error('Magazine WebGL context lost')
    resize()
    return {
      resize,
      rotate(dx, dy) {
        yaw = (yaw + dx) % (2 * Math.PI)
        pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch + dy))
        draw()
      },
      reset() { pitch = INITIAL.x; yaw = INITIAL.y; draw() },
      dispose,
    }
  } catch (error) {
    dispose()
    throw error
  }
}
