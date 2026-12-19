import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MATERIAL_LIST,
  OPTICAL_MATERIALS,
  computeAbbeNumber,
  computeBrewsterAngleDeg,
  computeCriticalAngleDeg,
  computeDispersionCurve,
  computeRefractiveIndex,
} from '../optics/core/materials';
import { traceOpticalGraph, type OpticalComponentNode } from '../optics/core/components';
import {
  computeWaveOptics,
  multiSlitInterference,
  sinc,
  singleSlitEnvelope,
} from '../optics/wave/diffraction';
import {
  computePolarizationLab,
  describeStokes,
  fresnelReflectance,
  jonesToStokes,
  malusLaw,
} from '../optics/polarization/jones';
import {
  computeLaserResonator,
  computeMachZehnder,
  computeMichelson,
  computeOpticalFiber,
} from '../optics/photonics/photonics';
import {
  computeMicroscope,
  computeSpectrometer,
  computeTelescope,
} from '../optics/imaging/imaging';
import { GRAND_EXPERIMENTS, type GrandLabSnapshot } from '../experiments/catalog';
import { createPresetConfig, traceOpticalSystem } from '../optics/tracer';
import {
  exportNotebookToCsv,
  migratePersistedBundle,
  validateImportedWorkspaceJson,
} from '../utils/workspaces';
import { parseShareParams, serializeFullShareParams } from '../utils/shareState';

test('materials database contains 10 verified optical media with accurate n_d and Abbe numbers', () => {
  assert.equal(MATERIAL_LIST.length, 10);
  assert.ok(Math.abs(computeRefractiveIndex(587.56, 'nbk7') - 1.5168) < 0.002);
  assert.ok(Math.abs(computeRefractiveIndex(587.56, 'nsf11') - 1.7847) < 0.003);
  assert.ok(Math.abs(computeRefractiveIndex(587.56, 'fusedSilica') - 1.4585) < 0.002);
  assert.ok(Math.abs(computeRefractiveIndex(587.56, 'water') - 1.333) < 0.003);
  assert.ok(Math.abs(computeRefractiveIndex(587.56, 'diamond') - 2.4175) < 0.02);

  // Calcite birefringence: n_o > n_e
  const no = computeRefractiveIndex(587.56, 'calcite', 'ordinary');
  const ne = computeRefractiveIndex(587.56, 'calcite', 'extraordinary');
  assert.ok(no > ne + 0.14);

  // Abbe number ordering: flint disperses much more than crown/fused silica
  assert.ok(computeAbbeNumber('nsf11') < 30);
  assert.ok(computeAbbeNumber('nbk7') > 60);
  assert.ok(computeAbbeNumber('fusedSilica') > 65);

  // Brewster air->water ~53.1 deg, critical angle diamond->air ~24.4 deg
  assert.ok(Math.abs(computeBrewsterAngleDeg(1.0, 1.333) - 53.12) < 0.1);
  const critDiamond = computeCriticalAngleDeg(2.4175, 1.0);
  assert.ok(critDiamond !== null && Math.abs(critDiamond - 24.43) < 0.2);
  assert.equal(computeCriticalAngleDeg(1.0, 1.5), null);

  const curve = computeDispersionCurve('calcite', 400, 700, 11);
  assert.equal(curve.length, 11);
  assert.ok(curve[0].n > curve[10].n);
  assert.ok(curve[0].nExtra !== undefined);
});

