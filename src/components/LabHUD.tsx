'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Info,
  Link2,
  RotateCcw,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useLabStore } from '../state/useLabStore';
import { CAMERA_PRESETS } from '../cameras/presets';
import {
  OPTICAL_GLASS_PRESETS,
  SPECTRAL_BANDS,
  type ExperimentId,
  type LabMode,
  type OpticalComponentId,
  type OpticalGlassId,
} from '../optics/types';
import { playBrassClick, playCompletionChime } from '../utils/audio';
import { hasShareParams, parseShareParams, serializeShareParams } from '../utils/shareState';

const MODE_OPTIONS: { id: LabMode; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'free', label: 'Free Lab' },
];

const EXPERIMENT_META: { id: ExperimentId; title: string; short: string }[] = [
  { id: 'A', title: 'Split the Light', short: 'A · Prism' },
  { id: 'B', title: 'Find the Focus', short: 'B · Lens' },
  { id: 'C', title: 'Guide the Beam', short: 'C · Mirrors' },
];

const INSTRUMENT_OPTIONS: { id: OpticalComponentId; label: string }[] = [
  { id: 'prism', label: 'Prism' },
  { id: 'source', label: 'Source' },
  { id: 'lens', label: 'Lens' },
  { id: 'mirrorA', label: 'Mirror A' },
  { id: 'mirrorB', label: 'Mirror B' },
  { id: 'concaveMirror', label: 'Concave' },
  { id: 'screenA', label: 'Screen I' },
];

const GLASS_IDS: OpticalGlassId[] = ['crown', 'flint', 'fusedSilica', 'diamond'];

