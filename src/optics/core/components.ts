import type { Vec3 } from '../types';
import {
  DEG_TO_RAD,
  add,
  dot,
  intersectRayFinitePlane,
  normalize,
  reflectRay,
  refractRay,
  rotateY,
  scale,
  sub,
  vec3,
} from '../math';
import { computeRefractiveIndex, type OpticalMaterialId } from './materials';

export type OpticalElementType =
  | 'source'
  | 'mirror'
  | 'beamSplitter'
  | 'glassBlock'
  | 'lens'
  | 'aperture'
  | 'detector';

export interface OpticalComponentNode {
  id: string;
  label: string;
  type: OpticalElementType;
  position: Vec3;
  yawDeg: number;
  width: number;
  height: number;
  thickness?: number;
  apertureRadius?: number;
  focalLength?: number;
  materialId?: OpticalMaterialId;
  splitRatio?: number; // reflected power fraction for beam splitter (0..1)
  enabled: boolean;
}

export interface GraphRaySegment {
  id: string;
  parentId: string | null;
  sourceComponentId: string;
  targetComponentId: string | null;
  branch: 'primary' | 'reflected' | 'transmitted' | 'internal';
  start: Vec3;
  end: Vec3;
  wavelengthNm: number;
  intensity: number;
  tir?: boolean;
}

export interface DetectorReading {
  detectorId: string;
  totalIntensity: number;
  hitCount: number;
  lastHit: Vec3;
}

export interface OpticalGraphResult {
  segments: GraphRaySegment[];
  detectors: Record<string, DetectorReading>;
  totalInputPower: number;
  totalDetectedPower: number;
  visitedComponents: string[];
}

interface PendingRay {
  origin: Vec3;
  dir: Vec3;
  wavelengthNm: number;
  intensity: number;
  depth: number;
  parentId: string | null;
  sourceComponentId: string;
  branch: GraphRaySegment['branch'];
  insideBlockId?: string;
}

/**
 * General branching geometric-optics graph tracer.
 * Supports sequential mirrors, 50/50 beam splitters (branching reflection + transmission),
 * rectangular dielectric glass blocks (lateral shift + Snell entry/exit), apertures, and detectors.
 */