test('traceOpticalGraph splits rays at 50/50 beam splitter and detects power across both branches', () => {
  const nodes: OpticalComponentNode[] = [
    {
      id: 'bs',
      label: 'BS',
      type: 'beamSplitter',
      position: { x: 0, y: 1.85, z: 0 },
      yawDeg: -135,
      width: 0.8,
      height: 0.8,
      splitRatio: 0.5,
      enabled: true,
    },
    {
      id: 'detT',
      label: 'Det T',
      type: 'detector',
      position: { x: 2.0, y: 1.85, z: 0 },
      yawDeg: -90,
      width: 1.0,
      height: 1.0,
      enabled: true,
    },
    {
      id: 'detR',
      label: 'Det R',
      type: 'detector',
      position: { x: 0, y: 1.85, z: -2.0 },
      yawDeg: 0,
      width: 1.0,
      height: 1.0,
      enabled: true,
    },
  ];
  const res = traceOpticalGraph(nodes, { x: -2, y: 1.85, z: 0 }, { x: 1, y: 0, z: 0 }, 550, 1.0);
  assert.ok(res.detectors.detT && res.detectors.detR);
  assert.ok(Math.abs(res.detectors.detT.totalIntensity - 0.5) < 0.001);
  assert.ok(Math.abs(res.detectors.detR.totalIntensity - 0.5) < 0.001);
  assert.ok(Math.abs(res.totalDetectedPower - 1.0) < 0.001);
});

test('wave optics diffraction handles zero-angle limits, spacing, coherence, and grating orders', () => {
  assert.equal(sinc(0), 1);
  assert.ok(Math.abs(singleSlitEnvelope(0, 50e-6, 532e-9) - 1) < 1e-9);
  assert.ok(Math.abs(multiSlitInterference(0, 160e-6, 532e-9, 10) - 1) < 1e-9);

  const single = computeWaveOptics({
    apparatus: 'singleSlit',
    model: 'fraunhofer',
    wavelengthNm: 532,
    slitWidthUm: 40,
    slitSeparationUm: 160,
    slitCount: 1,
    screenDistanceM: 1.2,
    coherence: 1,
  });
  // First minimum: lambda * L / a = 532e-9 * 1.2 / 40e-6 * 1000 = 15.96 mm
  assert.ok(Math.abs(single.firstMinimumMm - 15.96) < 0.05);

  const doubleCoherent = computeWaveOptics({
    apparatus: 'doubleSlit',
    model: 'fraunhofer',
    wavelengthNm: 532,
    slitWidthUm: 40,
    slitSeparationUm: 160,
    slitCount: 2,
    screenDistanceM: 1.2,
    coherence: 1,
  });
  assert.ok(Math.abs(doubleCoherent.fringeSpacingMm - 3.99) < 0.05);
  assert.equal(doubleCoherent.visibility, 1);

  const grating = computeWaveOptics({
    apparatus: 'grating',
    model: 'fraunhofer',
    wavelengthNm: 532,
    slitWidthUm: 20,
    slitSeparationUm: 120,
    slitCount: 12,
    screenDistanceM: 1.0,
    coherence: 1,
  });
  assert.ok(grating.gratingOrdersDeg.length >= 3);
});

test('polarization Jones calculus, Malus law, Fresnel Brewster zero, QWP circularity, and calcite', () => {
  assert.ok(Math.abs(malusLaw(1, 0) - 1) < 1e-9);
  assert.ok(Math.abs(malusLaw(1, 90)) < 1e-9);
  assert.ok(Math.abs(malusLaw(1, 45) - 0.5) < 1e-9);

  const brewster = Math.atan(1.5168) * (180 / Math.PI);
  const fr = fresnelReflectance(brewster, 1.0, 1.5168);
  assert.ok(fr.rp < 0.0005);
  assert.ok(fr.rs > 0.1);

  const qwp = computePolarizationLab({
    sourceUnpolarized: false,
    polarizerAngleDeg: 0,
    wavePlate: 'qwp',
    wavePlateAngleDeg: 45,
    analyzerAngleDeg: 0,
    incidenceDeg: brewster,
    interfaceN1: 1.0,
    interfaceN2: 1.5168,
  });
  assert.equal(qwp.afterWavePlate.kind, 'circular');
  const desc = describeStokes(jonesToStokes(qwp.jonesAfterWavePlate));
  assert.ok(Math.abs(desc.ellipticityDeg) > 40);

  const cal = computePolarizationLab({
    sourceUnpolarized: false,
    polarizerAngleDeg: 0,
    wavePlate: 'calcite',
    wavePlateAngleDeg: 35,
    analyzerAngleDeg: 45,
    incidenceDeg: 40,
    interfaceN1: 1.0,
    interfaceN2: 1.5168,
  });
  assert.ok(cal.calciteSplitDeg > 5);
  assert.ok(Math.abs(cal.afterWavePlate.ellipticityDeg) > 10);
});

