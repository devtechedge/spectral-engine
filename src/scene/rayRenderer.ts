import * as THREE from 'three';
import type { RaySegment } from '../optics/types';

export interface RayRendererHandle {
  group: THREE.Group;
  update: (segments: RaySegment[], visible: boolean) => void;
  dispose: () => void;
}

const MAX_BEAMS = 64;
const _up = new THREE.Vector3(0, 1, 0);
const _start = new THREE.Vector3();
const _end = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _color = new THREE.Color();

/**
 * Pooled volumetric beam renderer using additive core + outer glow cylinders.
 * Zero geometry allocations or React renders on updates.
 */
export function createRayRenderer(): RayRendererHandle {
  const group = new THREE.Group();
  group.name = 'OpticalRays';

  const coreGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  const haloGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  const hitDotGeo = new THREE.SphereGeometry(1, 10, 10);

  const pool: {
    core: THREE.Mesh;
    halo: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    haloMat: THREE.MeshBasicMaterial;
    dot: THREE.Mesh;
    dotMat: THREE.MeshBasicMaterial;
  }[] = [];

  for (let i = 0; i < MAX_BEAMS; i++) {
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const core = new THREE.Mesh(coreGeo, coreMat);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    const dot = new THREE.Mesh(hitDotGeo, dotMat);
    core.visible = false;
    halo.visible = false;
    dot.visible = false;
    core.renderOrder = 8;
    halo.renderOrder = 7;
    dot.renderOrder = 9;
    group.add(halo, core, dot);
    pool.push({ core, halo, coreMat, haloMat, dot, dotMat });
  }

  const update = (segments: RaySegment[], visible: boolean) => {
    group.visible = visible;
    if (!visible) return;

    const count = Math.min(MAX_BEAMS, segments.length);
    for (let i = 0; i < MAX_BEAMS; i++) {
      const slot = pool[i];
      if (i >= count) {
        slot.core.visible = false;
        slot.halo.visible = false;
        slot.dot.visible = false;
        continue;
      }

      const seg = segments[i];
      _start.set(seg.start.x, seg.start.y, seg.start.z);
      _end.set(seg.end.x, seg.end.y, seg.end.z);
      _dir.subVectors(_end, _start);
      const len = _dir.length();
      if (len < 0.005) {
        slot.core.visible = false;
        slot.halo.visible = false;
        slot.dot.visible = false;
        continue;
      }

      _dir.divideScalar(len);
      _mid.addVectors(_start, _end).multiplyScalar(0.5);
      _quat.setFromUnitVectors(_up, _dir);

      const isWhite = seg.kind === 'white' || seg.kind === 'reflected';
      const coreR = isWhite ? 0.022 : seg.kind === 'internal' ? 0.009 : 0.012;
      const haloR = isWhite ? 0.068 : seg.kind === 'internal' ? 0.024 : 0.032;

      _color.set(seg.color);
      slot.coreMat.color.copy(_color);
      slot.haloMat.color.copy(_color);
      slot.dotMat.color.copy(_color);

      const inten = Math.min(1.0, Math.max(0.28, seg.intensity * 0.92));
      slot.coreMat.opacity = Math.min(1, inten);
      slot.haloMat.opacity = (isWhite ? 0.30 : 0.22) * inten;

      slot.core.position.copy(_mid);
      slot.core.quaternion.copy(_quat);
      slot.core.scale.set(coreR, len, coreR);
      slot.core.visible = true;

      slot.halo.position.copy(_mid);
      slot.halo.quaternion.copy(_quat);
      slot.halo.scale.set(haloR, len, haloR);
      slot.halo.visible = true;

      if (seg.hitId) {
        slot.dot.position.copy(_end);
        const dotR = isWhite ? 0.052 : 0.032;
        slot.dot.scale.set(dotR, dotR, dotR);
        slot.dotMat.opacity = 0.85 * inten;
        slot.dot.visible = true;
      } else {
        slot.dot.visible = false;
      }
    }
  };

  return {
    group,
    update,
    dispose: () => {
      coreGeo.dispose();
      haloGeo.dispose();
      hitDotGeo.dispose();
      pool.forEach((p) => {
        p.coreMat.dispose();
        p.haloMat.dispose();
        p.dotMat.dispose();
      });
    },
  };
}
