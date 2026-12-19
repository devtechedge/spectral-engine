import type { OpticalGlassPreset, Vec3 } from './types';

export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;
export const EPS = 1e-6;

export function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function lengthSq(v: Vec3): number {
  return v.x * v.x + v.y * v.y + v.z * v.z;
}

export function length(v: Vec3): number {
  return Math.sqrt(lengthSq(v));
}

export function normalize(v: Vec3): Vec3 {
  const len = length(v);
  if (len < EPS) return { x: 0, y: 0, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function distance(a: Vec3, b: Vec3): number {
  return length(sub(a, b));
}

/**
 * Rotates a vector around the +Y axis using Three.js right-handed convention:
 * x' = x * cos(a) + z * sin(a)
 * z' = -x * sin(a) + z * cos(a)
 */
export function rotateY(v: Vec3, angleRad: number): Vec3 {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  return {
    x: v.x * c + v.z * s,
    y: v.y,
    z: -v.x * s + v.z * c,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Cauchy dispersion approximation:
 * n(lambda) = A + B / (lambda_um)^2
 * lambdaNm is wavelength in nanometers (e.g. 580 nm -> 0.580 um).
 */
export function cauchyRefractiveIndex(
  wavelengthNm: number,
  glass: OpticalGlassPreset
): number {
  const lambdaUm = wavelengthNm / 1000;
  return glass.A + glass.B / (lambdaUm * lambdaUm);
}

/**
 * Vector law of reflection:
 * R = I - 2 (I · N) N
 */
export function reflectRay(incident: Vec3, normal: Vec3): Vec3 {
  const I = normalize(incident);
  let N = normalize(normal);
  if (dot(I, N) > 0) {
    N = scale(N, -1);
  }
  const d = dot(I, N);
  return normalize(sub(I, scale(N, 2 * d)));
}

export interface RefractionOutcome {
  dir: Vec3;
  tir: boolean;
  incidenceDeg: number;
  refractionDeg: number;
  criticalAngleDeg: number | null;
}

/**
 * Exact 3D vector Snell's law refraction with total internal reflection handling.
 * Automatically orients normal to oppose the incident direction.
 */
export function refractRay(
  incident: Vec3,
  normal: Vec3,
  n1: number,
  n2: number
): RefractionOutcome {
  const I = normalize(incident);
  let N = normalize(normal);
  let cosI = -dot(N, I);

  if (cosI < 0) {
    N = scale(N, -1);
    cosI = -cosI;
  }
  cosI = clamp(cosI, 0, 1);

  const eta = n1 / n2;
  const sinT2 = eta * eta * (1 - cosI * cosI);
  const criticalAngleDeg =
    n1 > n2 ? Math.asin(clamp(n2 / n1, 0, 1)) * RAD_TO_DEG : null;
  const incidenceDeg = Math.acos(cosI) * RAD_TO_DEG;

  if (sinT2 > 1 - EPS) {
    return {
      dir: reflectRay(I, N),
      tir: true,
      incidenceDeg,
      refractionDeg: 90,
      criticalAngleDeg,
    };
  }

  const cosT = Math.sqrt(Math.max(0, 1 - sinT2));
  const dir = normalize(add(scale(I, eta), scale(N, eta * cosI - cosT)));
  return {
    dir,
    tir: false,
    incidenceDeg,
    refractionDeg: Math.acos(clamp(cosT, 0, 1)) * RAD_TO_DEG,
    criticalAngleDeg,
  };
}

/**
 * Thin-lens equation: 1/f = 1/d_o + 1/d_i
 * Sign convention: objectDistance > 0 in front of lens; focalLength > 0 converging, < 0 diverging.
 */
export function solveThinLens(
  objectDistance: number,
  focalLength: number
): {
  imageDistance: number;
  magnification: number;
  isReal: boolean;
  isVirtual: boolean;
  isAtInfinity: boolean;
} {
  const invObj = Math.abs(objectDistance) > EPS ? 1 / objectDistance : 1e6;
  const invF = Math.abs(focalLength) > EPS ? 1 / focalLength : 0;
  const invImg = invF - invObj;

  if (Math.abs(invImg) < 1e-4) {
    return {
      imageDistance: Infinity,
      magnification: Infinity,
      isReal: false,
      isVirtual: false,
      isAtInfinity: true,
    };
  }

  const imageDistance = 1 / invImg;
  const magnification = -imageDistance / Math.max(Math.abs(objectDistance), EPS);
  return {
    imageDistance,
    magnification,
    isReal: imageDistance > 0,
    isVirtual: imageDistance < 0,
    isAtInfinity: false,
  };
}

/**
 * Exact minimum deviation angle for a symmetric prism of apex angle A (degrees) and index n:
 * delta_min = 2 * arcsin(n * sin(A / 2)) - A
 */
export function prismMinimumDeviationDeg(apexAngleDeg: number, n: number): number {
  const halfA = (apexAngleDeg * 0.5) * DEG_TO_RAD;
  const sinVal = n * Math.sin(halfA);
  if (sinVal >= 1) return 180 - apexAngleDeg;
  return (2 * Math.asin(sinVal) * RAD_TO_DEG) - apexAngleDeg;
}

/**
 * Signed angle (in degrees, 0..180) between two vectors.
 */
export function angleBetweenDeg(a: Vec3, b: Vec3): number {
  const na = normalize(a);
  const nb = normalize(b);
  return Math.acos(clamp(dot(na, nb), -1, 1)) * RAD_TO_DEG;
}

/**
 * Intersect ray (origin + t * dir) with a finite horizontal prism side edge in XZ plane.
 * Returns parameter t > minT and outward 2D-in-3D normal.
 */
export function intersectRaySegmentXZ(
  origin: Vec3,
  dir: Vec3,
  p1: Vec3,
  p2: Vec3,
  minT = 1e-4
): { t: number; point: Vec3; normal: Vec3 } | null {
  const sx = p2.x - p1.x;
  const sz = p2.z - p1.z;
  const denom = dir.x * sz - dir.z * sx;
  if (Math.abs(denom) < EPS) return null;

  const qx = p1.x - origin.x;
  const qz = p1.z - origin.z;

  const t = (qx * sz - qz * sx) / denom;
  const u = (qx * dir.z - qz * dir.x) / denom;

  if (t > minT && u >= -1e-4 && u <= 1 + 1e-4) {
    const point = add(origin, scale(dir, t));
    // Perpendicular normal in XZ plane
    const normal = normalize({ x: -sz, y: 0, z: sx });
    return { t, point, normal };
  }
  return null;
}

/**
 * Intersect ray with a finite vertical rectangular plane (mirror / screen / aperture / lens plane).
 * Local face normal points along +Z before yaw rotation; local width runs along X; local height runs along Y.
 */
export function intersectRayFinitePlane(
  origin: Vec3,
  dir: Vec3,
  center: Vec3,
  yawRad: number,
  halfWidth: number,
  halfHeight: number,
  minT = 1e-4
): { t: number; point: Vec3; normal: Vec3; localU: number; localV: number } | null {
  const normal = rotateY({ x: 0, y: 0, z: 1 }, yawRad);
  const right = rotateY({ x: 1, y: 0, z: 0 }, yawRad);
  const denom = dot(dir, normal);
  if (Math.abs(denom) < EPS) return null;

  const diff = sub(center, origin);
  const t = dot(diff, normal) / denom;
  if (t <= minT) return null;

  const point = add(origin, scale(dir, t));
  const rel = sub(point, center);
  const localU = dot(rel, right);
  const localV = rel.y;

  if (Math.abs(localU) <= halfWidth && Math.abs(localV) <= halfHeight) {
    return { t, point, normal, localU, localV };
  }
  return null;
}

/**
 * Intersect ray with a circular planar element (lens aperture / iris / target screen).
 */
export function intersectRayDisk(
  origin: Vec3,
  dir: Vec3,
  center: Vec3,
  normal: Vec3,
  radius: number,
  minT = 1e-4
): { t: number; point: Vec3; radialDist: number } | null {
  const n = normalize(normal);
  const denom = dot(dir, n);
  if (Math.abs(denom) < EPS) return null;
  const t = dot(sub(center, origin), n) / denom;
  if (t <= minT) return null;

  const point = add(origin, scale(dir, t));
  const radialDist = distance(point, center);
  if (radialDist <= radius) {
    return { t, point, radialDist };
  }
  return null;
}
