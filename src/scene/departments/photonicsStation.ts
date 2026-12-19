import * as THREE from 'three';
import type { MaterialLibrary } from '../materials';
import type { PhotonicsStationId } from '../../labs/registry';
import type {
  FiberParams,
  FiberResult,
  MachZehnderParams,
  MachZehnderResult,
  MichelsonParams,
  MichelsonResult,
  ResonatorParams,
  ResonatorResult,
} from '../../optics/photonics/photonics';
import { wavelengthToHex } from '../../utils/wavelengthColor';

export interface PhotonicsStationState {
  station: PhotonicsStationId;
  fiberParams: FiberParams;
  fiberResult: FiberResult;
  michelsonParams: MichelsonParams;
  michelsonResult: MichelsonResult;
  machParams: MachZehnderParams;
  machResult: MachZehnderResult;
  resonatorParams: ResonatorParams;
  resonatorResult: ResonatorResult;
}

export interface PhotonicsStationHandle {
  group: THREE.Group;
  sync: (state: PhotonicsStationState, elapsed: number) => void;
  dispose: () => void;
}

const TABLE_Y = 1.05;
const OPT_Y = 1.82;

/**
 * Department D — Photonics & Interferometry Wing
 * Four switchable precision stations:
 * 1) Michelson Interferometer (50/50 BS cube, fixed M1, micrometer M2, live ring fringe screen)
 * 2) Mach-Zehnder Interferometer (2 BS cubes, 2 mirrors, glowing D1/D2 detectors)
 * 3) Optical Fibre TIR Bench (curved core/cladding tube, acceptance cone, internal bounce path)
 * 4) Laser Resonator Cavity (two curved mirrors, live Gaussian waist envelope, stability glow)
 */
