import {
  OPTICAL_GLASS_PRESETS,
  SPECTRAL_BANDS,
  type ApertureStatus,
  type ExperimentId,
  type ExperimentProgress,
  type LabConfig,
  type LabMode,
  type PrismMetrics,
  type RaySegment,
  type ScreenHit,
  type SimulationResult,
  type ThinLensResult,
  type Vec3,
} from './types';
import {
  DEG_TO_RAD,
  RAD_TO_DEG,
  add,
  angleBetweenDeg,
  cauchyRefractiveIndex,
  clamp,
  distance,
  dot,
  intersectRayDisk,
  intersectRayFinitePlane,
  intersectRaySegmentXZ,
  prismMinimumDeviationDeg,
  reflectRay,
  refractRay,
  rotateY,
  scale,
  solveThinLens,
  sub,
  vec3,
} from './math';

export const GALLERY = {
  width: 18,
  depth: 14,
  height: 8,
  tableTopY: 1.05,
  tableWidth: 9.2,
  tableDepth: 5.4,
  opticalY: 1.85,
} as const;

export const SCREEN_DIMS = {
  screenA: { width: 2.3, height: 1.38 },
  screenB: { width: 1.35, height: 1.25 },
  screenC: { width: 1.3, height: 1.25 },
} as const;

export const MIRROR_DIMS = {
  halfWidth: 0.42,
  halfHeight: 0.44,
} as const;

export const EXP_C_APERTURES = [
  {
    id: 'aperture1' as const,
    position: vec3(-0.4, GALLERY.opticalY, 0.05),
    normal: vec3(0, 0, -1),
    radius: 0.24,
  },
  {
    id: 'aperture2' as const,
    position: vec3(1.35, GALLERY.opticalY, -1.35),
    normal: vec3(1, 0, 0),
    radius: 0.24,
  },
];

/**
 * Exact prism vertex positions in world space (Y = prismPos.y).
 * At yaw = 0: apex points toward +Z; base sits at -Z.
 * Left slanted face normal points (-cos30, 0, +sin30), bending a +X beam toward -Z (toward Screen A).
 */
export function getPrismVerticesXZ(
  pos: Vec3,
  radius: number,
  yawDeg: number
): [Vec3, Vec3, Vec3] {
  const yaw = yawDeg * DEG_TO_RAD;
  const r = radius;
  const local: [Vec3, Vec3, Vec3] = [
    vec3(0, 0, r), // Apex toward +Z
    vec3(-r * Math.sqrt(3) * 0.5, 0, -r * 0.5), // Back-left
    vec3(r * Math.sqrt(3) * 0.5, 0, -r * 0.5), // Back-right
  ];
  return [
    add(pos, rotateY(local[0], yaw)),
    add(pos, rotateY(local[1], yaw)),
    add(pos, rotateY(local[2], yaw)),
  ];
}

/**
 * Computes optimal prism yaw angle (in degrees) for symmetric minimum deviation
 * of a beam traveling along +X through an equilateral prism at Y-axis rotation.
 */
export function computeOptimalPrismYawDeg(n: number): number {
  // At yaw = 0, left face normal is (-cos 30°, 0, +sin 30°), giving incidence angle 30° for +X ray.
  // For minimum deviation, incidence angle should equal arcsin(n * sin(30°)).
  // Positive yaw rotates the prism around +Y in Three.js so the ray enters near minimum deviation
  // without total internal reflection.
  const iMinDeg = Math.asin(clamp(n * 0.5, 0, 1)) * RAD_TO_DEG;
  return iMinDeg - 30;
}

/**
 * Builds deterministic initial configurations for each mode and guided experiment.
 */
