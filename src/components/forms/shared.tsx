'use client';

import type { Unit } from '@/lib/inventory/types';
import { formatArea, formatPrice } from '@/lib/format';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { Option } from './fields';

export function unitOptions(units: Unit[], filter?: (u: Unit) => boolean): Option[] {
  return [...units]
    .filter((u) => (filter ? filter(u) : true))
    .sort((a, b) => b.level - a.level || a.code.localeCompare(b.code))
    .map((u) => ({
      value: u.unitId,
      label: `Residence ${u.code} · ${u.bedrooms} bed · ${formatPrice(u.price, u.currency, true)}${u.availability !== 'available' ? ` · ${u.availability}` : ''}`,
      group: `Level ${u.level}`,
    }));
}

export function UnitSummary({ unit }: { unit: Unit }) {
  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border border-[var(--hairline)] bg-ivory/[0.03] px-5 py-4">
      <div>
        <p className="eyebrow text-champagne">Level {unit.level}</p>
        <p className="display mt-1 text-2xl text-ivory">Residence {unit.code}</p>
        <p className="mt-1 text-[12px] text-ivory/60">
          {unit.typeLabel} &middot; {formatArea(unit.totalArea)}
        </p>
      </div>
      <div className="text-right">
        <p className="tabular font-serif text-2xl text-ivory">{formatPrice(unit.price, unit.currency)}</p>
        <div className="mt-2 flex justify-end">
          <StatusBadge status={unit.availability} size="sm" />
        </div>
      </div>
    </div>
  );
}

export function ConsentLabel() {
  return (
    <>
      I agree that the AUREL sales team may contact me about this request. My details are used only to respond and are never sold.
      <span className="mt-1 block text-[12px] text-ivory/45">This is a demonstration site; submissions are stored for the site owner only.</span>
    </>
  );
}
