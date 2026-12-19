'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { useLabStore } from '../state/useLabStore';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import { LabHUD } from './LabHUD';
import { WebGLFallback } from './WebGLFallback';

export function SpectralEngineApp() {
  const sceneReady = useLabStore((s) => s.sceneReady);
  const [Viewport, setViewport] = useState<ComponentType | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    import('./SpectralViewport')
      .then((mod) => {
        if (!active) return;
        setViewport(() => mod.SpectralViewport);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Failed to load the 3D optical viewport module.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (loadError) {
    return (
      <main className="relative h-screen w-screen overflow-hidden bg-[#09111d]">
        <WebGLFallback
          reason={loadError}
          onRetry={() => window.location.reload()}
        />
      </main>
    );
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#09111d]">
      {Viewport ? (
        <>
          <SceneErrorBoundary>
            <Viewport />
          </SceneErrorBoundary>
          <LabHUD />
        </>
      ) : null}

      {(!Viewport || !sceneReady) && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#09111d] text-[#ede8dc] transition-opacity duration-300"
        >
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-wide text-[#f2ead8]">
            Spectral Engine
          </h1>
          <p className="mt-2 font-mono text-xs tracking-[0.18em] text-[#c7a96f]">
            INITIALIZING OPTICAL BENCH
          </p>
        </div>
      )}
    </main>
  );
}
