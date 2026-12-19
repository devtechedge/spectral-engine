import test from 'node:test';
import assert from 'node:assert/strict';
import {
  angleBetweenDeg,
  cauchyRefractiveIndex,
  prismMinimumDeviationDeg,
  reflectRay,
  refractRay,
  solveThinLens,
  vec3,
} from '../optics/math';
import {
  OPTICAL_GLASS_PRESETS,
  SPECTRAL_BANDS,
} from '../optics/types';
import {
  computeOptimalPrismYawDeg,
  createPresetConfig,
  traceOpticalSystem,
} from '../optics/tracer';

const approxEqual = (actual: number, expected: number, tol = 1e-3, msg = '') => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${msg} expected ${expected}, got ${actual} (diff ${Math.abs(actual - expected)})`
  );
};

test('Cauchy dispersion produces physically ordered refractive indices', () => {
  const crown = OPTICAL_GLASS_PRESETS.crown;
  const nRed = cauchyRefractiveIndex(680, crown);
  const nYellow = cauchyRefractiveIndex(580, crown);
  const nViolet = cauchyRefractiveIndex(410, crown);

  approxEqual(nYellow, 1.5171, 0.002, 'N-BK7 yellow index');
  assert.ok(nViolet > nYellow && nYellow > nRed, 'Shorter wavelengths bend more');

  const flint = OPTICAL_GLASS_PRESETS.flint;
  const spreadCrown = nViolet - nRed;
  const spreadFlint =
    cauchyRefractiveIndex(410, flint) - cauchyRefractiveIndex(680, flint);
  assert.ok(spreadFlint > spreadCrown * 2, 'Dense flint disperses much wider than crown');
});

test('Vector reflection obeys law of reflection (theta_i = theta_r)', () => {
  const incident = vec3(1, 0, -1);
  const normal = vec3(0, 0, 1);
  const r = reflectRay(incident, normal);

  approxEqual(r.x, Math.SQRT1_2, 1e-5, 'reflected X');
  approxEqual(r.y, 0, 1e-5, 'reflected Y');
  approxEqual(r.z, Math.SQRT1_2, 1e-5, 'reflected Z');
});

test('Snell refraction obeys n1 sin(i) = n2 sin(t)', () => {
  const angleI = Math.PI / 6; // 30 deg
  const incident = vec3(Math.sin(angleI), 0, -Math.cos(angleI));
  const normal = vec3(0, 0, 1);
  const n1 = 1.0;
  const n2 = 1.5;

  const out = refractRay(incident, normal, n1, n2);
  assert.equal(out.tir, false);
  const expectedSinT = (n1 / n2) * Math.sin(angleI);
  const actualSinT = Math.sin((out.refractionDeg * Math.PI) / 180);
  approxEqual(actualSinT, expectedSinT, 1e-4, 'Snell invariant');
});

test('Total internal reflection triggers above critical angle', () => {
  const nGlass = 1.52;
  const criticalDeg = (Math.asin(1 / nGlass) * 180) / Math.PI; // ~41.1 deg
  const angleI = (55 * Math.PI) / 180; // Well above critical angle
  const incident = vec3(Math.sin(angleI), 0, -Math.cos(angleI));
  const normal = vec3(0, 0, 1);

  const out = refractRay(incident, normal, nGlass, 1.0);
  assert.equal(out.tir, true);
  approxEqual(out.criticalAngleDeg ?? 0, criticalDeg, 0.05, 'critical angle');
  approxEqual(out.dir.z, Math.cos(angleI), 1e-4, 'reflected back into medium');
});

test('Minimum deviation matches classical prism formula', () => {
  const deltaCrown = prismMinimumDeviationDeg(60, 1.5167);
  approxEqual(deltaCrown, 38.63, 0.1, 'N-BK7 60° prism minimum deviation');
  const deltaFlint = prismMinimumDeviationDeg(60, 1.7667);
  assert.ok(deltaFlint > 60, 'Dense flint deviates > 60°');
});

test('Thin-lens equation computes real, virtual, and infinity images accurately', () => {
  // 2f object -> 2f image with magnification -1
  const at2f = solveThinLens(2.0, 1.0);
  assert.equal(at2f.isReal, true);
  approxEqual(at2f.imageDistance, 2.0, 1e-4);
  approxEqual(at2f.magnification, -1.0, 1e-4);

  // Inside focal length -> virtual upright magnified image
  const virtualImg = solveThinLens(0.5, 1.0);
  assert.equal(virtualImg.isVirtual, true);
  approxEqual(virtualImg.imageDistance, -1.0, 1e-4);
  approxEqual(virtualImg.magnification, 2.0, 1e-4);

  // At focal point -> collimated at infinity
  const infImg = solveThinLens(1.0, 1.0);
  assert.equal(infImg.isAtInfinity, true);

  // Diverging lens always forms virtual diminished image
  const divImg = solveThinLens(2.0, -1.0);
  assert.equal(divImg.isVirtual, true);
  approxEqual(divImg.imageDistance, -2 / 3, 1e-4);
});

test('Explore mode projects all 7 spectral bands onto Screen A', () => {
  const cfg = createPresetConfig('explore', 'A');
  const sim = traceOpticalSystem(cfg);

  const hitsA = sim.screenHits.filter((h) => h.screenId === 'screenA');
  assert.equal(
    hitsA.length,
    SPECTRAL_BANDS.length,
    `Expected all 7 bands on Screen A, got ${hitsA.length} (spread=${sim.prismMetrics.angularSpreadDeg.toFixed(2)}°, yaw=${cfg.prismYawDeg}°)`
  );
  assert.ok(sim.prismMetrics.angularSpreadDeg > 3.0, 'Flint glass spread > 3 degrees');
  assert.equal(sim.tirOccurred, false);
});

test('Experiment A is completable by rotating prism to minimum deviation', () => {
  const cfg = createPresetConfig('experiments', 'A');
  const initialSim = traceOpticalSystem(cfg);
  assert.equal(initialSim.experimentA.completed, false, 'Starts incomplete');

  const optYaw = computeOptimalPrismYawDeg(1.5167);
  const solvedCfg = { ...cfg, prismYawDeg: optYaw };
  const solvedSim = traceOpticalSystem(solvedCfg);
  assert.equal(solvedSim.experimentA.completed, true, 'Completes at optimal angle');
  assert.ok(angleBetweenDeg(vec3(1, 0, 0), vec3(1, 0, 0)) === 0);
});

test('Experiment B is completable by moving Screen B onto thin-lens image plane', () => {
  const cfg = createPresetConfig('experiments', 'B');
  const initialSim = traceOpticalSystem(cfg);
  assert.equal(initialSim.experimentB.completed, false, 'Starts out of focus');

  const solvedCfg = {
    ...cfg,
    screenBPos: { ...cfg.screenBPos, x: initialSim.thinLens.idealImageX },
  };
  const solvedSim = traceOpticalSystem(solvedCfg);
  assert.equal(solvedSim.experimentB.completed, true, 'Completes at exact image plane');
  assert.ok(solvedSim.thinLens.blurRadius < 0.01);
});

test('Experiment C is completable by orienting Mirror A (-135°) and Mirror B (+45°)', () => {
  const cfg = createPresetConfig('experiments', 'C');
  const initialSim = traceOpticalSystem(cfg);
  assert.equal(initialSim.experimentC.completed, false, 'Starts unaligned');

  const solvedCfg = {
    ...cfg,
    mirrorAYawDeg: -135,
    mirrorBYawDeg: 45,
  };
  const solvedSim = traceOpticalSystem(solvedCfg);
  assert.equal(solvedSim.experimentC.completed, true, 'Beam threads both apertures to bullseye');
  assert.equal(solvedSim.apertures[0].passed, true);
  assert.equal(solvedSim.apertures[1].passed, true);
});

test('All four glass presets obey refractive index ordering across visible spectrum', () => {
  for (const band of SPECTRAL_BANDS) {
    const nSilica = cauchyRefractiveIndex(band.wavelengthNm, OPTICAL_GLASS_PRESETS.fusedSilica);
    const nCrown = cauchyRefractiveIndex(band.wavelengthNm, OPTICAL_GLASS_PRESETS.crown);
    const nFlint = cauchyRefractiveIndex(band.wavelengthNm, OPTICAL_GLASS_PRESETS.flint);
    const nDiamond = cauchyRefractiveIndex(band.wavelengthNm, OPTICAL_GLASS_PRESETS.diamond);
    assert.ok(
      nDiamond > nFlint && nFlint > nCrown && nCrown > nSilica,
      `Expected diamond > flint > crown > silica at ${band.wavelengthNm}nm`
    );
  }
});

test('Extreme prism angles stay numerically finite with no NaN or Infinity segments', () => {
  const base = createPresetConfig('free', 'A');
  for (const glassId of ['crown', 'flint', 'fusedSilica', 'diamond'] as const) {
    for (const yaw of [-35, -20, 0, 20, 40]) {
      const sim = traceOpticalSystem({ ...base, glassId, prismYawDeg: yaw });
      for (const seg of sim.segments) {
        for (const v of [seg.start.x, seg.start.y, seg.start.z, seg.end.x, seg.end.y, seg.end.z]) {
          assert.ok(Number.isFinite(v), `Non-finite coordinate for ${glassId} @ ${yaw}°`);
        }
      }
    }
  }
});

test('Diverging lens in Experiment B produces virtual image and never falsely completes', () => {
  const cfg = createPresetConfig('experiments', 'B');
  const sim = traceOpticalSystem({ ...cfg, lensType: 'diverging' });
  assert.equal(sim.thinLens.isVirtual, true);
  assert.equal(sim.experimentB.completed, false);
});

test('Disabling spectral bands removes them cleanly from ray output and screen hits', () => {
  const cfg = createPresetConfig('explore', 'A');
  const sim = traceOpticalSystem({ ...cfg, enabledWavelengths: [680, 410] });
  const hitWls = new Set(sim.screenHits.map((h) => h.wavelengthNm));
  assert.equal(hitWls.size, 2);
  assert.ok(hitWls.has(680) && hitWls.has(410));
  assert.ok(!hitWls.has(530));
});

test('Preset configurations stay strictly within documented optical table bounds', () => {
  const presets = [
    createPresetConfig('explore', 'A'),
    createPresetConfig('free', 'A'),
    createPresetConfig('experiments', 'A'),
    createPresetConfig('experiments', 'B'),
    createPresetConfig('experiments', 'C'),
  ];
  for (const cfg of presets) {
    if (cfg.mode === 'experiments' && cfg.activeExperiment === 'B') {
      assert.ok(cfg.lensPos.x >= -1.6 && cfg.lensPos.x <= 1.4);
    } else {
      assert.ok(Math.abs(cfg.lensPos.x) < 4.5 && Math.abs(cfg.lensPos.z) < 2.6);
    }
    assert.ok(Math.abs(cfg.sourcePos.x) < 4.5 && Math.abs(cfg.sourcePos.z) < 2.6);
    assert.ok(Math.abs(cfg.prismPos.x) < 4.5 && Math.abs(cfg.prismPos.z) < 2.6);
    assert.ok(cfg.enabledWavelengths.length === SPECTRAL_BANDS.length);
  }
});

test('Shareable URL params round-trip cleanly and clamp/reject malformed input', async () => {
  const { parseShareParams, serializeShareParams } = await import('../utils/shareState');

  const cfg = {
    ...createPresetConfig('experiments', 'C'),
    mirrorAYawDeg: -135,
    mirrorBYawDeg: 45,
  };
  const qs = serializeShareParams(cfg);
  const parsed = parseShareParams(qs);
  assert.equal(parsed.mode, 'experiments');
  assert.equal(parsed.experiment, 'C');
  assert.equal(parsed.mirrorAYawDeg, -135);
  assert.equal(parsed.mirrorBYawDeg, 45);

  const hostile = parseShareParams(
    '?mode=admin&exp=Z&glass=uranium&yaw=9999&lensX=NaN&mA=-500&wl=680,999,abc,410,680'
  );
  assert.equal(hostile.mode, undefined);
  assert.equal(hostile.experiment, undefined);
  assert.equal(hostile.glassId, undefined);
  assert.equal(hostile.prismYawDeg, 40); // clamped max
  assert.equal(hostile.lensX, undefined); // NaN rejected
  assert.equal(hostile.mirrorAYawDeg, -180); // clamped min
  assert.deepEqual(hostile.enabledWavelengths, [680, 410]); // deduped & filtered
});

