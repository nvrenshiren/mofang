import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { applyMove, layerSelector, type NxNFaceId, type NxNMove } from '../../domain/puzzles/nxn/NxNMoves'
import { solvedState, solvedStickersOfPosition, type NxNState } from '../../domain/puzzles/nxn/NxNState'
import type { PuzzleRenderer } from '../PuzzleRenderer'
import type { Stage } from '../Stage'

/**
 * NxN 立方体渲染器 (覆盖 2x2 ~ 7x7)
 *
 * 设计要点:
 *   - 整个魔方占世界空间 ~3 单位边长 (跟现有 3x3 视觉一致)
 *   - 共享 mesh geometry / material 减少 GPU 切换
 *   - 层旋转: rotor Group 临时 attach 受影响 cubie, slerp 动画, 完成后释放
 */

const FACE_HEX = {
  R: '#fa353c', L: '#ff8c21', U: '#f4f6fa', D: '#ffdb20', F: '#00c680', B: '#317aff',
} as const
type FaceCol = keyof typeof FACE_HEX

const EASE = (t: number) => 1 - Math.pow(1 - t, 3)

interface PendingMove {
  from: number
  move: NxNMove
  durationMs: number
  resolve: () => void
}

interface ActiveAnim {
  from: number
  move: NxNMove
  axis: THREE.Vector3
  angle: number
  elapsed: number
  duration: number
  rotatingIds: number[]
  resolve: () => void
}

export class NxNCubeRenderer implements PuzzleRenderer<NxNState, NxNMove> {
  readonly N: number
  private stage: Stage | null = null
  private root: THREE.Group | null = null
  private rotor: THREE.Group | null = null
  private state: NxNState
  /** mesh 索引: cubie.id → mesh */
  private cubieMeshes: THREE.Group[] = []

  // 拖动仅临时改变转轴，松手确认时才向动作总线提交一步。
  private preview: { move: NxNMove; ids: number[]; angle: number; returning: number | null } | null = null
  private queue: PendingMove[] = []
  private active: ActiveAnim | null = null
  private unsubTick: (() => void) | null = null

  onMoveApplied?: (m: NxNMove) => void

  // 这些资源跟随 renderer 生命周期, unmount 时统一释放
  private disposeBag: { dispose(): void }[] = []

  constructor(N: number) {
    this.N = N
    this.state = solvedState(N)
  }

  mount(stage: Stage, initialState: NxNState): void {
    this.stage = stage
    this.state = initialState

    this.root = new THREE.Group()
    stage.cubeRoot.add(this.root)
    this.rotor = new THREE.Group()
    this.root.add(this.rotor)

    this.buildMeshes()
    this.syncToState(initialState)
    this.unsubTick = stage.addUpdater((dt) => this.tick(dt))
  }

  unmount(): void {
    if (this.unsubTick) {
      this.unsubTick()
      this.unsubTick = null
    }
    if (this.root && this.stage) {
      this.stage.cubeRoot.remove(this.root)
    }
    for (const d of this.disposeBag) d.dispose()
    this.disposeBag = []
    this.preview = null
    this.cubieMeshes = []
    this.cancelMoves()
    this.root = null
    this.rotor = null
    this.stage = null
  }

  // ---- 构建 ----

