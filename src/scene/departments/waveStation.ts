import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';
import type { WaveOpticsParams, WaveOpticsResult } from '../../optics/wave/diffraction';
import { wavelengthToHex } from '../../utils/wavelengthColor';

export interface WaveStationHandle {
  group: THREE.Group;
  sync: (params: WaveOpticsParams, result: WaveOpticsResult, elapsed: number) => void;
  dispose: () => void;
}

const TABLE_Y = 1.05;
const OPT_Y = 1.85;

/**
 * Department B — Wave Optics Chamber
 * Features a tunable monochromatic laser source, swappable/scalable brass slit cassette
 * (single slit, double slit, N-slit grating), translucent diffraction beam fan,
 * expanding wavefront arcs, and a live high-DPI CanvasTexture projection screen.
 */
export function buildWaveStation(mats: MaterialLibrary): WaveStationHandle {
  const group = new THREE.Group();
  group.name = 'department-wave';
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Bench optical rail running X = -2.9 to +2.8
  const railGeo = track(new THREE.BoxGeometry(6.0, 0.08, 0.42));
  const rail = new THREE.Mesh(railGeo, mats.machinedRail);
  rail.position.set(0, TABLE_Y + 0.04, 0);
  group.add(rail);

  const brassTrimGeo = track(new THREE.BoxGeometry(6.04, 0.03, 0.46));
  const brassTrim = new THREE.Mesh(brassTrimGeo, mats.brass);
  brassTrim.position.set(0, TABLE_Y + 0.015, 0);
  group.add(brassTrim);

  // Laser source housing on left (X = -2.6)
  const srcGroup = new THREE.Group();
  srcGroup.position.set(-2.55, TABLE_Y, 0);
  const srcBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 24)), mats.brass);
  srcBase.position.y = 0.07;
  const srcPillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.62, 16)), mats.blackenedSteel);
  srcPillar.position.y = 0.45;
  const srcBarrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.2, 0.68, 24)), mats.brass);
  srcBarrel.rotation.z = Math.PI / 2;
  srcBarrel.position.set(0.04, OPT_Y - TABLE_Y, 0);
  const srcCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 20)), mats.blackenedSteel);
  srcCap.rotation.z = Math.PI / 2;
  srcCap.position.set(0.4, OPT_Y - TABLE_Y, 0);
  const emitterMat = track(
    new THREE.MeshBasicMaterial({ color: 0x4ec9f5 })
  );
  const emitter = new THREE.Mesh(track(new THREE.CircleGeometry(0.06, 20)), emitterMat);
  emitter.rotation.y = Math.PI / 2;
  emitter.position.set(0.445, OPT_Y - TABLE_Y, 0);
  srcGroup.add(srcBase, srcPillar, srcBarrel, srcCap, emitter);
  group.add(srcGroup);

  // Movable Slit Cassette Assembly (X = -0.95)
  const slitGroup = new THREE.Group();
  slitGroup.position.set(-0.95, TABLE_Y, 0);
  const slitPedestal = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.12, 0.62)), mats.brass);
  slitPedestal.position.y = 0.06;
  const slitFrameOuter = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.38, 1.18)), mats.blackenedSteel);
  slitFrameOuter.position.y = OPT_Y - TABLE_Y;
  const slitCollarL = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 1.42, 0.08)), mats.brass);
  slitCollarL.position.set(0, OPT_Y - TABLE_Y, -0.58);
  const slitCollarR = slitCollarL.clone();
  slitCollarR.position.z = 0.58;
  const slitCollarT = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.08, 1.24)), mats.brass);
  slitCollarT.position.set(0, OPT_Y - TABLE_Y + 0.7, 0);
  slitGroup.add(slitPedestal, slitFrameOuter, slitCollarL, slitCollarR, slitCollarT);

  // Glowing slit aperture strips (up to 12 visible bars dynamically placed)
  const slitGlowMat = track(
    new THREE.MeshBasicMaterial({ color: 0x4ec9f5, transparent: true, opacity: 0.92 })
  );
  const slitBarGeo = track(new THREE.BoxGeometry(0.095, 0.88, 0.018));
  const slitBars: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const bar = new THREE.Mesh(slitBarGeo, slitGlowMat);
    bar.position.y = OPT_Y - TABLE_Y;
    slitBars.push(bar);
    slitGroup.add(bar);
  }
  group.add(slitGroup);

  // Incident collimated laser beam from source to slit cassette
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4ec9f5,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const incidentBeam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 1.18, 14)), beamMat);
  incidentBeam.rotation.z = Math.PI / 2;
  incidentBeam.position.set(-1.55, OPT_Y, 0);
  group.add(incidentBeam);

  // Diffracted beam fan (slit -> screen)
  const fanMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4ec9f5,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const fanGeo = track(new THREE.BufferGeometry());
  fanGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        -0.95, OPT_Y + 0.36, 0,
        2.35, OPT_Y + 0.65, 1.15,
        2.35, OPT_Y - 0.65, 1.15,

        -0.95, OPT_Y + 0.36, 0,
        2.35, OPT_Y - 0.65, 1.15,
        -0.95, OPT_Y - 0.36, 0,

        -0.95, OPT_Y + 0.36, 0,
        2.35, OPT_Y + 0.65, -1.15,
        2.35, OPT_Y - 0.65, -1.15,

        -0.95, OPT_Y + 0.36, 0,
        2.35, OPT_Y - 0.65, -1.15,
        -0.95, OPT_Y - 0.36, 0,
      ]),
      3
    )
  );
  fanGeo.computeVertexNormals();
  const fanMesh = new THREE.Mesh(fanGeo, fanMat);
  group.add(fanMesh);

  // Expanding curved wavefront rings between slit and screen
  const waveRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x4ec9f5,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const waveArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const arc = new THREE.Mesh(
      track(new THREE.TorusGeometry(1, 0.008, 8, 36, Math.PI * 0.56)),
      waveRingMat
    );
    arc.rotation.y = Math.PI / 2;
    arc.rotation.z = -Math.PI * 0.28;
    arc.position.set(-0.95, OPT_Y, 0);
    waveArcs.push(arc);
    group.add(arc);
  }

  // Projection Screen with Live CanvasTexture (X = +2.35)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 384;
  const screenCtx = screenCanvas.getContext('2d')!;
  const screenTex = track(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const screenMat = track(
    new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.72,
      roughness: 0.55,
      metalness: 0.08,
    })
  );

  const screenGroup = new THREE.Group();
  screenGroup.position.set(2.35, TABLE_Y, 0);
  const screenPed = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.14, 1.35)), mats.brass);
  screenPed.position.y = 0.09;
  const screenPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 16)), mats.blackenedSteel);
  screenPost.position.y = 0.26;
  const screenBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 1.56, 2.18)), mats.walnut);
  screenBack.position.y = OPT_Y - TABLE_Y + 0.18;
  const screenBorder = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.48, 2.08)), mats.brass);
  screenBorder.position.set(-0.01, OPT_Y - TABLE_Y + 0.18, 0);
  const screenFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.96, 1.36)), screenMat);
  screenFace.rotation.y = -Math.PI / 2;
  screenFace.position.set(-0.085, OPT_Y - TABLE_Y + 0.18, 0);
  screenGroup.add(screenPed, screenPost, screenBack, screenBorder, screenFace);
  group.add(screenGroup);

  let lastSignature = '';

  const redrawScreen = (params: WaveOpticsParams, result: WaveOpticsResult) => {
    const hex = wavelengthToHex(params.wavelengthNm);
    const sig = [
      params.apparatus,
      params.model,
      params.wavelengthNm,
      params.slitWidthUm,
      params.slitSeparationUm,
      params.slitCount,
      params.screenDistanceM,
      params.coherence.toFixed(2),
    ].join('|');
    if (sig === lastSignature) return;
    lastSignature = sig;

    const w = screenCanvas.width;
    const h = screenCanvas.height;
    screenCtx.fillStyle = '#070e18';
    screenCtx.fillRect(0, 0, w, h);

    // Subtle calibration grid
    screenCtx.strokeStyle = 'rgba(212, 173, 100, 0.16)';
    screenCtx.lineWidth = 1;
    for (let x = 32; x < w; x += 64) {
      screenCtx.beginPath();
      screenCtx.moveTo(x, 0);
      screenCtx.lineTo(x, h);
      screenCtx.stroke();
    }

    // Upper 2D interference band heatmap
    const bandTop = 48;
    const bandH = 148;
    const samples = result.samples;
    const n = samples.length;
    const colW = Math.ceil((w - 48) / n) + 1;
    for (let i = 0; i < n; i++) {
      const s = samples[i];
      const px = 24 + (i / (n - 1)) * (w - 48);
      const alpha = Math.pow(s.intensity, 0.72);
      screenCtx.fillStyle = hex;
      screenCtx.globalAlpha = Math.max(0.02, alpha);
      screenCtx.fillRect(px, bandTop, colW, bandH);
    }
    screenCtx.globalAlpha = 1;

    // Lower 1D intensity curve + dashed envelope
    const plotTop = 216;
    const plotH = 118;
    screenCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    screenCtx.setLineDash([5, 5]);
    screenCtx.lineWidth = 1.6;
    screenCtx.beginPath();
    for (let i = 0; i < n; i++) {
      const px = 24 + (i / (n - 1)) * (w - 48);
      const py = plotTop + plotH - samples[i].envelope * plotH;
      if (i === 0) screenCtx.moveTo(px, py);
      else screenCtx.lineTo(px, py);
    }
    screenCtx.stroke();
    screenCtx.setLineDash([]);

    screenCtx.strokeStyle = hex;
    screenCtx.lineWidth = 2.8;
    screenCtx.beginPath();
    for (let i = 0; i < n; i++) {
      const px = 24 + (i / (n - 1)) * (w - 48);
      const py = plotTop + plotH - samples[i].intensity * plotH;
      if (i === 0) screenCtx.moveTo(px, py);
      else screenCtx.lineTo(px, py);
    }
    screenCtx.stroke();

    // Header & Telemetry
    screenCtx.fillStyle = '#f2e8d2';
    screenCtx.font = 'bold 18px monospace';
    const appName =
      params.apparatus === 'singleSlit'
        ? 'SINGLE SLIT'
        : params.apparatus === 'doubleSlit'
        ? 'DOUBLE SLIT'
        : `${params.slitCount}-SLIT GRATING`;
    screenCtx.fillText(`${appName} · λ = ${params.wavelengthNm} nm`, 24, 30);

    screenCtx.fillStyle = '#c8c0af';
    screenCtx.font = '14px monospace';
    screenCtx.fillText(
      `y₁=${result.firstMinimumMm.toFixed(1)}mm   Δy=${result.fringeSpacingMm.toFixed(2)}mm   V=${result.visibility.toFixed(2)}   ${result.regime}`,
      24,
      h - 18
    );

    screenTex.needsUpdate = true;
  };

  return {
    group,
    sync: (params, result, elapsed) => {
      const col = new THREE.Color(wavelengthToHex(params.wavelengthNm));
      emitterMat.color.copy(col);
      beamMat.color.copy(col);
      fanMat.color.copy(col);
      slitGlowMat.color.copy(col);
      waveRingMat.color.copy(col);

      // Move projection screen slightly with L (mapped to 1.4..2.45)
      const screenX = 1.35 + ((Math.max(0.4, Math.min(3.0, params.screenDistanceM)) - 0.4) / 2.6) * 1.15;
      screenGroup.position.x = screenX;
      fanMesh.scale.x = (screenX + 0.95) / 3.3;

      // Update visible slit bars
      const count =
        params.apparatus === 'singleSlit'
          ? 1
          : params.apparatus === 'doubleSlit'
          ? 2
          : Math.min(12, Math.max(3, params.slitCount));
      const span = count === 1 ? 0 : Math.min(0.76, (params.slitSeparationUm / 500) * 0.45 * Math.min(count, 5));
      for (let i = 0; i < slitBars.length; i++) {
        const bar = slitBars[i];
        bar.visible = i < count;
        if (bar.visible) {
          const z = count === 1 ? 0 : -span * 0.5 + (span * i) / (count - 1);
          bar.position.z = z;
          bar.scale.z = Math.max(0.6, Math.min(3.2, params.slitWidthUm / 45));
        }
      }

      // Animate expanding circular wavefront arcs
      const dist = screenX + 0.95;
      for (let i = 0; i < waveArcs.length; i++) {
        const phase = ((elapsed * 0.45 + i / waveArcs.length) % 1);
        const radius = 0.25 + phase * dist * 0.92;
        waveArcs[i].scale.setScalar(radius);
        waveArcs[i].visible = radius < dist * 0.95;
      }

      redrawScreen(params, result);
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