export function createPresetConfig(
  mode: LabMode,
  experiment: ExperimentId = 'A'
): LabConfig {
  const baseWavelengths = SPECTRAL_BANDS.map((b) => b.wavelengthNm);

  if (mode === 'experiments' && experiment === 'B') {
    return {
      mode,
      activeExperiment: 'B',
      glassId: 'crown',
      sourcePos: vec3(-3.25, GALLERY.opticalY, 0),
      sourceYawDeg: 0,
      sourceAperture: 0.22,
      sourceIntensity: 1.0,
      prismPos: vec3(0, GALLERY.opticalY, -1.95),
      prismYawDeg: 19.3,
      prismApexDeg: 60,
      prismRadius: 0.48,
      lensPos: vec3(-0.6, GALLERY.opticalY, 0),
      lensType: 'converging',
      lensFocalLength: 1.05,
      lensRadius: 0.46,
      mirrorAPos: vec3(-0.4, GALLERY.opticalY, 1.9),
      mirrorAYawDeg: -135,
      mirrorBPos: vec3(2.5, GALLERY.opticalY, 1.9),
      mirrorBYawDeg: -45,
      concaveMirrorPos: vec3(3.15, GALLERY.opticalY, 1.65),
      concaveMirrorYawDeg: -135,
      concaveMirrorRadius: 1.8,
      screenAPos: vec3(2.8, GALLERY.opticalY, -1.95),
      screenAYawDeg: -42,
      // Starts out of focus so user moves lens/screen onto exact focal plane
      screenBPos: vec3(2.65, GALLERY.opticalY, 0),
      screenBYawDeg: -90,
      screenCPos: vec3(3.2, GALLERY.opticalY, -1.35),
      screenCYawDeg: -90,
      enabledWavelengths: baseWavelengths,
    };
  }

  if (mode === 'experiments' && experiment === 'C') {
    return {
      mode,
      activeExperiment: 'C',
      glassId: 'crown',
      sourcePos: vec3(-3.2, GALLERY.opticalY, 1.35),
      sourceYawDeg: 0,
      sourceAperture: 0.14,
      sourceIntensity: 1.05,
      prismPos: vec3(-2.1, GALLERY.opticalY, -1.95),
      prismYawDeg: 19.3,
      prismApexDeg: 60,
      prismRadius: 0.45,
      lensPos: vec3(-1.35, GALLERY.opticalY, 1.35),
      lensType: 'converging',
      lensFocalLength: 1.2,
      lensRadius: 0.44,
      // Mirror A sits in the beam path; tilted 14° off the -135° target normal
      mirrorAPos: vec3(-0.4, GALLERY.opticalY, 1.35),
      mirrorAYawDeg: -121,
      // Mirror B sits at (-0.4, OPTICAL_Y, -1.35); target normal is +45°
      mirrorBPos: vec3(-0.4, GALLERY.opticalY, -1.35),
      mirrorBYawDeg: 27,
      concaveMirrorPos: vec3(2.9, GALLERY.opticalY, 1.75),
      concaveMirrorYawDeg: -135,
      concaveMirrorRadius: 1.8,
      screenAPos: vec3(3.15, GALLERY.opticalY, -2.2),
      screenAYawDeg: -58,
      screenBPos: vec3(3.45, GALLERY.opticalY, 0.2),
      screenBYawDeg: -90,
      // Target screen facing -X (-90° yaw so +Z normal rotates to (-1,0,0))
      screenCPos: vec3(3.15, GALLERY.opticalY, -1.35),
      screenCYawDeg: -90,
      enabledWavelengths: baseWavelengths,
    };
  }

  // Explore, Free Lab, and Experiment A (Split the Light)
  // Dense Flint at +25° produces a dramatic ~11° visible spectrum spread on Screen A with zero TIR.
  // Experiment A starts off-angle at -12° so the user actively aligns the prism to hit Screen A.
  const isExplore = mode === 'explore';
  const isExpA = mode === 'experiments' && experiment === 'A';
  const startPrismYaw = isExplore ? 25 : isExpA ? -12 : 19.3;

  return {
    mode,
    activeExperiment: experiment,
    glassId: isExplore ? 'flint' : 'crown',
    sourcePos: vec3(-3.35, GALLERY.opticalY, 0.35),
    sourceYawDeg: 0,
    sourceAperture: 0.16,
    sourceIntensity: 1.15,
    prismPos: vec3(0, GALLERY.opticalY, 0.35),
    prismYawDeg: startPrismYaw,
    prismApexDeg: 60,
    prismRadius: 0.56,
    lensPos: vec3(-2.0, GALLERY.opticalY, 0.35),
    lensType: 'converging',
    lensFocalLength: 1.1,
    lensRadius: 0.44,
    // Keep mirrors neatly docked on the outer corners in Explore/Exp A so they never block sightlines
    mirrorAPos: vec3(-3.45, GALLERY.opticalY, -1.75),
    mirrorAYawDeg: -45,
    mirrorBPos: vec3(3.45, GALLERY.opticalY, -1.75),
    mirrorBYawDeg: -135,
    concaveMirrorPos: vec3(3.45, GALLERY.opticalY, 1.45),
    concaveMirrorYawDeg: -135,
    concaveMirrorRadius: 1.85,
    // Wide calibrated brass projection screen placed cleanly with generous throw distance
    // so all 7 wavelengths spread vibrantly across the dark porcelain scale!
    screenAPos: isExplore
      ? vec3(1.5, GALLERY.opticalY, -2.25)
      : vec3(2.45, GALLERY.opticalY, -1.95),
    screenAYawDeg: isExplore ? -26 : -40,
    screenBPos: vec3(3.85, GALLERY.opticalY, 0.35),
    screenBYawDeg: -90,
    screenCPos: vec3(3.0, GALLERY.opticalY, -1.95),
    screenCYawDeg: -46,
    enabledWavelengths: baseWavelengths,
  };
}

