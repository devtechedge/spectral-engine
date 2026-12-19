'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  FlaskConical,
  FolderOpen,
  Info,
  LineChart,
  Link2,
  RotateCcw,
  Settings,
  Tag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLabStore } from '../state/useLabStore';
import { CAMERA_PRESETS } from '../cameras/presets';
import {
  DEPARTMENTS,
  type ImagingStationId,
  type PhotonicsStationId,
} from '../labs/registry';
import { GRAND_EXPERIMENTS } from '../experiments/catalog';
import {
  OPTICAL_GLASS_PRESETS,
  SPECTRAL_BANDS,
  type ExperimentId,
  type LabMode,
  type OpticalComponentId,
  type OpticalGlassId,
} from '../optics/types';
import type { DiffractionApparatus } from '../optics/wave/diffraction';
import type { WavePlateMode } from '../optics/polarization/jones';
import { REFERENCE_SPECTRA } from '../optics/imaging/imaging';
import { playBrassClick, playCompletionChime } from '../utils/audio';
import {
  hasShareParams,
  parseShareParams,
  serializeFullShareParams,
} from '../utils/shareState';
import { GrandDrawers, type DrawerTab } from './GrandDrawers';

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

const PHOTONICS_STATIONS: { id: PhotonicsStationId; label: string }[] = [
  { id: 'michelson', label: 'Michelson' },
  { id: 'machZehnder', label: 'Mach-Zehnder' },
  { id: 'fiber', label: 'Optical Fibre' },
  { id: 'resonator', label: 'Laser Cavity' },
];

const IMAGING_STATIONS: { id: ImagingStationId; label: string }[] = [
  { id: 'telescope', label: 'Telescope' },
  { id: 'microscope', label: 'Microscope' },
  { id: 'spectrometer', label: 'Spectrometer' },
];

