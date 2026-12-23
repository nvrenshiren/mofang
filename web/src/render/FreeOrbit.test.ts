import { expect, it, vi } from 'vitest'
import { PerspectiveCamera, Spherical, Vector3 } from 'three'
import { FreeOrbit } from './FreeOrbit'
import { STANDARD_VIEW, type Stage } from './Stage'

function scene() {
  const camera = new PerspectiveCamera()
  camera.position.copy(STANDARD_VIEW)
  const invalidate = vi.fn()
  const orbit = new FreeOrbit({ camera, invalidate } as unknown as Stage)
  return { camera, invalidate, orbit }
}

it('只在自由视角响应手势，退出时还原相机并阻止后续缩放', () => {
  const { camera, invalidate, orbit } = scene()
  orbit.zoom(2)
  orbit.rotate(1, 2)
  expect(invalidate).not.toHaveBeenCalled()
  orbit.setEnabled(true)
  orbit.rotate(0.5, 0)
  expect(camera.position.distanceTo(STANDARD_VIEW)).toBeGreaterThan(1)
  expect(camera.getWorldDirection(new Vector3()).dot(camera.position.clone().normalize())).toBeCloseTo(-1)
  orbit.zoom(1.2)
  orbit.setEnabled(false)
  orbit.zoom(2)
  expect(camera.position.distanceTo(STANDARD_VIEW)).toBeCloseTo(0)
  expect(invalidate).toHaveBeenCalledTimes(3)
})

it('双指缩放与垂直拖动在上下限处保持相机可用', () => {
  const { camera, orbit } = scene()
  orbit.setEnabled(true)
  for (const [factor, delta, radius, phi] of [[0.01, -10, 10.7, 0.1], [100, 10, 21, Math.PI - 0.1]] as const) {
    orbit.zoom(factor)
    orbit.rotate(0, delta)
    const position = new Spherical().setFromVector3(camera.position)
    expect(position.radius).toBeCloseTo(radius)
    expect(position.phi).toBeCloseTo(phi)
  }
})
