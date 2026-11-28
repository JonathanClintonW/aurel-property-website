'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from '@/components/ui/Button';
import { LEVEL_LOBBY, LEVEL_ROOF, levelElevation, templateForLevel } from '@/lib/architecture/constants';
import { formatElevation, formatPrice } from '@/lib/format';
import { useAurelStore } from '@/store/useAurelStore';

function useLevelInfo(level: number | null) {
  const inventory = useAurelStore((s) => s.inventory);
  return useMemo(() => {
    if (level === null || !inventory) return null;
    const floor = inventory.floors.find((f) => f.level === level);
    const units = inventory.units.filter((u) => u.level === level);
    const available = units.filter((u) => u.availability === 'available');
    const from = available.length ? Math.min(...available.map((u) => u.price)) : null;
    const amenity = level === LEVEL_ROOF ? inventory.amenities.find((a) => a.id === 'pool') : level === LEVEL_LOBBY ? inventory.amenities.find((a) => a.id === 'lobby') : undefined;
    return { level, floor, units, available: available.length, from, amenity };
  }, [inventory, level]);
}

export function FloorTooltip() {
  const hovered = useAurelStore((s) => s.hoveredLevel);
  const pointer = useAurelStore((s) => s.pointer);
  const mode = useAurelStore((s) => s.nav.mode);
  const ready = useAurelStore((s) => s.introPhase === 'ready');
  const transitioning = useAurelStore((s) => s.transitioning);
  const navigate = useAurelStore((s) => s.navigate);
  const setHovered = useAurelStore((s) => s.setHoveredLevel);
  const info = useLevelInfo(hovered);
  const visible = !!info && ready && !transitioning && (mode === 'BUILDING' || mode === 'EXPLODED') && pointer.x + pointer.y > 0;
  const touch = pointer.touch;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const tipW = Math.min(320, vw - 16);
  const flip = pointer.x > vw - tipW - 40;
  const tipLeft = Math.max(8, Math.min(flip ? pointer.x - tipW - 24 : pointer.x + 24, vw - tipW - 8));
  const tipTop = Math.max(8, Math.min(pointer.y + 16, vh - 300));
  const enter = () => {
    if (!info) return;
    setHovered(null);
    if (info.level === LEVEL_LOBBY) navigate({ mode: 'AMENITIES', amenity: 'lobby' });
    else if (info.level === LEVEL_ROOF) navigate({ mode: 'AMENITIES', amenity: 'pool' });
    else navigate({ mode: 'FLOOR', level: info.level });
  };

  const body = info && (
    <>
      <div className="flex items-baseline justify-between gap-6">
        <div>
          <p className="eyebrow text-champagne">{info.amenity ? info.amenity.location : `${info.floor?.categoryLabel ?? ''}`}</p>
          <p className="display mt-1.5 text-[34px] text-ivory">{info.amenity ? info.amenity.name : `Level ${info.level}`}</p>
        </div>
        <p className="text-[11px] tabular text-ivory/55">{formatElevation(levelElevation(info.level))}</p>
      </div>
      {info.amenity ? (
        <p className="mt-3 max-w-[280px] text-[12.5px] leading-relaxed text-ivory/70">{info.amenity.summary}</p>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--hairline)] pt-4">
          <div>
            <dt className="eyebrow text-ivory/45">Residences</dt>
            <dd className="mt-1 text-[14px] text-ivory">{info.units.length}</dd>
          </div>
          <div>
            <dt className="eyebrow text-ivory/45">Available</dt>
            <dd className={`mt-1 text-[14px] ${info.available ? 'text-available' : 'text-sold'}`}>{info.available ? `${info.available} of ${info.units.length}` : 'Sold out'}</dd>
          </div>
          <div>
            <dt className="eyebrow text-ivory/45">From</dt>
            <dd className="mt-1 text-[14px] tabular text-ivory">{info.from ? formatPrice(info.from) : '—'}</dd>
          </div>
          <div>
            <dt className="eyebrow text-ivory/45">Primary view</dt>
            <dd className="mt-1 text-[12.5px] leading-snug text-ivory/80">{info.floor?.viewDescription ?? 'Bay'}</dd>
          </div>
          <div className="col-span-2">
            <dt className="eyebrow text-ivory/45">Layout</dt>
            <dd className="mt-1 text-[12.5px] text-ivory/80">
              {templateForLevel(info.level) === 'A' ? 'Residences · 1–3 bedrooms' : templateForLevel(info.level) === 'B' ? 'Sky Residence + two 2-bedroom homes' : 'Two dual-aspect penthouses'}
            </dd>
          </div>
        </dl>
      )}
    </>
  );

  return (
    <AnimatePresence>
      {visible && !touch && (
        <motion.div
          key="tooltip"
          role="tooltip"
          className="glass-strong pointer-events-none fixed z-40 px-5 py-4"
          style={{ left: tipLeft, top: tipTop, width: tipW }}
          initial={{ opacity: 0, y: 6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, transition: { duration: 0.15 } }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          {body}
          <p className="mt-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-champagne-soft">
            Click to {info?.amenity ? 'visit' : 'explore'} <ArrowRight size={12} strokeWidth={1.5} />
          </p>
        </motion.div>
      )}
      {visible && touch && (
        <motion.div
          key="sheet"
          className="glass-strong fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 px-5 pb-5 pt-4"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {body}
          <div className="mt-4 flex gap-2">
            <Button className="flex-1" onClick={enter}>
              {info?.amenity ? 'Visit' : `Explore Level ${info?.level}`}
            </Button>
            <Button variant="ghost" onClick={() => setHovered(null)}>
              Close
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
