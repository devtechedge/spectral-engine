import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';
import type { ImagingStationId } from '../../labs/registry';
import type {
  MicroscopeParams,
  MicroscopeResult,
  SpectrometerChannel,
  SpectralLine,
  TelescopeParams,
  TelescopeResult,
} from '../../optics/imaging/imaging';
import { wavelengthToHex } from '../../utils/wavelengthColor';

export interface ImagingStationState {
  station: ImagingStationId;
  telescopeParams: TelescopeParams;
  telescopeResult: TelescopeResult;
  microscopeParams: MicroscopeParams;
  microscopeResult: MicroscopeResult;
  spectrometerSource: string;
  spectrometerChannels: SpectrometerChannel[];
  spectrometerPeaks: SpectralLine[];
}

export interface ImagingStationHandle {
  group: THREE.Group;
  sync: (state: ImagingStationState) => void;
  dispose: () => void;
}

const TABLE_Y = 1.05;
const OPT_Y = 1.92;

/**
 * Department E — Imaging & Spectroscopy Observatory
 * Three switchable stations:
 * 1) Brass Refracting Telescope (objective + eyepiece scaling, dual ray cone, Airy disk readout)
 * 2) Compound Optical Microscope (specimen stage, turret, objective, eyepiece, resolution card)
 * 3) 128-Channel Prism/Grating Spectrometer (source lamp, collimator, grating, live emission screen)
 */
