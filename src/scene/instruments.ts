import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type {
  LabConfig,
  OpticalComponentId,
  ScreenHit,
} from '../optics/types';
import {
  DEG_TO_RAD,
} from '../optics/math';
import {
  EXP_C_APERTURES,
  GALLERY,
  MIRROR_DIMS,
  SCREEN_DIMS,
} from '../optics/tracer';
import { createScreenGlowCanvasTexture } from '../shaders/opticalShaders';

export interface InstrumentRig {
  group: THREE.Group;
  pickables: THREE.Object3D[];
  selectionRings: Record<OpticalComponentId, THREE.Mesh>;
  sync: (config: LabConfig, selectedId: OpticalComponentId, screenHits: ScreenHit[], aperturesPassed: [boolean, boolean]) => void;
  dispose: () => void;
}

function makeHandwheel(
  radius: number,
  mats: MaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const wheel = new THREE.Group();
  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(radius, radius * 0.14, 10, 24)),
    mats.brassBright
  );
  const hub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, radius * 0.34, 12)),
    mats.agedCopper
  );
  hub.rotation.x = Math.PI / 2;
  wheel.add(rim, hub);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.06, radius * 0.06, radius * 1.9, 8)),
      mats.brass
    );
    spoke.rotation.z = (i * Math.PI) / 4;
    wheel.add(spoke);
  }
  return wheel;
}

function makeSelectionRing(
  radius: number,
  mats: MaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(radius * 0.88, radius, 40)),
    mats.selectionRing
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.018;
  mesh.visible = false;
  return mesh;
}

function tagPickable(root: THREE.Object3D, id: OpticalComponentId, pickables: THREE.Object3D[]) {
  root.userData.instrumentId = id;
  root.traverse((child) => {
    child.userData.instrumentId = id;
  });
  pickables.push(root);
}

/**
 * Creates a beveled equilateral triangular prism geometry matching getPrismVerticesXZ() EXACTLY:
 * At yaw = 0: apex at (0, +r) in XZ, base at z = -r/2.
 */
function buildPrismGeometry(radius: number, height: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // Shape coordinates are (x, y) -> after rotateX(-PI/2): (x, 0, -y)!
  // So to place apex at +Z, we put apex at shape y = -radius!
  const xHalf = radius * Math.sqrt(3) * 0.5;
  const baseY = radius * 0.5;
  s.moveTo(0, -radius); // apex -> world +Z
  s.lineTo(-xHalf, baseY); // back-left -> world (-x, -z)
  s.lineTo(xHalf, baseY); // back-right -> world (+x, -z)
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

function buildLensGeometry(radius: number, type: 'converging' | 'diverging'): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 12;
  const maxThick = type === 'converging' ? 0.075 : 0.022;
  const edgeThick = type === 'converging' ? 0.018 : 0.068;

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = t * radius;
    const half =
      type === 'converging'
        ? edgeThick + (maxThick - edgeThick) * Math.sqrt(Math.max(0, 1 - t * t))
        : maxThick + (edgeThick - maxThick) * (t * t);
    pts.push(new THREE.Vector2(Math.max(0.002, r), half));
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const r = t * radius;
    const half =
      type === 'converging'
        ? edgeThick + (maxThick - edgeThick) * Math.sqrt(Math.max(0, 1 - t * t))
        : maxThick + (edgeThick - maxThick) * (t * t);
    pts.push(new THREE.Vector2(Math.max(0.002, r), -half));
  }
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.rotateZ(Math.PI / 2); // Align optical axis along +X
  geo.computeVertexNormals();
  return geo;
}