export function buildPhotonicsStation(mats: MaterialLibrary): PhotonicsStationHandle {
  const group = new THREE.Group();
  group.name = 'department-photonics';
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Shared optical breadboard plate
  const board = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.1, 3.6)), mats.blackenedSteel);
  board.position.set(0, TABLE_Y + 0.05, 0);
  group.add(board);

  const BOARD_TOP = TABLE_Y + 0.1;
  const POST_H = OPT_Y - BOARD_TOP - 0.18;
  const addPost = (parent: THREE.Object3D, x: number, z: number, height = POST_H) => {
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 16)), mats.brass);
    base.position.set(x, BOARD_TOP + 0.03, z);
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.065, height, 14)), mats.blackenedSteel);
    stem.position.set(x, BOARD_TOP + 0.06 + height * 0.5, z);
    parent.add(base, stem);
  };

  // ── 1) MICHELSON INTERFEROMETER ──
  const michGroup = new THREE.Group();
  const bsCubeMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0xcbe8ff, transparent: true, opacity: 0.48, roughness: 0.05 })
  );
  const michBs = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.42, 0.42)), bsCubeMat);
  michBs.position.set(0, OPT_Y, 0);
  addPost(michGroup, 0, 0, OPT_Y - BOARD_TOP - 0.21);

  const michLaser = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.15, 0.58, 20)), mats.brass);
  michLaser.rotation.z = Math.PI / 2;
  michLaser.position.set(-2.0, OPT_Y, 0);
  addPost(michGroup, -2.0, 0, OPT_Y - BOARD_TOP - 0.13);

  const michDiag = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.4)), mats.mirrorSurface);
  michDiag.rotation.y = Math.PI / 4;
  michDiag.position.set(0, OPT_Y, 0);

  const m1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.56, 0.56)), mats.mirrorSurface);
  m1.position.set(0, OPT_Y, -1.35);
  m1.rotation.y = Math.PI / 2;
  const m1Frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.64, 0.64)), mats.brass);
  m1Frame.position.set(0, OPT_Y, -1.4);
  m1Frame.rotation.y = Math.PI / 2;
  addPost(michGroup, 0, -1.4, OPT_Y - BOARD_TOP - 0.32);

  const m2Group = new THREE.Group();
  m2Group.position.set(1.4, OPT_Y, 0);
  const m2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.56, 0.56)), mats.mirrorSurface);
  const m2Frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.64, 0.64)), mats.brass);
  m2Frame.position.x = 0.05;
  const m2Post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.065, OPT_Y - BOARD_TOP - 0.32, 14)), mats.blackenedSteel);
  m2Post.position.set(0.05, -(OPT_Y - BOARD_TOP) * 0.5 - 0.16, 0);
  const m2Foot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.18, 0.06, 16)), mats.brass);
  m2Foot.position.set(0.05, BOARD_TOP - OPT_Y + 0.03, 0);
  m2Group.add(m2, m2Frame, m2Post, m2Foot);

  // Beams
  const michBeamMat = track(new THREE.MeshBasicMaterial({ color: 0x5ee8a2, transparent: true, opacity: 0.85 }));
  const makeCyl = (len: number) => new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, len, 10)), michBeamMat);
  const mbIn = makeCyl(1.75); mbIn.rotation.z = Math.PI / 2; mbIn.position.set(-0.88, OPT_Y, 0);
  const mbArm1 = makeCyl(1.35); mbArm1.rotation.x = Math.PI / 2; mbArm1.position.set(0, OPT_Y, -0.68);
  const mbArm2 = makeCyl(1.4); mbArm2.rotation.z = Math.PI / 2; mbArm2.position.set(0.7, OPT_Y, 0);
  const mbOut = makeCyl(1.25); mbOut.rotation.x = Math.PI / 2; mbOut.position.set(0, OPT_Y, 0.64);

  // Michelson concentric fringe screen grounded on pedestal
  const michCanvas = document.createElement('canvas');
  michCanvas.width = 256;
  michCanvas.height = 256;
  const michCtx = michCanvas.getContext('2d')!;
  const michTex = track(new THREE.CanvasTexture(michCanvas));
  michTex.colorSpace = THREE.SRGBColorSpace;
  const michScreen = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.54, 48)),
    track(new THREE.MeshBasicMaterial({ map: michTex, side: THREE.DoubleSide }))
  );
  michScreen.position.set(0, OPT_Y + 0.04, 1.28);
  michScreen.rotation.y = Math.PI;
  const michRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.035, 12, 48)), mats.brass);
  michRim.position.set(0, OPT_Y + 0.04, 1.28);
  addPost(michGroup, 0, 1.28, OPT_Y - BOARD_TOP - 0.5);
  michGroup.add(michLaser, michBs, michDiag, m1, m1Frame, m2Group, mbIn, mbArm1, mbArm2, mbOut, michScreen, michRim);
  group.add(michGroup);

  // ── 2) MACH-ZEHNDER INTERFEROMETER ──
  const mzGroup = new THREE.Group();
  const mzBeamMat = track(new THREE.MeshBasicMaterial({ color: 0x5ee8a2, transparent: true, opacity: 0.85 }));
  const mzBs1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.36, 0.36)), bsCubeMat);
  mzBs1.position.set(-1.1, OPT_Y, 0.75);
  addPost(mzGroup, -1.1, 0.75);
  const mzBs2 = mzBs1.clone();
  mzBs2.position.set(1.1, OPT_Y, -0.75);
  addPost(mzGroup, 1.1, -0.75);
  const mzM1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.45, 0.06)), mats.mirrorSurface);
  mzM1.position.set(-1.1, OPT_Y, -0.75); mzM1.rotation.y = Math.PI / 4;
  addPost(mzGroup, -1.1, -0.75);
  const mzM2 = mzM1.clone();
  mzM2.position.set(1.1, OPT_Y, 0.75);
  addPost(mzGroup, 1.1, 0.75);

  const mzPhaseCell = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.42, 0.32, 0.28)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x7ad4ff, transparent: true, opacity: 0.55, roughness: 0.08 }))
  );
  mzPhaseCell.position.set(0, OPT_Y, -0.75);
  addPost(mzGroup, 0, -0.75);

  const mzMake = (len: number) => new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, len, 10)), mzBeamMat);
  const mzIn = mzMake(1.1); mzIn.rotation.z = Math.PI / 2; mzIn.position.set(-1.65, OPT_Y, 0.75);
  const mzTop = mzMake(2.2); mzTop.rotation.z = Math.PI / 2; mzTop.position.set(0, OPT_Y, -0.75);
  const mzBot = mzMake(2.2); mzBot.rotation.z = Math.PI / 2; mzBot.position.set(0, OPT_Y, 0.75);
  const mzLeft = mzMake(1.5); mzLeft.rotation.x = Math.PI / 2; mzLeft.position.set(-1.1, OPT_Y, 0);
  const mzRight = mzMake(1.5); mzRight.rotation.x = Math.PI / 2; mzRight.position.set(1.1, OPT_Y, 0);

  const d1Mat = track(new THREE.MeshStandardMaterial({ color: 0x5ee8a2, emissive: 0x5ee8a2, emissiveIntensity: 1 }));
  const d2Mat = track(new THREE.MeshStandardMaterial({ color: 0x4ec9f5, emissive: 0x4ec9f5, emissiveIntensity: 1 }));
  const det1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 24, 24)), d1Mat);
  det1.position.set(1.95, OPT_Y, -0.75);
  addPost(mzGroup, 1.95, -0.75);
  const det2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 24, 24)), d2Mat);
  det2.position.set(1.1, OPT_Y, -1.45);
  addPost(mzGroup, 1.1, -1.45);
  mzGroup.add(mzBs1, mzBs2, mzM1, mzM2, mzPhaseCell, mzIn, mzTop, mzBot, mzLeft, mzRight, det1, det2);
  group.add(mzGroup);

  // ── 3) OPTICAL FIBRE TIR BENCH ──
  const fibGroup = new THREE.Group();
  const fibCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.1, OPT_Y, 0.25),
    new THREE.Vector3(-0.7, OPT_Y, -0.35),
    new THREE.Vector3(0.75, OPT_Y, 0.35),
    new THREE.Vector3(2.1, OPT_Y, -0.1),
  ]);
  const cladMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(fibCurve, 64, 0.16, 16, false)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x9abbd6, transparent: true, opacity: 0.24, roughness: 0.1 }))
  );
  const coreMat = track(
    new THREE.MeshBasicMaterial({ color: 0x5ee8a2, transparent: true, opacity: 0.85 })
  );
  const coreMesh = new THREE.Mesh(track(new THREE.TubeGeometry(fibCurve, 64, 0.055, 12, false)), coreMat);
  const launchRay = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 10)),
    track(new THREE.MeshBasicMaterial({ color: 0xffd175 }))
  );
  launchRay.rotation.z = Math.PI / 2;
  launchRay.position.set(-2.5, OPT_Y, 0.25);
  const coupler = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 20)), mats.brass);
  coupler.rotation.z = Math.PI / 2;
  coupler.position.set(-2.08, OPT_Y, 0.25);
  addPost(fibGroup, -2.08, 0.25, OPT_Y - BOARD_TOP - 0.22);
  addPost(fibGroup, 0.0, 0.0, OPT_Y - BOARD_TOP - 0.16);
  addPost(fibGroup, 2.08, -0.1, OPT_Y - BOARD_TOP - 0.16);
  fibGroup.add(cladMesh, coreMesh, launchRay, coupler);
  group.add(fibGroup);

  // ── 4) LASER RESONATOR CAVITY ──
  const resGroup = new THREE.Group();
  const rMir1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 32)), mats.mirrorSurface);
  rMir1.rotation.z = Math.PI / 2;
  const rMir2 = rMir1.clone();
  const rFrame1 = new THREE.Mesh(track(new THREE.TorusGeometry(0.57, 0.045, 14, 32)), mats.brass);
  rFrame1.rotation.y = Math.PI / 2;
  const rFrame2 = rFrame1.clone();
  const waistMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x5ee8a2,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const waistPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = -1 + (2 * i) / 20;
    waistPts.push(new THREE.Vector2(0.06 + 0.18 * t * t, t * 1.4));
  }
  const waistMesh = new THREE.Mesh(track(new THREE.LatheGeometry(waistPts, 28)), waistMat);
  waistMesh.rotation.z = Math.PI / 2;
  waistMesh.position.y = OPT_Y;
  resGroup.add(rMir1, rMir2, rFrame1, rFrame2, waistMesh);
  group.add(resGroup);

  let lastMichSig = '';
  const drawMichelson = (params: MichelsonParams, res: MichelsonResult) => {
    const sig = `${params.wavelengthNm}|${params.mirrorDisplacementUm.toFixed(2)}|${params.coherenceLengthUm.toFixed(1)}`;
    if (sig === lastMichSig) return;
    lastMichSig = sig;

    const hex = wavelengthToHex(params.wavelengthNm);
    const col = new THREE.Color(hex);
    const size = 256;
    const img = michCtx.createImageData(size, size);
    const r0 = Math.round(col.r * 255);
    const g0 = Math.round(col.g * 255);
    const b0 = Math.round(col.b * 255);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x - 128) / 128;
        const dy = (y - 128) / 128;
        const r2 = dx * dx + dy * dy;
        const idx = (y * size + x) * 4;
        if (r2 > 1) {
          img.data[idx + 3] = 0;
          continue;
        }
        const phase = res.phaseShiftRad - 6 * Math.PI * r2;
        const inten = 0.5 * (1 + res.contrast * Math.cos(phase));
        img.data[idx] = Math.round(r0 * inten);
        img.data[idx + 1] = Math.round(g0 * inten);
        img.data[idx + 2] = Math.round(b0 * inten);
        img.data[idx + 3] = 255;
      }
    }
    michCtx.putImageData(img, 0, 0);
    michTex.needsUpdate = true;
  };

  return {
    group,
    sync: (state, elapsed) => {
      michGroup.visible = state.station === 'michelson';
      mzGroup.visible = state.station === 'machZehnder';
      fibGroup.visible = state.station === 'fiber';
      resGroup.visible = state.station === 'resonator';

      if (state.station === 'michelson') {
        michBeamMat.color.set(wavelengthToHex(state.michelsonParams.wavelengthNm));
        m2Group.position.x = 1.4 + state.michelsonParams.mirrorDisplacementUm * 0.08;
        drawMichelson(state.michelsonParams, state.michelsonResult);
      } else if (state.station === 'machZehnder') {
        mzBeamMat.color.set(wavelengthToHex(state.machParams.wavelengthNm));
        d1Mat.emissiveIntensity = 0.12 + state.machResult.detector1Intensity * 2.2;
        d2Mat.emissiveIntensity = 0.12 + state.machResult.detector2Intensity * 2.2;
      } else if (state.station === 'fiber') {
        coreMat.color.set(state.fiberResult.isGuided ? 0x5ee8a2 : 0xf07167);
        coreMat.opacity = 0.25 + state.fiberResult.transmittedPowerFraction * 0.7;
        launchRay.rotation.y = (state.fiberParams.launchAngleDeg * Math.PI) / 180;
      } else if (state.station === 'resonator') {
        const halfLen = 0.65 + state.resonatorParams.lengthM * 1.15;
        rMir1.position.set(-halfLen, OPT_Y, 0);
        rFrame1.position.set(-halfLen, OPT_Y, 0);
        rMir2.position.set(halfLen, OPT_Y, 0);
        rFrame2.position.set(halfLen, OPT_Y, 0);
        waistMesh.scale.set(1, halfLen / 1.4, 1);
        const pulse = 0.45 + 0.12 * Math.sin(elapsed * 4);
        waistMat.color.set(state.resonatorResult.isStable ? 0x5ee8a2 : 0xf07167);
        waistMat.opacity = state.resonatorResult.isStable ? pulse : 0.28;
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