export function traceOpticalGraph(
  components: OpticalComponentNode[],
  initialOrigin: Vec3,
  initialDir: Vec3,
  wavelengthNm = 550,
  initialPower = 1.0,
  maxDepth = 10,
  maxSegments = 48
): OpticalGraphResult {
  const active = components.filter((c) => c.enabled);
  const queue: PendingRay[] = [
    {
      origin: initialOrigin,
      dir: normalize(initialDir),
      wavelengthNm,
      intensity: initialPower,
      depth: 0,
      parentId: null,
      sourceComponentId: 'source',
      branch: 'primary',
    },
  ];

  const segments: GraphRaySegment[] = [];
  const detectors: Record<string, DetectorReading> = {};
  const visitedSet = new Set<string>();
  let segSeq = 0;

  while (queue.length > 0 && segments.length < maxSegments) {
    const ray = queue.shift()!;
    if (ray.depth > maxDepth || ray.intensity < 0.01) continue;

    // Find nearest component intersection along ray
    let bestT = Infinity;
    let bestComp: OpticalComponentNode | null = null;
    let bestPoint: Vec3 | null = null;
    let bestNormal: Vec3 | null = null;
    let bestLocalU = 0;
    let bestLocalV = 0;

    for (const comp of active) {
      if (comp.type === 'source') continue;
      const yawRad = comp.yawDeg * DEG_TO_RAD;

      if (comp.type === 'glassBlock') {
        const halfThick = (comp.thickness ?? 0.36) * 0.5;
        const faceN = rotateY(vec3(0, 0, 1), yawRad);
        const frontCenter = add(comp.position, scale(faceN, halfThick));
        const backCenter = add(comp.position, scale(faceN, -halfThick));
        const hitF = intersectRayFinitePlane(
          ray.origin,
          ray.dir,
          frontCenter,
          yawRad,
          comp.width * 0.5,
          comp.height * 0.5,
          1e-3
        );
        const hitB = intersectRayFinitePlane(
          ray.origin,
          ray.dir,
          backCenter,
          yawRad,
          comp.width * 0.5,
          comp.height * 0.5,
          1e-3
        );
        for (const h of [hitF, hitB]) {
          if (h && h.t < bestT) {
            bestT = h.t;
            bestComp = comp;
            bestPoint = h.point;
            bestNormal = h.normal;
            bestLocalU = h.localU;
            bestLocalV = h.localV;
          }
        }
        continue;
      }

      const hit = intersectRayFinitePlane(
        ray.origin,
        ray.dir,
        comp.position,
        yawRad,
        comp.width * 0.5,
        comp.height * 0.5,
        1e-3
      );
      if (hit && hit.t < bestT) {
        bestT = hit.t;
        bestComp = comp;
        bestPoint = hit.point;
        bestNormal = hit.normal;
        bestLocalU = hit.localU;
        bestLocalV = hit.localV;
      }
    }

    const segId = `seg-${segSeq++}`;
    if (!bestComp || !bestPoint || !bestNormal) {
      segments.push({
        id: segId,
        parentId: ray.parentId,
        sourceComponentId: ray.sourceComponentId,
        targetComponentId: null,
        branch: ray.branch,
        start: ray.origin,
        end: add(ray.origin, scale(ray.dir, 6.0)),
        wavelengthNm: ray.wavelengthNm,
        intensity: ray.intensity,
      });
      continue;
    }

    visitedSet.add(bestComp.id);
    segments.push({
      id: segId,
      parentId: ray.parentId,
      sourceComponentId: ray.sourceComponentId,
      targetComponentId: bestComp.id,
      branch: ray.branch,
      start: ray.origin,
      end: bestPoint,
      wavelengthNm: ray.wavelengthNm,
      intensity: ray.intensity,
    });

    if (bestComp.type === 'detector') {
      const prev = detectors[bestComp.id];
      detectors[bestComp.id] = {
        detectorId: bestComp.id,
        totalIntensity: (prev?.totalIntensity ?? 0) + ray.intensity,
        hitCount: (prev?.hitCount ?? 0) + 1,
        lastHit: bestPoint,
      };
      continue;
    }

    if (bestComp.type === 'aperture') {
      const r = bestComp.apertureRadius ?? 0.18;
      if (Math.hypot(bestLocalU, bestLocalV) <= r) {
        queue.push({
          origin: add(bestPoint, scale(ray.dir, 2e-3)),
          dir: ray.dir,
          wavelengthNm: ray.wavelengthNm,
          intensity: ray.intensity,
          depth: ray.depth + 1,
          parentId: segId,
          sourceComponentId: bestComp.id,
          branch: ray.branch,
        });
      }
      continue;
    }

    if (bestComp.type === 'mirror') {
      const refl = reflectRay(ray.dir, bestNormal);
      queue.push({
        origin: add(bestPoint, scale(refl, 2e-3)),
        dir: refl,
        wavelengthNm: ray.wavelengthNm,
        intensity: ray.intensity * 0.96, // realistic silvered mirror loss
        depth: ray.depth + 1,
        parentId: segId,
        sourceComponentId: bestComp.id,
        branch: 'reflected',
      });
      continue;
    }

    if (bestComp.type === 'beamSplitter') {
      const R = Math.min(0.95, Math.max(0.05, bestComp.splitRatio ?? 0.5));
      const T = 1 - R;
      const refl = reflectRay(ray.dir, bestNormal);
      queue.push({
        origin: add(bestPoint, scale(refl, 2e-3)),
        dir: refl,
        wavelengthNm: ray.wavelengthNm,
        intensity: ray.intensity * R,
        depth: ray.depth + 1,
        parentId: segId,
        sourceComponentId: bestComp.id,
        branch: 'reflected',
      });
      queue.push({
        origin: add(bestPoint, scale(ray.dir, 2e-3)),
        dir: ray.dir,
        wavelengthNm: ray.wavelengthNm,
        intensity: ray.intensity * T,
        depth: ray.depth + 1,
        parentId: segId,
        sourceComponentId: bestComp.id,
        branch: 'transmitted',
      });
      continue;
    }

    if (bestComp.type === 'glassBlock') {
      const nGlass = computeRefractiveIndex(
        ray.wavelengthNm,
        bestComp.materialId ?? 'nbk7'
      );
      const entering = ray.insideBlockId !== bestComp.id;
      const out = entering
        ? refractRay(ray.dir, bestNormal, 1.0, nGlass)
        : refractRay(ray.dir, bestNormal, nGlass, 1.0);
      queue.push({
        origin: add(bestPoint, scale(out.dir, 2e-3)),
        dir: out.dir,
        wavelengthNm: ray.wavelengthNm,
        intensity: ray.intensity * 0.96,
        depth: ray.depth + 1,
        parentId: segId,
        sourceComponentId: bestComp.id,
        branch: out.tir ? 'internal' : entering ? 'internal' : 'transmitted',
        insideBlockId: out.tir ? ray.insideBlockId : entering ? bestComp.id : undefined,
        ...(out.tir ? { tir: true } : {}),
      } as PendingRay);
      continue;
    }

    if (bestComp.type === 'lens') {
      // Paraxial thin-lens deflection proportional to radial displacement from optical axis
      const f = bestComp.focalLength ?? 1.2;
      const yawRad = bestComp.yawDeg * DEG_TO_RAD;
      const right = rotateY(vec3(1, 0, 0), yawRad);
      const offsetVec = sub(bestPoint, bestComp.position);
      const h = dot(offsetVec, right);
      const deflected = normalize(
        add(ray.dir, scale(right, -h / Math.max(0.1, Math.abs(f)) * Math.sign(f)))
      );
      queue.push({
        origin: add(bestPoint, scale(deflected, 2e-3)),
        dir: deflected,
        wavelengthNm: ray.wavelengthNm,
        intensity: ray.intensity * 0.98,
        depth: ray.depth + 1,
        parentId: segId,
        sourceComponentId: bestComp.id,
        branch: 'transmitted',
      });
    }
  }

  const totalDetectedPower = Object.values(detectors).reduce(
    (sum, d) => sum + d.totalIntensity,
    0
  );

  return {
    segments,
    detectors,
    totalInputPower: initialPower,
    totalDetectedPower,
    visitedComponents: Array.from(visitedSet),
  };
}