export function LabHUD() {
  const store = useLabStore();
  const {
    department,
    photonicsStation,
    imagingStation,
    config,
    simulation,
    selectedId,
    activeCamera,
    showRays,
    showLabels,
    dockOpen,
    soundEnabled,
    activeGrandExpId,
    waveParams,
    waveResult,
    polParams,
    polResult,
    fiberParams,
    fiberResult,
    michelsonParams,
    michelsonResult,
    machParams,
    machResult,
    resonatorParams,
    resonatorResult,
    telescopeParams,
    telescopeResult,
    microscopeParams,
    microscopeResult,
    spectrometerSource,
    spectrometerResolutionNm,
    spectrometerOffsetNm,
    completedExperimentIds,
  } = store;

  const [drawerTab, setDrawerTab] = useState<DrawerTab>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const didInitRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);

  // Hydrate persisted workspaces/notebook/progress & optional deep-link URL state once on client
  useEffect(() => {
    if (!didInitRef.current) {
      didInitRef.current = true;
      queueMicrotask(() => {
        store.hydratePersistence();
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          store.setDockOpen(false);
        }
        if (typeof window !== 'undefined' && window.location.search) {
          const parsed = parseShareParams(window.location.search);
          if (hasShareParams(parsed)) {
            store.applyShareParams(parsed);
          }
        }
      });
    }
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [store]);

  const activeGrandExp = activeGrandExpId
    ? GRAND_EXPERIMENTS.find((e) => e.id === activeGrandExpId) ?? null
    : null;
  const grandEval = activeGrandExp
    ? activeGrandExp.evaluate(store.getGrandSnapshot())
    : null;

  const legacyProgress =
    config.activeExperiment === 'A'
      ? simulation.experimentA
      : config.activeExperiment === 'B'
      ? simulation.experimentB
      : simulation.experimentC;

  // Auto-record completion & optional chime once when an active experiment completes
  const prevGrandDoneRef = useRef(false);
  useEffect(() => {
    if (activeGrandExp && grandEval?.completed) {
      if (!prevGrandDoneRef.current) {
        playCompletionChime(soundEnabled);
      }
      if (!completedExperimentIds.includes(activeGrandExp.id)) {
        queueMicrotask(() => store.markExperimentCompleted(activeGrandExp.id));
      }
    }
    prevGrandDoneRef.current = Boolean(grandEval?.completed);
  }, [activeGrandExp, grandEval?.completed, soundEnabled, completedExperimentIds, store]);

  const prevLegacyDoneRef = useRef(false);
  useEffect(() => {
    if (
      department === 'geometric' &&
      config.mode === 'experiments' &&
      legacyProgress.completed &&
      !prevLegacyDoneRef.current
    ) {
      playCompletionChime(soundEnabled);
    }
    prevLegacyDoneRef.current = legacyProgress.completed;
  }, [department, config.mode, legacyProgress.completed, soundEnabled]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setDrawerTab(null);
      } else if (e.key === 'h' || e.key === 'H') {
        store.toggleDock();
      } else if (e.key === 'r' || e.key === 'R') {
        store.resetCurrent();
      } else if (e.key >= '1' && e.key <= '5' && store.department === 'geometric') {
        const preset = CAMERA_PRESETS[Number(e.key) - 1];
        if (preset) store.setCameraPreset(preset.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);

  const handleCopyShare = async () => {
    playBrassClick(soundEnabled, 720);
    const query = serializeFullShareParams({
      department,
      photonicsStation,
      imagingStation,
      materialId: store.materialId,
      compareMaterialId: store.compareMaterialId,
      activeGrandExpId,
      geometric: config,
      wave: waveParams,
      polarization: polParams,
      fiber: fiberParams,
      michelson: michelsonParams,
      machZehnder: machParams,
      resonator: resonatorParams,
      telescope: telescopeParams,
      microscope: microscopeParams,
      spectrometerSource,
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}${query}`;
    window.history.replaceState(null, '', query);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // URL bar already reflects current share state
    }
    setCopiedShare(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedShare(false), 1800);
  };

  const toggleDrawer = (tab: Exclude<DrawerTab, null>) => {
    playBrassClick(soundEnabled, 640);
    setDrawerTab((cur) => (cur === tab ? null : tab));
  };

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
    <label htmlFor={id} className="flex min-w-[145px] flex-1 flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="whitespace-nowrap text-[#c8bfad]">{label}</span>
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
      data-department={department}
      data-mode={config.mode}
      data-experiment={activeGrandExpId ?? config.activeExperiment}
      data-complete={
        grandEval ? (grandEval.completed ? 'true' : 'false') : legacyProgress.completed ? 'true' : 'false'
      }
    >
      {/* Top 3-Zone Navigation Bar */}
      <header className="pointer-events-auto flex w-full items-center justify-between gap-2 border-b border-[#d4ad64]/20 bg-[#09111d]/95 px-2.5 py-2 sm:gap-4 sm:px-5 sm:py-2">
        <div className="flex shrink-0 items-center gap-2">
          <h1 className="whitespace-nowrap font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide text-[#f2ead8] sm:text-xl">
            <span className="sm:hidden">Spectral</span>
            <span className="hidden lg:inline">Spectral Engine</span>
            <span className="hidden sm:inline lg:hidden">Spectral</span>
          </h1>
        </div>

        {/* 5-Department Switcher */}
        <nav
          aria-label="Research departments"
          className="thin-scroll flex items-center gap-0.5 overflow-x-auto border border-[#d4ad64]/25 bg-[#0e1726] p-0.5"
        >
          {DEPARTMENTS.map((dept) => {
            const active = department === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => {
                  playBrassClick(soundEnabled, 620);
                  store.setDepartment(dept.id);
                }}
                aria-pressed={active}
                className={`whitespace-nowrap shrink-0 px-2 py-1 text-[11px] font-medium transition-colors sm:px-2.5 ${
                  active
                    ? 'bg-[#d4ad64] text-[#09111d]'
                    : 'text-[#cfc6b4] hover:text-[#f5ebd6]'
                }`}
              >
                {dept.shortLabel}
              </button>
            );
          })}
        </nav>

        {/* Right Drawer & Utility Bar */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => toggleDrawer('experiments')}
            aria-pressed={drawerTab === 'experiments'}
            title="Guided Experiments (18)"
            className={`inline-flex h-8 items-center gap-1 border px-2 text-[11px] font-medium transition-colors ${
              drawerTab === 'experiments'
                ? 'border-[#d4ad64] bg-[#d4ad64] text-[#09111d]'
                : 'border-[#d4ad64]/30 text-[#e8d5a8] hover:border-[#d4ad64]/70'
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Labs ({completedExperimentIds.length}/18)</span>
          </button>
          <button
            type="button"
            onClick={() => toggleDrawer('charts')}
            aria-pressed={drawerTab === 'charts'}
            aria-label="Materials and scientific charts"
            className={`flex h-8 w-8 items-center justify-center border transition-colors ${
              drawerTab === 'charts'
                ? 'border-[#d4ad64] bg-[#d4ad64] text-[#09111d]'
                : 'border-[#d4ad64]/30 text-[#d6cdb8] hover:border-[#d4ad64]/70'
            }`}
          >
            <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => toggleDrawer('physics')}
            aria-pressed={drawerTab === 'physics'}
            aria-label="Physics derivations and equations"
            className={`hidden h-8 w-8 items-center justify-center border transition-colors sm:flex ${
              drawerTab === 'physics'
                ? 'border-[#d4ad64] bg-[#d4ad64] text-[#09111d]'
                : 'border-[#d4ad64]/30 text-[#d6cdb8] hover:border-[#d4ad64]/70'
            }`}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => toggleDrawer('notebook')}
            aria-pressed={drawerTab === 'notebook'}
            aria-label="Lab notebook"
            className={`hidden h-8 w-8 items-center justify-center border transition-colors sm:flex ${
              drawerTab === 'notebook'
                ? 'border-[#d4ad64] bg-[#d4ad64] text-[#09111d]'
                : 'border-[#d4ad64]/30 text-[#d6cdb8] hover:border-[#d4ad64]/70'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => toggleDrawer('workspaces')}
            aria-pressed={drawerTab === 'workspaces'}
            aria-label="Saved workspaces"
            className={`hidden h-8 w-8 items-center justify-center border transition-colors md:flex ${
              drawerTab === 'workspaces'
                ? 'border-[#d4ad64] bg-[#d4ad64] text-[#09111d]'
                : 'border-[#d4ad64]/30 text-[#d6cdb8] hover:border-[#d4ad64]/70'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleCopyShare}
            aria-label={copiedShare ? 'Share link copied' : 'Copy shareable link'}
            className="flex h-8 w-8 items-center justify-center border border-[#d4ad64]/30 text-[#d6cdb8] hover:border-[#d4ad64]/70"
          >
            {copiedShare ? (
              <Check className="h-3.5 w-3.5 text-[#7af0a6]" aria-hidden="true" />
            ) : (
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => toggleDrawer('settings')}
            aria-pressed={drawerTab === 'settings'}
            aria-label="Settings"
            className={`hidden h-8 w-8 items-center justify-center border transition-colors sm:flex ${
              drawerTab === 'settings'
                ? 'border-[#d4ad64] bg-[#d4ad64] text-[#09111d]'
                : 'border-[#d4ad64]/30 text-[#d6cdb8] hover:border-[#d4ad64]/70'
            }`}
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={store.toggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            aria-pressed={soundEnabled}
            className="hidden h-8 w-8 items-center justify-center border border-[#d4ad64]/30 text-[#d6cdb8] hover:border-[#d4ad64]/70 md:flex"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => {
              playBrassClick(soundEnabled, 520);
              store.resetCurrent();
            }}
            aria-label="Reset current department"
            className="inline-flex h-8 items-center gap-1 border border-[#d4ad64]/45 bg-[#121e31] px-2 text-[11px] font-medium text-[#eed7a2] hover:bg-[#d4ad64]/20"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Slide-over Drawers */}
      <GrandDrawers activeTab={drawerTab} onClose={() => setDrawerTab(null)} />

      {/* Bottom Collapsible Control Dock */}
      <div className="pointer-events-none flex w-full flex-col items-center px-2 pb-2 sm:px-4 sm:pb-3">
        <button
          type="button"
          onClick={() => {
            playBrassClick(soundEnabled, 580);
            store.toggleDock();
          }}
          aria-expanded={dockOpen}
          className="pointer-events-auto inline-flex items-center gap-1.5 whitespace-nowrap border border-b-0 border-[#d4ad64]/35 bg-[#0b1422] px-3.5 py-1 text-[11px] font-medium tracking-wide text-[#e8d29d] hover:bg-[#142238]"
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
            className="pointer-events-auto w-full max-w-[1100px] border border-[#d4ad64]/35 bg-[#0a1320] text-[#ede8dc] shadow-2xl"
          >
            {/* Active Guided Experiment Banner (compact single line) */}
            {activeGrandExp && grandEval && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4ad64]/20 bg-[#101c2e] px-3 py-1.5 text-[11px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-[#d4ad64]">
                    EXP {activeGrandExp.number}:
                  </span>
                  <span className="font-medium text-[#f2ead8]">{activeGrandExp.title}</span>
                  <span className={grandEval.completed ? 'text-[#7af0a6]' : 'text-[#bdb5a4]'}>
                    {grandEval.completed ? '✓ Completed · ' : ''}
                    {grandEval.summary}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[#eed7a2]">{grandEval.resultMetric}</span>
                  <button
                    type="button"
                    onClick={store.clearGrandExperiment}
                    aria-label="Dismiss experiment banner"
                    className="text-[#9d9686] hover:text-[#f2ead8]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* ── DEPARTMENT A: GEOMETRIC OPTICS ── */}
            {department === 'geometric' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4ad64]/20 px-3 py-1.5 sm:px-4">
                  <div className="flex items-center gap-1">
                    {MODE_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => store.setMode(m.id)}
                        aria-pressed={config.mode === m.id}
                        className={`whitespace-nowrap px-2.5 py-1 text-[11px] font-medium ${
                          config.mode === m.id
                            ? 'bg-[#d4ad64]/24 text-[#f4dfb0] ring-1 ring-inset ring-[#d4ad64]/60'
                            : 'text-[#bfb7a5] hover:text-[#f2ead8]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <div className="thin-scroll flex items-center gap-1 overflow-x-auto">
                    <Camera className="mr-0.5 hidden h-3 w-3 text-[#9f998a] sm:inline" aria-hidden="true" />
                    {CAMERA_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => store.setCameraPreset(p.id)}
                        aria-pressed={activeCamera === p.id}
                        className={`whitespace-nowrap shrink-0 px-2 py-1 text-[10px] font-medium ${
                          activeCamera === p.id
                            ? 'bg-white/10 text-[#f4dfb0]'
                            : 'text-[#9e9788] hover:text-[#e5dcc8]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={store.toggleRays}
                      aria-pressed={showRays}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] ${
                        showRays ? 'text-[#f3dfb0]' : 'text-[#8e887a]'
                      }`}
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      Rays
                    </button>
                    <button
                      type="button"
                      onClick={store.toggleLabels}
                      aria-pressed={showLabels}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] ${
                        showLabels ? 'text-[#f3dfb0]' : 'text-[#8e887a]'
                      }`}
                    >
                      <Tag className="h-3 w-3" aria-hidden="true" />
                      Labels
                    </button>
                  </div>
                </div>

                {config.mode === 'experiments' ? (
                  <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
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
                              onClick={() => store.setExperiment(exp.id)}
                              aria-pressed={active}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium ${
                                active
                                  ? 'bg-[#d4ad64] text-[#09111d]'
                                  : 'border border-[#d4ad64]/25 text-[#d1c8b6]'
                              }`}
                            >
                              {done && <Check className="h-3 w-3" aria-hidden="true" />}
                              {exp.short}
                            </button>
                          );
                        })}
                      </div>
                      <p className={`text-[11px] ${legacyProgress.completed ? 'text-[#7af0a6]' : 'text-[#d9ceba]'}`}>
                        {legacyProgress.summary}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-end gap-4">
                      {config.activeExperiment === 'A' && (
                        <>
                          {renderSlider('expA-yaw', 'Prism Angle', config.prismYawDeg, -35, 40, 0.5, '°', store.setPrismYawDeg)}
                          <div className="flex flex-wrap items-center gap-1">
                            {GLASS_IDS.map((gid) => (
                              <button
                                key={gid}
                                type="button"
                                onClick={() => store.setGlassId(gid)}
                                aria-pressed={config.glassId === gid}
                                className={`px-2 py-1 text-[11px] ${
                                  config.glassId === gid
                                    ? 'bg-[#d4ad64]/25 text-[#f4e0b1] ring-1 ring-inset ring-[#d4ad64]/65'
                                    : 'border border-[#d4ad64]/20 text-[#b7afa0]'
                                }`}
                              >
                                {OPTICAL_GLASS_PRESETS[gid].code}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      {config.activeExperiment === 'B' && (
                        <>
                          {renderSlider('expB-lx', 'Lens Position', config.lensPos.x, -1.6, 1.2, 0.05, ' m', store.setLensX, 2)}
                          {renderSlider('expB-sx', 'Screen II Position', config.screenBPos.x, 0.3, 3.5, 0.05, ' m', store.setScreenBX, 2)}
                          {renderSlider('expB-f', 'Focal Length f', config.lensFocalLength, 0.7, 1.8, 0.05, ' m', store.setLensFocalLength, 2)}
                        </>
                      )}
                      {config.activeExperiment === 'C' && (
                        <>
                          {renderSlider('expC-mA', 'Mirror A', config.mirrorAYawDeg, -175, -95, 0.5, '°', store.setMirrorAYawDeg)}
                          {renderSlider('expC-mB', 'Mirror B', config.mirrorBYawDeg, 5, 85, 0.5, '°', store.setMirrorBYawDeg)}
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="thin-scroll flex items-center gap-1 overflow-x-auto">
                        {INSTRUMENT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => store.setSelectedId(opt.id)}
                            aria-pressed={selectedId === opt.id}
                            className={`whitespace-nowrap shrink-0 px-2.5 py-1 text-[11px] font-medium ${
                              selectedId === opt.id
                                ? 'bg-[#d4ad64] text-[#09111d]'
                                : 'text-[#bfb6a4] hover:text-[#f2ead8]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1" role="group" aria-label="Spectral wavelengths">
                        {SPECTRAL_BANDS.map((band) => {
                          const on = config.enabledWavelengths.includes(band.wavelengthNm);
                          return (
                            <button
                              key={band.id}
                              type="button"
                              onClick={() => store.toggleWavelength(band.wavelengthNm)}
                              aria-pressed={on}
                              title={`${band.name} (${band.wavelengthNm} nm)`}
                              className={`flex h-5 items-center gap-1 px-1 font-mono text-[10px] ${on ? 'opacity-100 text-[#ece4d2]' : 'opacity-35 text-[#8a8376]'}`}
                            >
                              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: band.color }} />
                              <span className="hidden md:inline">{band.wavelengthNm}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-end gap-4">
                      {(selectedId === 'prism' || selectedId === 'screenA') && (
                        <>
                          {renderSlider('p-yaw', 'Prism Rotation', config.prismYawDeg, -35, 40, 0.5, '°', store.setPrismYawDeg)}
                          <div className="flex flex-wrap items-center gap-1">
                            {GLASS_IDS.map((gid) => (
                              <button
                                key={gid}
                                type="button"
                                onClick={() => store.setGlassId(gid)}
                                aria-pressed={config.glassId === gid}
                                className={`px-2 py-1 text-[11px] ${
                                  config.glassId === gid
                                    ? 'bg-[#d4ad64]/24 text-[#f5e1b5] ring-1 ring-inset ring-[#d4ad64]/60'
                                    : 'border border-[#d4ad64]/20 text-[#b7afa0]'
                                }`}
                              >
                                {OPTICAL_GLASS_PRESETS[gid].name}
                              </button>
                            ))}
                          </div>
                          <div className="font-mono text-[11px] text-[#bcb4a3]">
                            n(580) {simulation.prismMetrics.yellowIndex.toFixed(3)} · Δθ {simulation.prismMetrics.angularSpreadDeg.toFixed(2)}°{simulation.tirOccurred ? ' · TIR' : ''}
                          </div>
                        </>
                      )}
                      {selectedId === 'source' && (
                        <>
                          {renderSlider('src-ap', 'Aperture', config.sourceAperture * 100, 6, 28, 0.5, ' cm', (v) => store.setSourceAperture(v / 100))}
                          {renderSlider('src-int', 'Intensity', config.sourceIntensity, 0.3, 1.5, 0.05, '×', store.setSourceIntensity, 2)}
                        </>
                      )}
                      {selectedId === 'lens' && (
                        <>
                          {renderSlider('l-x', 'Rail Position', config.lensPos.x, -1.6, 1.4, 0.05, ' m', store.setLensX, 2)}
                          {renderSlider('l-f', 'Focal Length', config.lensFocalLength, 0.7, 2.0, 0.05, ' m', store.setLensFocalLength, 2)}
                          <div className="flex gap-1">
                            {(['converging', 'diverging'] as const).map((lt) => (
                              <button
                                key={lt}
                                type="button"
                                onClick={() => store.setLensType(lt)}
                                aria-pressed={config.lensType === lt}
                                className={`px-2 py-1 text-[11px] capitalize ${config.lensType === lt ? 'bg-[#d4ad64]/24 text-[#f5e1b5] ring-1 ring-inset ring-[#d4ad64]/60' : 'border border-[#d4ad64]/20 text-[#b7afa0]'}`}
                              >
                                {lt}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      {selectedId === 'mirrorA' && renderSlider('mA', 'Mirror A', config.mirrorAYawDeg, -180, 0, 1, '°', store.setMirrorAYawDeg)}
                      {selectedId === 'mirrorB' && renderSlider('mB', 'Mirror B', config.mirrorBYawDeg, -45, 120, 1, '°', store.setMirrorBYawDeg)}
                      {selectedId === 'concaveMirror' && renderSlider('cm', 'Concave Mirror', config.concaveMirrorYawDeg, -180, -60, 1, '°', store.setConcaveMirrorYawDeg)}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ── DEPARTMENT B: WAVE OPTICS ── */}
            {department === 'wave' && (
              <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {([
                      ['singleSlit', 'Single Slit'],
                      ['doubleSlit', 'Double Slit'],
                      ['grating', 'Grating'],
                    ] as [DiffractionApparatus, string][]).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => store.updateWaveParams({ apparatus: id })}
                        aria-pressed={waveParams.apparatus === id}
                        className={`px-2.5 py-1 text-[11px] font-medium ${
                          waveParams.apparatus === id
                            ? 'bg-[#4ec9f5] text-[#09111d]'
                            : 'border border-[#4ec9f5]/30 text-[#cbeeff]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        store.updateWaveParams({
                          model: waveParams.model === 'fraunhofer' ? 'fresnelApprox' : 'fraunhofer',
                        })
                      }
                      className="ml-1 border border-[#d4ad64]/25 px-2 py-1 font-mono text-[10px] text-[#e8d29d]"
                    >
                      {waveParams.model === 'fraunhofer' ? 'Fraunhofer' : 'Fresnel Approx'}
                    </button>
                  </div>
                  <div className="font-mono text-[11px] text-[#b9ebff]">
                    y₁={waveResult.firstMinimumMm.toFixed(1)}mm · Δy={waveResult.fringeSpacingMm.toFixed(2)}mm · V={waveResult.visibility.toFixed(2)}
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3.5">
                  {renderSlider('w-wl', 'Wavelength λ', waveParams.wavelengthNm, 400, 700, 2, ' nm', (v) => store.updateWaveParams({ wavelengthNm: v }), 0)}
                  {renderSlider('w-a', 'Slit Width a', waveParams.slitWidthUm, 10, 160, 1, ' μm', (v) => store.updateWaveParams({ slitWidthUm: v }), 0)}
                  {waveParams.apparatus !== 'singleSlit' &&
                    renderSlider('w-d', 'Separation d', waveParams.slitSeparationUm, 50, 480, 5, ' μm', (v) => store.updateWaveParams({ slitSeparationUm: v }), 0)}
                  {waveParams.apparatus === 'grating' &&
                    renderSlider('w-n', 'Slit Count N', waveParams.slitCount, 3, 20, 1, '', (v) => store.updateWaveParams({ slitCount: v }), 0)}
                  {renderSlider('w-L', 'Screen Dist L', waveParams.screenDistanceM, 0.4, 2.8, 0.05, ' m', (v) => store.updateWaveParams({ screenDistanceM: v }), 2)}
                  {renderSlider('w-c', 'Coherence', waveParams.coherence, 0, 1, 0.02, '', (v) => store.updateWaveParams({ coherence: v }), 2)}
                </div>
              </div>
            )}

            {/* ── DEPARTMENT C: POLARIZATION ── */}
            {department === 'polarization' && (
              <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {([
                      ['none', 'No Plate'],
                      ['qwp', 'Quarter-Wave'],
                      ['hwp', 'Half-Wave'],
                      ['calcite', 'Calcite'],
                    ] as [WavePlateMode, string][]).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => store.updatePolParams({ wavePlate: id })}
                        aria-pressed={polParams.wavePlate === id}
                        className={`px-2.5 py-1 text-[11px] font-medium ${
                          polParams.wavePlate === id
                            ? 'bg-[#c88cff] text-[#09111d]'
                            : 'border border-[#c88cff]/30 text-[#e8d4ff]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="font-mono text-[11px] text-[#e4c6ff]">
                    {polResult.afterWavePlate.kind.toUpperCase()} · Malus T={(polResult.malusFraction * 100).toFixed(1)}% · R_p={(polResult.fresnel.rp * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3.5">
                  {renderSlider('pol-p', 'Polarizer', polParams.polarizerAngleDeg, 0, 180, 1, '°', (v) => store.updatePolParams({ polarizerAngleDeg: v }), 0)}
                  {polParams.wavePlate !== 'none' &&
                    renderSlider('pol-wp', 'Plate Axis', polParams.wavePlateAngleDeg, 0, 180, 1, '°', (v) => store.updatePolParams({ wavePlateAngleDeg: v }), 0)}
                  {renderSlider('pol-a', 'Analyzer', polParams.analyzerAngleDeg, 0, 180, 1, '°', (v) => store.updatePolParams({ analyzerAngleDeg: v }), 0)}
                  {renderSlider('pol-inc', 'Fresnel θ', polParams.incidenceDeg, 0, 86, 0.5, '°', (v) => store.updatePolParams({ incidenceDeg: v }), 1)}
                </div>
              </div>
            )}

            {/* ── DEPARTMENT D: PHOTONICS ── */}
            {department === 'photonics' && (
              <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="thin-scroll flex items-center gap-1 overflow-x-auto">
                    {PHOTONICS_STATIONS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => store.setPhotonicsStation(st.id)}
                        aria-pressed={photonicsStation === st.id}
                        className={`whitespace-nowrap shrink-0 px-2.5 py-1 text-[11px] font-medium ${
                          photonicsStation === st.id
                            ? 'bg-[#5ee8a2] text-[#09111d]'
                            : 'border border-[#5ee8a2]/30 text-[#c9f8e0]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <div className="font-mono text-[11px] text-[#bbf7d7]">
                    {photonicsStation === 'michelson' && `OPD=${michelsonResult.opdUm.toFixed(2)}μm · Fringes=${michelsonResult.fringesShifted.toFixed(1)} · V=${michelsonResult.contrast.toFixed(2)}`}
                    {photonicsStation === 'machZehnder' && `D1=${(machResult.detector1Intensity * 100).toFixed(1)}% · D2=${(machResult.detector2Intensity * 100).toFixed(1)}%`}
                    {photonicsStation === 'fiber' && `NA=${fiberResult.numericalAperture.toFixed(3)} · θ_max=${fiberResult.acceptanceAngleDeg.toFixed(1)}° · ${fiberResult.isGuided ? 'GUIDED' : 'LOSS'}`}
                    {photonicsStation === 'resonator' && `g₁g₂=${resonatorResult.stabilityProduct.toFixed(2)} · FSR=${resonatorResult.fsrMhz.toFixed(0)}MHz · ${resonatorResult.isStable ? 'STABLE' : 'UNSTABLE'}`}
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3.5">
                  {photonicsStation === 'michelson' && (
                    <>
                      {renderSlider('mich-x', 'M2 Displacement', michelsonParams.mirrorDisplacementUm, -3.5, 3.5, 0.05, ' μm', (v) => store.updateMichelsonParams({ mirrorDisplacementUm: v }), 2)}
                      {renderSlider('mich-c', 'Coherence Len', michelsonParams.coherenceLengthUm, 2, 35, 1, ' μm', (v) => store.updateMichelsonParams({ coherenceLengthUm: v }), 0)}
                      {renderSlider('mich-wl', 'Wavelength', michelsonParams.wavelengthNm, 420, 680, 2, ' nm', (v) => store.updateMichelsonParams({ wavelengthNm: v }), 0)}
                    </>
                  )}
                  {photonicsStation === 'machZehnder' && (
                    <>
                      {renderSlider('mz-d', 'Arm Delay Δx', machParams.armDeltaUm, -1.0, 1.0, 0.01, ' μm', (v) => store.updateMachParams({ armDeltaUm: v }), 2)}
                      {renderSlider('mz-wl', 'Wavelength', machParams.wavelengthNm, 420, 680, 2, ' nm', (v) => store.updateMachParams({ wavelengthNm: v }), 0)}
                    </>
                  )}
                  {photonicsStation === 'fiber' && (
                    <>
                      {renderSlider('fib-nc', 'n_core', fiberParams.nCore, 1.44, 1.56, 0.002, '', (v) => store.updateFiberParams({ nCore: v }), 3)}
                      {renderSlider('fib-ncl', 'n_clad', fiberParams.nCladding, 1.4, 1.48, 0.002, '', (v) => store.updateFiberParams({ nCladding: v }), 3)}
                      {renderSlider('fib-ang', 'Launch θ', fiberParams.launchAngleDeg, 0, 35, 0.5, '°', (v) => store.updateFiberParams({ launchAngleDeg: v }), 1)}
                      {renderSlider('fib-bend', 'Bend Radius', fiberParams.bendRadiusMm, 8, 60, 1, ' mm', (v) => store.updateFiberParams({ bendRadiusMm: v }), 0)}
                    </>
                  )}
                  {photonicsStation === 'resonator' && (
                    <>
                      {renderSlider('res-L', 'Cavity L', resonatorParams.lengthM, 0.15, 1.1, 0.02, ' m', (v) => store.updateResonatorParams({ lengthM: v }), 2)}
                      {renderSlider('res-R1', 'Radius R₁', resonatorParams.r1M, 0.2, 2.0, 0.05, ' m', (v) => store.updateResonatorParams({ r1M: v }), 2)}
                      {renderSlider('res-R2', 'Radius R₂', resonatorParams.r2M, 0.2, 2.0, 0.05, ' m', (v) => store.updateResonatorParams({ r2M: v }), 2)}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ── DEPARTMENT E: IMAGING & SPECTROSCOPY ── */}
            {department === 'imaging' && (
              <div className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {IMAGING_STATIONS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => store.setImagingStation(st.id)}
                        aria-pressed={imagingStation === st.id}
                        className={`px-2.5 py-1 text-[11px] font-medium ${
                          imagingStation === st.id
                            ? 'bg-[#ff9d5c] text-[#09111d]'
                            : 'border border-[#ff9d5c]/30 text-[#ffe0cc]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <div className="font-mono text-[11px] text-[#ffd4b5]">
                    {imagingStation === 'telescope' && `M=${telescopeResult.angularMagnification.toFixed(1)}× · Rayleigh=${telescopeResult.rayleighLimitArcsec.toFixed(2)}″ · Exit=${telescopeResult.exitPupilMm.toFixed(1)}mm`}
                    {imagingStation === 'microscope' && `Total=${microscopeResult.totalMag.toFixed(0)}× · Abbe Res=${microscopeResult.resolutionUm.toFixed(2)}μm`}
                    {imagingStation === 'spectrometer' && `${REFERENCE_SPECTRA[spectrometerSource].label}`}
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-3.5">
                  {imagingStation === 'telescope' && (
                    <>
                      {renderSlider('tel-fo', 'Objective fₒ', telescopeParams.objectiveFocalM, 0.4, 1.8, 0.05, ' m', (v) => store.updateTelescopeParams({ objectiveFocalM: v }), 2)}
                      {renderSlider('tel-fe', 'Eyepiece fₑ', telescopeParams.eyepieceFocalM * 1000, 15, 65, 1, ' mm', (v) => store.updateTelescopeParams({ eyepieceFocalM: v / 1000 }), 0)}
                      {renderSlider('tel-D', 'Aperture D', telescopeParams.objectiveDiameterMm, 30, 180, 2, ' mm', (v) => store.updateTelescopeParams({ objectiveDiameterMm: v }), 0)}
                    </>
                  )}
                  {imagingStation === 'microscope' && (
                    <>
                      {renderSlider('mic-fo', 'Obj Focal fₒ', microscopeParams.objectiveFocalMm, 2, 25, 0.5, ' mm', (v) => store.updateMicroscopeParams({ objectiveFocalMm: v }), 1)}
                      {renderSlider('mic-na', 'Num Aperture', microscopeParams.numericalAperture, 0.15, 1.25, 0.05, '', (v) => store.updateMicroscopeParams({ numericalAperture: v }), 2)}
                      {renderSlider('mic-wl', 'Wavelength', microscopeParams.wavelengthNm, 400, 680, 5, ' nm', (v) => store.updateMicroscopeParams({ wavelengthNm: v }), 0)}
                    </>
                  )}
                  {imagingStation === 'spectrometer' && (
                    <>
                      <div className="flex flex-wrap gap-1">
                        {(['hydrogen', 'sodium', 'mercury', 'mystery'] as const).map((src) => (
                          <button
                            key={src}
                            type="button"
                            onClick={() => store.setSpectrometer(src)}
                            aria-pressed={spectrometerSource === src}
                            className={`px-2.5 py-1 text-[11px] capitalize ${
                              spectrometerSource === src
                                ? 'bg-[#ff9d5c]/25 text-[#ffd9be] ring-1 ring-inset ring-[#ff9d5c]/65'
                                : 'border border-[#ff9d5c]/20 text-[#cfc2b5]'
                            }`}
                          >
                            {src}
                          </button>
                        ))}
                      </div>
                      {renderSlider('spec-res', 'Resolution', spectrometerResolutionNm, 1.5, 12, 0.5, ' nm', (v) => store.setSpectrometer(spectrometerSource, v, spectrometerOffsetNm), 1)}
                      {renderSlider('spec-off', 'Calib Offset', spectrometerOffsetNm, -15, 15, 0.5, ' nm', (v) => store.setSpectrometer(spectrometerSource, spectrometerResolutionNm, v), 1)}
                    </>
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