function buildScreenAssembly(
  id: 'screenA' | 'screenB' | 'screenC',
  chartMat: THREE.MeshStandardMaterial,
  mats: MaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
) {
  const dims = SCREEN_DIMS[id];
  const group = new THREE.Group();
  group.name = `Instrument_${id}`;
  const tableY = GALLERY.tableTopY;
  const lift = GALLERY.opticalY - tableY; // 0.80

  // Grounded stepped pedestal base at local y = 0
  const foot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(dims.width * 0.72, 0.08, 0.56)),
    mats.blackenedSteel
  );
  foot.position.y = 0.04;
  foot.castShadow = true;
  foot.receiveShadow = true;

  // Dual vertical brass support stanchions
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.04, lift - dims.height * 0.5 + 0.12, 12));
  for (const sx of [-dims.width * 0.3, dims.width * 0.3]) {
    const post = new THREE.Mesh(postGeo, mats.brass);
    post.position.set(sx, 0.08 + (lift - dims.height * 0.5 + 0.12) * 0.5, -0.05);
    post.castShadow = true;
    group.add(post);
  }

  // Walnut & brushed brass frame surrounding the projection screen
  const screenHolder = new THREE.Group();
  screenHolder.position.y = lift;

  const backBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(dims.width + 0.18, dims.height + 0.18, 0.09)),
    mats.walnut
  );
  backBox.position.z = -0.055;
  backBox.castShadow = true;
  backBox.receiveShadow = true;

  const brassFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(dims.width + 0.08, dims.height + 0.08, 0.06)),
    mats.brass
  );
  brassFrame.position.z = -0.025;

  const chartFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(dims.width, dims.height)),
    chartMat
  );
  chartFace.position.z = 0.006;

  // Dynamic additive overlay painting REAL ray-screen intersections!
  const glowCanvas = createScreenGlowCanvasTexture();
  const glowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: glowCanvas.texture,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const glowFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(dims.width, dims.height)),
    glowMat
  );
  glowFace.position.z = 0.012;
  glowFace.renderOrder = 6;

  screenHolder.add(backBox, brassFrame, chartFace, glowFace);
  group.add(foot, screenHolder);

  const ring = makeSelectionRing(dims.width * 0.45, mats, trackGeo);
  group.add(ring);

  return { group, ring, glowCanvas, glowMat };
}

