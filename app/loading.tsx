export default function Loading() {
  return (
    <main
      aria-live="polite"
      className="flex min-h-screen flex-col items-center justify-center bg-[#09111d] text-[#ede8dc]"
    >
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-wide text-[#f2ead8]">
        Spectral Engine
      </h1>
      <p className="mt-2 font-mono text-xs tracking-[0.18em] text-[#c7a96f]">
        INITIALIZING OPTICAL BENCH
      </p>
    </main>
  );
}
