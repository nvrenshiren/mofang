import { Box3, Raycaster, Vector2, Vector3, type PerspectiveCamera } from 'three'
import type { NxNFaceId, NxNMove } from '../../domain/puzzles/nxn/NxNMoves'
import { signedAngleFor } from './NxNCubeRenderer'

const box = new Box3(new Vector3(-1.5, -1.5, -1.5), new Vector3(1.5, 1.5, 1.5))
const faces = [
  ['L', 'M', 'R'],
  ['D', 'E', 'U'],
  ['B', 'S', 'F'],
] as const

interface View {
  camera: PerspectiveCamera
  width: number
  height: number
}

export function projectPoint(view: View, point: Vector3) {
  const { x, y } = point.clone().project(view.camera)
  return new Vector2((1 + x) * view.width / 2, (1 - y) * view.height / 2)
}

// 标准视角下的实际轮廓。仅轮廓内拦截触摸，留出舞台两侧滚动页面。
export function turnZone(view: View) {
  const corners = [[-1, 1, -1], [1, 1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, 1]]
  const pts = corners.map(([x, y, z]) => {
    const p = projectPoint(view, new Vector3(x, y, z).multiplyScalar(1.5))
    return p.x + 'px ' + p.y + 'px'
  })
  return 'polygon(' + pts.join(',') + ')'
}

interface TurnAxis {
  move: NxNMove
  direction: Vector2
}
export interface CubeHit {
  axes: TurnAxis[]
  travel: number
}

// 用射线与理想包围盒相交，贴纸圆角和块间缝隙都属于相邻色块的触控区域。
export function pickCube(view: View, order: number, x: number, y: number): CubeHit | null {
  const pointer = new Vector2(2 * x / view.width - 1, 1 - 2 * y / view.height)
  const caster = new Raycaster()
  caster.setFromCamera(pointer, view.camera)
  const hit = caster.ray.intersectBox(box, new Vector3())
  if (!hit) return null

  const normalIndex = hit.toArray().findIndex(v => Math.abs(v) > 1.5 - 1e-6)
  if (normalIndex < 0) return null
  const normal = new Vector3().setComponent(normalIndex, Math.sign(hit.getComponent(normalIndex)))
  const axes: TurnAxis[] = []
  for (let i = 0; i < 3; i++) {
    if (i === normalIndex) continue
    const index = Math.min(order - 1, Math.max(0, Math.floor((hit.getComponent(i) + 1.5) * order / 3)))
    const offset = index - (order - 1) / 2
    const face: NxNFaceId = faces[i]![1 + Math.sign(offset)]!
    const depth = offset === 0 ? 1 : Math.min(index + 1, order - index)
    const move: NxNMove = { face, depth, amount: 1 }
    // 顺时针转动时，该表面在屏幕上的切向方向。投影会随自由视角改变。
    const tangent = new Vector3().setComponent(i, 1).cross(normal).multiplyScalar(Math.sign(signedAngleFor(move)))
    const direction = projectPoint(view, hit.clone().add(tangent)).sub(new Vector2(x, y)).normalize()
    axes.push({ move, direction })
  }
  const size = view.height * view.camera.zoom
  return { axes, travel: Math.min(175, Math.max(72, size * 0.43)) }
}

export function resolveDrag(hit: CubeHit, dx: number, dy: number, locked?: TurnAxis) {
  const delta = new Vector2(dx, dy)
  if (!locked && delta.length() < 7) return null
  const axis = locked ?? hit.axes.reduce((a, b) =>
    Math.abs(a.direction.dot(delta)) >= Math.abs(b.direction.dot(delta)) ? a : b)
  const distance = delta.dot(axis.direction)
  const move: NxNMove = { ...axis.move, amount: distance >= 0 ? 1 : 3 }
  return {
    axis, move,
    progress: Math.min(1, Math.abs(distance) / hit.travel),
    commit: Math.abs(distance) >= Math.min(24, hit.travel * 0.23),
  }
}
