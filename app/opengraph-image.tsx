import { ImageResponse } from 'next/og';

export const alt = 'Spectral Engine - The Art and Physics of Bending Light';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const SPECTRUM_COLORS = [
  '#ff3d3d',
  '#ff8e2b',
  '#ffe14a',
  '#3be882',
  '#2fd3ff',
  '#4f74ff',
  '#9e5cff',
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background:
            'radial-gradient(circle at 66% 48%, #152744 0%, #0b1526 52%, #070d16 100%)',
          padding: '56px 68px',
          color: '#f2ead8',
          fontFamily: 'Georgia, serif',
          position: 'relative',
          border: '2px solid rgba(212, 173, 100, 0.35)',
        }}
      >
        {/* Top corner label */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            fontSize: 18,
            letterSpacing: '0.24em',
            color: '#d4ad64',
            fontFamily: 'monospace',
          }}
        >
          <span>INTERACTIVE 3D OPTICAL LABORATORY</span>
          <span>GITHUB.COM/DEVTECHEDGE</span>
        </div>

        {/* Center artwork + typography */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            flex: 1,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 620 }}>
            <div
              style={{
                fontSize: 84,
                fontWeight: 600,
                lineHeight: 1.02,
                letterSpacing: '0.02em',
                color: '#f5efe2',
              }}
            >
              Spectral Engine
            </div>
            <div
              style={{
                marginTop: 22,
                fontSize: 28,
                color: '#d6cdb8',
                fontFamily: 'sans-serif',
                lineHeight: 1.35,
              }}
            >
              The Art and Physics of Bending Light
            </div>
            <div
              style={{
                marginTop: 32,
                display: 'flex',
                gap: 18,
                fontSize: 17,
                fontFamily: 'monospace',
                color: '#d4ad64',
              }}
            >
              <span>SNELL&apos;S LAW</span>
              <span>·</span>
              <span>CAUCHY DISPERSION</span>
              <span>·</span>
              <span>THIN-LENS OPTICS</span>
            </div>
          </div>

          {/* Geometric Art Deco prism + spectral rays */}
          <svg
            width="430"
            height="340"
            viewBox="0 0 430 340"
            style={{ display: 'flex' }}
          >
            {/* Outer brass gimbal ring */}
            <circle
              cx="195"
              cy="170"
              r="142"
              fill="none"
              stroke="#d4ad64"
              strokeOpacity="0.45"
              strokeWidth="4"
            />
            <ellipse
              cx="195"
              cy="170"
              rx="142"
              ry="38"
              fill="none"
              stroke="#d4ad64"
              strokeOpacity="0.32"
              strokeWidth="2.5"
            />
            {/* Incoming collimated beam */}
            <line
              x1="0"
              y1="196"
              x2="132"
              y2="176"
              stroke="#fff4de"
              strokeWidth="9"
              strokeLinecap="round"
            />
            {/* Internal refracted beam */}
            <line
              x1="132"
              y1="176"
              x2="255"
              y2="160"
              stroke="#f5dfb4"
              strokeWidth="4.5"
              strokeOpacity="0.88"
            />
            {/* Dispersed 7-band spectrum */}
            {SPECTRUM_COLORS.map((color, idx) => (
              <line
                key={color}
                x1="255"
                y1={154 + idx * 2.5}
                x2="430"
                y2={86 + idx * 29}
                stroke={color}
                strokeWidth="7"
                strokeLinecap="round"
              />
            ))}
            {/* Triangular optical crown glass prism */}
            <polygon
              points="195,52 308,266 82,266"
              fill="rgba(145, 205, 250, 0.14)"
              stroke="#e6c47e"
              strokeWidth="5"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Bottom hairline accent */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(212, 173, 100, 0.32)',
            paddingTop: 18,
            fontSize: 16,
            fontFamily: 'monospace',
            color: '#aca392',
          }}
        >
          <span>N-BK7 · N-SF11 · FUSED SILICA · OPTICAL DIAMOND</span>
          <span>680 nm - 410 nm</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