export function buildImagingStation(mats: MaterialLibrary): ImagingStationHandle {
  const group = new THREE.Group();
  group.name = 'department-imaging';
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Bench rail
  const rail = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.08, 0.48)), mats.machinedRail);
  rail.position.set(0, TABLE_Y + 0.04, 0);
  group.add(rail);

  const RAIL_TOP = TABLE_Y + 0.08;
  const addRailPost = (parent: THREE.Object3D, x: number, z: number, topY: number) => {
    const h = Math.max(0.1, topY - RAIL_TOP);
    const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.08, 0.56)), mats.brass);
    foot.position.set(x, RAIL_TOP + 0.04, z);
    const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.085, h, 16)), mats.blackenedSteel);
    col.position.set(x, RAIL_TOP + h * 0.5, z);
    parent.add(foot, col);
  };

  // ── 1) REFRACTING TELESCOPE ──
  const telGroup = new THREE.Group();
  addRailPost(telGroup, -1.25, 0, OPT_Y - 0.18);
  addRailPost(telGroup, 1.15, 0, OPT_Y - 0.14);
  const tubeBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.22, 2.5, 28, 1, true)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xc9a056, metalness: 0.9, roughness: 0.28, transparent: true, opacity: 0.42, side: THREE.DoubleSide }))
  );
  tubeBody.rotation.z = Math.PI / 2;
  tubeBody.position.set(-0.05, OPT_Y, 0);
  const objCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.29, 0.032, 12, 28)), mats.brass);
  objCollar.rotation.y = Math.PI / 2;
  objCollar.position.set(-1.3, OPT_Y, 0);
  const eyeCollar = new THREE.Mesh(track(new THREE.TorusGeometry(0.225, 0.028, 12, 28)), mats.brass);
  eyeCollar.rotation.y = Math.PI / 2;
  eyeCollar.position.set(1.2, OPT_Y, 0);
  const objLens = new THREE.Mesh(track(new THREE.SphereGeometry(0.3, 24, 18)), mats.lensGlass);
  objLens.scale.set(0.22, 1, 1);
  objLens.position.set(-1.3, OPT_Y, 0);
  const eyeLens = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 20, 16)), mats.lensGlass);
  eyeLens.scale.set(0.26, 1, 1);
  eyeLens.position.set(1.2, OPT_Y, 0);
  const rayMat = track(new THREE.MeshBasicMaterial({ color: 0xffc680, transparent: true, opacity: 0.72 }));
  const rTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 3.1, 8)), rayMat);
  rTop.rotation.z = Math.PI / 2;
  rTop.position.set(-0.05, OPT_Y + 0.12, 0);
  const rBot = rTop.clone();
  rBot.position.y = OPT_Y - 0.12;
  telGroup.add(tubeBody, objCollar, eyeCollar, objLens, eyeLens, rTop, rBot);
  group.add(telGroup);

  // ── 2) COMPOUND MICROSCOPE ──
  const micGroup = new THREE.Group();
  const micBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.18, 0.85)), mats.blackenedSteel);
  micBase.position.set(0, TABLE_Y + 0.13, 0);
  const micArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 1.48, 0.24)), mats.brass);
  micArm.position.set(-0.42, TABLE_Y + 0.92, 0);
  const micStage = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 0.08, 0.78)), mats.machinedRail);
  micStage.position.set(0.05, TABLE_Y + 0.56, 0);
  const slide = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.45, 0.02, 0.18)),
    track(new THREE.MeshPhysicalMaterial({ color: 0xd0f0ff, transparent: true, opacity: 0.65 }))
  );
  slide.position.set(0.05, TABLE_Y + 0.61, 0);
  const micBarrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 1.05, 24)), mats.brass);
  micBarrel.position.set(0.05, TABLE_Y + 1.24, 0);
  const micObj = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.04, 0.28, 18)), mats.brassBright);
  micObj.position.set(0.05, TABLE_Y + 0.78, 0);
  const micGlow = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 20)),
    track(new THREE.MeshBasicMaterial({ color: 0xffd28a }))
  );
  micGlow.position.set(0.05, TABLE_Y + 0.26, 0);
  micGroup.add(micBase, micArm, micStage, slide, micBarrel, micObj, micGlow);
  group.add(micGroup);

  // ── 3) 128-CHANNEL SPECTROMETER ──
  const specGroup = new THREE.Group();
  const sLamp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.62, 20)), mats.brass);
  sLamp.rotation.z = Math.PI / 2;
  sLamp.position.set(-2.2, OPT_Y, 0);
  addRailPost(specGroup, -2.2, 0, OPT_Y - 0.12);

  const sPrism = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.42, 0.56, 3)), mats.prismGlass);
  sPrism.position.set(-0.2, OPT_Y, 0);
  const sPrismPlinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.5, 0.06, 24)), mats.brass);
  sPrismPlinth.position.set(-0.2, OPT_Y - 0.31, 0);
  addRailPost(specGroup, -0.2, 0, OPT_Y - 0.31);

  // White input beam + fanned spectral output beams toward detector screen
  const sInBeam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.022, 0.022, 1.85, 10)),
    track(new THREE.MeshBasicMaterial({ color: 0xfff3dc, transparent: true, opacity: 0.85 }))
  );
  sInBeam.rotation.z = Math.PI / 2;
  sInBeam.position.set(-1.15, OPT_Y, 0);
  const specColors = [0xff5555, 0x33d9ff, 0x6a5cff];
  specColors.forEach((hex, idx) => {
    const r = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.014, 0.014, 1.75, 8)),
      track(new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.78 }))
    );
    r.rotation.z = Math.PI / 2;
    r.rotation.y = -0.14 + idx * 0.14;
    r.position.set(0.68, OPT_Y, (idx - 1) * 0.12);
    specGroup.add(r);
  });

  const specCanvas = document.createElement('canvas');
  specCanvas.width = 512;
  specCanvas.height = 256;
  const sCtx = specCanvas.getContext('2d')!;
  const sTex = track(new THREE.CanvasTexture(specCanvas));
  sTex.colorSpace = THREE.SRGBColorSpace;
  const sScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.26, 1.12)),
    track(new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide }))
  );
  sScreen.position.set(1.55, OPT_Y + 0.12, 0);
  sScreen.rotation.y = -Math.PI / 4;
  const sFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.38, 1.24, 0.08)), mats.walnut);
  sFrame.position.set(1.58, OPT_Y + 0.12, -0.04);
  sFrame.rotation.y = -Math.PI / 4;
  addRailPost(specGroup, 1.56, 0, OPT_Y - 0.5);
  specGroup.add(sLamp, sPrism, sPrismPlinth, sInBeam, sScreen, sFrame);
  group.add(specGroup);

  let lastSpecSig = '';
  const drawSpectrum = (state: ImagingStationState) => {
    const sig = `${state.spectrometerSource}|${state.spectrometerChannels[0]?.intensity.toFixed(3)}`;
    if (sig === lastSpecSig) return;
    lastSpecSig = sig;
    const w = specCanvas.width;
    const h = specCanvas.height;
    sCtx.fillStyle = '#070e18';
    sCtx.fillRect(0, 0, w, h);

    sCtx.fillStyle = '#f2e8d2';
    sCtx.font = 'bold 18px monospace';
    sCtx.fillText(`SPECTROMETER · ${state.spectrometerSource.toUpperCase()}`, 18, 28);

    const chs = state.spectrometerChannels;
    for (let i = 0; i < chs.length; i++) {
      const px = 18 + (i / (chs.length - 1)) * (w - 36);
      const bh = chs[i].intensity * (h - 78);
      sCtx.fillStyle = wavelengthToHex(chs[i].wavelengthNm);
      sCtx.fillRect(px, h - 32 - bh, 4, bh);
    }
    sCtx.fillStyle = '#9fa8b5';
    sCtx.font = '13px monospace';
    sCtx.fillText('390 nm', 18, h - 10);
    sCtx.fillText('550 nm', w / 2 - 22, h - 10);
    sCtx.fillText('700 nm', w - 68, h - 10);
    sTex.needsUpdate = true;
  };

  return {
    group,
    sync: (state) => {
      telGroup.visible = state.station === 'telescope';
      micGroup.visible = state.station === 'microscope';
      specGroup.visible = state.station === 'spectrometer';

      if (state.station === 'telescope') {
        const lenScale = Math.max(0.65, Math.min(1.45, state.telescopeResult.tubeLengthM));
        tubeBody.scale.y = lenScale;
        const apScale = Math.max(0.65, Math.min(1.4, state.telescopeParams.objectiveDiameterMm / 90));
        objLens.scale.set(0.22, apScale, apScale);
      } else if (state.station === 'spectrometer') {
        drawSpectrum(state);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
