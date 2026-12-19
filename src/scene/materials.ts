import * as THREE from 'three';
import type { TextureBundle } from './textures';

export interface MaterialLibrary {
  brass: THREE.MeshPhysicalMaterial;
  brassBright: THREE.MeshPhysicalMaterial;
  agedCopper: THREE.MeshStandardMaterial;
  blackenedSteel: THREE.MeshStandardMaterial;
  machinedRail: THREE.MeshPhysicalMaterial;
  mirrorSurface: THREE.MeshPhysicalMaterial;
  walnut: THREE.MeshStandardMaterial;
  terrazzo: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  wallDark: THREE.MeshStandardMaterial;
  benchTop: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  prismGlass: THREE.MeshPhysicalMaterial;
  lensGlass: THREE.MeshPhysicalMaterial;
  cabinetGlass: THREE.MeshPhysicalMaterial;
  skylight: THREE.MeshStandardMaterial;
  screenA: THREE.MeshStandardMaterial;
  screenB: THREE.MeshStandardMaterial;
  screenC: THREE.MeshStandardMaterial;
  filamentGlow: THREE.MeshStandardMaterial;
  selectionRing: THREE.MeshBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  textures: TextureBundle,
  isSoftwareGl: boolean
): MaterialLibrary {
  const created: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    created.push(m);
    return m;
  };

  const brass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xc9a056,
      metalness: 0.94,
      roughness: 0.24,
      bumpMap: textures.brushedBump,
      bumpScale: 0.004,
      anisotropy: isSoftwareGl ? 0 : 0.72,
      envMapIntensity: 1.25,
    })
  );

  const brassBright = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xe2be72,
      metalness: 0.96,
      roughness: 0.16,
      clearcoat: 0.25,
      envMapIntensity: 1.4,
    })
  );

  const agedCopper = reg(
    new THREE.MeshStandardMaterial({
      color: 0x9b5a3c,
      metalness: 0.88,
      roughness: 0.36,
      bumpMap: textures.brushedBump,
      bumpScale: 0.005,
      envMapIntensity: 1.0,
    })
  );

  const blackenedSteel = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      metalness: 0.82,
      roughness: 0.44,
      bumpMap: textures.brushedBump,
      bumpScale: 0.003,
      envMapIntensity: 0.95,
    })
  );

  const machinedRail = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xaab4c0,
      metalness: 0.94,
      roughness: 0.18,
      bumpMap: textures.brushedBump,
      bumpScale: 0.003,
      anisotropy: isSoftwareGl ? 0 : 0.8,
      envMapIntensity: 1.2,
    })
  );

  const mirrorSurface = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f8ff,
      metalness: 1.0,
      roughness: 0.03,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.75,
    })
  );

  const walnut = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.walnutColor,
      bumpMap: textures.walnutBump,
      bumpScale: 0.008,
      metalness: 0.05,
      roughness: 0.46,
    })
  );

  const terrazzo = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.terrazzoColor,
      roughnessMap: textures.terrazzoRough,
      metalness: 0.12,
      roughness: 0.34,
      envMapIntensity: 0.9,
    })
  );

  const wall = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.wallColor,
      bumpMap: textures.wallBump,
      bumpScale: 0.006,
      metalness: 0.04,
      roughness: 0.78,
    })
  );

  const wallDark = reg(
    new THREE.MeshStandardMaterial({
      color: 0x0d1522,
      metalness: 0.06,
      roughness: 0.74,
    })
  );

  const benchTop = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.benchColor,
      roughnessMap: textures.benchRough,
      metalness: 0.32,
      roughness: 0.56,
      envMapIntensity: 0.85,
    })
  );

  const ceramic = reg(
    new THREE.MeshStandardMaterial({
      color: 0xd8d1c2,
      metalness: 0.02,
      roughness: 0.32,
    })
  );

  // Optical glass: real physical transmission on GPUs, crisp Fresnel glass fallback on software WebGL
  const prismGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xf0f7ff,
      metalness: 0.02,
      roughness: 0.03,
      transmission: isSoftwareGl ? 0 : 0.94,
      thickness: 1.4,
      ior: 1.72,
      iridescence: 0.55,
      iridescenceIOR: 1.38,
      iridescenceThicknessMinimum: 180,
      iridescenceThicknessMaximum: 480,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: isSoftwareGl ? 0.36 : 1.0,
      depthWrite: !isSoftwareGl,
      envMapIntensity: 1.65,
      attenuationColor: new THREE.Color(0xeef6ff),
      attenuationDistance: 4.0,
    })
  );

  const lensGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8f4ff,
      metalness: 0.02,
      roughness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.92,
      thickness: 0.6,
      ior: 1.52,
      clearcoat: 1.0,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 1.0,
      depthWrite: !isSoftwareGl,
      envMapIntensity: 1.5,
    })
  );

  const cabinetGlass = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xd8ecfa,
      metalness: 0.0,
      roughness: 0.06,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      clearcoat: 1.0,
      envMapIntensity: 1.1,
      side: THREE.DoubleSide,
    })
  );

  const skylight = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.skylightColor,
      emissive: 0xdde8f8,
      emissiveMap: textures.skylightColor,
      emissiveIntensity: 1.15,
      roughness: 0.28,
      metalness: 0.05,
    })
  );

  const screenA = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.screenAChart,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const screenB = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.screenBChart,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const screenC = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.screenCChart,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const filamentGlow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      emissive: 0xffebb8,
      emissiveIntensity: 2.2,
      roughness: 0.1,
    })
  );

  const selectionRing = reg(
    new THREE.MeshBasicMaterial({
      color: 0xf1c770,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const contactShadow = reg(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );

  return {
    brass,
    brassBright,
    agedCopper,
    blackenedSteel,
    machinedRail,
    mirrorSurface,
    walnut,
    terrazzo,
    wall,
    wallDark,
    benchTop,
    ceramic,
    prismGlass,
    lensGlass,
    cabinetGlass,
    skylight,
    screenA,
    screenB,
    screenC,
    filamentGlow,
    selectionRing,
    contactShadow,
    dispose: () => {
      created.forEach((m) => m.dispose());
    },
  };
}