export function buildOpticalInstruments(mats: MaterialLibrary): InstrumentRig {
  const group = new THREE.Group();
  group.name = 'OpticalInstruments';
  const pickables: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const tableY = GALLERY.tableTopY;
  const lift = GALLERY.opticalY - tableY; // 0.80m above bench surface

  // =====================================================================
  // 1. MONUMENTAL CENTRAL SPECTRAL ENGINE GIMBAL & PRISM (id: 'prism')
  // =====================================================================
  const prismRoot = new THREE.Group();
  prismRoot.name = 'Instrument_prism';
  prismRoot.position.set(0, tableY, 0.15);

  // Heavy circular stepped goniometer plinth flush on the bench
  const plinthBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.86, 0.96, 0.09, 36)),
    mats.blackenedSteel
  );
  plinthBase.position.y = 0.045;
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = true;
  const plinthBrass = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.88, 0.032, 12, 48)),
    mats.brass
  );
  plinthBrass.rotation.x = Math.PI / 2;
  plinthBrass.position.y = 0.09;

  // Monumental fixed outer brass meridian gimbal ring encircling the optical plane
  const meridianRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.24, 0.058, 16, 64)),
    mats.brass
  );
  meridianRing.position.y = lift + 0.08;
  meridianRing.castShadow = true;

  // Inner concentric degree ring (slightly tilted Art Deco astrolabe accent)
  const decoRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.1, 0.022, 10, 60)),
    mats.brassBright
  );
  decoRing.rotation.x = Math.PI / 2;
  decoRing.position.y = lift + 0.08;

  // Supporting arched vertical struts anchoring meridian ring to ceiling rods and table plinth
  const lowStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.14, 0.24, 16)),
    mats.blackenedSteel
  );
  lowStem.position.y = 0.18;

  // Precision rotating prism carriage & triangular crystal prism
  const prismRotor = new THREE.Group();
  prismRotor.position.y = lift;

  const prismRadius = 0.56;
  const prismHeight = 0.94;
  const prismMesh = new THREE.Mesh(
    trackGeo(buildPrismGeometry(prismRadius, prismHeight)),
    mats.prismGlass
  );
  prismMesh.renderOrder = 4;

  // Crisp subtle edge highlights on bevelled crystal prism facets
  const prismEdges = new THREE.LineSegments(
    trackGeo(new THREE.EdgesGeometry(prismMesh.geometry, 28)),
    trackMat(
      new THREE.LineBasicMaterial({
        color: 0xdff2ff,
        transparent: true,
        opacity: 0.45,
      })
    )
  );
  prismMesh.add(prismEdges);

  // Machined triangular brass top & bottom prism chucks
  const chuckShapeGeo = buildPrismGeometry(prismRadius * 1.04, 0.075);
  trackGeo(chuckShapeGeo);
  const topChuck = new THREE.Mesh(chuckShapeGeo, mats.brass);
  topChuck.position.y = prismHeight * 0.5 + 0.04;
  const botChuck = new THREE.Mesh(chuckShapeGeo, mats.brass);
  botChuck.position.y = -prismHeight * 0.5 - 0.04;

  // Brass spindle shaft grounded into bottom plinth and anchored flush to top gimbal bearing
  const botSpindle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.07, 0.095, 0.34, 18)),
    mats.brassBright
  );
  botSpindle.position.y = -prismHeight * 0.5 - 0.22;
  const topSpindle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.86, 16)),
    mats.brass
  );
  topSpindle.position.y = prismHeight * 0.5 + 0.43;

  const apexBearing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 20)),
    mats.brassBright
  );
  apexBearing.position.y = lift + 1.32;

  // Twin knurled precision handwheels mounted on outer gimbal arms
  const wheelL = makeHandwheel(0.18, mats, trackGeo);
  wheelL.position.set(-1.32, lift + 0.08, 0);
  wheelL.rotation.y = Math.PI / 2;
  const wheelR = makeHandwheel(0.18, mats, trackGeo);
  wheelR.position.set(1.32, lift + 0.08, 0);
  wheelR.rotation.y = Math.PI / 2;

  prismRotor.add(prismMesh, topChuck, botChuck, botSpindle, topSpindle);
  const prismRing = makeSelectionRing(1.06, mats, trackGeo);
  prismRoot.add(plinthBase, plinthBrass, lowStem, meridianRing, decoRing, apexBearing, wheelL, wheelR, prismRotor, prismRing);
  tagPickable(prismRoot, 'prism', pickables);
  group.add(prismRoot);

  // =====================================================================
  // 2. COLLIMATED WHITE-LIGHT SOURCE (id: 'source')
  // =====================================================================
  const sourceRoot = new THREE.Group();
  sourceRoot.name = 'Instrument_source';
  sourceRoot.position.set(-3.25, tableY, 0.15);

  const srcFoot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.09, 20)),
    mats.blackenedSteel
  );
  srcFoot.position.y = 0.045;
  srcFoot.castShadow = true;
  const srcPillar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.1, 0.14, lift - 0.16, 16)),
    mats.brass
  );
  srcPillar.position.y = 0.09 + (lift - 0.16) * 0.5;
  srcPillar.castShadow = true;

  const lampHead = new THREE.Group();
  lampHead.position.y = lift;
  const body = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 24)),
    mats.blackenedSteel
  );
  body.rotation.z = Math.PI / 2;
  body.position.x = -0.14;
  body.castShadow = true;

  // 5 brass cooling fin rings around lamp housing
  for (let i = 0; i < 5; i++) {
    const fin = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.255, 0.018, 8, 28)),
      mats.agedCopper
    );
    fin.rotation.y = Math.PI / 2;
    fin.position.x = -0.34 + i * 0.095;
    lampHead.add(fin);
  }
  const rearCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.23, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    mats.agedCopper
  );
  rearCap.rotation.z = Math.PI / 2;
  rearCap.position.x = -0.45;

  // Collimator snout tube pointing along +X
  const snout = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 0.34, 24)),
    mats.brass
  );
  snout.rotation.z = Math.PI / 2;
  snout.position.x = 0.24;
  snout.castShadow = true;

  const irisCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.165, 0.022, 10, 28)),
    mats.brassBright
  );
  irisCollar.rotation.y = Math.PI / 2;
  irisCollar.position.x = 0.4;

  // Luminous collimated aperture filament disc (scales physically with aperture!)
  const apertureDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.13, 24)),
    mats.filamentGlow
  );
  apertureDisc.rotation.y = Math.PI / 2;
  apertureDisc.position.x = 0.415;

  lampHead.add(body, rearCap, snout, irisCollar, apertureDisc);
  const sourceRing = makeSelectionRing(0.46, mats, trackGeo);
  sourceRoot.add(srcFoot, srcPillar, lampHead, sourceRing);
  tagPickable(sourceRoot, 'source', pickables);
  group.add(sourceRoot);

  // =====================================================================
  // 3. OPTICAL RAIL & MOVABLE LENS ASSEMBLY (id: 'lens')
  // =====================================================================
  const railGroup = new THREE.Group();
  railGroup.name = 'OpticalRail';
  const railSpan = 5.8;
  const railCenterX = 0.7;
  const railBarGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, railSpan, 14));
  railBarGeo.rotateZ(Math.PI / 2);
  const railFront = new THREE.Mesh(railBarGeo, mats.machinedRail);
  railFront.position.set(railCenterX, tableY + 0.08, 0.16);
  const railBack = new THREE.Mesh(railBarGeo, mats.machinedRail);
  railBack.position.set(railCenterX, tableY + 0.08, -0.16);
  const endBlockGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.48));
  const endL = new THREE.Mesh(endBlockGeo, mats.blackenedSteel);
  endL.position.set(railCenterX - railSpan / 2, tableY + 0.07, 0);
  const endR = new THREE.Mesh(endBlockGeo, mats.blackenedSteel);
  endR.position.set(railCenterX + railSpan / 2, tableY + 0.07, 0);
  railGroup.add(railFront, railBack, endL, endR);
  group.add(railGroup);

  const lensRoot = new THREE.Group();
  lensRoot.name = 'Instrument_lens';
  lensRoot.position.set(-1.85, tableY, 0.15);

  const saddle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.46)),
    mats.blackenedSteel
  );
  saddle.position.y = 0.07;
  saddle.castShadow = true;
  const lensPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.056, lift - 0.5, 14)),
    mats.brass
  );
  lensPost.position.y = 0.14 + (lift - 0.5) * 0.5;
  const lensFrame = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.45, 0.036, 14, 42)),
    mats.brassBright
  );
  lensFrame.rotation.y = Math.PI / 2;
  lensFrame.position.y = lift;
  lensFrame.castShadow = true;

  const lensGeoConv = trackGeo(buildLensGeometry(0.43, 'converging'));
  const lensGeoDiv = trackGeo(buildLensGeometry(0.43, 'diverging'));
  const lensGlassMesh = new THREE.Mesh(lensGeoConv, mats.lensGlass);
  lensGlassMesh.position.y = lift;
  lensGlassMesh.renderOrder = 4;

  const lensRing = makeSelectionRing(0.44, mats, trackGeo);
  lensRoot.add(saddle, lensPost, lensFrame, lensGlassMesh, lensRing);
  tagPickable(lensRoot, 'lens', pickables);
  group.add(lensRoot);

  // =====================================================================
  // 4. ARTICULATED PLANE MIRRORS A & B (id: 'mirrorA' | 'mirrorB')
  // =====================================================================
  const buildMirror = (id: 'mirrorA' | 'mirrorB') => {
    const root = new THREE.Group();
    root.name = `Instrument_${id}`;
    root.position.set(0, tableY, 0);

    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 24)),
      mats.blackenedSteel
    );
    base.position.y = 0.04;
    base.castShadow = true;
    const knob = makeHandwheel(0.11, mats, trackGeo);
    knob.position.set(0.32, 0.12, 0);
    knob.rotation.y = Math.PI / 2;

    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.075, lift - 0.5, 16)),
      mats.brass
    );
    stem.position.y = 0.08 + (lift - 0.5) * 0.5;

    const fork = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.96, 0.07, 0.12)),
      mats.brass
    );
    fork.position.y = lift - MIRROR_DIMS.halfHeight - 0.05;

    const backPlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(MIRROR_DIMS.halfWidth * 2 + 0.08, MIRROR_DIMS.halfHeight * 2 + 0.08, 0.06)),
      mats.brass
    );
    backPlate.position.set(0, lift, -0.032);
    backPlate.castShadow = true;

    const mirrorFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(MIRROR_DIMS.halfWidth * 2, MIRROR_DIMS.halfHeight * 2)),
      mats.mirrorSurface
    );
    mirrorFace.position.set(0, lift, 0.004);

    const ring = makeSelectionRing(0.45, mats, trackGeo);
    root.add(base, knob, stem, fork, backPlate, mirrorFace, ring);
    tagPickable(root, id, pickables);
    group.add(root);
    return { root, ring };
  };

  const mirrorA = buildMirror('mirrorA');
  const mirrorB = buildMirror('mirrorB');

  // =====================================================================
  // 5. CURVED CONCAVE MIRROR (id: 'concaveMirror')
  // =====================================================================
  const concaveRoot = new THREE.Group();
  concaveRoot.name = 'Instrument_concaveMirror';
  concaveRoot.position.set(3.05, tableY, 1.65);

  const cmBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.09, 24)),
    mats.blackenedSteel
  );
  cmBase.position.y = 0.045;
  const cmStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.09, lift - 0.42, 16)),
    mats.brass
  );
  cmStem.position.y = 0.09 + (lift - 0.42) * 0.5;

  // Curved spherical dish profile via LatheGeometry
  const dishPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const r = t * 0.48;
    const depth = (r * r) / 2.2;
    dishPts.push(new THREE.Vector2(Math.max(0.002, r), depth));
  }
  const dishGeo = trackGeo(new THREE.LatheGeometry(dishPts, 32));
  dishGeo.rotateX(Math.PI / 2); // Concave side faces +Z
  dishGeo.computeVertexNormals();
  const dishFront = new THREE.Mesh(dishGeo, mats.mirrorSurface);
  dishFront.position.set(0, lift, -0.02);

  const dishRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.49, 0.042, 12, 36)),
    mats.brass
  );
  dishRim.position.set(0, lift, 0.08);
  dishRim.castShadow = true;

  const concaveRing = makeSelectionRing(0.5, mats, trackGeo);
  concaveRoot.add(cmBase, cmStem, dishFront, dishRim, concaveRing);
  tagPickable(concaveRoot, 'concaveMirror', pickables);
  group.add(concaveRoot);

  // =====================================================================
  // 6. THREE CALIBRATED PROJECTION SCREENS (screenA, screenB, screenC)
  // =====================================================================
  const screenAObj = buildScreenAssembly('screenA', mats.screenA, mats, trackGeo, trackMat);
  const screenBObj = buildScreenAssembly('screenB', mats.screenB, mats, trackGeo, trackMat);
  const screenCObj = buildScreenAssembly('screenC', mats.screenC, mats, trackGeo, trackMat);
  texturesToDispose.push(
    screenAObj.glowCanvas.texture,
    screenBObj.glowCanvas.texture,
    screenCObj.glowCanvas.texture
  );
  tagPickable(screenAObj.group, 'screenA', pickables);
  tagPickable(screenBObj.group, 'screenB', pickables);
  tagPickable(screenCObj.group, 'screenC', pickables);
  group.add(screenAObj.group, screenBObj.group, screenCObj.group);

  // =====================================================================
  // 7. EXPERIMENT C PRECISION BRASS APERTURES (visible in Experiment C)
  // =====================================================================
  const apertureGroups: { group: THREE.Group; ringMat: THREE.MeshStandardMaterial }[] = [];
  EXP_C_APERTURES.forEach((ap) => {
    const ag = new THREE.Group();
    ag.position.set(ap.position.x, tableY, ap.position.z);
    // Align ring normal along ap.normal
    const yaw = Math.atan2(ap.normal.x, ap.normal.z);
    ag.rotation.y = yaw;

    const stand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 16)),
      mats.blackenedSteel
    );
    stand.position.y = 0.03;
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.025, 0.032, lift - ap.radius - 0.04, 12)),
      mats.brass
    );
    post.position.y = 0.06 + (lift - ap.radius - 0.04) * 0.5;

    const apMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4ad64,
        metalness: 0.9,
        roughness: 0.25,
        emissive: 0x000000,
        emissiveIntensity: 0,
      })
    );
    const iris = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(ap.radius + 0.03, 0.032, 12, 32)),
      apMat
    );
    iris.position.y = lift;
    ag.add(stand, post, iris);
    ag.visible = false;
    group.add(ag);
    apertureGroups.push({ group: ag, ringMat: apMat });
  });

  // Helper to paint live light projections from REAL simulation screenHits
  const paintScreenGlow = (
    target: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; texture: THREE.CanvasTexture },
    screenId: 'screenA' | 'screenB' | 'screenC',
    hits: ScreenHit[]
  ) => {
    const { canvas, ctx, texture } = target;
    const dims = SCREEN_DIMS[screenId];
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const relevant = hits.filter((h) => h.screenId === screenId);
    for (const h of relevant) {
      const px = (0.5 + h.localU / dims.width) * canvas.width;
      const py = (0.5 - h.localV / dims.height) * canvas.height;
      const radius = screenId === 'screenA' ? 56 : screenId === 'screenB' ? 38 : 66;

      // Soft vertical spectral band bar on Screen A, crisp circular glow spot on B & C
      if (screenId === 'screenA') {
        const grad = ctx.createRadialGradient(px, py, 2, px, py, radius);
        grad.addColorStop(0, h.color);
        grad.addColorStop(0.32, h.color + 'cc');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(px - radius, py - radius * 2.2, radius * 2, radius * 4.4);
      } else {
        const grad = ctx.createRadialGradient(px, py, 2, px, py, radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.25, h.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    texture.needsUpdate = true;
  };

  const selectionRings: Record<OpticalComponentId, THREE.Mesh> = {
    source: sourceRing,
    prism: prismRing,
    lens: lensRing,
    mirrorA: mirrorA.ring,
    mirrorB: mirrorB.ring,
    concaveMirror: concaveRing,
    screenA: screenAObj.ring,
    screenB: screenBObj.ring,
    screenC: screenCObj.ring,
  };

  const sync = (
    config: LabConfig,
    selectedId: OpticalComponentId,
    screenHits: ScreenHit[],
    aperturesPassed: [boolean, boolean]
  ) => {
    const isExpB = config.mode === 'experiments' && config.activeExperiment === 'B';
    const isExpC = config.mode === 'experiments' && config.activeExperiment === 'C';

    // Source position, yaw & physical iris aperture scaling
    sourceRoot.position.set(config.sourcePos.x, tableY, config.sourcePos.z);
    sourceRoot.rotation.y = config.sourceYawDeg * DEG_TO_RAD;
    const apScale = THREE.MathUtils.clamp(config.sourceAperture / 0.16, 0.35, 1.35);
    apertureDisc.scale.set(apScale, apScale, 1);

    // Prism position & rotation (matches getPrismVerticesXZ exactly!)
    prismRoot.position.set(config.prismPos.x, tableY, config.prismPos.z);
    prismRotor.rotation.y = config.prismYawDeg * DEG_TO_RAD;
    prismRoot.visible = !isExpB && !isExpC;

    // Optical rail & movable lens
    railGroup.visible = isExpB;
    railGroup.position.z = 0;
    lensRoot.visible = isExpB || config.mode === 'free';
    lensRoot.position.set(config.lensPos.x, tableY, isExpB ? 0 : config.lensPos.z);
    const targetLensGeo = config.lensType === 'converging' ? lensGeoConv : lensGeoDiv;
    if (lensGlassMesh.geometry !== targetLensGeo) {
      lensGlassMesh.geometry = targetLensGeo;
    }

    // Mirrors A & B (hidden in Exp B so optical rail lens has zero sightline occlusion)
    mirrorA.root.position.set(config.mirrorAPos.x, tableY, config.mirrorAPos.z);
    mirrorA.root.rotation.y = config.mirrorAYawDeg * DEG_TO_RAD;
    mirrorA.root.visible = !isExpB;
    mirrorB.root.position.set(config.mirrorBPos.x, tableY, config.mirrorBPos.z);
    mirrorB.root.rotation.y = config.mirrorBYawDeg * DEG_TO_RAD;
    mirrorB.root.visible = !isExpB;

    // Concave mirror
    concaveRoot.position.set(config.concaveMirrorPos.x, tableY, config.concaveMirrorPos.z);
    concaveRoot.rotation.y = config.concaveMirrorYawDeg * DEG_TO_RAD;
    concaveRoot.visible = !isExpB && !isExpC;

    // Projection screens
    screenAObj.group.position.set(config.screenAPos.x, tableY, config.screenAPos.z);
    screenAObj.group.rotation.y = config.screenAYawDeg * DEG_TO_RAD;
    screenAObj.group.visible = !isExpB && !isExpC;

    screenBObj.group.position.set(config.screenBPos.x, tableY, config.screenBPos.z);
    screenBObj.group.rotation.y = config.screenBYawDeg * DEG_TO_RAD;
    screenBObj.group.visible = isExpB || config.mode === 'explore' || config.mode === 'free';

    screenCObj.group.position.set(config.screenCPos.x, tableY, config.screenCPos.z);
    screenCObj.group.rotation.y = config.screenCYawDeg * DEG_TO_RAD;
    screenCObj.group.visible = isExpC;

    // Experiment C aperture stands glow warmly when threaded!
    apertureGroups.forEach((apObj, idx) => {
      apObj.group.visible = isExpC;
      const passed = aperturesPassed[idx];
      apObj.ringMat.emissive.setHex(passed ? 0x3ef08a : 0x000000);
      apObj.ringMat.emissiveIntensity = passed ? 1.15 : 0;
    });

    // Selection highlights
    (Object.keys(selectionRings) as OpticalComponentId[]).forEach((k) => {
      selectionRings[k].visible = k === selectedId;
    });

    // Update live additive projection canvases on each screen
    paintScreenGlow(screenAObj.glowCanvas, 'screenA', screenHits);
    paintScreenGlow(screenBObj.glowCanvas, 'screenB', screenHits);
    paintScreenGlow(screenCObj.glowCanvas, 'screenC', screenHits);
  };

  return {
    group,
    pickables,
    selectionRings,
    sync,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