/**
 * Helper: ray-prism trace for a single wavelength ray entering from outside.
 */
function traceThroughPrism(
  origin: Vec3,
  dir: Vec3,
  wavelengthNm: number,
  color: string,
  intensity: number,
  config: LabConfig,
  nGlass: number
): {
  segments: RaySegment[];
  exitOrigin: Vec3;
  exitDir: Vec3;
  hitEntry: boolean;
  entryIncidenceDeg: number;
  tir: boolean;
} {
  const verts = getPrismVerticesXZ(
    config.prismPos,
    config.prismRadius,
    config.prismYawDeg
  );
  const edges: [Vec3, Vec3][] = [
    [verts[0], verts[1]],
    [verts[1], verts[2]],
    [verts[2], verts[0]],
  ];

  // Find closest entry edge
  let entryHit: { t: number; point: Vec3; normal: Vec3; edgeIdx: number } | null =
    null;
  for (let i = 0; i < edges.length; i++) {
    const h = intersectRaySegmentXZ(origin, dir, edges[i][0], edges[i][1], 1e-3);
    if (h && (!entryHit || h.t < entryHit.t)) {
      entryHit = { ...h, edgeIdx: i };
    }
  }

  if (!entryHit) {
    return {
      segments: [],
      exitOrigin: origin,
      exitDir: dir,
      hitEntry: false,
      entryIncidenceDeg: 0,
      tir: false,
    };
  }

  const segments: RaySegment[] = [];
  // Air -> Glass entry refraction
  const entryRefr = refractRay(dir, entryHit.normal, 1.0, nGlass);
  let curOrigin = add(entryHit.point, scale(entryRefr.dir, 1e-3));
  let curDir = entryRefr.dir;
  let lastEdge = entryHit.edgeIdx;
  let tir = false;

  // Trace up to 4 internal bounces (supports TIR demonstration!)
  for (let bounce = 0; bounce < 4; bounce++) {
    let internalHit: {
      t: number;
      point: Vec3;
      normal: Vec3;
      edgeIdx: number;
    } | null = null;
    for (let i = 0; i < edges.length; i++) {
      if (i === lastEdge && bounce === 0) continue;
      const h = intersectRaySegmentXZ(
        curOrigin,
        curDir,
        edges[i][0],
        edges[i][1],
        1e-3
      );
      if (h && (!internalHit || h.t < internalHit.t)) {
        internalHit = { ...h, edgeIdx: i };
      }
    }

    if (!internalHit) break;

    segments.push({
      start: entryHit.point && bounce === 0 ? entryHit.point : curOrigin,
      end: internalHit.point,
      wavelengthNm,
      color,
      intensity: intensity * 0.9,
      kind: 'internal',
      hitId: 'prism',
      isTir: tir,
    });

    // Glass -> Air exit refraction
    const exitRefr = refractRay(curDir, internalHit.normal, nGlass, 1.0);
    if (!exitRefr.tir) {
      return {
        segments,
        exitOrigin: add(internalHit.point, scale(exitRefr.dir, 1e-3)),
        exitDir: exitRefr.dir,
        hitEntry: true,
        entryIncidenceDeg: entryRefr.incidenceDeg,
        tir,
      };
    }

    // Total Internal Reflection inside the prism!
    tir = true;
    curOrigin = add(internalHit.point, scale(exitRefr.dir, 1e-3));
    curDir = exitRefr.dir;
    lastEdge = internalHit.edgeIdx;
  }

  return {
    segments,
    exitOrigin: curOrigin,
    exitDir: curDir,
    hitEntry: true,
    entryIncidenceDeg: entryRefr.incidenceDeg,
    tir: true,
  };
}

/**
 * Intersect a ray with all active projection screens and return the closest hit.
 */
function findClosestScreenHit(
  origin: Vec3,
  dir: Vec3,
  screens: ('screenA' | 'screenB' | 'screenC')[],
  config: LabConfig
): {
  t: number;
  screenId: 'screenA' | 'screenB' | 'screenC';
  point: Vec3;
  localU: number;
  localV: number;
} | null {
  let closest: {
    t: number;
    screenId: 'screenA' | 'screenB' | 'screenC';
    point: Vec3;
    localU: number;
    localV: number;
  } | null = null;

  for (const id of screens) {
    const pos =
      id === 'screenA'
        ? config.screenAPos
        : id === 'screenB'
        ? config.screenBPos
        : config.screenCPos;
    const yawDeg =
      id === 'screenA'
        ? config.screenAYawDeg
        : id === 'screenB'
        ? config.screenBYawDeg
        : config.screenCYawDeg;
    const dims = SCREEN_DIMS[id];
    const h = intersectRayFinitePlane(
      origin,
      dir,
      pos,
      yawDeg * DEG_TO_RAD,
      dims.width * 0.5,
      dims.height * 0.5,
      1e-3
    );
    if (h && (!closest || h.t < closest.t)) {
      closest = {
        t: h.t,
        screenId: id,
        point: h.point,
        localU: h.localU,
        localV: h.localV,
      };
    }
  }
  return closest;
}

