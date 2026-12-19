import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#09111d] px-6 text-center text-[#ede8dc]">
      <p className="font-mono text-xs tracking-[0.22em] text-[#c7a96f]">404</p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl font-semibold tracking-wide text-[#f2ead8]">
        Path Out of Focus
      </h1>
      <p className="mt-3 max-w-md text-sm text-[#c8bfad]">
        The requested gallery page could not be found. Return to the main optical bench to continue experimenting.
      </p>
      <Link
        href="/"
        className="mt-6 border border-[#d4ad64]/50 bg-[#121e31] px-5 py-2 text-xs font-medium tracking-wide text-[#f2dfb0] transition-colors hover:bg-[#d4ad64]/20"
      >
        Return to Spectral Engine
      </Link>
    </main>
  );
}
