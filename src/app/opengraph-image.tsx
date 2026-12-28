import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Atelier — 3D Car Configurator & Interactive Automotive Showroom';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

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
          padding: '64px 72px',
          background:
            'radial-gradient(ellipse at 50% 0%, #242933 0%, #121417 68%, #0b0d10 100%)',
          color: '#F2EFE9',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        {/* Subtle decorative architectural ring */}
        <div
          style={{
            position: 'absolute',
            right: '-110px',
            bottom: '-140px',
            width: '540px',
            height: '540px',
            borderRadius: '9999px',
            border: '1px solid rgba(201, 104, 70, 0.28)',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: '-50px',
            bottom: '-80px',
            width: '420px',
            height: '420px',
            borderRadius: '9999px',
            border: '1px solid rgba(58, 160, 154, 0.24)',
            display: 'flex',
          }}
        />

        {/* Top header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '14px',
                height: '14px',
                borderRadius: '9999px',
                background: '#C96846',
                display: 'flex',
              }}
            />
            <span
              style={{
                fontSize: '22px',
                fontWeight: 700,
                letterSpacing: '0.32em',
                color: '#EDEAE3',
              }}
            >
              ATELIER
            </span>
          </div>
          <span
            style={{
              fontSize: '16px',
              letterSpacing: '0.24em',
              color: '#9A9DA0',
              textTransform: 'uppercase',
            }}
          >
            Klaten Heritage Edition
          </span>
        </div>

        {/* Main headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '880px' }}>
          <span
            style={{
              fontSize: '18px',
              letterSpacing: '0.28em',
              color: '#C96846',
              textTransform: 'uppercase',
            }}
          >
            Interactive Automotive Showroom
          </span>
          <div
            style={{
              fontSize: '68px',
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
              color: '#F2EFE9',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span>3D Car Configurator</span>
            <span style={{ color: '#9A9DA0', fontWeight: 500 }}>in Your Browser</span>
          </div>
          <span style={{ fontSize: '24px', color: '#B5B8BC', lineHeight: 1.4 }}>
            Real-time customization, 360° cabin view, exhaust synthesizer &amp; Supabase Cloud Garage.
          </span>
        </div>

        {/* Bottom tech pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {['Next.js 15', 'Three.js / R3F', 'Supabase RLS', 'Draco GLB'].map((tag) => (
            <div
              key={tag}
              style={{
                padding: '10px 22px',
                borderRadius: '9999px',
                border: '1px solid rgba(237, 234, 227, 0.2)',
                background: 'rgba(27, 30, 35, 0.85)',
                fontSize: '18px',
                color: '#EDEAE3',
                display: 'flex',
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
