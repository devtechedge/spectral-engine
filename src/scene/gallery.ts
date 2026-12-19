import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { TextureBundle } from './textures';
import { GALLERY } from '../optics/tracer';
import {
  createCausticProjectionMaterial,
  createLightShaftMaterial,
} from '../shaders/opticalShaders';

export interface GalleryHandle {
  group: THREE.Group;
  suspensionRig: THREE.Group;
  lightShaftMat: THREE.ShaderMaterial;
  causticMat: THREE.ShaderMaterial;
  dustPoints: THREE.Points;
  dustBasePositions: Float32Array;
  dispose: () => void;
}

export function buildArtDecoGallery(
  mats: MaterialLibrary,
  textures: TextureBundle
): GalleryHandle {
  const group = new THREE.Group();
  group.name = 'ArtDecoGallery';
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const W = GALLERY.width; // 18
  const D = GALLERY.depth; // 14
  const H = GALLERY.height; // 8

  // 1. Polished Dark Terrazzo Floor
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), mats.terrazzo);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Subtle brass floor perimeter trim flush at y = 0.015 (polygon offset prevents Z-fighting)
  const trimMat = mats.brass;
  const floorBorderGeo = trackGeo(new THREE.BoxGeometry(W - 1.2, 0.02, 0.08));
  const fbN = new THREE.Mesh(floorBorderGeo, trimMat);
  fbN.position.set(0, 0.01, -D / 2 + 0.6);
  const fbS = fbN.clone();
  fbS.position.set(0, 0.01, D / 2 - 0.6);
  group.add(fbN, fbS);

  // 2. Architectural Walls (Dark Prussian Blue + Baseboards + Cornices)
  const wallBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, H)), mats.wall);
  wallBack.position.set(0, H / 2, -D / 2);
  wallBack.receiveShadow = true;
  group.add(wallBack);

  const wallFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, H)), mats.wall);
  wallFront.position.set(0, H / 2, D / 2);
  wallFront.rotation.y = Math.PI;
  group.add(wallFront);

  const wallLeft = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(D, H)), mats.wall);
  wallLeft.position.set(-W / 2, H / 2, 0);
  wallLeft.rotation.y = Math.PI / 2;
  wallLeft.receiveShadow = true;
  group.add(wallLeft);

  const wallRight = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(D, H)), mats.wall);
  wallRight.position.set(W / 2, H / 2, 0);
  wallRight.rotation.y = -Math.PI / 2;
  wallRight.receiveShadow = true;
  group.add(wallRight);

  // Stepped dark baseboard wainscot & brass dado rail
  const baseGeo = trackGeo(new THREE.BoxGeometry(W, 0.65, 0.14));
  const dadoGeo = trackGeo(new THREE.BoxGeometry(W, 0.04, 0.18));
  for (const zSign of [-1, 1]) {
    const base = new THREE.Mesh(baseGeo, mats.wallDark);
    base.position.set(0, 0.325, zSign * (D / 2 - 0.07));
    const dado = new THREE.Mesh(dadoGeo, mats.brass);
    dado.position.set(0, 0.67, zSign * (D / 2 - 0.09));
    group.add(base, dado);
  }
  const sideBaseGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.65, D));
  const sideDadoGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.04, D));
  for (const xSign of [-1, 1]) {
    const base = new THREE.Mesh(sideBaseGeo, mats.wallDark);
    base.position.set(xSign * (W / 2 - 0.07), 0.325, 0);
    const dado = new THREE.Mesh(sideDadoGeo, mats.brass);
    dado.position.set(xSign * (W / 2 - 0.09), 0.67, 0);
    group.add(base, dado);
  }

  // 3. Instanced Art Deco Fluted Pilasters along walls
  const pilasterPositions: { x: number; z: number; rotY: number }[] = [];
  for (let x = -7.2; x <= 7.21; x += 3.6) {
    pilasterPositions.push({ x, z: -D / 2 + 0.18, rotY: 0 });
    pilasterPositions.push({ x, z: D / 2 - 0.18, rotY: Math.PI });
  }
  for (let z = -4.2; z <= 4.21; z += 4.2) {
    pilasterPositions.push({ x: -W / 2 + 0.18, z, rotY: Math.PI / 2 });
    pilasterPositions.push({ x: W / 2 - 0.18, z, rotY: -Math.PI / 2 });
  }

  const pilasterBodyGeo = trackGeo(new THREE.BoxGeometry(0.46, H - 0.8, 0.28));
  const pilasterCapGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.22, 0.38));
  const pilasterStripGeo = trackGeo(new THREE.BoxGeometry(0.06, H - 1.4, 0.31));

  const pilasterInst = new THREE.InstancedMesh(
    pilasterBodyGeo,
    mats.wallDark,
    pilasterPositions.length
  );
  const capInst = new THREE.InstancedMesh(
    pilasterCapGeo,
    mats.brass,
    pilasterPositions.length
  );
  const stripInst = new THREE.InstancedMesh(
    pilasterStripGeo,
    mats.brass,
    pilasterPositions.length
  );
  const dummy = new THREE.Object3D();
  pilasterPositions.forEach((p, idx) => {
    dummy.position.set(p.x, (H - 0.8) / 2 + 0.4, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pilasterInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, H - 0.42, p.z);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, H / 2, p.z);
    dummy.updateMatrix();
    stripInst.setMatrixAt(idx, dummy.matrix);
  });
  pilasterInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  stripInst.instanceMatrix.needsUpdate = true;
  pilasterInst.computeBoundingSphere();
  capInst.computeBoundingSphere();
  stripInst.computeBoundingSphere();
  group.add(pilasterInst, capInst, stripInst);

  // 4. Coffered Dark Ceiling & Ribbed-Glass Daylight Skylight Oculus
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W, D)), mats.wallDark);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  group.add(ceiling);

  // Perimeter stepped ceiling cornice
  const cornGeoX = trackGeo(new THREE.BoxGeometry(W, 0.38, 0.45));
  const cornGeoZ = trackGeo(new THREE.BoxGeometry(0.45, 0.38, D));
  for (const s of [-1, 1]) {
    const cx = new THREE.Mesh(cornGeoX, mats.wallDark);
    cx.position.set(0, H - 0.19, s * (D / 2 - 0.22));
    const cz = new THREE.Mesh(cornGeoZ, mats.wallDark);
    cz.position.set(s * (W / 2 - 0.22), H - 0.19, 0);
    group.add(cx, cz);
  }

  // Skylight frame & ribbed glass panel
  const skyW = 6.2;
  const skyD = 4.0;
  const skyPanel = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(skyW, skyD)), mats.skylight);
  skyPanel.rotation.x = Math.PI / 2;
  skyPanel.position.set(0, H - 0.08, 0.15);
  group.add(skyPanel);

  // Brass skylight perimeter frame + Art Deco mullion bars
  const frameX = trackGeo(new THREE.BoxGeometry(skyW + 0.36, 0.22, 0.2));
  const frameZ = trackGeo(new THREE.BoxGeometry(0.2, 0.22, skyD + 0.36));
  const fx1 = new THREE.Mesh(frameX, mats.brass);
  fx1.position.set(0, H - 0.15, 0.15 - skyD / 2 - 0.08);
  const fx2 = fx1.clone();
  fx2.position.set(0, H - 0.15, 0.15 + skyD / 2 + 0.08);
  const fz1 = new THREE.Mesh(frameZ, mats.brass);
  fz1.position.set(-skyW / 2 - 0.08, H - 0.15, 0.15);
  const fz2 = fz1.clone();
  fz2.position.set(skyW / 2 + 0.08, H - 0.15, 0.15);
  group.add(fx1, fx2, fz1, fz2);

  for (let mx = -1.8; mx <= 1.81; mx += 1.2) {
    const mullion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.14, skyD)),
      mats.blackenedSteel
    );
    mullion.position.set(mx, H - 0.14, 0.15);
    group.add(mullion);
  }
  const crossMullion = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(skyW, 0.14, 0.09)),
    mats.blackenedSteel
  );
  crossMullion.position.set(0, H - 0.14, 0.15);
  group.add(crossMullion);

  // Monumental overhead brass suspension collar + 4 tension rods connecting EXACTLY to the gimbal crown ring
  const rigZ = 0.35;
  const ceilCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.24, 0.06, 14, 48)),
    mats.brass
  );
  ceilCollar.rotation.x = Math.PI / 2;
  ceilCollar.position.set(0, H - 0.22, rigZ);
  group.add(ceilCollar);

  const suspensionRig = new THREE.Group();
  suspensionRig.name = 'PrismSuspensionRig';

  // Lower gimbal crown ring seated flush at the apex of the outer meridian ring (y = 3.17)
  const crownY = 3.17;
  const crownRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.46, 0.04, 12, 36)),
    mats.brassBright
  );
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.set(0, crownY, rigZ);
  suspensionRig.add(crownRing);

  // 4 slanted tension rods linking ceilCollar (r=1.24, y=7.78) to crownRing (r=0.46, y=3.17)
  const upVec = new THREE.Vector3(0, 1, 0);
  const pTop = new THREE.Vector3();
  const pBot = new THREE.Vector3();
  const dirVec = new THREE.Vector3();
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    pTop.set(Math.cos(ang) * 1.24, H - 0.22, rigZ + Math.sin(ang) * 1.24);
    pBot.set(Math.cos(ang) * 0.46, crownY, rigZ + Math.sin(ang) * 0.46);
    dirVec.subVectors(pTop, pBot);
    const len = dirVec.length();
    const rod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.02, 0.02, len, 10)),
      mats.brass
    );
    rod.position.addVectors(pTop, pBot).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(upVec, dirVec.normalize());
    suspensionRig.add(rod);
  }
  group.add(suspensionRig);

  // 5. Volumetric Ceiling Light Shaft descending onto the central prism
  const lightShaftMat = trackMat(createLightShaftMaterial());
  lightShaftMat.uniforms.uOpacity.value = 0.175;
  const shaftGeo = trackGeo(new THREE.CylinderGeometry(1.38, 0.46, 6.2, 32, 1, true));
  const shaft = new THREE.Mesh(shaftGeo, lightShaftMat);
  shaft.position.set(0, 4.85, rigZ);
  shaft.renderOrder = 2;
  group.add(shaft);

  // Secondary subtle outer daylight haze cone
  const outerShaftMat = trackMat(createLightShaftMaterial());
  outerShaftMat.uniforms.uOpacity.value = 0.068;
  const outerShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.65, 1.35, 6.8, 32, 1, true)),
    outerShaftMat
  );
  outerShaft.position.set(0, 4.6, rigZ);
  outerShaft.renderOrder = 1;
  group.add(outerShaft);

  // 6. Central Raised Optical Table (top flush at y = 1.05m, footprint 9.2 x 5.4m)
  const tableGroup = new THREE.Group();
  tableGroup.name = 'OpticalTable';
  const tw = GALLERY.tableWidth;
  const td = GALLERY.tableDepth;
  const ty = GALLERY.tableTopY;

  // Engraved anodized steel top plate
  const topSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(tw, 0.11, td)),
    [mats.blackenedSteel, mats.blackenedSteel, mats.benchTop, mats.blackenedSteel, mats.blackenedSteel, mats.blackenedSteel]
  );
  topSlab.position.set(0, ty - 0.055, 0);
  topSlab.receiveShadow = true;
  topSlab.castShadow = true;
  tableGroup.add(topSlab);

  // Dark walnut apron skirt directly under slab
  const apron = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(tw + 0.16, 0.18, td + 0.16)),
    mats.walnut
  );
  apron.position.set(0, ty - 0.19, 0);
  apron.castShadow = true;
  apron.receiveShadow = true;
  tableGroup.add(apron);

  // Brushed brass perimeter bumper band
  const bandX = trackGeo(new THREE.BoxGeometry(tw + 0.22, 0.04, 0.05));
  const bandZ = trackGeo(new THREE.BoxGeometry(0.05, 0.04, td + 0.22));
  for (const s of [-1, 1]) {
    const bx = new THREE.Mesh(bandX, mats.brass);
    bx.position.set(0, ty - 0.12, s * (td / 2 + 0.08));
    const bz = new THREE.Mesh(bandZ, mats.brass);
    bz.position.set(s * (tw / 2 + 0.08), ty - 0.12, 0);
    tableGroup.add(bx, bz);
  }

  // Four sculptural stepped Art Deco pedestal legs grounded flush at y = 0
  const legOffsets: [number, number][] = [
    [-3.6, -1.85],
    [3.6, -1.85],
    [-3.6, 1.85],
    [3.6, 1.85],
  ];
  const footGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.12, 0.92));
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, ty - 0.4, 16));
  const collarGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20));
  legOffsets.forEach(([lx, lz]) => {
    const foot = new THREE.Mesh(footGeo, mats.blackenedSteel);
    foot.position.set(lx, 0.06, lz);
    foot.castShadow = true;
    foot.receiveShadow = true;
    const col = new THREE.Mesh(colGeo, mats.blackenedSteel);
    col.position.set(lx, 0.12 + (ty - 0.4) / 2, lz);
    col.castShadow = true;
    const ringLow = new THREE.Mesh(collarGeo, mats.brass);
    ringLow.position.set(lx, 0.2, lz);
    const ringHi = new THREE.Mesh(collarGeo, mats.brass);
    ringHi.position.set(lx, ty - 0.36, lz);
    const legShadow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.95, 24)),
      mats.contactShadow
    );
    legShadow.rotation.x = -Math.PI / 2;
    legShadow.position.set(lx, 0.015, lz);
    tableGroup.add(foot, col, ringLow, ringHi, legShadow);
  });

  // Central heavy cross-beam plinth linking legs
  const crossRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 0.18, 0.36)),
    mats.blackenedSteel
  );
  crossRail.position.set(0, 0.35, 0);
  tableGroup.add(crossRail);

  const tableShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(tw + 2.2, td + 2.2)),
    mats.contactShadow
  );
  tableShadow.rotation.x = -Math.PI / 2;
  tableShadow.position.set(0, 0.012, 0);
  tableGroup.add(tableShadow);

  group.add(tableGroup);

  // Subtle animated caustic projection decal right beneath central prism on tabletop
  const causticMat = trackMat(createCausticProjectionMaterial());
  const causticPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.1, 2.1)),
    causticMat
  );
  causticPlane.rotation.x = -Math.PI / 2;
  causticPlane.position.set(0, ty + 0.008, rigZ);
  causticPlane.renderOrder = 3;
  group.add(causticPlane);

  // 7. Three Framed Scientific Wall Charts mounted on gallery walls (flanking rear wall cleanly)
  const chartPlacements = [
    { x: -2.85, y: 4.5, z: -D / 2 + 0.12, rotY: 0, tex: textures.wallCharts[1] },
    { x: 2.85, y: 4.5, z: -D / 2 + 0.12, rotY: 0, tex: textures.wallCharts[0] },
    { x: W / 2 - 0.12, y: 3.9, z: 0, rotY: -Math.PI / 2, tex: textures.wallCharts[2] },
  ];
  chartPlacements.forEach((cp) => {
    const cg = new THREE.Group();
    cg.position.set(cp.x, cp.y, cp.z);
    cg.rotation.y = cp.rotY;

    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 2.02, 0.1)), mats.walnut);
    const brassTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.74, 1.86, 0.12)), mats.brass);
    const chartMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: cp.tex,
        roughness: 0.72,
        metalness: 0.06,
      })
    );
    const canvas = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.6, 1.72)), chartMat);
    canvas.position.z = 0.066;

    // Brass Art Deco picture lamp bar above chart
    const lampBar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 12)),
      mats.brassBright
    );
    lampBar.rotation.z = Math.PI / 2;
    lampBar.position.set(0, 1.12, 0.24);
    const lampArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.045, 0.24)),
      mats.brass
    );
    lampArm.position.set(0, 1.12, 0.12);

    cg.add(frame, brassTrim, canvas, lampBar, lampArm);
    group.add(cg);
  });

  // 8. Two Walnut & Glass Display Cabinets against the rear wall
  [-5.95, 5.95].forEach((cx, idx) => {
    const cab = new THREE.Group();
    cab.position.set(cx, 0, -D / 2 + 0.85);

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 1.05, 0.88)), mats.walnut);
    base.position.y = 0.525;
    base.castShadow = true;
    base.receiveShadow = true;
    const brassLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.56, 0.06, 0.92)), mats.brass);
    brassLip.position.y = 1.06;

    const topCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.58, 0.14, 0.94)), mats.walnut);
    topCap.position.y = 2.95;

    // Corner brass vitrine mullions
    const postGeo = trackGeo(new THREE.BoxGeometry(0.055, 1.85, 0.055));
    for (const px of [-1.21, 1.21]) {
      for (const pz of [-0.4, 0.4]) {
        const post = new THREE.Mesh(postGeo, mats.brass);
        post.position.set(px, 1.98, pz);
        cab.add(post);
      }
    }

    // Transparent glass vitrine box (depthWrite false so curios inside stay razor sharp)
    const vitrine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.38, 1.82, 0.78)),
      mats.cabinetGlass
    );
    vitrine.position.y = 1.98;
    vitrine.renderOrder = 4;

    // Mid walnut shelf
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.04, 0.7)), mats.walnut);
    shelf.position.y = 1.92;

    // Miniature optical curios inside cabinet
    const curio1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.025, 10, 28)),
      mats.brassBright
    );
    curio1.position.set(-0.58, 1.44, 0);
    const curio2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 6)),
      mats.lensGlass
    );
    curio2.position.set(0.0, 1.28, 0);
    const curio3 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 16)),
      mats.agedCopper
    );
    curio3.rotation.z = idx === 0 ? 0.35 : -0.35;
    curio3.position.set(0.62, 1.38, 0);

    const upperObj = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.2, 0)),
      mats.prismGlass
    );
    upperObj.position.set(-0.42, 2.28, 0);
    const upperRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 24)),
      mats.brass
    );
    upperRing.rotation.x = Math.PI / 2;
    upperRing.position.set(0.42, 2.28, 0);

    cab.add(base, brassLip, topCap, vitrine, shelf, curio1, curio2, curio3, upperObj, upperRing);
    group.add(cab);
  });

  // 9. Delicate Dust Motes suspended tightly inside illuminated central skylight shaft
  const particleCount = 110;
  const positions = new Float32Array(particleCount * 3);
  const dustBasePositions = new Float32Array(particleCount * 3);
  let seed = 7711;
  const prng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < particleCount; i++) {
    const y = 1.7 + prng() * 5.2;
    const coneR = 0.55 + ((y - 1.5) / 6.0) * 1.15;
    const r = Math.sqrt(prng()) * coneR;
    const theta = prng() * Math.PI * 2;
    const x = Math.cos(theta) * r;
    const z = rigZ + Math.sin(theta) * r;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    dustBasePositions[i * 3] = x;
    dustBasePositions[i * 3 + 1] = y;
    dustBasePositions[i * 3 + 2] = z;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffefc9,
      size: 0.044,
      map: textures.dustSprite,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.renderOrder = 5;
  group.add(dustPoints);

  return {
    group,
    suspensionRig,
    lightShaftMat,
    causticMat,
    dustPoints,
    dustBasePositions,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
