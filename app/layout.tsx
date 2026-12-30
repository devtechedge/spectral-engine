import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { getSiteUrl } from '../src/utils/siteUrl';
import './globals.css';

const cormorant = localFont({
  src: './fonts/cormorant-garamond-latin.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = localFont({
  src: './fonts/manrope-latin.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-manrope',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: './fonts/jetbrains-mono-latin.woff2',
  weight: '400 500',
  style: 'normal',
  variable: '--font-jetbrains',
  display: 'swap',
});

const siteUrl = getSiteUrl();
const title = 'Spectral Engine - The Art and Physics of Bending Light';
const description =
  'Interactive 3D Art Deco optical laboratory featuring real-time Snell’s law refraction, Cauchy glass dispersion, thin-lens focusing, and precision mirror routing.';

export const viewport: Viewport = {
  themeColor: '#09111d',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  keywords: [
    'optics simulation',
    'Three.js',
    'Snell law',
    'Cauchy dispersion',
    'prism physics',
    'interactive 3D laboratory',
    'thin lens equation',
    'Art Deco scientific instrumentation',
  ],
  authors: [{ name: 'devtechedge', url: 'https://github.com/devtechedge' }],
  creator: 'devtechedge',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title,
    description,
    url: '/',
    siteName: 'Spectral Engine',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#09111d] text-[#ede8dc] antialiased overflow-hidden select-none"
      >
        {children}
      </body>
    </html>
  );
}
