'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Scale, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { Modal, Sheet } from '@/components/ui/Sheet';
import type { Unit } from '@/lib/inventory/types';
import { useAurelStore } from '@/store/useAurelStore';
import { UnitCard } from './UnitCard';
import { UnitComparison } from './UnitComparison';

export function SalesPanels({ showTray = false }: { showTray?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const panel = useAurelStore((s) => s.panel);
  const setPanel = useAurelStore((s) => s.setPanel);
  const saved = useAurelStore((s) => s.saved);
  const compare = useAurelStore((s) => s.compare);
  const clearCompare = useAurelStore((s) => s.clearCompare);
  const inventory = useAurelStore((s) => s.inventory);
  const loadInventory = useAurelStore((s) => s.loadInventory);
  const navigate = useAurelStore((s) => s.navigate);
  const onShowroom = pathname === '/';

  useEffect(() => {
    if (!inventory && (panel === 'saved' || panel === 'compare' || (showTray && compare.length > 0))) void loadInventory();
  }, [inventory, panel, compare.length, showTray, loadInventory]);

  const byId = useMemo(() => new Map((inventory?.units ?? []).map((u) => [u.unitId, u])), [inventory]);
  const savedUnits = saved.map((id) => byId.get(id)).filter((u): u is Unit => Boolean(u));
  const compareUnits = compare.map((id) => byId.get(id)).filter((u): u is Unit => Boolean(u));

  const view3D = (code: string) => {
    setPanel(null);
    if (onShowroom) navigate({ mode: 'APARTMENT', unit: code });
    else router.push(`/?residence=${code}`);
  };

  return (
    <>
      <Sheet
        open={panel === 'saved'}
        onClose={() => setPanel(null)}
        eyebrow={saved.length === 1 ? '1 residence' : `${saved.length} residences`}
        title="Saved residences"
        footer={
          savedUnits.length > 1 ? (
            <p className="text-[12px] text-ivory/50">Tip: add up to three saved residences to Compare to see them side by side.</p>
          ) : undefined
        }
      >
        {!inventory && saved.length > 0 ? (
          <div className="space-y-3" aria-busy>
            {saved.map((id) => (
              <div key={id} className="h-32 animate-pulse border border-[var(--hairline)] bg-ivory/[0.03]" />
            ))}
          </div>
        ) : savedUnits.length === 0 ? (
          <div className="border border-dashed border-[var(--hairline-strong)] px-5 py-10 text-center">
            <p className="display text-3xl text-ivory">No saved residences.</p>
            <p className="mt-3 text-[14px] leading-relaxed text-ivory/60">Tap Save on any residence to keep it here. Your list stays on this device.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {savedUnits.map((u) => (
              <li key={u.unitId}>
                <UnitCard unit={u} onSelect={onShowroom ? (x) => view3D(x.unitId) : undefined} href={onShowroom ? undefined : `/residences/${u.code}`} />
              </li>
            ))}
          </ul>
        )}
      </Sheet>
      <Modal open={panel === 'compare'} onClose={() => setPanel(null)} eyebrow={`${compareUnits.length} of 3 selected`} title="Compare residences" width="max-w-6xl">
        <UnitComparison units={compareUnits} onView={view3D} />
        {compareUnits.length > 0 && (
          <div className="mt-6 flex justify-end">
            <button type="button" onClick={clearCompare} className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/55 hover:text-ivory">
              Clear comparison
            </button>
          </div>
        )}
      </Modal>
      <AnimatePresence>
        {showTray && compare.length > 0 && panel !== 'compare' && (
          <motion.div
            className="glass-strong fixed bottom-4 right-4 z-40 flex items-center gap-3 py-2 pl-4 pr-2 sm:bottom-6 sm:right-6"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            role="region"
            aria-label="Comparison tray"
          >
            <Scale size={15} strokeWidth={1.5} className="text-champagne" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/80">
              {compare.join(' · ')} <span className="text-ivory/40">({compare.length}/3)</span>
            </span>
            <button
              type="button"
              onClick={() => setPanel('compare')}
              className="h-9 bg-champagne px-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-obsidian hover:bg-champagne-soft"
            >
              Compare
            </button>
            <button type="button" onClick={clearCompare} aria-label="Clear comparison" className="inline-flex h-9 w-9 items-center justify-center text-ivory/55 hover:text-ivory">
              <X size={15} strokeWidth={1.5} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
