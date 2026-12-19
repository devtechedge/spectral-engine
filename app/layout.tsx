import type { Metadata } from 'next';
import { Cormorant_Garamond, Manrope, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Spectral Engine — The Art and Physics of Bending Light',
  description:
    'Interactive 3D Art Deco optical laboratory featuring real-time Snell’s law refraction, Cauchy glass dispersion, thin-lens focusing, and precision mirror routing.',
  openGraph: {
    title: 'Spectral Engine — The Art and Physics of Bending Light',
    description:
      'Interactive 3D Art Deco optical laboratory featuring real-time Snell’s law refraction, Cauchy glass dispersion, thin-lens focusing, and precision mirror routing.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Spectral Engine — The Art and Physics of Bending Light',
    description:
      'Interactive 3D Art Deco optical laboratory featuring real-time Snell’s law refraction, Cauchy glass dispersion, thin-lens focusing, and precision mirror routing.',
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
