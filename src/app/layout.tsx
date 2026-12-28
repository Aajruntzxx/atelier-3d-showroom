import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const SITE_URL = 'https://atelier-3d-showroom.vercel.app';

export const viewport: Viewport = {
  themeColor: '#121417',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Atelier — 3D Car Configurator & Interactive Showroom',
    template: '%s | Atelier 3D Showroom',
  },
  description:
    'Jelajahi, kustomisasi, bandingkan, dan simpan mobil 3D secara real-time langsung di browser. Dibangun dengan Next.js, Three.js, dan Supabase.',
  applicationName: 'Atelier 3D Showroom',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: SITE_URL,
    siteName: 'Atelier 3D Showroom',
    title: 'Atelier — 3D Car Configurator & Interactive Showroom',
    description:
      'Showroom otomotif 3D interaktif: kustomisasi cat, velg, body kit, lampu, interior 360°, audio knalpot, dan Supabase Cloud Garage.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Atelier — 3D Car Configurator & Interactive Showroom',
    description:
      'Showroom otomotif 3D interaktif berbasis Next.js, React Three Fiber, Three.js, dan Supabase.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
