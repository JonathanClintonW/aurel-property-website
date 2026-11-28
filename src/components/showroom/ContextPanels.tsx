'use client';

import { ArrowDown, ArrowLeft, ArrowUp, Baby, Briefcase, Car, Dumbbell, Footprints, Play, Sofa, Sparkles, Trees, Waves, Building2 } from 'lucide-react';
import { useMemo } from 'react';
import { UnitPlan } from '@/components/plan/UnitPlan';
import { UnitActions } from '@/components/sales/UnitActions';
import { Button } from '@/components/ui/Button';
import { AnimatedCounter } from '@/components/ui/Motion';
import { StatusBadge, StatusDot, StatusLegend } from '@/components/ui/StatusBadge';
import { RESIDENTIAL_FLOORS } from '@/lib/architecture/constants';
import { isFilterActive, unitMatches } from '@/lib/filters';
import { AVAILABILITY_LABEL, ORIENTATION_LABEL, formatArea, formatBaths, formatElevation, formatPrice } from '@/lib/format';
import { estimateMonthly } from '@/lib/mortgage';
import { NO_AMENITIES, useAurelStore, useUnit } from '@/store/useAurelStore';
import { SidePanel, Segmented, Stat, Toggle } from './SidePanel';
import { requestGuidedTour } from './tour';

