import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Spectral Engine — The Art and Physics of Bending Light',
    short_name: 'Spectral Engine',
    description:
      'Interactive 3D Art Deco optical laboratory featuring real-time Snell’s law refraction, Cauchy glass dispersion, thin-lens focusing, and precision mirror routing.',
    start_url: '/',
    display: 'standalone',
    background_color: '#09111d',
    theme_color: '#09111d',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
