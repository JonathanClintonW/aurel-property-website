'use client';

import { useMemo } from 'react';
import type { TemplateId } from '@/lib/architecture/constants';
import { unitPlanParts, type PlanTheme } from '@/lib/plan/planSvg';

export interface UnitPlanProps {
  template: TemplateId;
  unitId: string;
  theme?: PlanTheme;
  labels?: boolean;
  areas?: boolean;
  dimensions?: boolean;
  northArrow?: boolean;
  scaleBar?: boolean;
  highlightRoom?: string;
  ariaLabel?: string;
  className?: string;
}

export function UnitPlan({
  template,
  unitId,
  theme = 'dark',
  labels = true,
  areas = true,
  dimensions = false,
  northArrow = true,
  scaleBar = true,
  highlightRoom,
  ariaLabel,
  className = '',
}: UnitPlanProps) {
  const parts = useMemo(
    () => unitPlanParts(template, unitId, { theme, labels, areas, dimensions, northArrow, scaleBar, highlightRoom }),
    [template, unitId, theme, labels, areas, dimensions, northArrow, scaleBar, highlightRoom],
  );
  const vb = parts.viewBox;
  return (
    <svg
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      role="img"
      aria-label={ariaLabel ?? 'Floor plan'}
      className={`block h-auto w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: parts.inner }}
    />
  );
}
