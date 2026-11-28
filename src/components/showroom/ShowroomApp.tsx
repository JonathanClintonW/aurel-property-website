'use client';

import { AnimatePresence, motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { PropertyBrowser2D } from '@/components/fallback/PropertyBrowser2D';
import { FormHost } from '@/components/forms/FormHost';
import { Navigation } from '@/components/layout/Navigation';
import { SiteShell } from '@/components/layout/SiteShell';
import { SalesPanels } from '@/components/sales/SalesPanels';
import { SearchPanel } from '@/components/sales/SearchPanel';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { useAurelStore } from '@/store/useAurelStore';
import { preloadAssets, useLoading } from '@/three/assets';
import { Breadcrumbs } from './Breadcrumbs';
import { AmenitiesPanel, ExplodedPanel, FloorPanel, UnitPanel } from './ContextPanels';
import { FloorSelector } from './FloorSelector';
import { FloorTooltip } from './FloorTooltip';
import { HeroPanel } from './HeroPanel';
import { LoadingScreen } from './LoadingScreen';
import { CustomCursor, HelpOverlay, LiveRegion, SettingsPanel } from './Overlays';
import { Toolbar } from './Toolbar';
import { useIsMobile } from './useMedia';
import { useShowroomKeys } from './useShowroomKeys';
import { WalkthroughHUD } from './WalkthroughHUD';

const Experience = dynamic(() => import('@/three/Experience'), { ssr: false });

function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function ContextPanel() {
  const mode = useAurelStore((s) => s.nav.mode);
  const key = useAurelStore((s) => `${s.nav.mode}:${s.nav.level}:${s.nav.unit}:${s.nav.amenity}`);
  const transitioning = useAurelStore((s) => s.transitioning);
  const ready = useAurelStore((s) => s.introPhase === 'ready');
  const searching = useAurelStore((s) => s.panel === 'search');
  const panelKey = mode === 'FLOOR' ? `f${key}` : mode === 'APARTMENT' ? `u${key}` : mode;
  let content: React.ReactNode = null;
  if (mode === 'BUILDING' && ready && !searching) content = <HeroPanel />;
  else if (!transitioning) {
    if (mode === 'FLOOR') content = <FloorPanel />;
    else if (mode === 'APARTMENT') content = <UnitPanel />;
    else if (mode === 'AMENITIES') content = <AmenitiesPanel />;
    else if (mode === 'EXPLODED') content = <ExplodedPanel />;
  }
  return (
    <AnimatePresence mode="wait">
      {content && (
        <motion.div key={panelKey} initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
          {content}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function HUD() {
  const mode = useAurelStore((s) => s.nav.mode);
  const phase = useAurelStore((s) => s.introPhase);
  const transitioning = useAurelStore((s) => s.transitioning);
  const navigate = useAurelStore((s) => s.navigate);
  const setPanel = useAurelStore((s) => s.setPanel);
  const mobile = useIsMobile();
  const walk = mode === 'WALKTHROUGH';
  const showChrome = phase !== 'loading';
  return (
    <>
      <Navigation variant="showroom" hidden={!showChrome} />
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-10"
        initial={false}
        animate={{ opacity: showChrome ? 1 : 0 }}
        transition={{ duration: 1.2 }}
        style={{
          background: walk
            ? 'linear-gradient(to bottom, rgba(16,17,16,0.55) 0%, rgba(16,17,16,0) 16%)'
            : mobile
              ? 'linear-gradient(to bottom, rgba(16,17,16,0.6) 0%, rgba(16,17,16,0) 18%), linear-gradient(to top, rgba(16,17,16,0.7) 0%, rgba(16,17,16,0) 42%)'
              : mode === 'BUILDING'
                ? 'linear-gradient(to bottom, rgba(16,17,16,0.55) 0%, rgba(16,17,16,0) 14%), linear-gradient(to right, rgba(16,17,16,0.78) 0%, rgba(16,17,16,0.45) 30%, rgba(16,17,16,0) 52%)'
                : 'linear-gradient(to bottom, rgba(16,17,16,0.5) 0%, rgba(16,17,16,0) 14%), linear-gradient(to right, rgba(16,17,16,0.4) 0%, rgba(16,17,16,0) 32%)',
        }}
      />
      <div className="pointer-events-none fixed inset-0 z-20" aria-hidden={!showChrome}>
        <motion.div
          className={`absolute left-5 top-[76px] max-w-[calc(100vw-40px)] sm:left-10 sm:max-w-[calc(100vw-80px)] lg:top-[88px] ${walk && mobile ? 'hidden' : ''}`}
          initial={false}
          animate={{ opacity: showChrome ? 1 : 0 }}
          transition={{ duration: 0.8 }}
        >
          <Breadcrumbs />
        </motion.div>
        {!walk && (
          <div className={`absolute ${mobile ? (mode === 'BUILDING' ? 'bottom-[92px] left-5 right-[76px]' : '') : 'left-10 top-[132px] lg:top-[148px]'}`}>
            <ContextPanel />
          </div>
        )}
        {!walk && showChrome && (
          <motion.div
            className={`absolute ${mobile ? 'right-3 top-[112px]' : 'right-10 top-[132px] lg:top-[148px]'}`}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: transitioning ? 0.35 : 1, x: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <FloorSelector compact={mobile} />
          </motion.div>
        )}
        {showChrome && (
          <motion.div
            className="absolute inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] z-40 flex justify-center px-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: transitioning && mode !== 'WALKTHROUGH' ? 0.4 : 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <Toolbar />
          </motion.div>
        )}
        {walk && (
          <div className="absolute right-5 top-[76px] sm:right-10 lg:top-[88px]">
            <span className="glass pointer-events-auto hidden px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-ivory/70 sm:inline-block">Esc to exit the tour</span>
          </div>
        )}
      </div>
      <FloorTooltip />
      {walk && !transitioning && <WalkthroughHUD />}
      <SearchPanel
        onSelectUnit={(u) => {
          navigate({ mode: 'APARTMENT', unit: u.unitId });
          if (window.innerWidth < 1024) setPanel(null);
        }}
      />
      <SalesPanels />
      <FormHost />
      <HelpOverlay />
      <SettingsPanel />
      <Toast />
      <CustomCursor />
      <LiveRegion />
    </>
  );
}

function Fallback() {
  const inventory = useAurelStore((s) => s.inventory);
  const loadInventory = useAurelStore((s) => s.loadInventory);
  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);
  return (
    <SiteShell>
      <section className="mx-auto max-w-[1600px] px-5 pb-6 pt-32 sm:px-8 lg:px-10">
        <p className="eyebrow text-champagne">2D property browser</p>
        <h1 className="display mt-4 text-5xl text-ivory sm:text-6xl">AUREL Residences</h1>
        <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-ivory/70">
          Your browser or device doesn&rsquo;t support WebGL, so the interactive 3D showroom is unavailable. Every level, residence, floor plan and sales action is available below.
        </p>
      </section>
      {inventory ? <PropertyBrowser2D inventory={inventory} embedded /> : <p className="px-10 py-20 text-ivory/60">Loading residences&hellip;</p>}
    </SiteShell>
  );
}

function ContextLost() {
  const [lost, setLost] = useState(false);
  useEffect(() => {
    const onLost = (e: Event) => {
      e.preventDefault();
      setLost(true);
    };
    const onRestored = () => setLost(false);
    const attach = () => {
      const c = document.querySelector('canvas');
      if (!c) return false;
      c.addEventListener('webglcontextlost', onLost);
      c.addEventListener('webglcontextrestored', onRestored);
      return true;
    };
    const t = window.setInterval(() => attach() && window.clearInterval(t), 500);
    return () => window.clearInterval(t);
  }, []);
  if (!lost) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-obsidian/85 p-6 backdrop-blur" role="alertdialog" aria-label="3D view interrupted">
      <div className="glass-strong max-w-md p-8 text-center">
        <p className="eyebrow text-champagne">3D view interrupted</p>
        <p className="mt-4 text-[14px] leading-relaxed text-ivory/80">The graphics device was reset. Reload the showroom, or continue in the 2D residence browser.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={() => window.location.reload()}>Reload 3D</Button>
          <Button variant="ghost" onClick={() => (window.location.href = '/residences')}>
            2D browser
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ShowroomApp() {
  const [webgl, setWebgl] = useState<'unknown' | 'yes' | 'no'>('unknown');
  const [ready, setReady] = useState(false);
  useShowroomKeys();
  useEffect(() => {
    setWebgl(detectWebGL() ? 'yes' : 'no');
    (window as unknown as { __aurel?: unknown }).__aurel = { store: useAurelStore };
  }, []);
  useEffect(() => {
    if (webgl !== 'yes') return;
    let alive = true;
    (async () => {
      await useAurelStore.persist.rehydrate();
      const quality = useAurelStore.getState().resolvedQuality;
      try {
        await preloadAssets(quality);
        if (alive) setReady(true);
      } catch (err) {
        console.error(err);
        useLoading.getState().set({ error: err instanceof Error ? err.message : 'The showroom could not be prepared.' });
      }
    })();
    return () => {
      alive = false;
    };
  }, [webgl]);
  useEffect(() => {
    document.body.style.overflow = webgl === 'no' ? '' : 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [webgl]);

  if (webgl === 'no') return <Fallback />;
  return (
    <div className="fixed inset-0 overflow-hidden bg-obsidian">
      <h1 className="sr-only">AUREL &mdash; Residences Beyond Ordinary: interactive 3D showroom</h1>
      <a href="/residences" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:bg-champagne focus:px-4 focus:py-2 focus:text-obsidian">
        Skip to the accessible residence list
      </a>
      <main className="absolute inset-0">{ready && <Experience />}</main>
      <HUD />
      <LoadingScreen />
      <ContextLost />
    </div>
  );
}