test('photonics & imaging engines obey conservation, stability, and resolution laws', () => {
  const fib = computeOpticalFiber({
    nCore: 1.485,
    nCladding: 1.458,
    launchAngleDeg: 8,
    lengthKm: 0.5,
    attenuationDbPerKm: 1.8,
    bendRadiusMm: 35,
    coreDiameterUm: 50,
  });
  assert.ok(fib.numericalAperture > 0.25);
  assert.equal(fib.isGuided, true);
  assert.ok(fib.transmittedPowerFraction > 0.5);

  const mich = computeMichelson({ wavelengthNm: 532, mirrorDisplacementUm: 2.0, coherenceLengthUm: 20 });
  assert.ok(Math.abs(mich.opdUm - 4.0) < 1e-6);
  assert.ok(mich.fringesShifted > 7);
  assert.ok(mich.contrast > 0.7);

  const mz = computeMachZehnder({ wavelengthNm: 532, armDeltaUm: 0.266 });
  assert.ok(Math.abs(mz.energySum - 1.0) < 1e-9);
  assert.ok(mz.detector2Intensity > 0.99);

  const resStable = computeLaserResonator({ lengthM: 0.45, r1M: 0.9, r2M: 0.9, wavelengthNm: 632.8 });
  assert.equal(resStable.isStable, true);
  assert.ok(resStable.fsrMhz > 300);

  const resUnstable = computeLaserResonator({ lengthM: 1.2, r1M: 0.4, r2M: 0.4, wavelengthNm: 632.8 });
  assert.equal(resUnstable.isStable, false);

  const tel = computeTelescope({ objectiveFocalM: 1.2, eyepieceFocalM: 0.025, objectiveDiameterMm: 100, wavelengthNm: 550 });
  assert.ok(Math.abs(tel.angularMagnification - 48) < 1e-9);
  assert.ok(tel.rayleighLimitArcsec < 1.6);

  const mic = computeMicroscope({ objectiveFocalMm: 4, eyepieceFocalMm: 25, tubeLengthMm: 160, numericalAperture: 0.85, wavelengthNm: 550 });
  assert.equal(mic.totalMag, 400);
  assert.ok(mic.resolutionUm < 0.45);

  const spec = computeSpectrometer('hydrogen', 4.5, 0, 128);
  assert.equal(spec.channels.length, 128);
  assert.equal(spec.peaks.length, 4);
});

