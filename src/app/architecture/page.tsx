import type { Metadata } from 'next';
import { SiteShell } from '@/components/layout/SiteShell';
import { StoryPage } from '@/components/story/StoryPage';

export const metadata: Metadata = {
  title: 'Architecture',
  description:
    'The architecture of AUREL: a 20-level residential tower on the Marina bay drawn on a 1.6-metre module in travertine, champagne bronze and glass. Vision, design philosophy, interiors, amenities, location, sustainability and live sample availability.',
  openGraph: {
    title: 'The Architecture · AUREL',
    description: 'Twenty levels of light, stone and bronze. A fictional residential development presented as an interactive architectural story.',
  },
};

export default function ArchitecturePage() {
  return (
    <SiteShell>
      <StoryPage />
    </SiteShell>
  );
}
