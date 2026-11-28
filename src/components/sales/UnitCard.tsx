'use client';

import { Heart, Scale } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { UnitPlan } from '@/components/plan/UnitPlan';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AVAILABILITY_LABEL, ORIENTATION_LABEL, formatArea, formatBaths, formatPrice } from '@/lib/format';
import type { Unit } from '@/lib/inventory/types';
import { useAurelStore } from '@/store/useAurelStore';

export function SaveCompareButtons({ unit, className = '' }: { unit: Unit; className?: string }) {
  const saved = useAurelStore((s) => s.saved.includes(unit.unitId));
  const compared = useAurelStore((s) => s.compare.includes(unit.unitId));
  const toggleSaved = useAurelStore((s) => s.toggleSaved);
  const toggleCompare = useAurelStore((s) => s.toggleCompare);
  const btn =
    'inline-flex h-10 flex-1 items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300';
  return (
    <div className={`flex divide-x divide-[var(--hairline)] border-t border-[var(--hairline)] ${className}`}>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove Residence ${unit.code} from saved` : `Save Residence ${unit.code}`}
        onClick={() => toggleSaved(unit.unitId)}
        className={`${btn} ${saved ? 'text-champagne-soft' : 'text-ivory/60 hover:text-ivory'}`}
      >
        <Heart size={14} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} />
        {saved ? 'Saved' : 'Save'}
      </button>
      <button
        type="button"
        aria-pressed={compared}
        aria-label={compared ? `Remove Residence ${unit.code} from comparison` : `Compare Residence ${unit.code}`}
        onClick={() => toggleCompare(unit.unitId)}
        className={`${btn} ${compared ? 'text-champagne-soft' : 'text-ivory/60 hover:text-ivory'}`}
      >
        <Scale size={14} strokeWidth={1.5} />
        {compared ? 'Comparing' : 'Compare'}
      </button>
    </div>
  );
}

function CardBody({ unit, showPlan }: { unit: Unit; showPlan: boolean }) {
  return (
    <>
      {showPlan && (
        <div className="mb-4 border border-[var(--hairline)] bg-obsidian p-2">
          <UnitPlan
            template={unit.layout.template}
            unitId={unit.layout.unit}
            labels={false}
            northArrow={false}
            scaleBar={false}
            ariaLabel={`Plan of Residence ${unit.code}`}
          />
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-36">
          <p className="eyebrow text-ivory/45">
            Level {unit.level} &middot; {ORIENTATION_LABEL[unit.orientation]}
          </p>
          <h3 className="display mt-1.5 break-words text-[clamp(22px,2.4vw,28px)] text-ivory">Residence {unit.code}</h3>
          <p className="mt-1 text-[12px] leading-snug text-ivory/60">{unit.typeLabel}</p>
        </div>
        <StatusBadge status={unit.availability} size="sm" />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--hairline)] pt-3 text-[12px]">
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory/40">Beds</dt>
          <dd className="tabular mt-0.5 text-ivory/85">{unit.bedrooms}</dd>
        </div>
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory/40">Baths</dt>
          <dd className="tabular mt-0.5 text-ivory/85">{formatBaths(unit.bathrooms)}</dd>
        </div>
        <div>
          <dt className="text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory/40">Total</dt>
          <dd className="tabular mt-0.5 text-ivory/85">{formatArea(unit.totalArea)}</dd>
        </div>
      </dl>
      <p className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="tabular font-serif text-[22px] text-ivory">{formatPrice(unit.price, unit.currency)}</span>
        <span className="tabular text-[11px] text-ivory/45">{formatPrice(unit.pricePerSqm, unit.currency)}/m&sup2;</span>
      </p>
    </>
  );
}

export function UnitCard({
  unit,
  onSelect,
  href,
  selected = false,
  showPlan = false,
  footer,
}: {
  unit: Unit;
  onSelect?: (unit: Unit) => void;
  href?: string;
  selected?: boolean;
  showPlan?: boolean;
  footer?: ReactNode;
}) {
  const label = `Residence ${unit.code}, ${unit.typeLabel}, level ${unit.level}, ${AVAILABILITY_LABEL[unit.availability]}, ${formatPrice(unit.price, unit.currency)}`;
  const inner = <CardBody unit={unit} showPlan={showPlan} />;
  return (
    <article
      className={`relative border transition-colors duration-300 ${
        selected ? 'border-champagne bg-champagne/[0.06]' : 'border-[var(--hairline)] bg-obsidian/40 hover:border-[var(--hairline-strong)]'
      }`}
    >
      {href ? (
        <Link href={href} aria-label={label} className="block p-4 text-left sm:p-5">
          {inner}
        </Link>
      ) : (
        <button type="button" aria-label={label} aria-current={selected || undefined} onClick={() => onSelect?.(unit)} className="block w-full p-4 text-left sm:p-5">
          {inner}
        </button>
      )}
      {footer ?? <SaveCompareButtons unit={unit} />}
    </article>
  );
}