export function LabHUD() {
  const {
    config,
    simulation,
    selectedId,
    activeCamera,
    showRays,
    showLabels,
    dockOpen,
    soundEnabled,
    setMode,
    setExperiment,
    setSelectedId,
    setCameraPreset,
    setGlassId,
    setPrismYawDeg,
    setSourceAperture,
    setSourceIntensity,
    setLensX,
    setLensType,
    setLensFocalLength,
    setScreenBX,
    setMirrorAYawDeg,
    setMirrorBYawDeg,
    setConcaveMirrorYawDeg,
    toggleWavelength,
    toggleRays,
    toggleLabels,
    toggleDock,
    setDockOpen,
    toggleSound,
    applyShareParams,
    resetCurrent,
  } = useLabStore();

  const [showInfo, setShowInfo] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const didInitMobileRef = useRef(false);
  const didInitUrlRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);

  // Start with the bottom dock collapsed on narrow mobile screens and hydrate optional deep-link URL state once
  useEffect(() => {
    if (!didInitMobileRef.current) {
      didInitMobileRef.current = true;
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        queueMicrotask(() => setDockOpen(false));
      }
    }
    if (!didInitUrlRef.current && typeof window !== 'undefined' && window.location.search) {
      didInitUrlRef.current = true;
      const parsed = parseShareParams(window.location.search);
      if (hasShareParams(parsed)) {
        queueMicrotask(() => applyShareParams(parsed));
      }
    }
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [setDockOpen, applyShareParams]);

  const handleCopyShare = async () => {
    playBrassClick(soundEnabled, 720);
    const query = serializeShareParams(config);
    const shareUrl = `${window.location.origin}${window.location.pathname}${query}`;
    window.history.replaceState(null, '', query);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
    } catch {
      // Fallback: URL bar is already updated cleanly via replaceState
      setCopiedShare(true);
    }
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopiedShare(false), 1800);
  };

  const activeProgress =
    config.activeExperiment === 'A'
      ? simulation.experimentA
      : config.activeExperiment === 'B'
      ? simulation.experimentB
      : simulation.experimentC;

  // Trigger optional chime once when an experiment transitions to completed
  const prevDoneRef = useRef(false);
  useEffect(() => {
    if (
      config.mode === 'experiments' &&
      activeProgress.completed &&
      !prevDoneRef.current
    ) {
      playCompletionChime(soundEnabled);
    }
    prevDoneRef.current = activeProgress.completed;
  }, [config.mode, activeProgress.completed, soundEnabled]);

  // Global keyboard shortcuts (H = toggle dock, 1-5 = camera presets, R = reset)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape') {
        setShowInfo(false);
      } else if (e.key === 'h' || e.key === 'H') {
        toggleDock();
      } else if (e.key === 'r' || e.key === 'R') {
        resetCurrent();
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        const preset = CAMERA_PRESETS[idx];
        if (preset) setCameraPreset(preset.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleDock, resetCurrent, setCameraPreset]);

  const activeGlass = OPTICAL_GLASS_PRESETS[config.glassId];

  const renderSlider = (
    id: string,
    label: string,
    value: number,
    min: number,
    max: number,
    step: number,
    unit: string,
    onChange: (v: number) => void,
    decimals = 1
  ) => (
    <label htmlFor={id} className="flex min-w-[165px] flex-1 flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-[#c8bfad] whitespace-nowrap">{label}</span>
        <span className="font-mono tabular-nums text-[#f0d8a3]">
          {value.toFixed(decimals)}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="brass-slider w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882]"
      />
    </label>
  );

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between overflow-hidden"
      data-mode={config.mode}
      data-experiment={config.activeExperiment}
      data-complete={activeProgress.completed ? 'true' : 'false'}
    >
      {/* Top Minimal 3-Zone Bar */}
      <header className="pointer-events-auto flex w-full items-center justify-between gap-2 border-b border-[#d4ad64]/20 bg-[#09111d]/90 px-2.5 py-2 sm:gap-6 sm:px-6 sm:py-2.5">
        <h1 className="shrink-0 whitespace-nowrap font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide text-[#f2ead8] sm:text-2xl">
          <span className="sm:hidden">Spectral</span>
          <span className="hidden sm:inline">Spectral Engine</span>
        </h1>

        <nav
          aria-label="Laboratory mode"
          className="flex items-center gap-0.5 border border-[#d4ad64]/25 bg-[#0e1726] p-0.5 sm:gap-1"
        >
          {MODE_OPTIONS.map((m) => {
            const active = config.mode === m.id;
            const mobileLabel = m.id === 'experiments' ? 'Labs' : m.id === 'free' ? 'Free' : 'Explore';
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  playBrassClick(soundEnabled, 640);
                  setMode(m.id);
                }}
                aria-pressed={active}
                className={`whitespace-nowrap shrink-0 px-2 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] sm:px-3.5 sm:text-xs ${
                  active
                    ? 'bg-[#d4ad64] text-[#0b121e]'
                    : 'text-[#cfc6b4] hover:text-[#f5ebd6]'
                }`}
              >
                <span className="sm:hidden">{mobileLabel}</span>
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleCopyShare}
            aria-label={copiedShare ? 'Share link copied' : 'Copy shareable laboratory link'}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 border border-[#d4ad64]/30 px-2 text-xs font-medium text-[#d6cdb8] transition-colors hover:border-[#d4ad64]/70 hover:text-[#f5e1b4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] sm:px-2.5"
          >
            {copiedShare ? (
              <Check className="h-3.5 w-3.5 text-[#7af0a6]" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{copiedShare ? 'Copied' : 'Share'}</span>
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute interaction sounds' : 'Enable interaction sounds'}
            aria-pressed={soundEnabled}
            className="flex h-8 w-8 items-center justify-center border border-[#d4ad64]/30 text-[#d6cdb8] transition-colors hover:border-[#d4ad64]/70 hover:text-[#f5e1b4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882]"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => {
              playBrassClick(soundEnabled, 520);
              resetCurrent();
            }}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap shrink-0 border border-[#d4ad64]/45 bg-[#121e31] px-2.5 text-xs font-medium text-[#eed7a2] transition-colors hover:bg-[#d4ad64]/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] sm:px-3"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </header>

      {/* Screen-reader live announcement for experiment completion and link copy */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {copiedShare
          ? 'Shareable laboratory link copied to clipboard.'
          : config.mode === 'experiments' && activeProgress.completed
          ? `Experiment ${config.activeExperiment} completed. ${activeProgress.summary}`
          : ''}
      </div>

      {/* Bottom Collapsible Control Dock (Zero Center Occlusion) */}
      <div className="pointer-events-none flex w-full flex-col items-center px-2 pb-2 sm:px-4 sm:pb-3">
        <button
          type="button"
          onClick={() => {
            playBrassClick(soundEnabled, 580);
            toggleDock();
          }}
          aria-expanded={dockOpen}
          className="pointer-events-auto inline-flex items-center gap-1.5 whitespace-nowrap border border-b-0 border-[#d4ad64]/35 bg-[#0b1422]/94 px-3.5 py-1 text-[11px] font-medium tracking-wide text-[#e8d29d] transition-colors hover:bg-[#142238] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882]"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              Show Controls
            </>
          )}
        </button>

        {dockOpen && (
          <section
            aria-label="Optical bench controls"
            className="pointer-events-auto w-full max-w-[1060px] border border-[#d4ad64]/32 bg-[#0a1320]/94 text-[#ede8dc] shadow-2xl"
          >
            {/* Dock Row 1: Camera Presets + View Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4ad64]/20 px-3 py-2 sm:px-4">
              <div className="thin-scroll flex items-center gap-1 overflow-x-auto">
                <span className="mr-1 hidden items-center gap-1 text-[11px] text-[#9f998a] sm:inline-flex">
                  <Camera className="h-3 w-3" aria-hidden="true" />
                  View
                </span>
                {CAMERA_PRESETS.map((p) => {
                  const active = activeCamera === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playBrassClick(soundEnabled, 680);
                        setCameraPreset(p.id);
                      }}
                      aria-pressed={active}
                      className={`whitespace-nowrap shrink-0 px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                        active
                          ? 'bg-[#d4ad64]/22 text-[#f4dfb0] ring-1 ring-inset ring-[#d4ad64]/60'
                          : 'text-[#bfb7a5] hover:bg-white/5 hover:text-[#f2ead8]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleRays}
                  aria-pressed={showRays}
                  className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                    showRays
                      ? 'bg-[#d4ad64]/20 text-[#f3dfb0]'
                      : 'text-[#9e9788] hover:text-[#e5dcc8]'
                  }`}
                >
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  Rays
                </button>
                <button
                  type="button"
                  onClick={toggleLabels}
                  aria-pressed={showLabels}
                  className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                    showLabels
                      ? 'bg-[#d4ad64]/20 text-[#f3dfb0]'
                      : 'text-[#9e9788] hover:text-[#e5dcc8]'
                  }`}
                >
                  <Tag className="h-3 w-3" aria-hidden="true" />
                  Labels
                </button>
                <button
                  type="button"
                  onClick={() => setShowInfo((v) => !v)}
                  aria-pressed={showInfo}
                  className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                    showInfo
                      ? 'bg-[#d4ad64]/20 text-[#f3dfb0]'
                      : 'text-[#9e9788] hover:text-[#e5dcc8]'
                  }`}
                >
                  <Info className="h-3 w-3" aria-hidden="true" />
                  Physics
                </button>
              </div>
            </div>

            {/* Optional concise Physics model note inside dock */}
            {showInfo && (
              <div className="border-b border-[#d4ad64]/20 bg-[#0d1829] px-3 py-2 text-[11px] leading-relaxed text-[#bdb5a4] sm:px-4">
                Real-time geometric optics engine: Snell&apos;s law refraction with total internal
                reflection, Cauchy dispersion{' '}
                <span className="font-mono text-[#ecd59f]">n(λ) = A + B/λ²</span> ({activeGlass.name}{' '}
                {activeGlass.code}, Abbe Vd = {activeGlass.abbeNumber}), thin-lens equation{' '}
                <span className="font-mono text-[#ecd59f]">1/f = 1/dₒ + 1/dᵢ</span>, and 3D vector
                reflection. Volumetric shafts and caustics are stylized approximations rather than
                full wave-optics path tracing. Shortcuts: <span className="font-mono text-[#e5d2a4]">1–5</span> views,{' '}
                <span className="font-mono text-[#e5d2a4]">H</span> dock,{' '}
                <span className="font-mono text-[#e5d2a4]">R</span> reset.
              </div>
            )}

            {/* Dock Row 2: Contextual Controls (Experiments vs Explore/Free Lab) */}
            {config.mode === 'experiments' ? (
              <div className="flex flex-col gap-2.5 px-3 py-2.5 sm:px-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="thin-scroll flex items-center gap-1 overflow-x-auto">
                    {EXPERIMENT_META.map((exp) => {
                      const active = config.activeExperiment === exp.id;
                      const done =
                        exp.id === 'A'
                          ? simulation.experimentA.completed
                          : exp.id === 'B'
                          ? simulation.experimentB.completed
                          : simulation.experimentC.completed;
                      return (
                        <button
                          key={exp.id}
                          type="button"
                          onClick={() => {
                            playBrassClick(soundEnabled, 600);
                            setExperiment(exp.id);
                          }}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                            active
                              ? 'bg-[#d4ad64] text-[#09111d]'
                              : 'border border-[#d4ad64]/25 text-[#d1c8b6] hover:border-[#d4ad64]/55'
                          }`}
                        >
                          {done && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          {exp.short}
                        </button>
                      );
                    })}
                  </div>

                  <p
                    className={`text-xs font-medium ${
                      activeProgress.completed ? 'text-[#7af0a6]' : 'text-[#d9ceba]'
                    }`}
                  >
                    {activeProgress.completed ? 'Completed · ' : ''}
                    {activeProgress.summary}
                  </p>
                </div>

                {/* Experiment Sliders */}
                <div className="flex flex-wrap items-end gap-4">
                  {config.activeExperiment === 'A' && (
                    <>
                      {renderSlider(
                        'expA-prism-yaw',
                        'Prism Angle',
                        config.prismYawDeg,
                        -35,
                        40,
                        0.5,
                        '°',
                        setPrismYawDeg
                      )}
                      <div className="flex flex-wrap items-center gap-1">
                        {GLASS_IDS.map((gid) => {
                          const g = OPTICAL_GLASS_PRESETS[gid];
                          const active = config.glassId === gid;
                          return (
                            <button
                              key={gid}
                              type="button"
                              onClick={() => setGlassId(gid)}
                              aria-pressed={active}
                              className={`whitespace-nowrap px-2.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                                active
                                  ? 'bg-[#d4ad64]/25 text-[#f4e0b1] ring-1 ring-inset ring-[#d4ad64]/65'
                                  : 'border border-[#d4ad64]/20 text-[#b7afa0] hover:text-[#eee6d5]'
                              }`}
                            >
                              {g.code}
                            </button>
                          );
                        })}
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-[#bcb4a3]">
                        n(580nm) {simulation.prismMetrics.yellowIndex.toFixed(3)} · Spread{' '}
                        {simulation.prismMetrics.angularSpreadDeg.toFixed(2)}°
                      </div>
                    </>
                  )}

                  {config.activeExperiment === 'B' && (
                    <>
                      {renderSlider(
                        'expB-lens-x',
                        'Lens Position',
                        config.lensPos.x,
                        -1.6,
                        1.2,
                        0.05,
                        ' m',
                        setLensX,
                        2
                      )}
                      {renderSlider(
                        'expB-screen-x',
                        'Screen II Position',
                        config.screenBPos.x,
                        0.3,
                        3.5,
                        0.05,
                        ' m',
                        setScreenBX,
                        2
                      )}
                      {renderSlider(
                        'expB-focal',
                        'Focal Length f',
                        config.lensFocalLength,
                        0.7,
                        1.8,
                        0.05,
                        ' m',
                        setLensFocalLength,
                        2
                      )}
                      <div className="font-mono text-[11px] tabular-nums text-[#bcb4a3]">
                        dₒ {simulation.thinLens.objectDistance.toFixed(2)}m · dᵢ{' '}
                        {simulation.thinLens.isAtInfinity
                          ? '∞'
                          : `${simulation.thinLens.imageDistance.toFixed(2)}m`}
                      </div>
                    </>
                  )}

                  {config.activeExperiment === 'C' && (
                    <>
                      {renderSlider(
                        'expC-mirrorA-yaw',
                        'Mirror A Rotation',
                        config.mirrorAYawDeg,
                        -175,
                        -95,
                        0.5,
                        '°',
                        setMirrorAYawDeg
                      )}
                      {renderSlider(
                        'expC-mirrorB-yaw',
                        'Mirror B Rotation',
                        config.mirrorBYawDeg,
                        5,
                        85,
                        0.5,
                        '°',
                        setMirrorBYawDeg
                      )}
                      <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums">
                        <span className={simulation.apertures[0]?.passed ? 'text-[#7af0a6]' : 'text-[#9d9686]'}>
                          Aperture 1: {simulation.apertures[0]?.passed ? 'Pass' : 'Wait'}
                        </span>
                        <span className={simulation.apertures[1]?.passed ? 'text-[#7af0a6]' : 'text-[#9d9686]'}>
                          Aperture 2: {simulation.apertures[1]?.passed ? 'Pass' : 'Wait'}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Inline Experiment Checklist */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#d4ad64]/15 pt-1.5 text-[11px]">
                  {activeProgress.checks.map((c) => (
                    <span
                      key={c.label}
                      className={`inline-flex items-center gap-1 ${
                        c.done ? 'text-[#7af0a6]' : 'text-[#9e9686]'
                      }`}
                    >
                      <Check className={`h-3 w-3 ${c.done ? 'opacity-100' : 'opacity-25'}`} aria-hidden="true" />
                      {c.label}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
                {/* Instrument Selector + Glass Presets */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="thin-scroll flex items-center gap-1 overflow-x-auto">
                    {INSTRUMENT_OPTIONS.map((opt) => {
                      const active = selectedId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playBrassClick(soundEnabled, 610);
                            setSelectedId(opt.id);
                          }}
                          aria-pressed={active}
                          className={`whitespace-nowrap shrink-0 px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                            active
                              ? 'bg-[#d4ad64] text-[#09111d]'
                              : 'text-[#bfb6a4] hover:bg-white/5 hover:text-[#f2ead8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* 7-Wavelength Interactive Legend */}
                  <div className="flex items-center gap-1" role="group" aria-label="Spectral wavelengths">
                    {SPECTRAL_BANDS.map((band) => {
                      const on = config.enabledWavelengths.includes(band.wavelengthNm);
                      return (
                        <button
                          key={band.id}
                          type="button"
                          onClick={() => toggleWavelength(band.wavelengthNm)}
                          aria-pressed={on}
                          title={`${band.name} (${band.wavelengthNm} nm)`}
                          aria-label={`Toggle ${band.name} ${band.wavelengthNm} nanometers`}
                          className={`flex h-6 items-center gap-1 px-1.5 font-mono text-[10px] tabular-nums transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                            on ? 'opacity-100 text-[#ece4d2]' : 'opacity-35 text-[#8a8376]'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-sm"
                            style={{ backgroundColor: band.color }}
                            aria-hidden="true"
                          />
                          <span className="hidden md:inline">{band.wavelengthNm}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Instrument Contextual Sliders */}
                <div className="flex flex-wrap items-end gap-4">
                  {(selectedId === 'prism' || selectedId === 'screenA') && (
                    <>
                      {renderSlider(
                        'prism-yaw-ctrl',
                        'Prism Rotation',
                        config.prismYawDeg,
                        -35,
                        40,
                        0.5,
                        '°',
                        setPrismYawDeg
                      )}
                      <div className="flex flex-wrap items-center gap-1">
                        {GLASS_IDS.map((gid) => {
                          const g = OPTICAL_GLASS_PRESETS[gid];
                          const active = config.glassId === gid;
                          return (
                            <button
                              key={gid}
                              type="button"
                              onClick={() => {
                                playBrassClick(soundEnabled, 660);
                                setGlassId(gid);
                              }}
                              aria-pressed={active}
                              className={`whitespace-nowrap px-2.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882] ${
                                active
                                  ? 'bg-[#d4ad64]/24 text-[#f5e1b5] ring-1 ring-inset ring-[#d4ad64]/60'
                                  : 'border border-[#d4ad64]/20 text-[#b7afa0] hover:text-[#f0e7d5]'
                              }`}
                            >
                              {g.name}
                            </button>
                          );
                        })}
                      </div>
                      <div className="font-mono text-[11px] tabular-nums text-[#bcb4a3]">
                        n(580) {simulation.prismMetrics.yellowIndex.toFixed(3)} · Δθ{' '}
                        {simulation.prismMetrics.angularSpreadDeg.toFixed(2)}°
                        {simulation.tirOccurred ? ' · TIR' : ''}
                      </div>
                    </>
                  )}

                  {selectedId === 'source' && (
                    <>
                      {renderSlider(
                        'src-aperture',
                        'Source Aperture',
                        config.sourceAperture * 100,
                        6,
                        28,
                        0.5,
                        ' cm',
                        (v) => setSourceAperture(v / 100)
                      )}
                      {renderSlider(
                        'src-intensity',
                        'Beam Intensity',
                        config.sourceIntensity,
                        0.3,
                        1.5,
                        0.05,
                        '×',
                        setSourceIntensity,
                        2
                      )}
                    </>
                  )}

                  {selectedId === 'lens' && (
                    <>
                      {renderSlider(
                        'lens-x-ctrl',
                        'Rail Position',
                        config.lensPos.x,
                        -1.6,
                        1.4,
                        0.05,
                        ' m',
                        setLensX,
                        2
                      )}
                      {renderSlider(
                        'lens-f-ctrl',
                        'Focal Length',
                        config.lensFocalLength,
                        0.7,
                        2.0,
                        0.05,
                        ' m',
                        setLensFocalLength,
                        2
                      )}
                      <div className="flex items-center gap-1">
                        {(['converging', 'diverging'] as const).map((lt) => (
                          <button
                            key={lt}
                            type="button"
                            onClick={() => setLensType(lt)}
                            aria-pressed={config.lensType === lt}
                            className={`whitespace-nowrap px-2.5 py-1.5 text-[11px] font-medium capitalize ${
                              config.lensType === lt
                                ? 'bg-[#d4ad64]/24 text-[#f5e1b5] ring-1 ring-inset ring-[#d4ad64]/60'
                                : 'border border-[#d4ad64]/20 text-[#b7afa0]'
                            }`}
                          >
                            {lt}
                          </button>
                        ))}
                      </div>
                    </>
                  )}

                  {selectedId === 'mirrorA' &&
                    renderSlider(
                      'mirA-yaw',
                      'Mirror A Angle',
                      config.mirrorAYawDeg,
                      -180,
                      0,
                      1,
                      '°',
                      setMirrorAYawDeg
                    )}
                  {selectedId === 'mirrorB' &&
                    renderSlider(
                      'mirB-yaw',
                      'Mirror B Angle',
                      config.mirrorBYawDeg,
                      -45,
                      120,
                      1,
                      '°',
                      setMirrorBYawDeg
                    )}
                  {selectedId === 'concaveMirror' &&
                    renderSlider(
                      'concave-yaw',
                      'Concave Mirror Angle',
                      config.concaveMirrorYawDeg,
                      -180,
                      -60,
                      1,
                      '°',
                      setConcaveMirrorYawDeg
                    )}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
