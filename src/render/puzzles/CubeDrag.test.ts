import { describe, expect, it } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { STANDARD_VIEW } from '../Stage'
import { pickCube, projectPoint, resolveDrag } from './CubeDrag'

function viewAt(position = STANDARD_VIEW) {
  const camera = new PerspectiveCamera(25, 1.4, 0.1, 60)
  camera.position.copy(position)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return { camera, width: 560, height: 400 }
}

describe('根据相机投影识别拖动', () => {
  it('空白、轻触和短距离抖动不产生转动，拖回起点可取消', () => {
    const view = viewAt()
    expect(pickCube(view, 3, 10, 10)).toBeNull()
    const center = projectPoint(view, new Vector3(1, 0, 1.5))
    const hit = pickCube(view, 3, center.x, center.y)!
    expect(resolveDrag(hit, 3, 1)).toBeNull()
    const up = resolveDrag(hit, 0, -65)!
    expect(up.move).toEqual({ face: 'R', depth: 1, amount: 1 })
    expect(resolveDrag(hit, 4, 0, up.axis)?.commit).toBe(false)
    expect(resolveDrag(hit, 0, 65, up.axis)?.move.amount).toBe(3)
  })

  it('从背面拖动能根据视角判断转向', () => {
    const view = viewAt(STANDARD_VIEW.clone().negate())
    const start = projectPoint(view, new Vector3(1, 0, -1.5))
    const hit = pickCube(view, 3, start.x, start.y)!
    expect(resolveDrag(hit, 0, -50)?.move).toEqual({ face: 'R', depth: 1, amount: 3 })
  })

  for (const n of [2, 3, 4, 5, 6, 7]) {
    it(n + ' 阶的每一列都能选取正确深度并沿正反方向转动', () => {
      const view = viewAt()
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * 3 / n - 1.5
        const point = projectPoint(view, new Vector3(x, 0, 1.5))
        const hit = pickCube(view, n, point.x, point.y)!
        const up = resolveDrag(hit, 0, -80)!
        const down = resolveDrag(hit, 0, 80)!
        const center = i === (n - 1) / 2
        expect(up.move.face).toBe(center ? 'M' : x > 0 ? 'R' : 'L')
        expect(up.move.depth).toBe(center ? 1 : Math.min(i + 1, n - i))
        expect(up.commit).toBe(true)
        expect(up.move.amount + down.move.amount).toBe(4)
      }
    })
  }
})