test('all 18 guided experiments evaluate cleanly against a solved snapshot', () => {
  assert.equal(GRAND_EXPERIMENTS.length, 18);

  const expACfg = { ...createPresetConfig('experiments', 'A'), prismYawDeg: Math.asin(1.5167 * 0.5) * (180 / Math.PI) - 30 };
  const expBCfg = createPresetConfig('experiments', 'B');
  const expCCfg = { ...createPresetConfig('experiments', 'C'), mirrorAYawDeg: -135, mirrorBYawDeg: 45 };
  const tirCfg = { ...createPresetConfig('free', 'A'), glassId: 'flint' as const, prismYawDeg: -22 };

  const baseSnap: GrandLabSnapshot = {
    geometric: traceOpticalSystem(expACfg),
    waveParams: {
      apparatus: 'doubleSlit',
      model: 'fraunhofer',
      wavelengthNm: 532,
      slitWidthUm: 30,
      slitSeparationUm: 160,
      slitCount: 10,
      screenDistanceM: 1.2,
      coherence: 0.96,
    },
    waveResult: computeWaveOptics({
      apparatus: 'doubleSlit',
      model: 'fraunhofer',
      wavelengthNm: 532,
      slitWidthUm: 30,
      slitSeparationUm: 160,
      slitCount: 10,
      screenDistanceM: 1.2,
      coherence: 0.96,
    }),
    polParams: {
      sourceUnpolarized: false,
      polarizerAngleDeg: 0,
      wavePlate: 'none',
      wavePlateAngleDeg: 45,
      analyzerAngleDeg: 90,
      incidenceDeg: Math.atan(1.5168) * (180 / Math.PI),
      interfaceN1: 1.0,
      interfaceN2: 1.5168,
    },
    polResult: computePolarizationLab({
      sourceUnpolarized: false,
      polarizerAngleDeg: 0,
      wavePlate: 'none',
      wavePlateAngleDeg: 45,
      analyzerAngleDeg: 90,
      incidenceDeg: Math.atan(1.5168) * (180 / Math.PI),
      interfaceN1: 1.0,
      interfaceN2: 1.5168,
    }),
    fiberParams: {
      nCore: 1.485,
      nCladding: 1.458,
      launchAngleDeg: 6,
      lengthKm: 0.3,
      attenuationDbPerKm: 1.5,
      bendRadiusMm: 40,
      coreDiameterUm: 50,
    },
    fiberResult: computeOpticalFiber({
      nCore: 1.485,
      nCladding: 1.458,
      launchAngleDeg: 6,
      lengthKm: 0.3,
      attenuationDbPerKm: 1.5,
      bendRadiusMm: 40,
      coreDiameterUm: 50,
    }),
    michelsonParams: { wavelengthNm: 532, mirrorDisplacementUm: 2.0, coherenceLengthUm: 20 },
    michelsonResult: computeMichelson({ wavelengthNm: 532, mirrorDisplacementUm: 2.0, coherenceLengthUm: 20 }),
    machParams: { wavelengthNm: 532, armDeltaUm: 0.266 },
    machResult: computeMachZehnder({ wavelengthNm: 532, armDeltaUm: 0.266 }),
    resonatorParams: { lengthM: 0.45, r1M: 0.9, r2M: 0.9, wavelengthNm: 632.8 },
    resonatorResult: computeLaserResonator({ lengthM: 0.45, r1M: 0.9, r2M: 0.9, wavelengthNm: 632.8 }),
    telescopeParams: { objectiveFocalM: 1.2, eyepieceFocalM: 0.025, objectiveDiameterMm: 100, wavelengthNm: 550 },
    telescopeResult: computeTelescope({ objectiveFocalM: 1.2, eyepieceFocalM: 0.025, objectiveDiameterMm: 100, wavelengthNm: 550 }),
    microscopeParams: { objectiveFocalMm: 8, eyepieceFocalMm: 25, tubeLengthMm: 160, numericalAperture: 0.65, wavelengthNm: 550 },
    microscopeResult: computeMicroscope({ objectiveFocalMm: 8, eyepieceFocalMm: 25, tubeLengthMm: 160, numericalAperture: 0.65, wavelengthNm: 550 }),
    photonicsStation: 'michelson',
    imagingStation: 'telescope',
    glassMaterialId: 'nsf11',
  };

  for (const exp of GRAND_EXPERIMENTS) {
    const res = exp.evaluate(baseSnap);
    assert.equal(typeof res.completed, 'boolean');
    assert.ok(res.summary.length > 0);
    assert.ok(res.resultMetric.length > 0);
    if (exp.id !== 'exp-03-focus' && exp.id !== 'exp-04-mirrors') {
      assert.ok(res.checks.length >= 1, `Expected checks for ${exp.id}`);
    }
  }

  // Spot-check geometric solved states
  assert.equal(GRAND_EXPERIMENTS[0].evaluate(baseSnap).completed, true);
  assert.equal(GRAND_EXPERIMENTS[1].evaluate({ ...baseSnap, geometric: traceOpticalSystem(tirCfg) }).completed, true);
  const expBGeo = traceOpticalSystem({ ...expBCfg, screenBPos: { ...expBCfg.screenBPos, x: traceOpticalSystem(expBCfg).thinLens.idealImageX } });
  assert.equal(GRAND_EXPERIMENTS[2].evaluate({ ...baseSnap, geometric: expBGeo }).completed, true);
  assert.equal(GRAND_EXPERIMENTS[3].evaluate({ ...baseSnap, geometric: traceOpticalSystem(expCCfg) }).completed, true);
  assert.equal(GRAND_EXPERIMENTS[4].evaluate(baseSnap).completed, true);
});