  private buildMeshes(): void {
    const N = this.N
    const totalSize = 3 // 世界单位:整个 cube 边长约 3
    const cubieSize = totalSize / N * 0.99
    const cubieRadius = cubieSize * 0.05
    const stickerSize = cubieSize * 0.85

    const bodyGeo = new RoundedBoxGeometry(cubieSize, cubieSize, cubieSize, 2, cubieRadius)
    const stickerGeo = roundedSticker(stickerSize)
    this.disposeBag.push(bodyGeo, stickerGeo)

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.44, metalness: 0.1 })
    this.disposeBag.push(bodyMat)
    const stickerMats: Record<FaceCol, THREE.MeshStandardMaterial> = {} as Record<FaceCol, THREE.MeshStandardMaterial>
    for (const k of Object.keys(FACE_HEX) as FaceCol[]) {
      const c = new THREE.Color(FACE_HEX[k])
      stickerMats[k] = new THREE.MeshStandardMaterial({
        color: c, roughness: 0.47, metalness: 0,
        emissive: c.clone().multiplyScalar(0.04),
      })
      this.disposeBag.push(stickerMats[k])
    }

    // 贴纸由块的初始位置决定，即使挂载时传入的是打乱状态。
    for (const cubie of solvedState(N).cubies) {
      const stickers = solvedStickersOfPosition(N, cubie.i)
      const group = new THREE.Group()
      const body = new THREE.Mesh(bodyGeo, bodyMat)
      group.add(body)

      // 每个外露方向放贴纸
      for (const [dirKey, color] of stickers) {
        const [dx, dy, dz] = dirKey.split(',').map(Number) as [number, number, number]
        const sticker = new THREE.Mesh(stickerGeo, stickerMats[color])
        sticker.position.set(dx, dy, dz).multiplyScalar(cubieSize / 2)
        sticker.lookAt(dx * 10, dy * 10, dz * 10)
        group.add(sticker)
        const center = (N - 1) / 2
        if (color === 'U' && cubie.i[0] === center && cubie.i[2] === center && this.stage?.mark) {
          const logo = new THREE.PlaneGeometry(stickerSize * .49, stickerSize * .54)
          const ink = new THREE.MeshBasicMaterial({ map: this.stage.mark, transparent: true, depthWrite: false })
          this.disposeBag.push(logo, ink)
          const mark = new THREE.Mesh(logo, ink)
          mark.position.z = stickerSize * .013
          sticker.add(mark)
        }
      }

      this.root!.add(group)
      this.cubieMeshes[cubie.id] = group
    }
  }

  // ---- 状态同步 ----

  syncToState(state: NxNState): void {
    this.state = state
    this.stage?.invalidate()
    const N = this.N
    const spacing = 3 / N
    for (const c of state.cubies) {
      const mesh = this.cubieMeshes[c.id]
      if (!mesh) continue
      const wx = (c.i[0] - (N - 1) / 2) * spacing
      const wy = (c.i[1] - (N - 1) / 2) * spacing
      const wz = (c.i[2] - (N - 1) / 2) * spacing
      mesh.position.set(wx, wy, wz)
      const m = c.orientation
      const mat = new THREE.Matrix4().set(
        m[0], m[1], m[2], 0,
        m[3], m[4], m[5], 0,
        m[6], m[7], m[8], 0,
        0, 0, 0, 1,
      )
      mesh.quaternion.setFromRotationMatrix(mat)
    }
  }

  // ---- 动画 ----

  private attachLayer(move: NxNMove) {
    const selected = layerSelector(this.N, move)
    const ids: number[] = []
    for (const cubie of this.state.cubies) {
      if (!selected(cubie.i)) continue
      ids.push(cubie.id)
      this.rotor!.add(this.cubieMeshes[cubie.id]!)
    }
    return ids
  }

  private releaseLayer(ids: number[]) {
    this.rotor!.quaternion.identity()
    for (const id of ids) this.root!.add(this.cubieMeshes[id]!)
  }

  previewTurn(move: NxNMove, progress: number) {
    if (!this.stage || this.isBusy()) return
    if (this.preview?.move.face !== move.face || this.preview.move.depth !== move.depth) {
      this.cancelPreview()
      this.preview = { move, ids: this.attachLayer(move), angle: 0, returning: null }
    }
    const preview = this.preview
    preview.move = move
    preview.returning = null
    preview.angle = signedAngleFor(move) * progress
    this.rotor!.quaternion.setFromAxisAngle(axisVectorFor(move.face), preview.angle)
    this.stage.invalidate()
  }

  cancelPreview(animate = false) {
    if (!this.preview) return
    if (animate) this.preview.returning = 0
    else {
      this.releaseLayer(this.preview.ids)
      this.preview = null
    }
    this.stage?.invalidate()
  }

  enqueueMove(move: NxNMove, durationMs = 220): Promise<void> {
    return new Promise<void>((resolve) => {
      const from = this.preview?.move === move ? this.preview.angle : 0
      this.cancelPreview()
      this.queue.push({ move, from, durationMs, resolve })
      this.stage?.invalidate()
    })
  }

  clearQueue(): void {
    this.cancelPreview()
    if (this.active) {
      this.releaseLayer(this.active.rotatingIds)
      this.stage?.invalidate()
    }
    this.cancelMoves()
  }

  private cancelMoves(): void {
    this.active?.resolve()
    this.active = null
    for (const p of this.queue) p.resolve()
    this.queue = []
  }

  isBusy(): boolean {
    return this.active !== null || this.queue.length > 0
  }

  private tick(dtSec: number): void {
    const preview = this.preview
    if (preview && preview.returning !== null) {
      preview.returning += dtSec / 0.105
      if (preview.returning >= 1) this.cancelPreview()
      else {
        const angle = preview.angle * (1 - EASE(preview.returning))
        this.rotor!.quaternion.setFromAxisAngle(axisVectorFor(preview.move.face), angle)
        this.stage?.invalidate()
      }
      return
    }

    // 每帧剩余的时间传给下一步，低帧率设备上也不会累积整帧的等待。
    let budget = THREE.MathUtils.clamp(dtSec * 1000, 0, 250)
    while (this.active || this.queue.length) {
      if (!this.active) this.startNext()
      const a = this.active!
      const step = Math.min(a.duration - a.elapsed, budget)
      a.elapsed += step
      budget -= step
      if (a.elapsed >= a.duration) {
        this.finishActive()
        continue
      }
      const angle = a.from + (a.angle - a.from) * EASE(a.elapsed / a.duration)
      this.rotor!.quaternion.setFromAxisAngle(a.axis, angle)
      this.stage?.invalidate()
      break
    }
  }

  private startNext(): void {
    const next = this.queue.shift()!
    const angle = signedAngleFor(next.move)
    const remaining = 1 - Math.abs(next.from / angle)
    const speed = Math.min(2, 1 + this.queue.length * 0.16)
    this.active = {
      move: next.move,
      axis: axisVectorFor(next.move.face),
      angle,
      from: next.from,
      elapsed: 0,
      duration: next.durationMs * remaining / speed,
      rotatingIds: this.attachLayer(next.move),
      resolve: next.resolve,
    }
  }

  private finishActive(): void {
    if (!this.active) return
    const a = this.active
    this.releaseLayer(a.rotatingIds)

    this.state = applyMove(this.state, a.move)
    // 强制同步以消除浮点漂移
    this.syncToState(this.state)

    this.active = null
    this.onMoveApplied?.(a.move)
    a.resolve()
  }
}

