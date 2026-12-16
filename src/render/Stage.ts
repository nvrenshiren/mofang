import * as THREE from 'three'
import { turnZone } from './puzzles/CubeDrag'

export const STANDARD_VIEW = new THREE.Vector3(5.4, 4.85, 6.5).setLength(12.2)

function cameraAt(position: THREE.Vector3) {
  const camera = new THREE.PerspectiveCamera(25, 1, 0.1, 60)
  camera.position.copy(position)
  camera.lookAt(0, 0, 0)
  return camera
}

// 两个相机共用一个 WebGL 上下文。只在布局变化、相机操作或有转动排队时绘制。
export class Stage {
  readonly scene = new THREE.Scene()
  readonly camera = cameraAt(STANDARD_VIEW)
  readonly cubeRoot = new THREE.Group()
  readonly renderer: THREE.WebGLRenderer
  readonly mark: THREE.Texture

  private readonly reverse = cameraAt(new THREE.Vector3(-5.4, -4.3, -6.5).setLength(12))
  private readonly resizeObserver: ResizeObserver
  private readonly updaters = new Set<(dt: number) => void>()
  private disposed = false
  private animationHandle = 0
  private lastTime = 0
  private zoneKey = ''

  constructor(
    readonly container: HTMLElement,
    private readonly mainView: HTMLElement,
    private readonly backView: HTMLElement,
    markUrl: string,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setClearColor(0, 0)
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.mark = new THREE.TextureLoader().load(markUrl, this.invalidate)
    this.mark.colorSpace = THREE.SRGBColorSpace
    this.mark.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy())
    this.renderer.domElement.addEventListener('webglcontextlost', this.releaseBuffers)
    this.renderer.domElement.addEventListener('webglcontextrestored', this.invalidate)
    container.appendChild(this.renderer.domElement)
    this.scene.add(this.cubeRoot)
    this.setupLights()

    this.resizeObserver = new ResizeObserver(this.invalidate)
    for (const el of [container, mainView, backView]) this.resizeObserver.observe(el)
    this.invalidate()
  }

  private setupLights() {
    this.scene.add(new THREE.HemisphereLight(0xf5f9ff, 0xc5cde2, 1.13))
    const light = (color: number, power: number, x: number, y: number, z: number) => {
      const source = new THREE.DirectionalLight(color, power)
      source.position.set(x, y, z)
      this.scene.add(source)
    }
    light(0xfefbff, 1, -3, 9, 7)
    light(0xdce8ff, 0.52, 7, 2, -4)
    light(0xf2f8ff, 1.4, -4, -7, -5)
    const softbox = (x: number, y: number, z: number, power: number) => {
      const lamp = new THREE.PointLight(0xfffaf5, power)
      lamp.position.set(x, y, z)
      this.scene.add(lamp)
    }
    softbox(-3.5, 3.8, 5.5, 42)
    softbox(5.4, 3, -1.4, 36)
  }

  addUpdater(fn: (dt: number) => void) {
    this.updaters.add(fn)
    return () => this.updaters.delete(fn)
  }

  private fitCanvas() {
    const { clientWidth, clientHeight } = this.container
    if (!clientWidth || !clientHeight) return
    const ratio = THREE.MathUtils.clamp(window.devicePixelRatio, 1.5, 2)
    const canvas = this.renderer.domElement
    if (canvas.width !== Math.floor(clientWidth * ratio) || canvas.height !== Math.floor(clientHeight * ratio)) {
      this.renderer.setDrawingBufferSize(clientWidth, clientHeight, ratio)
    }
  }

  invalidate = () => {
    if (!this.disposed && !this.animationHandle) this.animationHandle = requestAnimationFrame(this.draw)
  }

  private draw = (time: number) => {
    this.animationHandle = 0
    const dt = this.lastTime ? (time - this.lastTime) / 1000 : 0
    this.updaters.forEach(update => update(dt))
    this.lastTime = this.animationHandle ? time : 0

    this.fitCanvas()
    const bounds = this.container.getBoundingClientRect()
    const focus = this.mainView.getBoundingClientRect()
    const { width, height } = bounds
    if (!width || !height || !focus.height) return

    // 用布局框定位镜头，整个舞台均可绘制，放大时不会被布局框裁切。
    this.camera.zoom = Math.min(focus.width, focus.height) / height
    const dy = (height - focus.height) / 2 - (focus.top - bounds.top)
    this.camera.setViewOffset(width, height, 0, dy, width, height)
    this.renderer.setScissorTest(false)
    this.renderer.setViewport(0, 0, width, height)
    this.renderer.render(this.scene, this.camera)

    const zoneKey = [width, height, dy, this.camera.zoom].join('/')
    if (zoneKey !== this.zoneKey && this.camera.position.distanceToSquared(STANDARD_VIEW) < 1e-6) {
      this.container.style.setProperty('--turn-zone', turnZone({ camera: this.camera, width, height }))
      this.zoneKey = zoneKey
    }

    const back = this.backView.getBoundingClientRect()
    if (!back.width || !back.height) return
    const x = back.left - bounds.left
    const y = bounds.bottom - back.bottom
    this.renderer.setViewport(x, y, back.width, back.height)
    this.renderer.setScissor(x, y, back.width, back.height)
    this.renderer.setScissorTest(true)
    this.reverse.aspect = back.width / back.height
    this.reverse.zoom = Math.min(1, this.reverse.aspect)
    this.reverse.updateProjectionMatrix()
    this.renderer.render(this.scene, this.reverse)
  }

  // 上下文恢复后 Three.js 会为原场景重新分配缓冲，先释放旧上下文的资源引用。
  private releaseBuffers = () => {
    const resources = new Set<THREE.BufferGeometry | THREE.Material>()
    this.scene.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return
      resources.add(node.geometry)
      for (const material of [node.material].flat()) resources.add(material)
    })
    resources.forEach(resource => resource.dispose())
    this.mark.dispose()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.animationHandle)
    this.resizeObserver.disconnect()
    this.renderer.domElement.removeEventListener('webglcontextlost', this.releaseBuffers)
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.invalidate)
    this.mark.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
