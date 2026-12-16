import * as THREE from 'three'
import { STANDARD_VIEW, type Stage } from './Stage'

export class FreeOrbit {
  private spherical = new THREE.Spherical().setFromVector3(STANDARD_VIEW)
  private enabled = false

  constructor(private readonly stage: Stage) {}

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (!enabled) {
      this.snapToStandard()
    }
  }

  snapToStandard() {
    this.spherical.setFromVector3(STANDARD_VIEW)
    this.updateCamera()
  }

  rotate(theta: number, phi: number) {
    if (!this.enabled) return
    this.spherical.theta += theta
    this.spherical.phi = THREE.MathUtils.clamp(this.spherical.phi + phi, 0.1, Math.PI - 0.1)
    this.updateCamera()
  }

  zoom(factor: number) {
    if (!this.enabled) return
    this.spherical.radius = THREE.MathUtils.clamp(this.spherical.radius * factor, 10.7, 21)
    this.updateCamera()
  }

  private updateCamera() {
    this.stage.camera.position.setFromSpherical(this.spherical)
    this.stage.camera.lookAt(0, 0, 0)
    this.stage.invalidate()
  }
}
