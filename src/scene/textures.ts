import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Deterministic pseudo-random generator for reproducible procedural grain
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  terrazzoColor: THREE.CanvasTexture;
  terrazzoRough: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  walnutColor: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  brushedBump: THREE.CanvasTexture;
  benchColor: THREE.CanvasTexture;
  benchRough: THREE.CanvasTexture;
  skylightColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dustSprite: THREE.CanvasTexture;
  screenAChart: THREE.CanvasTexture;
  screenBChart: THREE.CanvasTexture;
  screenCChart: THREE.CanvasTexture;
  wallCharts: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture];
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): TextureBundle {
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Polished Dark Terrazzo Floor with Geometric Art Deco Brass Inlays
  const [terC, tc] = makeCanvas(1024, 1024);
  const [terR, tr] = makeCanvas(512, 512);
  tc.fillStyle = '#121821';
  tc.fillRect(0, 0, 1024, 1024);
  tr.fillStyle = '#4c4c4c'; // ~0.30 base roughness
  tr.fillRect(0, 0, 512, 512);

  const randTer = mulberry32(1934);
  const chipPalette = ['#1d2633', '#27303d', '#333b45', '#17202b', '#4d4638', '#8d754a'];
  for (let i = 0; i < 6200; i++) {
    const x = randTer() * 1024;
    const y = randTer() * 1024;
    const size = 1 + randTer() * 4.2;
    const col = chipPalette[Math.floor(randTer() * (randTer() > 0.94 ? chipPalette.length : 4))];
    tc.fillStyle = col;
    tc.beginPath();
    tc.moveTo(x, y);
    tc.lineTo(x + size, y + randTer() * size * 0.6);
    tc.lineTo(x + size * 0.4, y + size);
    tc.closePath();
    tc.fill();

    const rVal = 40 + Math.floor(randTer() * 55);
    tr.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    tr.fillRect(x * 0.5, y * 0.5, 2.2, 2.2);
  }
  // Art Deco geometric brass inlays aligned to room center
  tc.strokeStyle = 'rgba(205, 166, 94, 0.52)';
  tc.lineWidth = 4;
  tc.strokeRect(46, 46, 932, 932);
  tc.strokeStyle = 'rgba(205, 166, 94, 0.30)';
  tc.lineWidth = 2;
  tc.strokeRect(72, 72, 880, 880);
  // Concentric brass compass rings around center pedestal
  const cx = 512;
  const cy = 512;
  [210, 290, 395].forEach((r, idx) => {
    tc.strokeStyle = idx === 1 ? 'rgba(212, 173, 100, 0.55)' : 'rgba(205, 166, 94, 0.25)';
    tc.lineWidth = idx === 1 ? 3 : 1.5;
    tc.beginPath();
    tc.arc(cx, cy, r, 0, Math.PI * 2);
    tc.stroke();
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    tc.strokeStyle = 'rgba(205, 166, 94, 0.20)';
    tc.lineWidth = 1.5;
    tc.beginPath();
    tc.moveTo(cx + Math.cos(a) * 210, cy + Math.sin(a) * 210);
    tc.lineTo(cx + Math.cos(a) * 435, cy + Math.sin(a) * 435);
    tc.stroke();
  }
  // Corner diamond rosettes
  [
    [80, 80],
    [944, 80],
    [80, 944],
    [944, 944],
  ].forEach(([dx, dy]) => {
    tc.fillStyle = 'rgba(205, 166, 94, 0.45)';
    tc.beginPath();
    tc.moveTo(dx, dy - 18);
    tc.lineTo(dx + 18, dy);
    tc.lineTo(dx, dy + 18);
    tc.lineTo(dx - 18, dy);
    tc.closePath();
    tc.fill();
  });

  const terrazzoColor = track(finalizeTexture(terC, true, maxAnisotropy));
  const terrazzoRough = track(finalizeTexture(terR, false, maxAnisotropy));

  // 2. Dark Prussian Blue Architectural Wall Panels
  const [wallC, wc] = makeCanvas(512, 512);
  const [wallB, wb] = makeCanvas(512, 512);
  const wGrad = wc.createLinearGradient(0, 0, 0, 512);
  wGrad.addColorStop(0, '#101d30');
  wGrad.addColorStop(0.55, '#15253c');
  wGrad.addColorStop(1, '#0d1726');
  wc.fillStyle = wGrad;
  wc.fillRect(0, 0, 512, 512);
  wb.fillStyle = '#808080';
  wb.fillRect(0, 0, 512, 512);

  const randWall = mulberry32(4211);
  for (let i = 0; i < 2400; i++) {
    const x = randWall() * 512;
    const y = randWall() * 512;
    const r = 4 + randWall() * 14;
    const alpha = 0.012 + randWall() * 0.018;
    wc.fillStyle = randWall() > 0.5 ? `rgba(140,175,215,${alpha})` : `rgba(4,9,16,${alpha})`;
    wc.beginPath();
    wc.arc(x, y, r, 0, Math.PI * 2);
    wc.fill();
    const bv = 122 + Math.floor(randWall() * 14);
    wb.fillStyle = `rgb(${bv},${bv},${bv})`;
    wb.fillRect(x, y, 3, 3);
  }
  // Subtle Art Deco vertical panel border lines & brass pinlines
  wc.strokeStyle = 'rgba(205, 166, 94, 0.28)';
  wc.lineWidth = 2;
  wc.strokeRect(20, 20, 472, 472);
  wc.strokeStyle = 'rgba(205, 166, 94, 0.14)';
  wc.lineWidth = 1;
  wc.strokeRect(32, 32, 448, 448);
  // Subtle stepped top deco motif
  wc.strokeStyle = 'rgba(212, 173, 100, 0.34)';
  wc.beginPath();
  wc.moveTo(190, 20);
  wc.lineTo(220, 46);
  wc.lineTo(256, 32);
  wc.lineTo(292, 46);
  wc.lineTo(322, 20);
  wc.stroke();

  const wallColor = track(finalizeTexture(wallC, true, maxAnisotropy, 3, 1));
  const wallBump = track(finalizeTexture(wallB, false, maxAnisotropy, 3, 1));

  // 3. Dark Walnut Wood Grain
  const [walC, wlc] = makeCanvas(512, 256);
  const [walB, wlb] = makeCanvas(512, 256);
  wlc.fillStyle = '#2d1c13';
  wlc.fillRect(0, 0, 512, 256);
  wlb.fillStyle = '#808080';
  wlb.fillRect(0, 0, 512, 256);
  const randWal = mulberry32(8871);
  for (let y = 0; y < 256; y += 2) {
    const wave = Math.sin(y * 0.12) * 14 + Math.sin(y * 0.03) * 8;
    const tone = Math.floor(randWal() * 18);
    wlc.strokeStyle = `rgba(${68 + tone}, ${40 + Math.floor(tone * 0.6)}, ${24 + Math.floor(tone * 0.4)}, 0.45)`;
    wlc.lineWidth = 1.5 + randWal() * 2;
    wlc.beginPath();
    wlc.moveTo(0, y);
    wlc.bezierCurveTo(170, y + wave * 0.3, 340, y - wave * 0.3, 512, y);
    wlc.stroke();

    const bv = 105 + Math.floor(randWal() * 48);
    wlb.strokeStyle = `rgb(${bv},${bv},${bv})`;
    wlb.lineWidth = 1.5;
    wlb.beginPath();
    wlb.moveTo(0, y);
    wlb.lineTo(512, y);
    wlb.stroke();
  }
  const walnutColor = track(finalizeTexture(walC, true, maxAnisotropy, 2, 1));
  const walnutBump = track(finalizeTexture(walB, false, maxAnisotropy, 2, 1));

  // 4. Anisotropic Brushed Metal Bump
  const [brB, brc] = makeCanvas(256, 256);
  brc.fillStyle = '#808080';
  brc.fillRect(0, 0, 256, 256);
  const randBr = mulberry32(5512);
  for (let y = 0; y < 256; y++) {
    const v = 95 + Math.floor(randBr() * 68);
    brc.fillStyle = `rgb(${v},${v},${v})`;
    brc.fillRect(0, y, 256, 1);
  }
  const brushedBump = track(finalizeTexture(brB, false, maxAnisotropy, 2, 2));

  // 5. Engraved Optical Bench Surface (9.2m x 5.4m mapped 1:1)
  const [benC, bc] = makeCanvas(1024, 600);
  const [benR, br] = makeCanvas(512, 300);
  bc.fillStyle = '#15191f';
  bc.fillRect(0, 0, 1024, 600);
  br.fillStyle = '#8c8c8c';
  br.fillRect(0, 0, 512, 300);

  // Subtle machined slate sheen variation
  const randBen = mulberry32(3091);
  for (let i = 0; i < 4000; i++) {
    const x = randBen() * 1024;
    const y = randBen() * 600;
    bc.fillStyle = randBen() > 0.5 ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.05)';
    bc.fillRect(x, y, 8 + randBen() * 16, 1);
  }
  // Fine precision mounting grid (every ~0.5m)
  const pxPerMeterX = 1024 / 9.2;
  const pxPerMeterZ = 600 / 5.4;
  const toBX = (x: number) => 512 + x * pxPerMeterX;
  const toBZ = (z: number) => 300 + z * pxPerMeterZ;

  bc.strokeStyle = 'rgba(205, 166, 94, 0.16)';
  bc.lineWidth = 1;
  for (let x = -4; x <= 4; x += 0.5) {
    const px = toBX(x);
    bc.beginPath();
    bc.moveTo(px, 16);
    bc.lineTo(px, 584);
    bc.stroke();
  }
  for (let z = -2.5; z <= 2.5; z += 0.5) {
    const pz = toBZ(z);
    bc.beginPath();
    bc.moveTo(16, pz);
    bc.lineTo(1008, pz);
    bc.stroke();
  }
  // Optical bench breadboard tapped holes
  bc.fillStyle = 'rgba(4, 6, 10, 0.85)';
  for (let x = -4.25; x <= 4.25; x += 0.25) {
    for (let z = -2.25; z <= 2.25; z += 0.25) {
      bc.beginPath();
      bc.arc(toBX(x), toBZ(z), 1.4, 0, Math.PI * 2);
      bc.fill();
    }
  }
  // Engraved brass perimeter border + scale ticks
  bc.strokeStyle = 'rgba(212, 173, 100, 0.62)';
  bc.lineWidth = 3;
  bc.strokeRect(18, 18, 988, 564);

  bc.fillStyle = 'rgba(218, 186, 122, 0.72)';
  bc.font = '500 12px monospace';
  bc.textAlign = 'center';
  for (let x = -4; x <= 4; x += 1) {
    bc.fillText(`${x >= 0 ? '+' : ''}${x.toFixed(0)}m`, toBX(x), 576);
  }

  // Central Goniometer Protractor Ring centered right beneath prism at (0, 0.15)
  const gx = toBX(0);
  const gz = toBZ(0.15);
  bc.strokeStyle = 'rgba(218, 182, 108, 0.58)';
  bc.lineWidth = 2;
  bc.beginPath();
  bc.arc(gx, gz, 108, 0, Math.PI * 2);
  bc.stroke();
  bc.strokeStyle = 'rgba(218, 182, 108, 0.32)';
  bc.lineWidth = 1.2;
  bc.beginPath();
  bc.arc(gx, gz, 148, 0, Math.PI * 2);
  bc.stroke();
  for (let deg = 0; deg < 360; deg += 5) {
    const a = (deg * Math.PI) / 180;
    const inner = deg % 30 === 0 ? 94 : deg % 15 === 0 ? 100 : 104;
    bc.strokeStyle = deg % 30 === 0 ? 'rgba(235, 200, 130, 0.75)' : 'rgba(212, 173, 100, 0.38)';
    bc.lineWidth = deg % 30 === 0 ? 2 : 1;
    bc.beginPath();
    bc.moveTo(gx + Math.cos(a) * inner, gz + Math.sin(a) * inner);
    bc.lineTo(gx + Math.cos(a) * 108, gz + Math.sin(a) * 108);
    bc.stroke();
    if (deg % 45 === 0) {
      bc.fillStyle = 'rgba(235, 200, 130, 0.72)';
      bc.font = '500 11px monospace';
      bc.fillText(`${deg}°`, gx + Math.cos(a) * 126, gz + Math.sin(a) * 126 + 4);
    }
  }
  // Engraved optical axis hairline
  bc.strokeStyle = 'rgba(235, 200, 130, 0.36)';
  bc.setLineDash([8, 6]);
  bc.beginPath();
  bc.moveTo(toBX(-4.2), gz);
  bc.lineTo(toBX(4.2), gz);
  bc.stroke();
  bc.setLineDash([]);

  const benchColor = track(finalizeTexture(benC, true, maxAnisotropy));
  const benchRough = track(finalizeTexture(benR, false, maxAnisotropy));

  // 6. Ribbed-Glass Daylight Skylight
  const [skyC, sc] = makeCanvas(512, 512);
  const sGrad = sc.createRadialGradient(256, 256, 40, 256, 256, 360);
  sGrad.addColorStop(0, '#fff9eb');
  sGrad.addColorStop(0.55, '#d8e4f0');
  sGrad.addColorStop(1, '#50647c');
  sc.fillStyle = sGrad;
  sc.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 12) {
    sc.fillStyle = 'rgba(255,255,255,0.28)';
    sc.fillRect(x, 0, 4, 512);
    sc.fillStyle = 'rgba(18,28,44,0.22)';
    sc.fillRect(x + 6, 0, 2, 512);
  }
  const skylightColor = track(finalizeTexture(skyC, true, maxAnisotropy));

  // 7. Soft Radial Contact Shadow Disc
  const [csC, csc] = makeCanvas(128, 128);
  const cGrad = csc.createRadialGradient(64, 64, 4, 64, 64, 62);
  cGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
  cGrad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  cGrad.addColorStop(1, 'rgba(0,0,0,0.0)');
  csc.fillStyle = cGrad;
  csc.fillRect(0, 0, 128, 128);
  const contactShadow = track(finalizeTexture(csC, true, 1));

  // 8. Soft Dust Particle Sprite
  const [dpC, dpc] = makeCanvas(64, 64);
  const dGrad = dpc.createRadialGradient(32, 32, 0, 32, 32, 30);
  dGrad.addColorStop(0, 'rgba(255, 246, 224, 1.0)');
  dGrad.addColorStop(0.35, 'rgba(255, 238, 200, 0.45)');
  dGrad.addColorStop(1, 'rgba(255, 230, 180, 0.0)');
  dpc.fillStyle = dGrad;
  dpc.fillRect(0, 0, 64, 64);
  const dustSprite = track(finalizeTexture(dpC, true, 1));

  // 9. Projection Screen Charts (A: Spectrum Scale, B: Focal Reticle, C: Target Bullseye)
  const buildScreenChart = (variant: 'A' | 'B' | 'C') => {
    const [can, ctx] = makeCanvas(768, 480);
    // Matte smoked ivory-slate porcelain screen so bright coloured rays read vividly
    ctx.fillStyle = '#181e28';
    ctx.fillRect(0, 0, 768, 480);
    const vignette = ctx.createRadialGradient(384, 240, 60, 384, 240, 440);
    vignette.addColorStop(0, '#222936');
    vignette.addColorStop(1, '#121720');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 768, 480);

    // Subtle millimetric grid
    ctx.strokeStyle = 'rgba(212, 173, 100, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 48; x < 768; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 456);
      ctx.stroke();
    }
    for (let y = 24; y < 480; y += 36) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(744, y);
      ctx.stroke();
    }

    // Outer engraved frame
    ctx.strokeStyle = 'rgba(212, 173, 100, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(22, 22, 724, 436);

    ctx.fillStyle = 'rgba(225, 195, 132, 0.85)';
    ctx.font = '600 18px Georgia, serif';
    ctx.textAlign = 'center';

    if (variant === 'A') {
      ctx.fillText('SCREEN I  ·  SPECTRAL DISPERSION SCALE', 384, 56);
      // Horizontal wavelength axis ticks
      ctx.strokeStyle = 'rgba(235, 204, 140, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(74, 392);
      ctx.lineTo(694, 392);
      ctx.stroke();
      const marks = ['400', '450', '500', '550', '600', '650', '700 nm'];
      marks.forEach((m, i) => {
        const mx = 74 + (i / (marks.length - 1)) * 620;
        ctx.beginPath();
        ctx.moveTo(mx, 378);
        ctx.lineTo(mx, 392);
        ctx.stroke();
        ctx.font = '500 14px monospace';
        ctx.fillText(m, mx, 418);
      });
      // Center horizontal optical datum line
      ctx.strokeStyle = 'rgba(235, 204, 140, 0.35)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(48, 240);
      ctx.lineTo(720, 240);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (variant === 'B') {
      ctx.fillText('SCREEN II  ·  FOCAL IMAGE PLANE', 384, 56);
      ctx.strokeStyle = 'rgba(235, 204, 140, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(384, 88);
      ctx.lineTo(384, 410);
      ctx.moveTo(100, 240);
      ctx.lineTo(668, 240);
      ctx.stroke();
      [42, 92, 142].forEach((r) => {
        ctx.beginPath();
        ctx.arc(384, 240, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.font = '500 14px monospace';
      ctx.fillText('1/f = 1/dₒ + 1/dᵢ', 384, 434);
    } else {
      ctx.fillText('SCREEN III  ·  ALIGNMENT TARGET', 384, 56);
      [28, 68, 112, 158].forEach((r, idx) => {
        ctx.strokeStyle = idx === 0 ? 'rgba(255, 218, 128, 0.92)' : 'rgba(212, 173, 100, 0.5)';
        ctx.lineWidth = idx === 0 ? 4 : 2;
        ctx.beginPath();
        ctx.arc(384, 240, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.strokeStyle = 'rgba(235, 204, 140, 0.48)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(180, 240);
      ctx.lineTo(588, 240);
      ctx.moveTo(384, 80);
      ctx.lineTo(384, 400);
      ctx.stroke();
    }
    return track(finalizeTexture(can, true, maxAnisotropy));
  };

  // 10. Three Framed Scientific Wall Charts
  const makeWallChart = (
    title: string,
    subtitle: string,
    drawFn: (ctx: CanvasRenderingContext2D) => void
  ) => {
    const [can, ctx] = makeCanvas(640, 440);
    ctx.fillStyle = '#0e1726';
    ctx.fillRect(0, 0, 640, 440);
    ctx.strokeStyle = 'rgba(212, 173, 100, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 604, 404);
    ctx.strokeStyle = 'rgba(212, 173, 100, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(28, 28, 584, 384);

    ctx.fillStyle = '#e7c985';
    ctx.font = '600 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 320, 68);
    ctx.fillStyle = '#9aa6b5';
    ctx.font = '400 13px monospace';
    ctx.fillText(subtitle, 320, 92);

    drawFn(ctx);
    return track(finalizeTexture(can, true, maxAnisotropy));
  };

  const chartSnell = makeWallChart(
    'TABULA I  ·  LAW OF REFRACTION',
    'n₁ sin θ₁ = n₂ sin θ₂   |   CRITICAL ANGLE sin θc = n₂ / n₁',
    (ctx) => {
      // Medium boundary
      ctx.fillStyle = 'rgba(54, 105, 165, 0.20)';
      ctx.fillRect(90, 235, 460, 145);
      ctx.strokeStyle = 'rgba(212, 173, 100, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(90, 235);
      ctx.lineTo(550, 235);
      ctx.stroke();
      // Normal
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(235, 224, 198, 0.48)';
      ctx.beginPath();
      ctx.moveTo(320, 120);
      ctx.lineTo(320, 380);
      ctx.stroke();
      ctx.setLineDash([]);
      // Incident ray
      ctx.strokeStyle = '#fff5d8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(155, 128);
      ctx.lineTo(320, 235);
      ctx.stroke();
      // Dispersed refracted rays
      ['#ff4444', '#ffd93b', '#38f56a', '#3d7bff', '#a24dff'].forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(320, 235);
        ctx.lineTo(445 - i * 16, 378);
        ctx.stroke();
      });
    }
  );

  const chartCauchy = makeWallChart(
    'TABULA II  ·  CAUCHY DISPERSION',
    'n(λ) = A + B / λ²   |   λ ∈ [410, 680] nm',
    (ctx) => {
      ctx.strokeStyle = 'rgba(212, 173, 100, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(95, 130);
      ctx.lineTo(95, 365);
      ctx.lineTo(555, 365);
      ctx.stroke();
      const curves = [
        { col: '#f2ca78', y0: 155, y1: 215, label: 'N-SF11 Flint' },
        { col: '#7fd0ff', y0: 235, y1: 270, label: 'N-BK7 Crown' },
        { col: '#a4b2c5', y0: 295, y1: 318, label: 'Fused Silica' },
      ];
      curves.forEach((cv) => {
        ctx.strokeStyle = cv.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          const x = 95 + t * 440;
          const y = cv.y0 + (cv.y1 - cv.y0) * Math.pow(t, 0.52);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = cv.col;
        ctx.font = '500 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(cv.label, 420, cv.y1 - 8);
      });
    }
  );

  const chartLens = makeWallChart(
    'TABULA III  ·  THIN-LENS CONJUGATE',
    '1 / f = 1 / dₒ + 1 / dᵢ   |   m = −dᵢ / dₒ',
    (ctx) => {
      // Optical axis
      ctx.strokeStyle = 'rgba(212, 173, 100, 0.45)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(75, 245);
      ctx.lineTo(565, 245);
      ctx.stroke();
      ctx.setLineDash([]);
      // Biconvex lens profile
      ctx.strokeStyle = '#9fd7ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(320, 245, 16, 105, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Rays
      ctx.strokeStyle = '#fff5d8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(115, 185);
      ctx.lineTo(320, 185);
      ctx.lineTo(510, 315);
      ctx.moveTo(115, 185);
      ctx.lineTo(320, 245);
      ctx.lineTo(510, 315);
      ctx.stroke();
      ctx.fillStyle = '#e7c985';
      ctx.beginPath();
      ctx.arc(415, 245, 4, 0, Math.PI * 2);
      ctx.arc(225, 245, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '500 13px monospace';
      ctx.fillText('F', 225, 268);
      ctx.fillText("F'", 415, 268);
    }
  );

  return {
    terrazzoColor,
    terrazzoRough,
    wallColor,
    wallBump,
    walnutColor,
    walnutBump,
    brushedBump,
    benchColor,
    benchRough,
    skylightColor,
    contactShadow,
    dustSprite,
    screenAChart: buildScreenChart('A'),
    screenBChart: buildScreenChart('B'),
    screenCChart: buildScreenChart('C'),
    wallCharts: [chartSnell, chartCauchy, chartLens],
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