function getWallDistance(origin: Vec3, dir: Vec3, maxDist = 7.5): number {
  const halfW = GALLERY.width * 0.48;
  const halfD = GALLERY.depth * 0.48;
  let tMin = maxDist;

  if (Math.abs(dir.x) > 1e-5) {
    const tx = ((dir.x > 0 ? halfW : -halfW) - origin.x) / dir.x;
    if (tx > 0.05 && tx < tMin) tMin = tx;
  }
  if (Math.abs(dir.z) > 1e-5) {
    const tz = ((dir.z > 0 ? halfD : -halfD) - origin.z) / dir.z;
    if (tz > 0.05 && tz < tMin) tMin = tz;
  }
  return tMin;
}

/**
 * Pure, deterministic 3D geometric-optics ray tracer.
 * Powers real-time Three.js rendering, screen projections, readouts, and unit tests.
 */
export function traceOpticalSystem(config: LabConfig): SimulationResult {
  const glass = OPTICAL_GLASS_PRESETS[config.glassId];
  const segments: RaySegment[] = [];
  const screenHits: ScreenHit[] = [];
  let tirOccurred = false;

  const activeBands = SPECTRAL_BANDS.filter((b) =>
    config.enabledWavelengths.includes(b.wavelengthNm)
  );
  const bandsToTrace =
    activeBands.length > 0 ? activeBands : [];

  const sourceDir = rotateY(vec3(1, 0, 0), config.sourceYawDeg * DEG_TO_RAD);

  // Compute exact analytical prism metrics for the reference wavelengths (680, 580, 410 nm)
  const nRed = cauchyRefractiveIndex(680, glass);
  const nYellow = cauchyRefractiveIndex(580, glass);
  const nViolet = cauchyRefractiveIndex(410, glass);
  const minDeviationDeg = prismMinimumDeviationDeg(config.prismApexDeg, nYellow);

  const probeOrigin = add(config.sourcePos, scale(sourceDir, 0.35));
  const probeRed = traceThroughPrism(
    probeOrigin,
    sourceDir,
    680,
    '#ff3434',
    1,
    config,
    nRed
  );
  const probeViolet = traceThroughPrism(
    probeOrigin,
    sourceDir,
    410,
    '#a24dff',
    1,
    config,
    nViolet
  );
  const probeYellow = traceThroughPrism(
    probeOrigin,
    sourceDir,
    580,
    '#ffd93b',
    1,
    config,
    nYellow
  );

  const redDeviationDeg = probeRed.hitEntry
    ? angleBetweenDeg(sourceDir, probeRed.exitDir)
    : 0;
  const violetDeviationDeg = probeViolet.hitEntry
    ? angleBetweenDeg(sourceDir, probeViolet.exitDir)
    : 0;
  const angularSpreadDeg =
    probeRed.hitEntry && probeViolet.hitEntry
      ? angleBetweenDeg(probeRed.exitDir, probeViolet.exitDir)
      : 0;

  const prismMetrics: PrismMetrics = {
    apexAngleDeg: config.prismApexDeg,
    incidenceDeg: probeYellow.entryIncidenceDeg,
    minDeviationDeg,
    redDeviationDeg,
    violetDeviationDeg,
    angularSpreadDeg,
    redIndex: nRed,
    yellowIndex: nYellow,
    violetIndex: nViolet,
    totalInternalReflection: probeYellow.tir || probeRed.tir || probeViolet.tir,
  };

  // Compute Thin-Lens metrics along the X axis (Experiment B)
  const signedF =
    config.lensType === 'converging'
      ? config.lensFocalLength
      : -config.lensFocalLength;
  const objectX = config.sourcePos.x + 0.32;
  const objectDistance = Math.max(0.25, config.lensPos.x - objectX);
  const lensSol = solveThinLens(objectDistance, signedF);
  const screenDistance = Math.max(0.15, config.screenBPos.x - config.lensPos.x);
  const idealImageX = lensSol.isAtInfinity
    ? 999
    : config.lensPos.x + lensSol.imageDistance;
  const focusError =
    lensSol.isReal && !lensSol.isAtInfinity
      ? Math.abs(config.screenBPos.x - idealImageX)
      : Math.abs(config.screenBPos.x - (config.lensPos.x + config.lensFocalLength));
  // Marginal ray geometric blur radius at screenB plane
  const beamHalfH = Math.max(0.06, config.sourceAperture * 0.9);
  const blurRadius =
    lensSol.isReal && !lensSol.isAtInfinity
      ? (beamHalfH * Math.abs(screenDistance - lensSol.imageDistance)) /
        Math.max(0.15, lensSol.imageDistance)
      : beamHalfH * (1 + screenDistance / Math.max(0.5, config.lensFocalLength));

  const thinLens: ThinLensResult = {
    objectDistance,
    imageDistance: lensSol.imageDistance,
    focalLength: signedF,
    magnification: lensSol.magnification,
    isReal: lensSol.isReal,
    isVirtual: lensSol.isVirtual,
    isAtInfinity: lensSol.isAtInfinity,
    screenDistance,
    idealImageX,
    blurRadius,
    focusError,
  };

  const apertures: ApertureStatus[] = EXP_C_APERTURES.map((a) => ({
    ...a,
    passed: false,
  }));

  // --- Branch 1: Experiment B (Thin-Lens Optical Rail) ---
  if (config.mode === 'experiments' && config.activeExperiment === 'B') {
    const emitOrigin = vec3(objectX, GALLERY.opticalY, config.sourcePos.z);
    const lensPlaneX = config.lensPos.x;
    const screenX = config.screenBPos.x;
    const offsets = [-1, -0.5, 0, 0.5, 1];
    const startSpread = Math.min(config.sourceAperture * 0.35, 0.12);

    // Pick up to 5 representative bands for clean lens fan clarity
    const sampleBands =
      bandsToTrace.length > 0
        ? [bandsToTrace[Math.floor(bandsToTrace.length / 2)]]
        : [];
    const chromaticFactor = (wl: number) => 1 + (580 - wl) * 0.00018;

    for (const band of bandsToTrace.length > 3 ? sampleBands.concat([bandsToTrace[0], bandsToTrace[bandsToTrace.length - 1]]) : bandsToTrace) {
      const fLocal = signedF / chromaticFactor(band.wavelengthNm);
      for (const k of offsets) {
        const startPt = vec3(
          emitOrigin.x,
          GALLERY.opticalY + k * startSpread * 0.18,
          emitOrigin.z + k * startSpread
        );
        // Ray fans outward from object point toward lens plane aperture
        const lensHitY = GALLERY.opticalY + k * beamHalfH * 0.65;
        const lensHitZ = config.lensPos.z + k * beamHalfH;
        const lensHit = vec3(lensPlaneX, lensHitY, lensHitZ);

        segments.push({
          start: startPt,
          end: lensHit,
          wavelengthNm: band.wavelengthNm,
          color: k === 0 ? '#fff9eb' : band.wavelengthNm === 680 ? '#ffbd69' : band.wavelengthNm === 410 ? '#9cc8ff' : '#fff0cb',
          intensity: config.sourceIntensity * (k === 0 ? 0.95 : 0.62),
          kind: k === 0 ? 'white' : 'spectral',
          hitId: 'lens',
        });

        // Thin-lens refraction: deflects slope by -h / f
        const slopeInZ = (lensHitZ - startPt.z) / Math.max(0.1, lensPlaneX - emitOrigin.x);
        const slopeInY = (lensHitY - startPt.y) / Math.max(0.1, lensPlaneX - emitOrigin.x);
        const slopeOutZ = slopeInZ - (lensHitZ - config.lensPos.z) / fLocal;
        const slopeOutY = slopeInY - (lensHitY - GALLERY.opticalY) / fLocal;
        const outDir = {
          x: 1,
          y: slopeOutY,
          z: slopeOutZ,
        };
        const outLen = Math.hypot(outDir.x, outDir.y, outDir.z);
        const dirNorm = { x: outDir.x / outLen, y: outDir.y / outLen, z: outDir.z / outLen };

        const hitScreen = findClosestScreenHit(lensHit, dirNorm, ['screenB'], config);
        const endPt = hitScreen
          ? hitScreen.point
          : add(lensHit, scale(dirNorm, getWallDistance(lensHit, dirNorm, 4.8)));

        segments.push({
          start: lensHit,
          end: endPt,
          wavelengthNm: band.wavelengthNm,
          color: band.color,
          intensity: config.sourceIntensity * (k === 0 ? 0.95 : 0.75),
          kind: 'spectral',
          hitId: hitScreen ? 'screenB' : undefined,
        });

        if (hitScreen) {
          screenHits.push({
            screenId: 'screenB',
            wavelengthNm: band.wavelengthNm,
            color: band.color,
            point: hitScreen.point,
            localU: hitScreen.localU,
            localV: hitScreen.localV,
            intensity: config.sourceIntensity * 0.9,
          });
        }
      }
    }

    // Focus error metrics drive completion honestly
    const focused =
      lensSol.isReal &&
      !lensSol.isAtInfinity &&
      screenX > config.lensPos.x + 0.2 &&
      blurRadius < 0.065 &&
      screenHits.length > 0;

    const score = clamp(1 - Math.max(0, blurRadius - 0.03) / 0.35, 0, 1);

    const experimentB: ExperimentProgress = {
      completed: focused,
      score,
      summary: focused
        ? `Sharp real image formed at dᵢ = ${lensSol.imageDistance.toFixed(2)} m.`
        : lensSol.isVirtual
        ? 'Object lies inside focal point (virtual image). Increase dₒ or switch to converging lens.'
        : `Adjust lens or screen until blur radius falls below 6.5 cm (now ${(blurRadius * 100).toFixed(1)} cm).`,
      checks: [
        { label: 'Converging real image formed', done: lensSol.isReal && !lensSol.isAtInfinity },
        { label: 'Screen aligns with image plane (1/f = 1/dₒ + 1/dᵢ)', done: focusError < 0.16 },
        { label: 'Focused spot radius < 6.5 cm', done: focused },
      ],
    };

    return {
      segments,
      screenHits,
      apertures,
      prismMetrics,
      thinLens,
      experimentA: buildExpAProgress(config, [], prismMetrics),
      experimentB,
      experimentC: buildExpCProgress(apertures, []),
      tirOccurred: false,
      totalRayCount: segments.length,
    };
  }

  // --- Branch 2: Experiment C (Guide the Beam with Two Mirrors & Two Apertures) ---
  if (config.mode === 'experiments' && config.activeExperiment === 'C') {
    const start = add(config.sourcePos, scale(sourceDir, 0.32));
    const maxBounces = 5;
    let curOrigin = start;
    let curDir = sourceDir;
    let hitMirrorA = false;
    let hitMirrorB = false;

    for (let bounce = 0; bounce < maxBounces; bounce++) {
      // Check intersections with Mirror A, Mirror B, Screen C
      const hitA = intersectRayFinitePlane(
        curOrigin,
        curDir,
        config.mirrorAPos,
        config.mirrorAYawDeg * DEG_TO_RAD,
        MIRROR_DIMS.halfWidth,
        MIRROR_DIMS.halfHeight,
        0.05
      );
      const hitB = intersectRayFinitePlane(
        curOrigin,
        curDir,
        config.mirrorBPos,
        config.mirrorBYawDeg * DEG_TO_RAD,
        MIRROR_DIMS.halfWidth,
        MIRROR_DIMS.halfHeight,
        0.05
      );
      const hitC = findClosestScreenHit(curOrigin, curDir, ['screenC'], config);

      type Candidate = { t: number; id: 'mirrorA' | 'mirrorB' | 'screenC'; point: Vec3; normal?: Vec3; localU?: number; localV?: number };
      const candidates: Candidate[] = [];
      if (hitA) candidates.push({ t: hitA.t, id: 'mirrorA', point: hitA.point, normal: hitA.normal });
      if (hitB) candidates.push({ t: hitB.t, id: 'mirrorB', point: hitB.point, normal: hitB.normal });
      if (hitC) candidates.push({ t: hitC.t, id: 'screenC', point: hitC.point, localU: hitC.localU, localV: hitC.localV });
      candidates.sort((a, b) => a.t - b.t);

      const closest = candidates[0];
      const wallT = getWallDistance(curOrigin, curDir, 7.2);
      const segEnd = closest ? closest.point : add(curOrigin, scale(curDir, wallT));
      const segDist = distance(curOrigin, segEnd);

      // Verify aperture crossings along THIS exact segment
      for (const ap of apertures) {
        const hitAp = intersectRayDisk(curOrigin, curDir, ap.position, ap.normal, ap.radius, 0.02);
        if (hitAp && hitAp.t < segDist) {
          ap.passed = true;
        }
      }

      segments.push({
        start: curOrigin,
        end: segEnd,
        wavelengthNm: 580,
        color: '#fff6e0',
        intensity: config.sourceIntensity * Math.pow(0.92, bounce),
        kind: bounce === 0 ? 'white' : 'reflected',
        hitId: closest?.id,
      });

      if (!closest) break;

      if (closest.id === 'screenC') {
        screenHits.push({
          screenId: 'screenC',
          wavelengthNm: 580,
          color: '#ffe5a3',
          point: closest.point,
          localU: closest.localU ?? 0,
          localV: closest.localV ?? 0,
          intensity: config.sourceIntensity,
        });
        break;
      }

      if (closest.id === 'mirrorA') hitMirrorA = true;
      if (closest.id === 'mirrorB') hitMirrorB = true;

      const reflected = reflectRay(curDir, closest.normal!);
      curOrigin = add(closest.point, scale(reflected, 0.02));
      curDir = reflected;
    }

    const expC = buildExpCProgress(apertures, screenHits, hitMirrorA, hitMirrorB);
    return {
      segments,
      screenHits,
      apertures,
      prismMetrics,
      thinLens,
      experimentA: buildExpAProgress(config, [], prismMetrics),
      experimentB: {
        completed: false,
        score: 0,
        summary: 'Switch to Experiment B to align the converging lens and focal plane.',
        checks: [],
      },
      experimentC: expC,
      tirOccurred: false,
      totalRayCount: segments.length,
    };
  }

  // --- Branch 3: Explore, Free Lab & Experiment A (Prism Dispersion + Multi-Element Sandbox) ---
  const emitOrigin = add(config.sourcePos, scale(sourceDir, 0.34));
  const verts = getPrismVerticesXZ(
    config.prismPos,
    config.prismRadius,
    config.prismYawDeg
  );
  const edges: [Vec3, Vec3][] = [
    [verts[0], verts[1]],
    [verts[1], verts[2]],
    [verts[2], verts[0]],
  ];

  // Check if white beam hits prism entry face
  let firstPrismHit: { t: number; point: Vec3; normal: Vec3 } | null = null;
  for (const [p1, p2] of edges) {
    const h = intersectRaySegmentXZ(emitOrigin, sourceDir, p1, p2, 0.05);
    if (h && (!firstPrismHit || h.t < firstPrismHit.t)) {
      firstPrismHit = h;
    }
  }

  const activeScreens: ('screenA' | 'screenB' | 'screenC')[] =
    config.mode === 'experiments' ? ['screenA'] : ['screenA', 'screenB'];

  if (firstPrismHit) {
    // Primary collimated white beam into the prism
    segments.push({
      start: emitOrigin,
      end: firstPrismHit.point,
      wavelengthNm: 580,
      color: '#fff9eb',
      intensity: config.sourceIntensity * 1.15,
      kind: 'white',
      hitId: 'prism',
    });

    // Trace each enabled wavelength through Snell's law + Cauchy dispersion
    for (const band of bandsToTrace) {
      const n = cauchyRefractiveIndex(band.wavelengthNm, glass);
      const traced = traceThroughPrism(
        emitOrigin,
        sourceDir,
        band.wavelengthNm,
        band.color,
        config.sourceIntensity,
        config,
        n
      );
      if (traced.tir) tirOccurred = true;
      segments.push(...traced.segments);

      // Exit ray interacts with Screen A / B or mirrors or concave mirror
      let rayO = traced.exitOrigin;
      let rayD = traced.exitDir;

      for (let step = 0; step < 2; step++) {
        const screenHit = findClosestScreenHit(rayO, rayD, activeScreens, config);
        const wallT = getWallDistance(rayO, rayD, 6.2);

        // Also allow bouncing off the curved concave mirror if aimed right at it in Free Lab
        const concaveNormal = rotateY(vec3(0, 0, 1), config.concaveMirrorYawDeg * DEG_TO_RAD);
        const concaveHit =
          config.mode === 'free'
            ? intersectRayDisk(rayO, rayD, config.concaveMirrorPos, concaveNormal, 0.56, 0.08)
            : null;

        let chosenT = wallT;
        let hitKind: 'wall' | 'screen' | 'concave' = 'wall';
        if (screenHit && screenHit.t < chosenT) {
          chosenT = screenHit.t;
          hitKind = 'screen';
        }
        if (concaveHit && concaveHit.t < chosenT) {
          chosenT = concaveHit.t;
          hitKind = 'concave';
        }

        const endPt = add(rayO, scale(rayD, chosenT));
        segments.push({
          start: rayO,
          end: endPt,
          wavelengthNm: band.wavelengthNm,
          color: band.color,
          intensity: config.sourceIntensity * (step === 0 ? 1.0 : 0.78),
          kind: step === 0 ? 'spectral' : 'reflected',
          hitId: hitKind === 'screen' ? screenHit!.screenId : hitKind === 'concave' ? 'concaveMirror' : undefined,
        });

        if (hitKind === 'screen' && screenHit) {
          screenHits.push({
            screenId: screenHit.screenId,
            wavelengthNm: band.wavelengthNm,
            color: band.color,
            point: screenHit.point,
            localU: screenHit.localU,
            localV: screenHit.localV,
            intensity: config.sourceIntensity,
          });
          break;
        }
        if (hitKind === 'concave' && concaveHit) {
          // Local curved normal converges rays toward concave mirror focal point (R / 2)
          const offset = sub(concaveHit.point, config.concaveMirrorPos);
          const localCurvedNormal = scale(
            add(concaveNormal, scale(offset, -1 / Math.max(0.5, config.concaveMirrorRadius))),
            1
          );
          const refl = reflectRay(rayD, localCurvedNormal);
          rayO = add(concaveHit.point, scale(refl, 0.02));
          rayD = refl;
          continue;
        }
        break;
      }
    }
  } else {
    // Beam misses prism — show it going straight to Screen B / wall so feedback is honest
    const hit = findClosestScreenHit(emitOrigin, sourceDir, activeScreens, config);
    const endPt = hit
      ? hit.point
      : add(emitOrigin, scale(sourceDir, getWallDistance(emitOrigin, sourceDir, 7.2)));
    segments.push({
      start: emitOrigin,
      end: endPt,
      wavelengthNm: 580,
      color: '#fff9eb',
      intensity: config.sourceIntensity,
      kind: 'white',
      hitId: hit?.screenId,
    });
    if (hit) {
      screenHits.push({
        screenId: hit.screenId,
        wavelengthNm: 580,
        color: '#fff9eb',
        point: hit.point,
        localU: hit.localU,
        localV: hit.localV,
        intensity: config.sourceIntensity,
      });
    }
  }

  const expA = buildExpAProgress(config, screenHits, prismMetrics);

  return {
    segments,
    screenHits,
    apertures,
    prismMetrics,
    thinLens,
    experimentA: expA,
    experimentB: {
      completed: false,
      score: clamp(1 - thinLens.blurRadius / 0.35, 0, 1),
      summary: 'Select Experiment B to focus the beam on the movable rail.',
      checks: [],
    },
    experimentC: buildExpCProgress(apertures, []),
    tirOccurred,
    totalRayCount: segments.length,
  };
}

