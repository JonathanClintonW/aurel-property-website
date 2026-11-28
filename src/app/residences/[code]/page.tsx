import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/layout/SiteShell';
import { LevelFloorPlan } from '@/components/plan/FloorPlan';
import { UnitPlan } from '@/components/plan/UnitPlan';
import { MortgageCalculator } from '@/components/sales/MortgageCalculator';
import { ExploreIn3DLink, UnitActions } from '@/components/sales/UnitActions';
import { UnitCard } from '@/components/sales/UnitCard';
import { UnitSpecs } from '@/components/sales/UnitDetail';
import { StatusBadge, StatusLegend } from '@/components/ui/StatusBadge';
import { ORIENTATION_LABEL, formatArea, formatPrice } from '@/lib/format';
import { getInventoryProvider } from '@/lib/inventory';
import type { Availability } from '@/lib/inventory/types';

export const dynamicParams = false;

export async function generateStaticParams() {
  const inv = await getInventoryProvider().getInventory();
  return inv.units.map((u) => ({ code: u.code }));
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const inv = await getInventoryProvider().getInventory();
  const unit = inv.units.find((u) => u.unitId === code.toUpperCase());
  if (!unit) return { title: 'Residence not found' };
  return {
    title: `Residence ${unit.code} · ${unit.typeLabel}`,
    description: `${unit.typeLabel} on level ${unit.level} of AUREL: ${formatArea(unit.totalArea)}, ${ORIENTATION_LABEL[unit.orientation].toLowerCase()} aspect, ${unit.viewDescription.toLowerCase()}. Sample price ${formatPrice(unit.price, unit.currency)}.`,
  };
}

export default async function ResidencePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const inv = await getInventoryProvider().getInventory();
  const unit = inv.units.find((u) => u.unitId === code.toUpperCase());
  if (!unit) notFound();
  const floor = inv.floors.find((f) => f.level === unit.level);
  const levelUnits = inv.units.filter((u) => u.level === unit.level);
  const statuses: Record<string, Availability> = Object.fromEntries(levelUnits.map((u) => [u.layout.unit, u.availability]));
  const similar = inv.units
    .filter((u) => u.type === unit.type && u.unitId !== unit.unitId && u.availability !== 'sold')
    .sort((a, b) => Math.abs(a.level - unit.level) - Math.abs(b.level - unit.level))
    .slice(0, 3);

  return (
    <SiteShell>
      <article>
        <header className="architect-grid border-b border-[var(--hairline)] pb-12 pt-32 sm:pt-40">
          <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-10">
            <nav aria-label="Breadcrumb" className="mb-8">
              <ol className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-ivory/50">
                <li>
                  <Link href="/residences" className="hover:text-ivory">
                    Residences
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li>
                  <Link href={`/residences?level=${unit.level}`} className="hover:text-ivory">
                    Level {unit.level}
                  </Link>
                </li>
                <li aria-hidden>/</li>
                <li aria-current="page" className="text-champagne">
                  {unit.code}
                </li>
              </ol>
            </nav>
            <div className="flex flex-wrap items-end justify-between gap-8">
              <div>
                <p className="eyebrow text-champagne">
                  {floor?.categoryLabel} &middot; Level {unit.level} &middot; {ORIENTATION_LABEL[unit.orientation]} aspect
                </p>
                <h1 className="display mt-5 text-[clamp(3.25rem,9vw,7rem)] text-ivory">Residence {unit.code}</h1>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <p className="font-serif text-2xl italic text-champagne-soft">{unit.typeLabel}</p>
                  <StatusBadge status={unit.availability} />
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="eyebrow text-ivory/45">Sample price</p>
                <p className="tabular mt-2 font-serif text-5xl text-ivory">{formatPrice(unit.price, unit.currency)}</p>
                <div className="mt-5">
                  <ExploreIn3DLink code={unit.code} />
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:px-10">
          <section aria-label="Floor plan">
            <div className="border border-[var(--hairline)] bg-obsidian p-4 sm:p-8">
              <UnitPlan template={unit.layout.template} unitId={unit.layout.unit} dimensions ariaLabel={`Dimensioned floor plan of Residence ${unit.code}`} />
            </div>
            <p className="mt-3 text-[11px] text-ivory/40">Indicative plan. Dimensions in metres, gross internal areas. Not to scale for construction.</p>
          </section>
          <section aria-label="Specification" className="space-y-9">
            <UnitSpecs unit={unit} />
            <div>
              <p className="eyebrow mb-3 text-ivory/50">The view</p>
              <p className="font-serif text-2xl leading-snug text-ivory/90">{unit.viewDescription}.</p>
              <ul className="mt-5 space-y-2">
                {unit.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[14px] text-ivory/75">
                    <span aria-hidden className="mt-2 h-1 w-1 shrink-0 bg-champagne" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <UnitActions unit={unit} />
          </section>
        </div>

        <section aria-labelledby="mortgage-title" className="border-t border-[var(--hairline)]">
          <div className="mx-auto max-w-[1600px] px-5 py-14 sm:px-8 lg:px-10">
            <p className="eyebrow text-champagne">Financing</p>
            <h2 id="mortgage-title" className="display mb-10 mt-3 text-5xl text-ivory">
              Mortgage estimate
            </h2>
            <MortgageCalculator price={unit.price} currency={unit.currency} />
          </div>
        </section>

        {floor?.template && (
          <section aria-labelledby="level-title" className="border-t border-[var(--hairline)]">
            <div className="mx-auto max-w-[1600px] px-5 py-14 sm:px-8 lg:px-10">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow text-champagne">On this level</p>
                  <h2 id="level-title" className="display mt-3 text-5xl text-ivory">
                    {floor.label}
                  </h2>
                </div>
                <StatusLegend />
              </div>
              <div className="border border-[var(--hairline)] bg-obsidian p-3 sm:p-6">
                <LevelFloorPlan template={floor.template} level={unit.level} statuses={statuses} selected={unit.layout.unit} />
              </div>
            </div>
          </section>
        )}

        {similar.length > 0 && (
          <section aria-labelledby="similar-title" className="border-t border-[var(--hairline)]">
            <div className="mx-auto max-w-[1600px] px-5 py-14 sm:px-8 lg:px-10">
              <p className="eyebrow text-champagne">Similar residences</p>
              <h2 id="similar-title" className="display mb-8 mt-3 text-5xl text-ivory">
                You may also consider
              </h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {similar.map((u) => (
                  <li key={u.unitId}>
                    <UnitCard unit={u} href={`/residences/${u.code}`} showPlan />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <p className="mx-auto max-w-[1600px] px-5 pb-12 text-[11px] leading-relaxed text-ivory/40 sm:px-8 lg:px-10">{inv.building.sampleNotice}</p>
      </article>
    </SiteShell>
  );
}
