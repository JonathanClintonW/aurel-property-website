import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import { MotionProvider } from '@/components/system/MotionProvider';
import { StoreHydrator } from '@/components/system/StoreHydrator';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3420';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'AUREL — Residences Beyond Ordinary',
    template: '%s · AUREL',
  },
  description:
    'Explore AUREL, a 20-level residential tower on the Marina bay, in an interactive 3D showroom: every level, every residence, every detail. Sample development for demonstration.',
  openGraph: {
    title: 'AUREL — Residences Beyond Ordinary',
    description: 'Architecture meets extraordinary living. Explore every level in an interactive 3D showroom.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#101110',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-dvh bg-obsidian font-sans text-ivory antialiased">
        <StoreHydrator />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