function buildExpAProgress(
  config: LabConfig,
  screenHits: ScreenHit[],
  metrics: PrismMetrics
): ExperimentProgress {
  const hitsA = screenHits.filter((h) => h.screenId === 'screenA');
  const uniqueWls = new Set(hitsA.map((h) => h.wavelengthNm));
  const hitCount = uniqueWls.size;
  const targetCount = Math.min(5, Math.max(1, config.enabledWavelengths.length));
  const separated = metrics.angularSpreadDeg >= 1.2;
  const noTir = !metrics.totalInternalReflection;
  const completed = hitCount >= Math.min(6, targetCount) && separated && noTir;
  const score = clamp(
    (hitCount / 7) * 0.7 + (separated ? 0.2 : 0) + (noTir ? 0.1 : 0),
    0,
    1
  );

  return {
    completed,
    score,
    summary: completed
      ? `Clean ${metrics.angularSpreadDeg.toFixed(1)}° spectrum projected across Screen A (${hitCount} bands).`
      : metrics.totalInternalReflection
      ? 'Total internal reflection trapped the beam inside the prism. Rotate the prism back.'
      : `Rotate the central prism until the dispersed spectrum strikes Screen A (${hitCount}/7 wavelengths).`,
    checks: [
      { label: 'Beam refracts through both faces (no TIR)', done: noTir && metrics.redDeviationDeg > 1 },
      { label: 'Visible angular dispersion ≥ 1.2°', done: separated },
      { label: 'Spectrum illuminates Screen A (≥ 6 bands)', done: hitCount >= 6 },
    ],
  };
}

