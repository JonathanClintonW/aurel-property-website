'use client';

import { useRouter } from 'next/navigation';
import { useId, useMemo, useState } from 'react';
import type { TemplateId } from '@/lib/architecture/constants';
import { rectPath, segmentsPath, getFloorPlanGeometry } from '@/lib/plan/planGeometry';
import { floorPlanLayers, PLAN_PALETTE, STATUS_FILL, STATUS_TEXT, type PlanTheme } from '@/lib/plan/planSvg';
import type { Availability } from '@/lib/inventory/types';

export interface FloorPlanProps {
  template: TemplateId;
  statuses?: Record<string, Availability>;
  selected?: string | null;
  matching?: Set<string> | null;
  onUnitClick?: (unitId: string) => void;
  unitLabel?: (unitId: string) => string;
  unitDescription?: (unitId: string) => string;
  theme?: PlanTheme;
  labels?: boolean;
  dimensions?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function FloorPlan({
  template,
  statuses,
  selected = null,
  matching = null,
  onUnitClick,
  unitLabel,
  unitDescription,
  theme = 'dark',
  labels = true,
  dimensions = false,
  ariaLabel = 'Floor plan',
  className = '',
}: FloorPlanProps) {
  const uid = useId().replace(/:/g, '');
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const p = PLAN_PALETTE[theme];
  const geometry = getFloorPlanGeometry(template);
  const layers = useMemo(
    () => floorPlanLayers(template, { theme, labels, dimensions, northArrow: true, scaleBar: true, overlay: true }),
    [template, theme, labels, dimensions],
  );
  const vb = layers.viewBox;
  const interactive = Boolean(onUnitClick);
  const hatch = `hatch-${uid}`;

  return (
    <svg
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      role={interactive ? 'group' : 'img'}
      aria-label={ariaLabel}
      className={`block h-auto w-full select-none ${className}`}
    >
      <defs>
        <pattern id={hatch} width="0.45" height="0.45" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0V0.45" stroke={STATUS_FILL.sold} strokeWidth="0.06" opacity="0.7" />
        </pattern>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: layers.under }} />
      <g>
        {geometry.units.map((u) => {
          const s = statuses?.[u.id];
          const dim = matching ? !matching.has(u.id) : false;
          const isSel = selected === u.id;
          const active = hover === u.id || focus === u.id;
          const d = u.rects.map(rectPath).join('');
          return (
            <g key={u.id} opacity={dim ? 0.25 : 1} style={{ transition: 'opacity 400ms ease' }}>
              {(s || isSel) && <path d={d} fill={isSel ? '#c4a47c' : STATUS_FILL[s!]} opacity={isSel ? 0.3 : active ? 0.28 : 0.16} />}
              {s === 'sold' && <path d={d} fill={`url(#${hatch})`} opacity={0.55} />}
            </g>
          );
        })}
      </g>
      <g dangerouslySetInnerHTML={{ __html: layers.over }} />
      <g>
        {geometry.units.map((u) => {
          const isSel = selected === u.id;
          const active = hover === u.id || focus === u.id;
          const dim = matching ? !matching.has(u.id) : false;
          return (
            <path
              key={u.id}
              d={segmentsPath(u.outline)}
              stroke={isSel || active ? '#c4a47c' : p.accent}
              strokeWidth={isSel ? 0.1 : active ? 0.08 : 0.04}
              fill="none"
              opacity={dim ? 0.2 : isSel || active ? 1 : 0.55}
            />
          );
        })}
      </g>
      <g dangerouslySetInnerHTML={{ __html: layers.annotations }} />
      <g fontFamily="Manrope, Helvetica, Arial, sans-serif" textAnchor="middle">
        {geometry.units.map((u) => {
          const s = statuses?.[u.id];
          const text = unitLabel ? unitLabel(u.id) : u.id;
          const dim = matching ? !matching.has(u.id) : false;
          const cx = u.center.x;
          const cy = u.center.y;
          return (
            <g key={u.id} opacity={dim ? 0.35 : 1} pointerEvents="none">
              <rect x={cx - 1.5} y={cy - 0.62} width={3} height={s ? 1.38 : 0.95} fill={p.bg} opacity={0.82} />
              <text x={cx} y={cy + 0.08} fontFamily="'Cormorant Garamond', 'Times New Roman', serif" fontSize={0.62} fill={selected === u.id ? '#c4a47c' : p.label}>
                {text}
              </text>
              {s && (
                <text x={cx} y={cy + 0.56} fontSize={0.2} fontWeight={700} letterSpacing={0.08} fill={STATUS_FILL[s]}>
                  {STATUS_TEXT[s]}
                </text>
              )}
            </g>
          );
        })}
      </g>
      {interactive && (
        <g>
          {geometry.units.map((u) => {
            const s = statuses?.[u.id];
            const text = unitLabel ? unitLabel(u.id) : u.id;
            const description = unitDescription ? unitDescription(u.id) : `${u.typeLabel}${s ? `, ${STATUS_TEXT[s].toLowerCase()}` : ''}`;
            return (
              <g
                key={u.id}
                role="button"
                tabIndex={0}
                aria-pressed={selected === u.id}
                aria-label={`Residence ${text}: ${description}`}
                className="cursor-pointer outline-none"
                onClick={() => onUnitClick?.(u.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onUnitClick?.(u.id);
                  }
                }}
                onPointerEnter={() => setHover(u.id)}
                onPointerLeave={() => setHover((h) => (h === u.id ? null : h))}
                onFocus={() => setFocus(u.id)}
                onBlur={() => setFocus((f) => (f === u.id ? null : f))}
              >
                {u.rects.map((r, i) => (
                  <rect key={i} x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} fill="transparent" />
                ))}
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

export function LevelFloorPlan({
  template,
  level,
  statuses,
  selected,
  theme = 'dark',
}: {
  template: TemplateId;
  level: number;
  statuses: Record<string, Availability>;
  selected?: string | null;
  theme?: PlanTheme;
}) {
  const router = useRouter();
  return (
    <FloorPlan
      template={template}
      statuses={statuses}
      selected={selected ?? null}
      theme={theme}
      unitLabel={(letter) => `${level}${letter}`}
      onUnitClick={(letter) => router.push(`/residences/${level}${letter}`)}
      ariaLabel={`Level ${level} floor plan. Select a residence to open its details.`}
    />
  );
}
