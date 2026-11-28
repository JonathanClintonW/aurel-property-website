import type { Metadata } from 'next';
import { PropertyBrowser2D } from '@/components/fallback/PropertyBrowser2D';
import { SiteShell } from '@/components/layout/SiteShell';
import { ButtonLink } from '@/components/ui/Button';
import { formatPrice } from '@/lib/format';
import { getInventoryProvider } from '@/lib/inventory';

export const metadata: Metadata = {
  title: 'Residences & Availability',
  description:
    'Browse all 67 residences at AUREL level by level: interactive floor plans, availability, prices, specifications, brochures and viewing requests. Sample data for demonstration.',
};

export default async function ResidencesPage() {
  const inventory = await getInventoryProvider().getInventory();
  const total = inventory.units.length;
  const available = inventory.units.filter((u) => u.availability === 'available').length;
  const from = Math.min(...inventory.units.map((u) => u.price));
  const stats: Array<[string, string]> = [
    ['Residences', String(total)],
    ['Available now', String(available)],
    ['Residential levels', String(inventory.building.residentialLevels)],
    ['Priced from', formatPrice(from, inventory.building.currency, true)],
  ];
  return (
    <SiteShell>
      <section className="architect-grid border-b border-[var(--hairline)] pb-14 pt-32 sm:pt-40">
        <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-10">
          <p className="eyebrow text-champagne">Residences &amp; Availability</p>
          <h1 className="display mt-6 text-[clamp(3rem,9vw,7.5rem)] text-ivory">
            Every residence.
            <br />
            <em className="text-champagne-soft">Every level.</em>
          </h1>
          <p className="mt-7 max-w-xl text-[15px] leading-relaxed text-ivory/70">
            The complete AUREL inventory in plan form. Select a level to see its residences, open any plan for areas and dimensions, compare up to
            three homes and request a private viewing.
          </p>
          <dl className="mt-10 grid max-w-3xl grid-cols-2 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-4">
            {stats.map(([k, v]) => (
              <div key={k} className="bg-obsidian px-5 py-4">
                <dt className="eyebrow text-ivory/45">{k}</dt>
                <dd className="tabular mt-2 font-serif text-3xl text-ivory">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/">Open the 3D Showroom</ButtonLink>
            <ButtonLink href="/architecture" variant="ghost">
              Discover the Architecture
            </ButtonLink>
          </div>
          <p className="mt-6 max-w-2xl text-[11px] leading-relaxed text-ivory/40">{inventory.building.sampleNotice}</p>
        </div>
      </section>
      <section className="py-12 sm:py-16" aria-label="Residence browser">
        <PropertyBrowser2D inventory={inventory} />
      </section>
    </SiteShell>
  );
}
