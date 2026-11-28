import type CameraControlsImpl from 'camera-controls';
import * as THREE from 'three';

export interface Spherical {
  tx: number;
  ty: number;
  tz: number;
  r: number;
  az: number;
  pol: number;
}

const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();

export const rig = {
  controls: null as CameraControlsImpl | null,
  camera: null as THREE.PerspectiveCamera | null,
  target: new THREE.Vector3(0, 34, 4),
  lastInteraction: 0,
  interacting: false,
  fpActive: false,
  introDone: false,

  getSpherical(): Spherical {
    const cam = this.camera;
    const t = this.target;
    if (this.controls) {
      this.controls.getTarget(tmp);
      t.copy(tmp);
      return { tx: t.x, ty: t.y, tz: t.z, r: this.controls.distance, az: this.controls.azimuthAngle, pol: this.controls.polarAngle };
    }
    if (!cam) return { tx: t.x, ty: t.y, tz: t.z, r: 150, az: 0.6, pol: 1.2 };
    tmp.copy(cam.position).sub(t);
    const s = new THREE.Spherical().setFromVector3(tmp);
    return { tx: t.x, ty: t.y, tz: t.z, r: s.radius, az: s.theta, pol: s.phi };
  },

  setSpherical(s: Spherical) {
    const sinP = Math.sin(s.pol);
    const px = s.tx + s.r * sinP * Math.sin(s.az);
    const py = s.ty + s.r * Math.cos(s.pol);
    const pz = s.tz + s.r * sinP * Math.cos(s.az);
    this.setLookAt(px, py, pz, s.tx, s.ty, s.tz);
  },

  setLookAt(px: number, py: number, pz: number, tx: number, ty: number, tz: number) {
    this.target.set(tx, ty, tz);
    if (this.controls) void this.controls.setLookAt(px, py, pz, tx, ty, tz, false);
    if (this.camera) {
      this.camera.position.set(px, py, pz);
      this.camera.lookAt(tmp2.set(tx, ty, tz));
    }
  },

  setFov(fov: number) {
    if (!this.camera || Math.abs(this.camera.fov - fov) < 0.01) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  },

  setNear(near: number, far: number) {
    if (!this.camera) return;
    if (this.camera.near === near && this.camera.far === far) return;
    this.camera.near = near;
    this.camera.far = far;
    this.camera.updateProjectionMatrix();
  },
};

export function shortestAngle(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d;
}