test('workspace migration, JSON import validation, CSV export, and extended share URLs', () => {
  const migrated = migratePersistedBundle({ workspaces: [{ id: '1', name: 'Bad' }], completedExperimentIds: ['exp-01-prism', 42] });
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.workspaces.length, 0);
  assert.deepEqual(migrated.completedExperimentIds, ['exp-01-prism']);

  assert.equal(validateImportedWorkspaceJson('{not-json'), null);
  assert.equal(validateImportedWorkspaceJson(JSON.stringify({ name: 'X', state: { department: 'invalid' } })), null);
  const validWs = validateImportedWorkspaceJson(JSON.stringify({ name: 'Test Bench', state: { department: 'wave' } }));
  assert.ok(validWs !== null && validWs.name === 'Test Bench');

  const csv = exportNotebookToCsv([
    {
      id: 'n1',
      experimentId: 'exp-01-prism',
      experimentTitle: '1. Split the Light',
      department: 'geometric',
      completed: true,
      resultMetric: 'Δθ = 10.96°',
      notes: 'Clean "rainbow" projection',
      recordedAt: '2026-12-19T10:00:00Z',
    },
  ]);
  assert.ok(csv.includes('Timestamp,Experiment,Department'));
  assert.ok(csv.includes('""rainbow""'));

  const q = serializeFullShareParams({
    department: 'wave',
    photonicsStation: 'michelson',
    imagingStation: 'telescope',
    materialId: 'sapphire',
    compareMaterialId: 'nbk7',
    activeGrandExpId: 'exp-07-double-slit',
    geometric: createPresetConfig('explore', 'A'),
    wave: {
      apparatus: 'doubleSlit',
      model: 'fraunhofer',
      wavelengthNm: 632,
      slitWidthUm: 40,
      slitSeparationUm: 200,
      slitCount: 2,
      screenDistanceM: 1.5,
      coherence: 0.9,
    },
    polarization: {
      sourceUnpolarized: true,
      polarizerAngleDeg: 0,
      wavePlate: 'none',
      wavePlateAngleDeg: 0,
      analyzerAngleDeg: 0,
      incidenceDeg: 45,
      interfaceN1: 1,
      interfaceN2: 1.5,
    },
    fiber: { nCore: 1.48, nCladding: 1.46, launchAngleDeg: 5, lengthKm: 1, attenuationDbPerKm: 1, bendRadiusMm: 30, coreDiameterUm: 50 },
    michelson: { wavelengthNm: 532, mirrorDisplacementUm: 0, coherenceLengthUm: 20 },
    machZehnder: { wavelengthNm: 532, armDeltaUm: 0 },
    resonator: { lengthM: 0.5, r1M: 1, r2M: 1, wavelengthNm: 633 },
    telescope: { objectiveFocalM: 1, eyepieceFocalM: 0.03, objectiveDiameterMm: 90, wavelengthNm: 550 },
    microscope: { objectiveFocalMm: 8, eyepieceFocalMm: 25, tubeLengthMm: 160, numericalAperture: 0.65, wavelengthNm: 550 },
    spectrometerSource: 'hydrogen',
  });
  const parsed = parseShareParams(q);
  assert.equal(parsed.department, 'wave');
  assert.equal(parsed.materialId, 'sapphire');
  assert.equal(parsed.waveApparatus, 'doubleSlit');
  assert.equal(parsed.waveWl, 632);
  assert.equal(parsed.waveSlitD, 200);
  assert.equal(parsed.grandExperimentId, 'exp-07-double-slit');

  // Clamping verification
  const clamped = parseShareParams('?dept=photonics&ps=fiber&fibAng=999&wWl=50');
  assert.equal(clamped.fibAng, 45);
  assert.equal(clamped.waveWl, 380);
});
