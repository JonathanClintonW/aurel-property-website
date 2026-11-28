import * as THREE from 'three';
import { requestRender } from './anim';

export type ClickHandler = (point: THREE.Vector3, object: THREE.Object3D) => void;

export const interactables = new Map<THREE.Object3D, ClickHandler>();

export function registerInteractable(obj: THREE.Object3D | null, handler: ClickHandler): () => void {
  if (!obj) return () => {};
  interactables.set(obj, handler);
  return () => {
    interactables.delete(obj);
  };
}

const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);

export function centerClick(camera: THREE.Camera): boolean {
  raycaster.setFromCamera(center, camera);
  raycaster.far = 6;
  const objects = [...interactables.keys()].filter((o) => {
    let v: THREE.Object3D | null = o;
    while (v) {
      if (!v.visible) return false;
      v = v.parent;
    }
    return true;
  });
  const hits = raycaster.intersectObjects(objects, false);
  const hit = hits[0];
  if (!hit) return false;
  interactables.get(hit.object)?.(hit.point, hit.object);
  requestRender();
  return true;
}

export interface LightRequest {
  x: number;
  y: number;
  z: number;
  intensity: number;
  distance: number;
  color: THREE.Color;
  nightScaled: boolean;
}

export const lightPool = {
  requests: [] as LightRequest[],
  version: 0,
};

export function setLightRequests(list: LightRequest[]) {
  lightPool.requests = list;
  lightPool.version++;
  requestRender();
}