function buildExpCProgress(
  apertures: ApertureStatus[],
  screenHits: ScreenHit[],
  hitMirrorA = false,
  hitMirrorB = false
): ExperimentProgress {
  const ap1 = apertures.find((a) => a.id === 'aperture1')?.passed ?? false;
  const ap2 = apertures.find((a) => a.id === 'aperture2')?.passed ?? false;
  const hitC = screenHits.find((h) => h.screenId === 'screenC');
  const bullseyeDist = hitC ? Math.hypot(hitC.localU, hitC.localV) : Infinity;
  const onTarget = bullseyeDist <= 0.24;
  const completed = ap1 && ap2 && onTarget;
  const score =
    (ap1 ? 0.35 : hitMirrorA ? 0.12 : 0) +
    (ap2 ? 0.35 : hitMirrorB ? 0.12 : 0) +
    (onTarget ? 0.3 : hitC ? 0.15 : 0);

  return {
    completed,
    score: clamp(score, 0, 1),
    summary: completed
      ? `Target illuminated within ${(bullseyeDist * 100).toFixed(1)} cm of center through both apertures.`
      : !ap1
      ? 'Rotate Mirror A to reflect the white beam through Aperture 1.'
      : !ap2
      ? 'Rotate Mirror B to thread the beam through Aperture 2.'
      : hitC
      ? `Fine-tune Mirror B — beam is ${(bullseyeDist * 100).toFixed(1)} cm from bullseye (goal ≤ 24 cm).`
      : 'Align Mirror B to strike the brass target on Screen C.',
    checks: [
      { label: 'Beam passes Aperture 1', done: ap1 },
      { label: 'Beam passes Aperture 2', done: ap2 },
      { label: 'Target bullseye illuminated (≤ 24 cm)', done: onTarget },
    ],
  };
}
