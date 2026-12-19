'use client';

import {
  OPTICAL_MATERIALS,
  computeAbbeNumber,
  computeDispersionCurve,
  type OpticalMaterialId,
} from '../optics/core/materials';
import type { WaveOpticsResult } from '../optics/wave/diffraction';
import { fresnelReflectance, type PolarizationLabParams } from '../optics/polarization/jones';
import type {
  MachZehnderResult,
  MichelsonResult,
  ResonatorResult,
} from '../optics/photonics/photonics';
import type { SpectrometerChannel, SpectralLine } from '../optics/imaging/imaging';
import { wavelengthToHex } from '../utils/wavelengthColor';

const CHART_BG = '#0d1726';
const GRID = 'rgba(212, 173, 100, 0.14)';
const AXIS_TEXT = '#a9a292';

export function DispersionCompareChart({
  primaryId,
  compareId,
}: {
  primaryId: OpticalMaterialId;
  compareId: OpticalMaterialId;
}) {
  const c1 = computeDispersionCurve(primaryId, 400, 700, 31);
  const c2 = computeDispersionCurve(compareId, 400, 700, 31);
  const allN = [...c1.map((p) => p.n), ...c2.map((p) => p.n)];
  const minN = Math.floor((Math.min(...allN) - 0.02) * 50) / 50;
  const maxN = Math.ceil((Math.max(...allN) + 0.02) * 50) / 50;
  const spanN = Math.max(0.05, maxN - minN);

  const w = 320;
  const h = 148;
  const pad = { l: 42, r: 12, t: 16, b: 26 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  const toX = (wl: number) => pad.l + ((wl - 400) / 300) * iw;
  const toY = (n: number) => pad.t + ih - ((n - minN) / spanN) * ih;
  const pathOf = (pts: { wavelengthNm: number; n: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${toX(p.wavelengthNm).toFixed(1)},${toY(p.n).toFixed(1)}`).join(' ');

  const m1 = OPTICAL_MATERIALS[primaryId];
  const m2 = OPTICAL_MATERIALS[compareId];
  const v1 = computeAbbeNumber(primaryId);
  const v2 = computeAbbeNumber(compareId);

  return (
    <div className="border border-[#d4ad64]/20 bg-[#0d1726] p-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#eed7a2]">Refractive Index n(λ)</span>
        <span className="font-mono text-[10px] text-[#9f998a]">
          Vd {Number.isFinite(v1) ? v1.toFixed(1) : '∞'} vs {Number.isFinite(v2) ? v2.toFixed(1) : '∞'}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`Dispersion curve comparing ${m1.name} and ${m2.name}`}>
        <rect x={pad.l} y={pad.t} width={iw} height={ih} fill={CHART_BG} stroke={GRID} />
        {[0, 0.5, 1].map((t) => {
          const y = pad.t + ih * (1 - t);
          const nVal = minN + spanN * t;
          return (
            <g key={t}>
              <line x1={pad.l} y1={y} x2={w - pad.r} y2={y} stroke={GRID} strokeDasharray="3 3" />
              <text x={pad.l - 5} y={y + 3} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">
                {nVal.toFixed(2)}
              </text>
            </g>
          );
        })}
        {[400, 500, 600, 700].map((wl) => (
          <text key={wl} x={toX(wl)} y={h - 8} textAnchor="middle" fontSize="9" fill={AXIS_TEXT} className="font-mono">
            {wl}
          </text>
        ))}
        <path d={pathOf(c2)} fill="none" stroke="#6aa9e8" strokeWidth="1.8" strokeDasharray="4 3" />
        <path d={pathOf(c1)} fill="none" stroke="#d4ad64" strokeWidth="2.2" />
      </svg>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#b9b2a2]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-3 bg-[#d4ad64]" />
          {m1.designation} ({m1.source.split(',')[0]})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-3 border-t border-dashed border-[#6aa9e8]" />
          {m2.designation}
        </span>
      </div>
    </div>
  );
}

export function WaveIntensityChart({
  result,
  wavelengthNm,
}: {
  result: WaveOpticsResult;
  wavelengthNm: number;
}) {
  const w = 320;
  const h = 136;
  const pad = { l: 34, r: 10, t: 12, b: 24 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const maxX = Math.max(1, Math.abs(result.samples[result.samples.length - 1]?.xMm ?? 24));
  const strokeHex = wavelengthToHex(wavelengthNm);

  const toX = (xMm: number) => pad.l + ((xMm + maxX) / (2 * maxX)) * iw;
  const toY = (val: number) => pad.t + ih - Math.max(0, Math.min(1, val)) * ih;

  const intensityPath = result.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${toX(s.xMm).toFixed(1)},${toY(s.intensity).toFixed(1)}`)
    .join(' ');
  const envPath = result.samples
    .map((s, i) => `${i === 0 ? 'M' : 'L'}${toX(s.xMm).toFixed(1)},${toY(s.envelope).toFixed(1)}`)
    .join(' ');

  return (
    <div className="border border-[#4ec9f5]/25 bg-[#0d1726] p-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#b9ebff]">Intensity Profile I(x)</span>
        <span className="font-mono text-[10px] text-[#9f998a]">F = {result.fresnelNumber.toExponential(1)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Diffraction intensity chart">
        <rect x={pad.l} y={pad.t} width={iw} height={ih} fill={CHART_BG} stroke={GRID} />
        <line x1={pad.l + iw / 2} y1={pad.t} x2={pad.l + iw / 2} y2={pad.t + ih} stroke={GRID} strokeDasharray="3 3" />
        <path d={envPath} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" strokeDasharray="3 3" />
        <path d={intensityPath} fill="none" stroke={strokeHex} strokeWidth="2" />
        <text x={pad.l} y={h - 7} fontSize="9" fill={AXIS_TEXT} className="font-mono">-{maxX} mm</text>
        <text x={pad.l + iw / 2} y={h - 7} textAnchor="middle" fontSize="9" fill={AXIS_TEXT} className="font-mono">0</text>
        <text x={w - pad.r} y={h - 7} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">+{maxX} mm</text>
        <text x={pad.l - 4} y={pad.t + 6} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">1.0</text>
        <text x={pad.l - 4} y={pad.t + ih} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">0</text>
      </svg>
    </div>
  );
}

export function PolarizationCharts({ params }: { params: PolarizationLabParams }) {
  const w = 320;
  const h = 128;
  const pad = { l: 32, r: 10, t: 12, b: 22 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  // Fresnel Rs / Rp vs incidence angle 0..88 deg
  const rsPts: string[] = [];
  const rpPts: string[] = [];
  let brewsterDeg = 56.6;
  for (let deg = 0; deg <= 88; deg += 2) {
    const f = fresnelReflectance(deg, params.interfaceN1, params.interfaceN2);
    brewsterDeg = f.brewsterDeg;
    const x = pad.l + (deg / 88) * iw;
    rsPts.push(`${deg === 0 ? 'M' : 'L'}${x.toFixed(1)},${(pad.t + ih - f.rs * ih).toFixed(1)}`);
    rpPts.push(`${deg === 0 ? 'M' : 'L'}${x.toFixed(1)},${(pad.t + ih - f.rp * ih).toFixed(1)}`);
  }
  const curX = pad.l + (Math.min(88, Math.max(0, params.incidenceDeg)) / 88) * iw;
  const bX = pad.l + (Math.min(88, Math.max(0, brewsterDeg)) / 88) * iw;

  return (
    <div className="border border-[#c88cff]/25 bg-[#0d1726] p-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#e4c6ff]">Fresnel Reflectance R_s / R_p</span>
        <span className="font-mono text-[10px] text-[#c88cff]">θ_B = {brewsterDeg.toFixed(1)}°</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Fresnel reflectance chart">
        <rect x={pad.l} y={pad.t} width={iw} height={ih} fill={CHART_BG} stroke={GRID} />
        <line x1={bX} y1={pad.t} x2={bX} y2={pad.t + ih} stroke="#7af0a6" strokeDasharray="3 3" strokeWidth="1" />
        <line x1={curX} y1={pad.t} x2={curX} y2={pad.t + ih} stroke="#d4ad64" strokeWidth="1.2" />
        <path d={rsPts.join(' ')} fill="none" stroke="#6aa9e8" strokeWidth="1.8" />
        <path d={rpPts.join(' ')} fill="none" stroke="#c88cff" strokeWidth="1.8" />
        <text x={pad.l} y={h - 6} fontSize="9" fill={AXIS_TEXT} className="font-mono">0°</text>
        <text x={pad.l + iw / 2} y={h - 6} textAnchor="middle" fontSize="9" fill={AXIS_TEXT} className="font-mono">44°</text>
        <text x={w - pad.r} y={h - 6} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">88°</text>
        <text x={pad.l - 4} y={pad.t + 6} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">1</text>
        <text x={pad.l - 4} y={pad.t + ih} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">0</text>
      </svg>
    </div>
  );
}

export function ResonatorStabilityChart({ result }: { result: ResonatorResult }) {
  const w = 260;
  const h = 156;
  const pad = 26;
  const size = h - pad * 2;
  const ox = (w - size) / 2;
  const oy = pad;

  const toX = (g1: number) => ox + ((g1 + 1.5) / 3) * size;
  const toY = (g2: number) => oy + size - ((g2 + 1.5) / 3) * size;

  // Hyperbola branches g1 * g2 = 1 inside [-1.5, 1.5]
  const posBranch: string[] = [];
  const negBranch: string[] = [];
  for (let i = 0; i <= 30; i++) {
    const g1p = 0.67 + (0.83 * i) / 30;
    posBranch.push(`${i === 0 ? 'M' : 'L'}${toX(g1p).toFixed(1)},${toY(1 / g1p).toFixed(1)}`);
    const g1n = -1.5 + (0.83 * i) / 30;
    negBranch.push(`${i === 0 ? 'M' : 'L'}${toX(g1n).toFixed(1)},${toY(1 / g1n).toFixed(1)}`);
  }
  const px = Math.max(ox, Math.min(ox + size, toX(result.g1)));
  const py = Math.max(oy, Math.min(oy + size, toY(result.g2)));

  return (
    <div className="border border-[#5ee8a2]/25 bg-[#0d1726] p-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#b8f7d6]">Stability Diagram (g₁, g₂)</span>
        <span className={`font-mono text-[10px] ${result.isStable ? 'text-[#5ee8a2]' : 'text-[#f0837a]'}`}>
          {result.isStable ? 'STABLE' : 'UNSTABLE'}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Laser resonator g1 g2 stability diagram">
        <rect x={ox} y={oy} width={size} height={size} fill={CHART_BG} stroke={GRID} />
        <line x1={toX(0)} y1={oy} x2={toX(0)} y2={oy + size} stroke="rgba(255,255,255,0.22)" />
        <line x1={ox} y1={toY(0)} x2={ox + size} y2={toY(0)} stroke="rgba(255,255,255,0.22)" />
        <path d={posBranch.join(' ')} fill="none" stroke="#5ee8a2" strokeWidth="1.4" strokeDasharray="3 2" />
        <path d={negBranch.join(' ')} fill="none" stroke="#5ee8a2" strokeWidth="1.4" strokeDasharray="3 2" />
        <circle cx={px} cy={py} r={4.5} fill={result.isStable ? '#5ee8a2' : '#f0837a'} stroke="#08111b" strokeWidth="1.5" />
        <text x={ox + size + 6} y={toY(0) + 3} fontSize="9" fill={AXIS_TEXT} className="font-mono">g₁</text>
        <text x={toX(0)} y={oy - 6} textAnchor="middle" fontSize="9" fill={AXIS_TEXT} className="font-mono">g₂</text>
      </svg>
    </div>
  );
}

export function MichelsonProfileChart({
  result,
  wavelengthNm,
}: {
  result: MichelsonResult;
  wavelengthNm: number;
}) {
  const w = 320;
  const h = 112;
  const pad = { l: 30, r: 10, t: 10, b: 20 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const path = result.ringProfile
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${(pad.l + pt.r * iw).toFixed(1)},${(pad.t + ih - pt.intensity * ih).toFixed(1)}`)
    .join(' ');
  return (
    <div className="border border-[#5ee8a2]/25 bg-[#0d1726] p-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#b8f7d6]">Radial Fringe Intensity</span>
        <span className="font-mono text-[10px] text-[#9f998a]">V = {result.contrast.toFixed(2)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Michelson radial interference intensity">
        <rect x={pad.l} y={pad.t} width={iw} height={ih} fill={CHART_BG} stroke={GRID} />
        <path d={path} fill="none" stroke={wavelengthToHex(wavelengthNm)} strokeWidth="2" />
        <text x={pad.l} y={h - 5} fontSize="9" fill={AXIS_TEXT} className="font-mono">r=0</text>
        <text x={w - pad.r} y={h - 5} textAnchor="end" fontSize="9" fill={AXIS_TEXT} className="font-mono">r=1</text>
      </svg>
    </div>
  );
}

export function MachZehnderBars({ result }: { result: MachZehnderResult }) {
  return (
    <div className="border border-[#5ee8a2]/25 bg-[#0d1726] p-2.5">
      <div className="mb-2 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#b8f7d6]">Complementary Output Power</span>
        <span className="font-mono text-[10px] text-[#9f998a]">Σ = {result.energySum.toFixed(3)}</span>
      </div>
      <div className="flex flex-col gap-2 text-[11px]">
        <div>
          <div className="mb-0.5 flex justify-between font-mono text-[10px] text-[#cfd7d2]">
            <span>Detector 1 (cos²)</span>
            <span>{(result.detector1Intensity * 100).toFixed(1)}%</span>
          </div>
          <div className="h-2.5 w-full bg-[#162538]">
            <div className="h-full bg-[#5ee8a2]" style={{ width: `${result.detector1Intensity * 100}%` }} />
          </div>
        </div>
        <div>
          <div className="mb-0.5 flex justify-between font-mono text-[10px] text-[#cfd7d2]">
            <span>Detector 2 (sin²)</span>
            <span>{(result.detector2Intensity * 100).toFixed(1)}%</span>
          </div>
          <div className="h-2.5 w-full bg-[#162538]">
            <div className="h-full bg-[#4ec9f5]" style={{ width: `${result.detector2Intensity * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SpectrometerChart({
  channels,
  peaks,
}: {
  channels: SpectrometerChannel[];
  peaks: SpectralLine[];
}) {
  const w = 320;
  const h = 136;
  const pad = { l: 28, r: 10, t: 14, b: 22 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;

  const toX = (wl: number) => pad.l + ((wl - 390) / 310) * iw;
  const toY = (val: number) => pad.t + ih - Math.max(0, Math.min(1, val)) * ih;

  return (
    <div className="border border-[#ff9d5c]/25 bg-[#0d1726] p-2.5">
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-[#ffd0b0]">128-Channel Emission Spectrum</span>
        <span className="font-mono text-[10px] text-[#9f998a]">{peaks.length} lines</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="128-channel spectrometer readout">
        <rect x={pad.l} y={pad.t} width={iw} height={ih} fill={CHART_BG} stroke={GRID} />
        {channels.map((ch, idx) => (
          <line
            key={idx}
            x1={toX(ch.wavelengthNm)}
            y1={pad.t + ih}
            x2={toX(ch.wavelengthNm)}
            y2={toY(ch.intensity)}
            stroke={wavelengthToHex(ch.wavelengthNm)}
            strokeWidth={Math.max(1.5, iw / channels.length)}
          />
        ))}
        {[400, 500, 600, 700].map((wl) => (
          <text key={wl} x={toX(wl)} y={h - 6} textAnchor="middle" fontSize="9" fill={AXIS_TEXT} className="font-mono">
            {wl}
          </text>
        ))}
      </svg>
    </div>
  );
}