export function axisVectorFor(face: NxNFaceId): THREE.Vector3 {
  // M 跟 L 同 X 轴, E 跟 D 同 Y 轴, S 跟 F 同 Z 轴
  if (face === 'R' || face === 'L' || face === 'M' || face === 'x') return new THREE.Vector3(1, 0, 0)
  if (face === 'U' || face === 'D' || face === 'E' || face === 'y') return new THREE.Vector3(0, 1, 0)
  return new THREE.Vector3(0, 0, 1) // F, B, S, z
}

/**
 * 跟 3x3 相同的约定: R/U/F = CW from outside = 数学 -90° 绕正轴
 *                 L/D/B = +90° 绕正轴
 * x/y/z = 跟 R/U/F 同
 */
export function signedAngleFor(move: NxNMove): number {
  const _90 = Math.PI / 2
  const dir = move.amount === 3 ? -1 : 1
  const sign = (() => {
    switch (move.face) {
      case 'R': case 'x': return -1
      case 'L':           return +1
      case 'U': case 'y': return -1
      case 'D':           return +1
      case 'F': case 'z': return -1
      case 'B':           return +1
      case 'M':           return +1  // M 跟 L 同向
      case 'E':           return +1  // E 跟 D 同向
      case 'S':           return -1  // S 跟 F 同向
    }
  })()
  const base = sign * _90 * dir
  return move.amount === 2 ? base * 2 : base
}

// 圆角贴片在 XY 平面成型，倒角与贴片厚度独立，斜视时保留柔和的边缘高光。
function roundedSticker(size: number) {
  const h = size * 0.49
  const r = size * 0.105
  const shape = new THREE.Shape()
  shape.moveTo(-h + r, -h)
  shape.lineTo(h - r, -h)
  shape.quadraticCurveTo(h, -h, h, -h + r)
  shape.lineTo(h, h - r)
  shape.quadraticCurveTo(h, h, h - r, h)
  shape.lineTo(-h + r, h)
  shape.quadraticCurveTo(-h, h, -h, h - r)
  shape.lineTo(-h, -h + r)
  shape.quadraticCurveTo(-h, -h, -h + r, -h)
  return new THREE.ExtrudeGeometry(shape, {
    depth: size * 0.005,
    bevelThickness: size * 0.005,
    bevelSize: size * 0.005,
    bevelSegments: 2,
    curveSegments: 5,
  })
}
