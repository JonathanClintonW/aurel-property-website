'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useAurelStore, type NavInput } from '@/store/useAurelStore';

export function Breadcrumbs() {
  const nav = useAurelStore((s) => s.nav);
  const navigate = useAurelStore((s) => s.navigate);
  const amenities = useAurelStore((s) => s.inventory?.amenities);
  const crumbs: Array<{ key: string; label: string; to?: NavInput }> = [{ key: 'b', label: 'Building', to: { mode: 'BUILDING' } }];
  if (nav.mode === 'EXPLODED') crumbs.push({ key: 'x', label: 'Structure' });
  if (nav.mode === 'AMENITIES') {
    crumbs.push({ key: 'am', label: 'Amenities', to: { mode: 'AMENITIES' } });
    const a = amenities?.find((x) => x.id === nav.amenity);
    if (a) crumbs.push({ key: `am-${a.id}`, label: a.name });
  }
  if (nav.level !== null && (nav.mode === 'FLOOR' || nav.mode === 'APARTMENT' || nav.mode === 'WALKTHROUGH')) {
    crumbs.push({ key: `l${nav.level}`, label: `Level ${nav.level}`, to: { mode: 'FLOOR', level: nav.level } });
  }
  if (nav.unit && (nav.mode === 'APARTMENT' || nav.mode === 'WALKTHROUGH')) crumbs.push({ key: `u${nav.unit}`, label: `Residence ${nav.unit}`, to: { mode: 'APARTMENT', unit: nav.unit } });
  if (nav.mode === 'WALKTHROUGH') crumbs.push({ key: 'i', label: 'Interior' });
  return (
    <nav aria-label="Exploration level" className="pointer-events-auto">
      <ol className="flex flex-wrap items-center gap-1.5">
        <AnimatePresence initial={false}>
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <motion.li
                key={c.key}
                layout
                className="flex items-center gap-1.5"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                {i > 0 && <ChevronRight size={12} strokeWidth={1.5} className="text-ivory/35" aria-hidden />}
                {last || !c.to ? (
                  <span aria-current={last ? 'page' : undefined} className={`text-[10px] font-semibold uppercase tracking-[0.24em] ${last ? 'text-champagne-soft' : 'text-ivory/60'}`}>
                    {c.label}
                  </span>
                ) : (
                  <button type="button" onClick={() => navigate(c.to!)} className="text-[10px] font-semibold uppercase tracking-[0.24em] text-ivory/60 transition-colors hover:text-ivory">
                    {c.label}
                  </button>
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </nav>
  );
}
