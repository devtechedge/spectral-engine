'use client';

import { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FlaskConical,
  FolderOpen,
  Layers,
  LineChart,
  Plus,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLabStore } from '../state/useLabStore';
import {
  GRAND_EXPERIMENTS,
  TRACK_LABELS,
  type TrackId,
} from '../experiments/catalog';
import {
  MATERIAL_LIST,
  OPTICAL_MATERIALS,
  computeAbbeNumber,
  computeBrewsterAngleDeg,
  computeCriticalAngleDeg,
  type OpticalMaterialId,
} from '../optics/core/materials';
import { getDepartment, type QualityProfile } from '../labs/registry';
import {
  exportNotebookToCsv,
  validateImportedWorkspaceJson,
} from '../utils/workspaces';
import {
  DispersionCompareChart,
  MachZehnderBars,
  MichelsonProfileChart,
  PolarizationCharts,
  ResonatorStabilityChart,
  SpectrometerChart,
  WaveIntensityChart,
} from './ScientificCharts';

export type DrawerTab =
  | null
  | 'experiments'
  | 'charts'
  | 'physics'
  | 'notebook'
  | 'workspaces'
  | 'settings';

const TRACKS: TrackId[] = ['geometric', 'wave', 'polarization', 'photonics'];

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function GrandDrawers({
  activeTab,
  onClose,
}: {
  activeTab: DrawerTab;
  onClose: () => void;
}) {
  const store = useLabStore();
  const [wsName, setWsName] = useState('');
  const [noteText, setNoteText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  if (!activeTab) return null;

  const snap = store.getGrandSnapshot();
  const deptDef = getDepartment(store.department);
  const mat1 = OPTICAL_MATERIALS[store.materialId];
  const abbe1 = computeAbbeNumber(store.materialId);
  const crit1 = computeCriticalAngleDeg(mat1.nd, 1.0);
  const brewster1 = computeBrewsterAngleDeg(1.0, mat1.nd);

  const meta: Record<Exclude<DrawerTab, null>, { title: string; icon: typeof FlaskConical }> = {
    experiments: { title: `Guided Experiments (${store.completedExperimentIds.length}/${GRAND_EXPERIMENTS.length})`, icon: FlaskConical },
    charts: { title: 'Materials & Scientific Charts', icon: LineChart },
    physics: { title: 'Physics Model & Derivations', icon: Layers },
    notebook: { title: 'Lab Notebook', icon: BookOpen },
    workspaces: { title: 'Saved Workspaces', icon: FolderOpen },
    settings: { title: 'Laboratory Settings', icon: Settings },
  };
  const Icon = meta[activeTab].icon;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const record = validateImportedWorkspaceJson(text);
      if (!record) {
        setImportStatus('Invalid workspace JSON schema.');
      } else {
        store.importWorkspace(record);
        setImportStatus(`Imported "${record.name}".`);
      }
    } catch {
      setImportStatus('Unable to read workspace file.');
    }
    e.target.value = '';
  };

  return (
    <aside
      role="dialog"
      aria-label={meta[activeTab].title}
      className="pointer-events-auto fixed bottom-0 right-0 top-[49px] z-20 flex w-full max-w-[390px] flex-col border-l border-[#d4ad64]/35 bg-[#0a1320] text-[#ede8dc] shadow-2xl sm:top-[53px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#d4ad64]/25 px-4 py-3">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-[#d4ad64]" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-wide text-[#f2ead8]">
            {meta[activeTab].title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close drawer"
          className="flex h-7 w-7 items-center justify-center border border-[#d4ad64]/25 text-[#d1c7b2] hover:border-[#d4ad64]/65 hover:text-[#f8ead0]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Body */}
      <div className="thin-scroll flex-1 overflow-y-auto p-4 text-xs">
        {activeTab === 'experiments' && (
          <div className="flex flex-col gap-5">
            <div className="border border-[#d4ad64]/20 bg-[#0f1a2b] p-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="text-[#c8bfad]">Progress across 4 tracks</span>
                <span className="font-mono text-[#eed7a2]">
                  {Math.round((store.completedExperimentIds.length / GRAND_EXPERIMENTS.length) * 100)}%
                </span>
              </div>
              <div className="h-2 w-full bg-[#19283f]">
                <div
                  className="h-full bg-[#d4ad64] transition-all"
                  style={{
                    width: `${(store.completedExperimentIds.length / GRAND_EXPERIMENTS.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {TRACKS.map((track) => {
              const items = GRAND_EXPERIMENTS.filter((e) => e.track === track);
              return (
                <div key={track} className="flex flex-col gap-2">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d4ad64]">
                    {TRACK_LABELS[track]}
                  </h3>
                  {items.map((exp) => {
                    const active = store.activeGrandExpId === exp.id;
                    const done =
                      store.completedExperimentIds.includes(exp.id) ||
                      exp.evaluate(snap).completed;
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => {
                          store.selectGrandExperiment(exp.id);
                          store.setDockOpen(true);
                          onClose();
                        }}
                        className={`flex flex-col gap-1 border p-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#d4ad64] bg-[#d4ad64]/12'
                            : 'border-[#d4ad64]/20 bg-[#0d1726] hover:border-[#d4ad64]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#f2ead8]">
                            {exp.number}. {exp.title}
                          </span>
                          {done && (
                            <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#7af0a6]">
                              <Check className="h-3 w-3" aria-hidden="true" />
                              Done
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] leading-snug text-[#b5ae9d]">
                          {exp.objective}
                        </p>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'charts' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-[11px]">
                <span className="text-[#a9a292]">Primary Material</span>
                <select
                  value={store.materialId}
                  onChange={(e) => store.setMaterialId(e.target.value as OpticalMaterialId)}
                  className="border border-[#d4ad64]/30 bg-[#0f1a2b] px-2 py-1.5 text-xs text-[#f2ead8]"
                >
                  {MATERIAL_LIST.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.designation})
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-[11px]">
                <span className="text-[#a9a292]">Compare With</span>
                <select
                  value={store.compareMaterialId}
                  onChange={(e) => store.setCompareMaterialId(e.target.value as OpticalMaterialId)}
                  className="border border-[#d4ad64]/30 bg-[#0f1a2b] px-2 py-1.5 text-xs text-[#f2ead8]"
                >
                  {MATERIAL_LIST.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.designation})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <DispersionCompareChart
              primaryId={store.materialId}
              compareId={store.compareMaterialId}
            />

            <div className="grid grid-cols-2 gap-2 border border-[#d4ad64]/20 bg-[#0d1726] p-2.5 font-mono text-[11px]">
              <div>
                <div className="text-[10px] text-[#9b9484]">Index n_d (588 nm)</div>
                <div className="text-[#eed7a2]">{mat1.nd.toFixed(4)}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#9b9484]">Abbe V_d</div>
                <div className="text-[#eed7a2]">{Number.isFinite(abbe1) ? abbe1.toFixed(2) : '∞'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#9b9484]">Critical θ_c (→air)</div>
                <div className="text-[#eed7a2]">{crit1 ? `${crit1.toFixed(1)}°` : 'N/A'}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#9b9484]">Brewster θ_B (air→)</div>
                <div className="text-[#eed7a2]">{brewster1.toFixed(1)}°</div>
              </div>
            </div>

            {store.department === 'wave' && (
              <WaveIntensityChart result={store.waveResult} wavelengthNm={store.waveParams.wavelengthNm} />
            )}
            {store.department === 'polarization' && (
              <PolarizationCharts params={store.polParams} />
            )}
            {store.department === 'photonics' && store.photonicsStation === 'michelson' && (
              <MichelsonProfileChart result={store.michelsonResult} wavelengthNm={store.michelsonParams.wavelengthNm} />
            )}
            {store.department === 'photonics' && store.photonicsStation === 'machZehnder' && (
              <MachZehnderBars result={store.machResult} />
            )}
            {store.department === 'photonics' && store.photonicsStation === 'resonator' && (
              <ResonatorStabilityChart result={store.resonatorResult} />
            )}
            {store.department === 'imaging' && store.imagingStation === 'spectrometer' && (
              <SpectrometerChart
                channels={store.spectrometerResult.channels}
                peaks={store.spectrometerResult.peaks}
              />
            )}
          </div>
        )}

        {activeTab === 'physics' && (
          <div className="flex flex-col gap-3">
            <div className="border border-[#d4ad64]/25 bg-[#0f1a2b] p-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#d4ad64]">
                {deptDef.subtitle}
              </div>
              <h3 className="mt-1 text-sm font-semibold text-[#f2ead8]">{deptDef.label}</h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#bdb5a4]">
                {deptDef.summary}
              </p>
            </div>

            <div className="border border-[#d4ad64]/20 bg-[#0d1726] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9f998a]">
                Governing Equations &amp; Live State
              </div>
              {store.department === 'geometric' && (
                <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-[#e8d9b8]">
                  <li>n(λ) = {mat1.model === 'sellmeier' ? 'Sellmeier 3-term' : mat1.model === 'cauchy' ? 'Cauchy 2-term' : 'Constant'} ({mat1.designation})</li>
                  <li>Δθ spread = {store.simulation.prismMetrics.angularSpreadDeg.toFixed(2)}°</li>
                  <li>Thin lens: 1/f = 1/dₒ + 1/dᵢ</li>
                  <li>dₒ = {store.simulation.thinLens.objectDistance.toFixed(2)} m · f = {store.config.lensFocalLength.toFixed(2)} m</li>
                  <li>Graph nodes traced: {store.graphResult.visitedComponents.length} · Power out: {(store.graphResult.totalDetectedPower * 100).toFixed(1)}%</li>
                </ul>
              )}
              {store.department === 'wave' && (
                <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-[#bfefff]">
                  <li>I(θ) ∝ sinc²(β) · [sin(Nδ)/(N sin δ)]²</li>
                  <li>y₁ = λL / a = {store.waveResult.firstMinimumMm.toFixed(2)} mm</li>
                  <li>Δy = λL / d = {store.waveResult.fringeSpacingMm.toFixed(2)} mm</li>
                  <li>Fresnel F = {store.waveResult.fresnelNumber.toExponential(2)}</li>
                  <li>Regime: {store.waveResult.regime}</li>
                </ul>
              )}
              {store.department === 'polarization' && (
                <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-[#e5caff]">
                  <li>I = I₀ cos²(θ) → T = {(store.polResult.malusFraction * 100).toFixed(1)}%</li>
                  <li>State: {store.polResult.afterWavePlate.kind} ({store.polResult.afterWavePlate.handedness})</li>
                  <li>Ellipticity ε = {store.polResult.afterWavePlate.ellipticityDeg.toFixed(1)}°</li>
                  <li>Brewster θ_B = {store.polResult.fresnel.brewsterDeg.toFixed(1)}°</li>
                </ul>
              )}
              {store.department === 'photonics' && (
                <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-[#bbf7d7]">
                  <li>Michelson OPD = 2Δx = {store.michelsonResult.opdUm.toFixed(2)} μm</li>
                  <li>Mach-Zehnder: D1={(store.machResult.detector1Intensity * 100).toFixed(1)}% · D2={(store.machResult.detector2Intensity * 100).toFixed(1)}%</li>
                  <li>Fibre NA = {store.fiberResult.numericalAperture.toFixed(3)} · θ_max = {store.fiberResult.acceptanceAngleDeg.toFixed(1)}°</li>
                  <li>Cavity g₁g₂ = {store.resonatorResult.stabilityProduct.toFixed(3)} ({store.resonatorResult.isStable ? 'stable' : 'unstable'})</li>
                </ul>
              )}
              {store.department === 'imaging' && (
                <ul className="mt-2 space-y-1.5 font-mono text-[11px] text-[#ffd4b5]">
                  <li>Telescope M = {store.telescopeResult.angularMagnification.toFixed(1)}× · Rayleigh = {store.telescopeResult.rayleighLimitArcsec.toFixed(2)}″</li>
                  <li>Microscope M = {store.microscopeResult.totalMag.toFixed(0)}× · Abbe = {store.microscopeResult.resolutionUm.toFixed(2)} μm</li>
                  <li>Spectrometer: {store.spectrometerSource} ({store.spectrometerResult.peaks.length} lines)</li>
                </ul>
              )}
            </div>

            <div className="border border-[#d4ad64]/15 bg-[#0c1522] p-3 text-[11px] leading-relaxed text-[#a9a292]">
              <strong className="text-[#eed7a2]">Model Scope &amp; Assumptions: </strong>
              {deptDef.assumptions}
            </div>
          </div>
        )}

        {activeTab === 'notebook' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 border border-[#d4ad64]/20 bg-[#0d1726] p-3">
              <label htmlFor="nb-input" className="text-[11px] font-medium text-[#eed7a2]">
                Record Current Reading
              </label>
              <textarea
                id="nb-input"
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Observations, deviations, or hypothesis..."
                className="border border-[#d4ad64]/25 bg-[#08101c] p-2 text-xs text-[#f2ead8] placeholder-[#6f7480]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    store.addNotebookEntry(noteText);
                    setNoteText('');
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#d4ad64] px-3 py-1.5 text-xs font-medium text-[#09111d]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Save Entry
                </button>
                <button
                  type="button"
                  disabled={store.notebook.length === 0}
                  onClick={() =>
                    triggerDownload(
                      'spectral-engine-notebook.csv',
                      exportNotebookToCsv(store.notebook),
                      'text/csv;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1.5 border border-[#d4ad64]/35 px-3 py-1.5 text-xs text-[#eed7a2] disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  CSV
                </button>
              </div>
            </div>

            {store.notebook.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-[#8d8a80]">
                No recorded measurements yet. Adjust an instrument and click Save Entry.
              </p>
            ) : (
              store.notebook.map((n) => (
                <div key={n.id} className="border border-[#d4ad64]/20 bg-[#0d1726] p-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-[#f2ead8]">{n.experimentTitle}</div>
                      <div className="font-mono text-[10px] text-[#d4ad64]">{n.resultMetric}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteNotebookEntry(n.id)}
                      aria-label="Delete notebook entry"
                      className="text-[#8d887d] hover:text-[#f0837a]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  {n.notes && <p className="mt-1.5 text-[11px] text-[#b9b2a2]">{n.notes}</p>}
                  <div className="mt-1 font-mono text-[9px] text-[#6d7380]">
                    {n.department} · {new Date(n.recordedAt).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'workspaces' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 border border-[#d4ad64]/20 bg-[#0d1726] p-3">
              <input
                type="text"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                placeholder="Bench configuration name..."
                className="border border-[#d4ad64]/25 bg-[#08101c] px-2.5 py-1.5 text-xs text-[#f2ead8] placeholder-[#6f7480]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    store.saveWorkspace(wsName || `Bench ${store.workspaces.length + 1}`);
                    setWsName('');
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 bg-[#d4ad64] px-3 py-1.5 text-xs font-medium text-[#09111d]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Save Current
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#d4ad64]/35 px-3 py-1.5 text-xs text-[#eed7a2]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Import
                  <input type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
                </label>
              </div>
              {importStatus && <p className="text-[11px] text-[#c8bfad]">{importStatus}</p>}
            </div>

            {store.workspaces.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-[#8d8a80]">
                No saved workspaces yet. Save your active laboratory bench locally or import JSON.
              </p>
            ) : (
              store.workspaces.map((ws) => (
                <div key={ws.id} className="border border-[#d4ad64]/20 bg-[#0d1726] p-2.5">
                  {renamingId === ws.id ? (
                    <div className="flex gap-1.5">
                      <input
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        className="flex-1 border border-[#d4ad64]/40 bg-[#08101c] px-2 py-1 text-xs text-[#f2ead8]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          store.renameWorkspace(ws.id, renameText);
                          setRenamingId(null);
                        }}
                        className="bg-[#d4ad64] px-2 py-1 text-[11px] font-medium text-[#09111d]"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          store.loadWorkspace(ws.id);
                          onClose();
                        }}
                        className="text-left"
                      >
                        <div className="font-medium text-[#f2ead8] hover:text-[#eed7a2]">{ws.name}</div>
                        <div className="font-mono text-[10px] text-[#9b9484]">
                          {ws.state.department} · v{ws.schemaVersion}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 text-[#a9a292]">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(ws.id);
                            setRenameText(ws.name);
                          }}
                          aria-label="Rename workspace"
                          className="hover:text-[#f2ead8] text-[10px] px-1"
                        >
                          Ren
                        </button>
                        <button
                          type="button"
                          onClick={() => store.duplicateWorkspace(ws.id)}
                          aria-label="Duplicate workspace"
                          className="hover:text-[#f2ead8]"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerDownload(
                              `${ws.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'workspace'}.json`,
                              JSON.stringify(ws, null, 2),
                              'application/json'
                            )
                          }
                          aria-label="Export workspace JSON"
                          className="hover:text-[#eed7a2]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteWorkspace(ws.id)}
                          aria-label="Delete workspace"
                          className="hover:text-[#f0837a]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="flex flex-col gap-4">
            <div className="border border-[#d4ad64]/20 bg-[#0d1726] p-3">
              <div className="mb-2 text-[11px] font-medium text-[#eed7a2]">
                Rendering Quality Profile
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['high', 'balanced', 'performance'] as QualityProfile[]).map((q) => {
                  const active = store.qualityProfile === q;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => store.setQualityProfile(q)}
                      aria-pressed={active}
                      className={`border py-1.5 text-[11px] font-medium capitalize ${
                        active
                          ? 'border-[#d4ad64] bg-[#d4ad64] text-[#09111d]'
                          : 'border-[#d4ad64]/25 text-[#c8bfad] hover:border-[#d4ad64]/55'
                      }`}
                    >
                      {q}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[10px] leading-relaxed text-[#959082]">
                Adjusts rendering resolution cap only; optical calculations and experiment grading remain identical.
              </p>
            </div>

            <div className="border border-[#d4ad64]/20 bg-[#0d1726] p-3 text-[11px] leading-relaxed text-[#b9b2a2]">
              <div className="mb-1 font-medium text-[#eed7a2]">Keyboard Shortcuts</div>
              <div className="grid grid-cols-2 gap-1 font-mono text-[10px]">
                <span>1–5 · Camera Views</span>
                <span>H · Toggle Controls</span>
                <span>R · Reset Department</span>
                <span>Esc · Close Drawer</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
