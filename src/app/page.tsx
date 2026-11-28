import type { Metadata } from 'next';
import { ShowroomApp } from '@/components/showroom/ShowroomApp';

export const metadata: Metadata = {
  title: { absolute: 'AUREL — Residences Beyond Ordinary' },
  description:
    'An interactive 3D showroom for AUREL, a fictional 20-level residential tower on the Marina bay: explore every level, every residence and every interior.',
};

export default function Home() {
  return (
    <>
      <ShowroomApp />
      <noscript>
        <div style={{ padding: 32, fontFamily: 'sans-serif' }}>
          The 3D showroom needs JavaScript. Browse every residence in the <a href="/residences">residence list</a>.
        </div>
      </noscript>
    </>
  );
}
