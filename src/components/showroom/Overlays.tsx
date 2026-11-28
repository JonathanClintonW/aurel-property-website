'use client';

import { useEffect, useRef, useState } from 'react';
import { Modal, Sheet } from '@/components/ui/Sheet';
import { QUALITY_PRESETS, type QualitySetting } from '@/lib/quality';
import { useAurelStore } from '@/store/useAurelStore';
import { useFinePointer } from './useMedia';

const SHORTCUTS: Array<[string, string]> = [
  ['Drag', 'Orbit around the building'],
  ['Right-drag / two fingers', 'Pan within the site'],
  ['Scroll / pinch', 'Zoom in and out'],
  ['Click a level', 'Fly into its floor plan'],
  ['← →', 'Rotate the view'],
  ['+ / −', 'Zoom'],
  ['↑ ↓', 'Previous / next level'],
  ['R', 'Reset the view'],
  ['E', 'Exploded structure view'],
  ['N', 'Toggle day and night'],
  ['F', 'Fullscreen'],
  ['/', 'Search residences'],
  ['Esc', 'Go back one level'],
  ['W A S D', 'Walk inside a residence'],
  ['Shift', 'Stride faster in the tour'],
  ['?', 'Show this help'],
];

export function HelpOverlay() {
  const open = useAurelStore((s) => s.panel === 'help');
  const setPanel = useAurelStore((s) => s.setPanel);
  return (
    <Modal open={open} onClose={() => setPanel(null)} title="Exploring AUREL" eyebrow="Help & controls" width="max-w-3xl">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div>
          <p className="eyebrow mb-3 text-champagne">The journey</p>
          <ol className="space-y-3 text-[13.5px] leading-relaxed text-ivory/80">
            <li>
              <span className="text-ivory">Building.</span> Orbit the tower, hover any level for availability, or use the elevator panel on the right.
            </li>
            <li>
              <span className="text-ivory">Level.</span> The facade peels away to reveal a furnished floor plan with every residence and its status.
            </li>
            <li>
              <span className="text-ivory">Residence.</span> Prices, areas, mortgage estimate, plan downloads and sales actions.
            </li>
            <li>
              <span className="text-ivory">Interior.</span> Walk through at eye level, open doors and curtains, switch lights, themes and materials.
            </li>
          </ol>
          <p className="mt-6 text-[12px] leading-relaxed text-ivory/55">
            Every property detail is also available without 3D in the{' '}
            <a href="/residences" className="text-champagne-soft underline-offset-4 hover:underline">
              residence list
            </a>
            .
          </p>
        </div>
        <div>
          <p className="eyebrow mb-3 text-champagne">Controls</p>
          <dl className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {SHORTCUTS.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4 py-2">
                <dt>
                  <kbd className="border border-[var(--hairline-strong)] px-2 py-0.5 font-sans text-[10.5px] font-semibold tracking-[0.08em] text-ivory">{k}</kbd>
                </dt>
                <dd className="text-right text-[12px] text-ivory/70">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Modal>
  );
}

const OPTIONS: Array<{ id: QualitySetting; label: string; text: string }> = [
  { id: 'auto', label: 'Auto', text: 'Chooses for your device and steps down if the frame rate drops' },
  { id: 'low', label: 'Low', text: 'No shadows or post effects, fewer trees and cars' },
  { id: 'medium', label: 'Medium', text: 'Soft shadows, bloom, balanced detail' },
  { id: 'high', label: 'High', text: 'Ambient occlusion, sharp shadows, full landscape' },
  { id: 'ultra', label: 'Ultra', text: '4K shadow maps, higher resolution and anti-aliasing' },
];

export function SettingsPanel() {
  const open = useAurelStore((s) => s.panel === 'settings');
  const setPanel = useAurelStore((s) => s.setPanel);
  const quality = useAurelStore((s) => s.quality);
  const resolved = useAurelStore((s) => s.resolvedQuality);
  const setQuality = useAurelStore((s) => s.setQuality);
  return (
    <Sheet open={open} onClose={() => setPanel(null)} title="Graphics" eyebrow="Settings">
      <p className="text-[13px] leading-relaxed text-ivory/70">
        Currently rendering at <span className="text-champagne-soft">{QUALITY_PRESETS[resolved].label}</span> quality.
      </p>
      <div role="radiogroup" aria-label="Graphics quality" className="mt-6 space-y-2">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={quality === o.id}
            onClick={() => setQuality(o.id)}
            className={`flex w-full items-start gap-4 border px-4 py-3 text-left transition-colors ${quality === o.id ? 'border-champagne bg-champagne/10' : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'}`}
          >
            <span className={`mt-1 h-3 w-3 shrink-0 rounded-full border ${quality === o.id ? 'border-champagne bg-champagne' : 'border-ivory/40'}`} />
            <span>
              <span className="block text-[13px] font-semibold uppercase tracking-[0.18em] text-ivory">{o.label}</span>
              <span className="mt-1 block text-[12px] text-ivory/60">{o.text}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-6 text-[12px] leading-relaxed text-ivory/50">
        Motion follows your system setting: with &ldquo;reduce motion&rdquo; enabled, camera moves become instant cuts and the idle rotation stays off.
      </p>
    </Sheet>
  );
}

export function LiveRegion() {
  const message = useAurelStore((s) => s.announcement);
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}

export function CustomCursor() {
  const fine = useFinePointer();
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const hovered = useAurelStore((s) => s.hoveredLevel);
  const hoveredUnit = useAurelStore((s) => s.hoveredUnit);
  const mode = useAurelStore((s) => s.nav.mode);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  useEffect(() => {
    if (!fine || reduce) return;
    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let raf = 0;
    let over = false;
    let onCanvas = false;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const t = e.target as HTMLElement;
      over = !!t.closest?.('button, a, input, [role="slider"], label');
      onCanvas = t.tagName === 'CANVAS';
    };
    const tick = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      const el = ring.current;
      if (el) {
        el.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%) scale(${over ? 1.6 : 1})`;
        el.style.opacity = onCanvas || over ? '1' : '0';
        el.dataset.over = over ? '1' : '0';
      }
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', move);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
    };
  }, [fine, reduce]);
  useEffect(() => {
    if (!label.current) return;
    label.current.textContent =
      mode === 'WALKTHROUGH' ? '' : hovered !== null ? (hovered === 0 ? 'Lobby' : hovered === 21 ? 'Sky Deck' : `Level ${hovered}`) : hoveredUnit ? `Residence ${hoveredUnit}` : mode === 'BUILDING' ? 'Drag' : '';
  }, [hovered, hoveredUnit, mode]);
  if (!fine || reduce) return null;
  return (
    <div
      ref={ring}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[95] flex h-9 w-9 items-center justify-center rounded-full border border-champagne/70 transition-[opacity,width,height] duration-300"
      style={{ opacity: 0 }}
    >
      <span ref={label} className="absolute left-[calc(100%+8px)] whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.24em] text-champagne-soft" />
    </div>
  );
}