export function FloorPanel() {
  const nav = useAurelStore((s) => s.nav);
  const inventory = useAurelStore((s) => s.inventory);
  const navigate = useAurelStore((s) => s.navigate);
  const floorView = useAurelStore((s) => s.floorView);
  const setFloorView = useAurelStore((s) => s.setFloorView);
  const hoveredUnit = useAurelStore((s) => s.hoveredUnit);
  const setHoveredUnit = useAurelStore((s) => s.setHoveredUnit);
  const filters = useAurelStore((s) => s.filters);
  const level = nav.level ?? 1;
  const data = useMemo(() => {
    const floor = inventory?.floors.find((f) => f.level === level);
    const units = inventory?.units.filter((u) => u.level === level) ?? [];
    const available = units.filter((u) => u.availability === 'available');
    const prices = units.map((u) => u.price);
    const types = [...new Set(units.map((u) => u.typeLabel))];
    return { floor, units, available, min: Math.min(...prices), max: Math.max(...prices), types };
  }, [inventory, level]);
  const filtering = isFilterActive(filters);
  return (
    <SidePanel
      eyebrow={`${data.floor?.categoryLabel ?? 'Residences'} · ${formatElevation(data.floor?.elevation ?? 0)}`}
      title={`Level ${level}`}
      peek={<span className="text-[11px] text-available">{data.available.length} available</span>}
      footer={
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate({ mode: 'BUILDING' })} icon={<Building2 size={14} strokeWidth={1.5} />}>
            Back to Building
          </Button>
          <div className="ml-auto flex gap-1">
            <button type="button" aria-label="Level below" disabled={level <= 1} onClick={() => navigate({ mode: 'FLOOR', level: level - 1 })} className="inline-flex h-9 w-9 items-center justify-center border border-[var(--hairline)] text-ivory/75 transition-colors hover:border-champagne disabled:opacity-30">
              <ArrowDown size={15} strokeWidth={1.5} />
            </button>
            <button type="button" aria-label="Level above" disabled={level >= RESIDENTIAL_FLOORS} onClick={() => navigate({ mode: 'FLOOR', level: level + 1 })} className="inline-flex h-9 w-9 items-center justify-center border border-[var(--hairline)] text-ivory/75 transition-colors hover:border-champagne disabled:opacity-30">
              <ArrowUp size={15} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      }
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
        <Stat label="Floor area" value={formatArea(data.floor?.grossArea ?? 768)} sub="Gross, incl. core" />
        <Stat label="Residences" value={data.units.length} />
        <Stat label="Available" value={<AnimatedCounter value={data.available.length} />} sub={`of ${data.units.length}`} />
        <Stat label="Price range" value={data.units.length ? `${formatPrice(data.min, 'USD', true)} – ${formatPrice(data.max, 'USD', true)}` : '—'} />
        <div className="col-span-2">
          <Stat label="Residence types" value={<span className="text-[13px] leading-relaxed text-ivory/85">{data.types.join(' · ')}</span>} />
        </div>
        <div className="col-span-2">
          <Stat label="Primary view" value={<span className="text-[13px] text-ivory/85">{data.floor?.viewDescription}</span>} />
        </div>
      </dl>
      <div className="mt-6 space-y-3 border-t border-[var(--hairline)] pt-5">
        <Segmented
          label="Projection"
          value={floorView.projection}
          onChange={(v) => setFloorView({ projection: v })}
          options={[
            { id: 'iso', label: 'Isometric' },
            { id: 'top', label: 'Top-down' },
          ]}
        />
        <Toggle label="Furnished layout" checked={floorView.furnished} onChange={(v) => setFloorView({ furnished: v })} />
        <Toggle label="Architectural dimensions" checked={floorView.dimensions} onChange={(v) => setFloorView({ dimensions: v })} />
      </div>
      <div className="mt-5 border-t border-[var(--hairline)] pt-5">
        <p className="eyebrow mb-3 text-ivory/50">Residences on this level</p>
        <ul className="space-y-1.5">
          {data.units.map((u) => {
            const dim = filtering && !unitMatches(u, filters);
            return (
              <li key={u.unitId}>
                <button
                  type="button"
                  onClick={() => navigate({ mode: 'APARTMENT', unit: u.unitId })}
                  onPointerEnter={() => setHoveredUnit(u.unitId)}
                  onPointerLeave={() => setHoveredUnit(null)}
                  onFocus={() => setHoveredUnit(u.unitId)}
                  onBlur={() => setHoveredUnit(null)}
                  className={`flex w-full items-center gap-3 border px-3 py-2.5 text-left transition-colors ${
                    hoveredUnit === u.unitId ? 'border-champagne bg-champagne/8' : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
                  } ${dim ? 'opacity-45' : ''}`}
                  aria-label={`Residence ${u.code}, ${u.typeLabel}, ${AVAILABILITY_LABEL[u.availability]}, ${formatPrice(u.price)}`}
                >
                  <span className="w-10 font-serif text-[20px] leading-none text-ivory">{u.code}</span>
                  <span className="flex-1">
                    <span className="block text-[12px] text-ivory/85">{u.typeLabel}</span>
                    <span className="block text-[10px] uppercase tracking-[0.16em] text-ivory/45">
                      {formatArea(u.totalArea)} &middot; {ORIENTATION_LABEL[u.orientation]}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-ivory/70">
                      <StatusDot status={u.availability} />
                      {AVAILABILITY_LABEL[u.availability]}
                    </span>
                    <span className="text-[11px] tabular text-champagne-soft">{u.availability === 'sold' ? '—' : formatPrice(u.price, 'USD', true)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <StatusLegend className="mt-5" />
      </div>
    </SidePanel>
  );
}

export function UnitPanel() {
  const nav = useAurelStore((s) => s.nav);
  const unit = useUnit(nav.unit);
  const navigate = useAurelStore((s) => s.navigate);
  const openForm = useAurelStore((s) => s.openForm);
  if (!unit) return null;
  const monthly = estimateMonthly(unit.price);
  return (
    <SidePanel
      eyebrow={`Level ${unit.level} · ${unit.typeLabel}`}
      title={`Residence ${unit.code}`}
      peek={<span className="text-[12px] tabular text-champagne-soft">{formatPrice(unit.price, 'USD', true)}</span>}
      footer={
        <Button variant="ghost" size="sm" onClick={() => navigate({ mode: 'FLOOR', level: unit.level })} icon={<ArrowLeft size={14} strokeWidth={1.5} />}>
          Back to Level {unit.level}
        </Button>
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-serif text-[34px] leading-none tabular text-ivory">{unit.availability === 'sold' ? 'Sold' : formatPrice(unit.price)}</p>
          {unit.availability !== 'sold' && (
            <button type="button" onClick={() => openForm('mortgage', unit.unitId)} className="mt-2 text-[11px] text-ivory/60 underline-offset-4 hover:text-champagne-soft hover:underline">
              Est. {formatPrice(monthly)}/month &middot; mortgage calculator
            </button>
          )}
        </div>
        <StatusBadge status={unit.availability} />
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-x-4 gap-y-4 border-t border-[var(--hairline)] pt-5">
        <Stat label="Bedrooms" value={unit.bedrooms} />
        <Stat label="Bathrooms" value={formatBaths(unit.bathrooms)} />
        <Stat label="Level" value={unit.level} />
        <Stat label="Interior" value={formatArea(unit.interiorArea)} />
        <Stat label="Balcony" value={formatArea(unit.balconyArea)} />
        <Stat label="Total" value={formatArea(unit.totalArea)} />
        <div className="col-span-3">
          <Stat label="View" value={<span className="text-[13px] text-ivory/85">{ORIENTATION_LABEL[unit.orientation]} &middot; {unit.viewDescription}</span>} />
        </div>
      </dl>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button className="px-3!" onClick={() => navigate({ mode: 'WALKTHROUGH', unit: unit.unitId })} icon={<Footprints size={15} strokeWidth={1.5} />}>
          Explore Interior
        </Button>
        <Button
          variant="forest"
          className="px-3!"
          onClick={() => {
            requestGuidedTour();
            navigate({ mode: 'WALKTHROUGH', unit: unit.unitId });
          }}
          icon={<Play size={14} strokeWidth={1.5} />}
        >
          Start Virtual Tour
        </Button>
      </div>
      <div className="mt-6">
        <UnitActions unit={unit} show3D={false} />
      </div>
      <div className="mt-6 border-t border-[var(--hairline)] pt-5">
        <p className="eyebrow mb-3 text-ivory/50">Floor plan</p>
        <UnitPlan template={unit.layout.template} unitId={unit.layout.unit} labels areas northArrow={false} scaleBar className="w-full" />
      </div>
      <ul className="mt-5 space-y-1.5 text-[12px] text-ivory/70">
        {unit.features.map((f) => (
          <li key={f} className="flex gap-2">
            <span className="mt-[7px] h-px w-3 shrink-0 bg-champagne" />
            {f}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[10px] uppercase tracking-[0.18em] text-ivory/35">Sample data &middot; not an offer</p>
    </SidePanel>
  );
}

const AMENITY_ICONS: Record<string, typeof Waves> = {
  pool: Waves,
  lobby: Building2,
  lounge: Sofa,
  cowork: Briefcase,
  fitness: Dumbbell,
  spa: Sparkles,
  garden: Trees,
  playground: Baby,
  parking: Car,
};

export function AmenitiesPanel() {
  const nav = useAurelStore((s) => s.nav);
  const amenities = useAurelStore((s) => s.inventory?.amenities ?? NO_AMENITIES);
  const navigate = useAurelStore((s) => s.navigate);
  const current = amenities.find((a) => a.id === nav.amenity);
  return (
    <SidePanel
      eyebrow={current ? current.location : 'Lifestyle & Amenities'}
      title={current ? current.name : 'Amenities'}
      footer={
        <Button variant="ghost" size="sm" onClick={() => navigate(current ? { mode: 'AMENITIES' } : { mode: 'BUILDING' })} icon={<ArrowLeft size={14} strokeWidth={1.5} />}>
          {current ? 'All amenities' : 'Back to Building'}
        </Button>
      }
    >
      {current ? (
        <div>
          <p className="text-[14px] leading-relaxed text-ivory/80">{current.description}</p>
          <ul className="mt-5 space-y-2 border-t border-[var(--hairline)] pt-5 text-[13px] text-ivory/80">
            {current.details.map((d) => (
              <li key={d} className="flex gap-3">
                <span className="mt-[9px] h-px w-3 shrink-0 bg-champagne" />
                {d}
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--hairline)] pt-5">
            <Stat label="Hours" value={current.hours} />
            <Stat label="Location" value={<span className="text-[13px]">{current.location}</span>} />
          </dl>
        </div>
      ) : (
        <p className="mb-5 text-[13px] leading-relaxed text-ivory/70">Select an amenity in the scene or below to fly to it.</p>
      )}
      <ul className={`grid grid-cols-1 gap-1.5 ${current ? 'mt-6 border-t border-[var(--hairline)] pt-5' : ''}`}>
        {amenities.map((a) => {
          const Icon = AMENITY_ICONS[a.id] ?? Sparkles;
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => navigate({ mode: 'AMENITIES', amenity: a.id })}
                aria-pressed={current?.id === a.id}
                className={`flex w-full items-center gap-3 border px-3 py-2.5 text-left transition-colors ${current?.id === a.id ? 'border-champagne bg-champagne/10' : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'}`}
              >
                <Icon size={16} strokeWidth={1.4} className="shrink-0 text-champagne" />
                <span className="flex-1">
                  <span className="block text-[13px] text-ivory">{a.name}</span>
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-ivory/45">{a.location}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </SidePanel>
  );
}

const LAYERS: Array<{ id: 'facade' | 'structure' | 'layouts' | 'landscape'; label: string }> = [
  { id: 'facade', label: 'Exterior facade' },
  { id: 'structure', label: 'Structural framework' },
  { id: 'layouts', label: 'Residential layouts' },
  { id: 'landscape', label: 'Landscape & amenities' },
];

export function ExplodedPanel() {
  const explode = useAurelStore((s) => s.explode);
  const setDistance = useAurelStore((s) => s.setExplodeDistance);
  const toggle = useAurelStore((s) => s.toggleExplodeLayer);
  const navigate = useAurelStore((s) => s.navigate);
  return (
    <SidePanel
      eyebrow="Explore Structure"
      title="Exploded View"
      footer={
        <Button size="sm" onClick={() => navigate({ mode: 'BUILDING' })}>
          Reassemble Building
        </Button>
      }
    >
      <p className="text-[13px] leading-relaxed text-ivory/70">
        Twenty residential levels separated above the garden lobby. Select any level to open its floor plan, or peel back the architectural layers.
      </p>
      <div className="mt-6 border-t border-[var(--hairline)] pt-5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="explode-distance" className="eyebrow text-ivory/55">
            Separation
          </label>
          <span className="text-[12px] tabular text-champagne-soft">{explode.distance.toFixed(1)} m</span>
        </div>
        <input id="explode-distance" type="range" min={0.6} max={8} step={0.1} value={explode.distance} onChange={(e) => setDistance(Number(e.target.value))} className="aurel-range mt-3" />
      </div>
      <div className="mt-5 border-t border-[var(--hairline)] pt-4">
        <p className="eyebrow mb-2 text-ivory/55">Architectural layers</p>
        {LAYERS.map((l) => (
          <Toggle key={l.id} label={l.label} checked={explode.layers[l.id]} onChange={() => toggle(l.id)} />
        ))}
      </div>
      <StatusLegend className="mt-5" includeSelected={false} />
    </SidePanel>
  );
}
