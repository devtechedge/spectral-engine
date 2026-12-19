'use client';

import { RefreshCw } from 'lucide-react';

interface WebGLFallbackProps {
  reason?: string;
  onRetry?: () => void;
}

export function WebGLFallback({ reason, onRetry }: WebGLFallbackProps) {
  return (
    <div
      role="alert"
      className="fixed inset-0 flex flex-col items-center justify-center bg-[#09111d] px-6 text-center text-[#ede8dc]"
    >
      <div className="max-w-lg border border-[#d4ad64]/35 bg-[#0e1828] p-8">
        <p className="font-mono text-xs tracking-[0.22em] text-[#d4ad64]">
          OPTICAL RENDERER UNAVAILABLE
        </p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-semibold text-[#f3ecdc]">
          Spectral Engine
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#b6ad9b]">
          {reason ||
            'Your browser could not initialize a WebGL2 context required for the interactive 3D optical laboratory.'}
        </p>
        <div className="mt-6 border-t border-[#d4ad64]/20 pt-5 text-left text-xs text-[#9fa7b5] space-y-1.5 font-mono tabular-nums">
          <p>Snell&apos;s Law: n₁ sin θ₁ = n₂ sin θ₂</p>
          <p>Cauchy Dispersion: n(λ) = A + B / λ²</p>
          <p>Thin-Lens Equation: 1/f = 1/dₒ + 1/dᵢ</p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex items-center gap-2 border border-[#d4ad64]/55 bg-[#d4ad64]/15 px-5 py-2.5 text-sm font-medium text-[#f2dba6] transition-colors hover:bg-[#d4ad64]/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ebc882]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry Initialization
          </button>
        )}
      </div>
    </div>
  );
}
