import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';
import type {
  PolarizationLabParams,
  PolarizationLabResult,
} from '../../optics/polarization/jones';

export interface PolarizationStationHandle {
  group: THREE.Group;
  sync: (
    params: PolarizationLabParams,
    result: PolarizationLabResult,
    elapsed: number
  ) => void;
  dispose: () => void;
}

const TABLE_Y = 1.05;
const OPT_Y = 1.85;

/**
 * Department C — Polarization Laboratory
 * Optical bench with source, rotatable Polarizer wheel, swappable Wave Plate / Calcite crystal,
 * rotatable Analyzer wheel, 3D animated E-field polarization vectors (linear -> circular -> elliptical),
 * calcite o/e split beam, and a live Stokes polarization-ellipse display screen.
 */
export function buildPolarizationStation(mats: MaterialLibrary): PolarizationStationHandle {
  const group = new THREE.Group();
  group.name = 'department-polarization';
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Bench rail
  const rail = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 0.08, 0.44)), mats.machinedRail);
  rail.position.set(0, TABLE_Y + 0.04, 0);
  group.add(rail);

  const buildWheelMount = (x: number, ringColor: number) => {
    const holder = new THREE.Group();
    holder.position.set(x, TABLE_Y, 0);
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.12, 0.56)), mats.brass);
    base.position.y = 0.06;
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.07, 0.42, 14)), mats.blackenedSteel);
    stem.position.y = 0.32;
    const ringPivot = new THREE.Group();
    ringPivot.position.y = OPT_Y - TABLE_Y;
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.46, 0.045, 16, 40)), mats.brass);
    rim.rotation.y = Math.PI / 2;
    const discMat = track(
      new THREE.MeshPhysicalMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.34,
        roughness: 0.1,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    );
    const disc = new THREE.Mesh(track(new THREE.CircleGeometry(0.42, 32)), discMat);
    disc.rotation.y = Math.PI / 2;
    // Transmission axis indicator bar
    const axisBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.86, 0.025)), mats.brassBright);
    ringPivot.add(rim, disc, axisBar);
    holder.add(base, stem, ringPivot);
    group.add(holder);
    return { holder, ringPivot, discMat };
  };

  // Source at X = -2.65
  const srcGroup = new THREE.Group();
  srcGroup.position.set(-2.65, TABLE_Y, 0);
  const srcBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.32, 0.14, 24)), mats.brass);
  srcBase.position.y = 0.07;
  const srcCol = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.09, 0.62, 16)), mats.blackenedSteel);
  srcCol.position.y = 0.44;
  const srcLamp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.56, 24)), mats.brass);
  srcLamp.rotation.z = Math.PI / 2;
  srcLamp.position.y = OPT_Y - TABLE_Y;
  const glow = new THREE.Mesh(track(new THREE.CircleGeometry(0.12, 20)), mats.filamentGlow);
  glow.rotation.y = Math.PI / 2;
  glow.position.set(0.29, OPT_Y - TABLE_Y, 0);
  srcGroup.add(srcBase, srcCol, srcLamp, glow);
  group.add(srcGroup);

  // Polarizer (-1.55), Wave Plate (-0.25), Analyzer (+1.05)
  const polarizer = buildWheelMount(-1.55, 0x99ccff);
  const wavePlate = buildWheelMount(-0.25, 0xc88cff);
  const analyzer = buildWheelMount(1.05, 0xa8d5ba);

  // Calcite rhombohedron visual substitute when calcite mode is active
  const calciteMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 0.52, 0.52)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4eee0,
        transparent: true,
        opacity: 0.48,
        roughness: 0.08,
        metalness: 0.04,
      })
    )
  );
  calciteMesh.rotation.set(0.25, 0.15, 0.2);
  wavePlate.ringPivot.add(calciteMesh);

  // Core axial beam
  const beamCoreMat = track(
    new THREE.MeshBasicMaterial({ color: 0xe6d6ff, transparent: true, opacity: 0.65 })
  );
  const beam1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 4.9, 12)), beamCoreMat);
  beam1.rotation.z = Math.PI / 2;
  beam1.position.set(-0.2, OPT_Y, 0);
  group.add(beam1);

  // Calcite extraordinary split ray visual
  const eRayMat = track(
    new THREE.MeshBasicMaterial({ color: 0xffc67d, transparent: true, opacity: 0.78 })
  );
  const eRay = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.016, 1.35, 10)), eRayMat);
  eRay.rotation.z = Math.PI / 2;
  eRay.rotation.y = -0.14;
  eRay.position.set(0.4, OPT_Y - 0.06, 0.1);
  group.add(eRay);

  // 3D animated E-field polarization vector bars between Wave Plate & Analyzer
  const vecCount = 24;
  const vecMat = track(new THREE.MeshBasicMaterial({ color: 0xc88cff }));
  const vecGeo = track(new THREE.CylinderGeometry(0.011, 0.011, 1, 6));
  const vecMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < vecCount; i++) {
    const m = new THREE.Mesh(vecGeo, vecMat);
    vecMeshes.push(m);
    group.add(m);
  }

  // Analyzer->Screen post-analyzer vector bar group
  const outVecMat = track(new THREE.MeshBasicMaterial({ color: 0x7af0a6 }));
  const outVecs: THREE.Mesh[] = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(vecGeo, outVecMat);
    outVecs.push(m);
    group.add(m);
  }

  // Live Stokes & Polarization Ellipse Screen at X = +2.35
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 384;
  const ctx = screenCanvas.getContext('2d')!;
  const screenTex = track(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = track(
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.55,
    })
  );

  const screenGroup = new THREE.Group();
  screenGroup.position.set(2.35, TABLE_Y, 0);
  const sPed = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.14, 1.15)), mats.brass);
  sPed.position.y = 0.09;
  const sPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.09, 0.28, 16)), mats.blackenedSteel);
  sPost.position.y = 0.26;
  const sBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 1.44, 1.92)), mats.walnut);
  sBack.position.y = OPT_Y - TABLE_Y + 0.16;
  const sFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.8, 1.32)), screenMat);
  sFace.rotation.y = -Math.PI / 2;
  sFace.position.set(-0.07, OPT_Y - TABLE_Y + 0.16, 0);
  screenGroup.add(sPed, sPost, sBack, sFace);
  group.add(screenGroup);

  let lastSig = '';
  const redrawScreen = (params: PolarizationLabParams, result: PolarizationLabResult) => {
    const sig = [
      params.polarizerAngleDeg,
      params.wavePlate,
      params.wavePlateAngleDeg,
      params.analyzerAngleDeg,
      params.incidenceDeg.toFixed(1),
    ].join('|');
    if (sig === lastSig) return;
    lastSig = sig;

    const w = screenCanvas.width;
    const h = screenCanvas.height;
    ctx.fillStyle = '#08101c';
    ctx.fillRect(0, 0, w, h);

    // Draw polarization ellipse on left half
    const cx = 148;
    const cy = 198;
    const r = 104;
    ctx.strokeStyle = 'rgba(212,173,100,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r - 12, cy);
    ctx.lineTo(cx + r + 12, cy);
    ctx.moveTo(cx, cy - r - 12);
    ctx.lineTo(cx, cy + r + 12);
    ctx.stroke();

    // Sample Jones vector orbit
    const jx = result.jonesAfterWavePlate[0];
    const jy = result.jonesAfterWavePlate[1];
    ctx.strokeStyle = '#c88cff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const ph = (i / 72) * Math.PI * 2;
      const ex = jx.re * Math.cos(ph) - jx.im * Math.sin(ph);
      const ey = jy.re * Math.cos(ph) - jy.im * Math.sin(ph);
      const px = cx + ex * r * 1.1;
      const py = cy - ey * r * 1.1;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Header & Telemetry
    ctx.fillStyle = '#f2e8d2';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`POLARIZATION · ${result.afterWavePlate.kind.toUpperCase()}`, 24, 34);

    const [s0, s1, s2, s3] = result.afterWavePlate.stokes;
    ctx.fillStyle = '#d4c9b2';
    ctx.font = '15px monospace';
    const lx = 282;
    ctx.fillText(`Malus T : ${(result.malusFraction * 100).toFixed(1)}%`, lx, 96);
    ctx.fillText(`Azimuth : ${result.afterWavePlate.azimuthDeg.toFixed(1)}°`, lx, 128);
    ctx.fillText(`Ellip.  : ${result.afterWavePlate.ellipticityDeg.toFixed(1)}°`, lx, 160);
    ctx.fillText(`Stokes S: [${s0.toFixed(2)}, ${s1.toFixed(2)}`, lx, 206);
    ctx.fillText(`          ${s2.toFixed(2)}, ${s3.toFixed(2)}]`, lx, 232);
    ctx.fillStyle = '#c88cff';
    ctx.fillText(`Fresnel θ_B: ${result.fresnel.brewsterDeg.toFixed(1)}°`, lx, 276);
    ctx.fillText(`R_p = ${(result.fresnel.rp * 100).toFixed(2)}%`, lx, 304);
    ctx.fillStyle = '#7af0a6';
    ctx.fillText(`R_s = ${(result.fresnel.rs * 100).toFixed(2)}%`, lx, 330);

    screenTex.needsUpdate = true;
  };

  return {
    group,
    sync: (params, result, elapsed) => {
      polarizer.ringPivot.rotation.x = (params.polarizerAngleDeg * Math.PI) / 180;
      wavePlate.ringPivot.rotation.x = (params.wavePlateAngleDeg * Math.PI) / 180;
      analyzer.ringPivot.rotation.x = (params.analyzerAngleDeg * Math.PI) / 180;

      wavePlate.holder.visible = params.wavePlate !== 'none';
      calciteMesh.visible = params.wavePlate === 'calcite';
      eRay.visible = params.wavePlate === 'calcite';

      // Update 3D E-field vector bars after wave plate
      const jx = result.jonesAfterWavePlate[0];
      const jy = result.jonesAfterWavePlate[1];
      for (let i = 0; i < vecMeshes.length; i++) {
        const u = i / (vecMeshes.length - 1);
        const x = -0.1 + u * 1.05;
        const ph = u * Math.PI * 3.5 - elapsed * 3.2;
        const ex = jx.re * Math.cos(ph) - jx.im * Math.sin(ph);
        const ey = jy.re * Math.cos(ph) - jy.im * Math.sin(ph);
        const amp = Math.hypot(ex, ey) * 0.36;
        const m = vecMeshes[i];
        m.visible = amp > 0.015;
        m.scale.set(1, Math.max(0.02, amp), 1);
        const angle = Math.atan2(ex, ey);
        m.rotation.set(angle, 0, 0);
        m.position.set(x, OPT_Y + Math.cos(angle) * amp * 0.5, Math.sin(angle) * amp * 0.5);
      }

      // Output analyzer E-field bars scaled by Malus transmitted amplitude
      const outAmp = Math.sqrt(Math.max(0, result.malusFraction));
      const aRad = (params.analyzerAngleDeg * Math.PI) / 180;
      for (let i = 0; i < outVecs.length; i++) {
        const u = i / (outVecs.length - 1);
        const x = 1.15 + u * 1.0;
        const ph = u * Math.PI * 3.0 - elapsed * 3.2;
        const val = Math.sin(ph) * outAmp * 0.32;
        const m = outVecs[i];
        m.visible = Math.abs(val) > 0.01;
        m.scale.set(1, Math.max(0.02, Math.abs(val)), 1);
        m.rotation.set(aRad, 0, 0);
        m.position.set(
          x,
          OPT_Y + Math.cos(aRad) * val * 0.5,
          Math.sin(aRad) * val * 0.5
        );
      }

      redrawScreen(params, result);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
