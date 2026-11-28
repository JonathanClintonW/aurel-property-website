'use client';

import { Box, CalendarDays, Download, FileText, Heart, MessageCircle, Scale } from 'lucide-react';
import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/Button';
import type { Unit } from '@/lib/inventory/types';
import { useAurelStore } from '@/store/useAurelStore';

export function UnitActions({ unit, show3D = true }: { unit: Unit; show3D?: boolean }) {
  const openForm = useAurelStore((s) => s.openForm);
  const saved = useAurelStore((s) => s.saved.includes(unit.unitId));
  const compared = useAurelStore((s) => s.compare.includes(unit.unitId));
  const toggleSaved = useAurelStore((s) => s.toggleSaved);
  const toggleCompare = useAurelStore((s) => s.toggleCompare);
  const reservation = useAurelStore((s) => s.reservations.find((r) => r.unitId === unit.unitId));
  const available = unit.availability === 'available';
  const secondary =
    'inline-flex min-h-11 items-center justify-center gap-2 border border-[var(--hairline)] px-3 py-1.5 text-center text-[10px] leading-tight [&>svg]:shrink-0 font-semibold uppercase tracking-[0.18em] text-ivory/75 transition-colors duration-300 hover:border-[var(--hairline-strong)] hover:text-ivory';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button className="px-3!" onClick={() => openForm('viewing', unit.unitId)} icon={<CalendarDays size={15} strokeWidth={1.5} />}>
          Schedule a Viewing
        </Button>
        {available ? (
          <Button variant="ghost" className="px-3!" onClick={() => openForm('reservation', unit.unitId)}>
            Request Reservation
          </Button>
        ) : (
          <Button variant="ghost" className="px-3!" onClick={() => openForm('inquiry', unit.unitId)}>
            Join Waiting List
          </Button>
        )}
      </div>
      {reservation && (
        <p className="border border-champagne/40 bg-champagne/10 px-3 py-2 text-[12px] text-ivory/80">
          Reservation request {reservation.reference} sent &middot; awaiting confirmation. Availability is unchanged until confirmed.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 [&>*:last-child:nth-child(odd)]:col-span-2">
        <button type="button" aria-pressed={saved} onClick={() => toggleSaved(unit.unitId)} className={`${secondary} ${saved ? 'border-champagne/60 text-champagne-soft' : ''}`}>
          <Heart size={14} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
        </button>
        <button type="button" aria-pressed={compared} onClick={() => toggleCompare(unit.unitId)} className={`${secondary} ${compared ? 'border-champagne/60 text-champagne-soft' : ''}`}>
          <Scale size={14} strokeWidth={1.5} /> {compared ? 'Comparing' : 'Compare'}
        </button>
        <button type="button" onClick={() => openForm('contact', unit.unitId)} className={secondary}>
          <MessageCircle size={14} strokeWidth={1.5} /> Contact Sales
        </button>
        <a href={unit.floorPlanRef} download={`AUREL-Residence-${unit.code}-plan.svg`} className={secondary}>
          <Download size={14} strokeWidth={1.5} /> Floor Plan
        </a>
        <a href={unit.brochureRef} download={`AUREL-Residence-${unit.code}-brochure.pdf`} className={secondary}>
          <FileText size={14} strokeWidth={1.5} /> Brochure
        </a>
        {show3D && (
          <Link href={`/?residence=${unit.code}`} className={secondary}>
            <Box size={14} strokeWidth={1.5} /> Explore in 3D
          </Link>
        )}
      </div>
    </div>
  );
}

export function ExploreIn3DLink({ code, className = '' }: { code: string; className?: string }) {
  return (
    <Link href={`/?residence=${code}`} className={buttonClass('ghost', 'md', className)}>
      <Box size={15} strokeWidth={1.5} />
      <span>Explore in 3D</span>
    </Link>
  );
}
