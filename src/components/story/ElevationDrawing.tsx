import { HALF_D, HALF_W, LOBBY_H, RESIDENTIAL_LEVELS, ROOF_ELEVATION, SLAB_T, levelElevation, templateForLevel } from '@/lib/architecture/constants';
import { getFloorLayout } from '@/lib/architecture/layouts';

const MODULE = 1.6;
const PIER = 1.6;
const CROWN = 5.2;
const FIN_EVERY: Record<'A' | 'B' | 'C', number> = { A: 3, B: 2, C: 2 };

const PALETTE = {
  light: { line: '#1d201e', soft: 'rgba(16,17,16,0.38)', faint: 'rgba(16,17,16,0.14)', glass: 'rgba(140,145,141,0.14)', accent: '#9c7f58', green: '#34574a', label: '#4a4f4b' },
  dark: { line: '#e9e4d9', soft: 'rgba(245,242,235,0.42)', faint: 'rgba(245,242,235,0.12)', glass: 'rgba(180,184,179,0.08)', accent: '#c4a47c', green: '#6c8a6a', label: '#b4b8b3' },
};

function southBalconies(template: 'A' | 'B' | 'C'): Array<[number, number]> {
  return getFloorLayout(template)
    .balconies.filter((b) => b.rect.z0 >= HALF_D - 0.01)
    .map((b) => [b.rect.x0, b.rect.x1] as [number, number]);
}

export function ElevationDrawing({
  theme = 'light',
  className = '',
  labels = true,
  title = 'South elevation of the AUREL tower',
}: {
  theme?: 'light' | 'dark';
  className?: string;
  labels?: boolean;
  title?: string;
}) {
  const c = PALETTE[theme];
  const y = (elev: number) => -elev;
  const finXs = Array.from({ length: Math.round((2 * HALF_W - 2 * PIER) / MODULE) + 1 }, (_, i) => -HALF_W + PIER + i * MODULE);
  const top = ROOF_ELEVATION + CROWN;
  const sw = 0.09;
  const balconyCache = { A: southBalconies('A'), B: southBalconies('B'), C: southBalconies('C') };
  return (
    <svg viewBox="-46 -86 92 90" className={className} role="img" aria-label={title} preserveAspectRatio="xMidYMax meet">
      <title>{title}</title>
      <g fill="none" stroke={c.line} strokeWidth={sw} strokeLinecap="square">
        <line x1={-46} y1={0} x2={46} y2={0} strokeWidth={0.16} />
        {[-1, 1].map((s) => (
          <g key={`pav${s}`}>
            <rect x={s < 0 ? -38 : HALF_W} y={y(5)} width={38 - HALF_W} height={5} fill={c.glass} />
            <line x1={s * HALF_W} y1={y(5.08)} x2={s * 38.6} y2={y(5.08)} stroke={c.green} strokeWidth={0.32} />
            {Array.from({ length: 13 }, (_, i) => HALF_W + 0.8 + i * 1.6).map((x) => (
              <line key={x} x1={s * x} y1={0} x2={s * x} y2={y(4.6)} stroke={c.soft} strokeWidth={0.05} />
            ))}
            <rect x={s < 0 ? -38 : 37.5} y={y(4.6)} width={0.5} height={4.6} fill={c.faint} />
          </g>
        ))}
        <rect x={-HALF_W + 1.2} y={y(LOBBY_H - SLAB_T)} width={2 * HALF_W - 2.4} height={LOBBY_H - SLAB_T} fill={c.glass} stroke={c.soft} />
        {Array.from({ length: 12 }, (_, i) => -13.2 + i * 2.4).map((x) => (
          <line key={`lm${x}`} x1={x} y1={0} x2={x} y2={y(LOBBY_H - SLAB_T)} stroke={c.soft} strokeWidth={0.05} />
        ))}
        {[-9.6, -3.2, 3.2, 9.6].map((x) => (
          <rect key={`col${x}`} x={x - 0.4} y={y(LOBBY_H - SLAB_T)} width={0.8} height={LOBBY_H - SLAB_T} fill={theme === 'light' ? '#efe8da' : '#2a2c2a'} />
        ))}
        <rect x={-9.2} y={y(5.3)} width={18.4} height={0.4} fill={c.accent} stroke="none" />
        <rect x={-1.7} y={y(3.0)} width={3.4} height={3.0} stroke={c.line} fill="none" />
        {RESIDENTIAL_LEVELS.map((level) => {
          const e = levelElevation(level);
          const t = templateForLevel(level);
          const every = FIN_EVERY[t];
          return (
            <g key={level}>
              <rect x={-HALF_W - 0.25} y={y(e)} width={2 * HALF_W + 0.5} height={SLAB_T} fill={theme === 'light' ? '#e7e0d2' : '#3a3c3a'} stroke={c.line} strokeWidth={0.06} />
              <rect x={-HALF_W + PIER} y={y(e + 3.08)} width={2 * HALF_W - 2 * PIER} height={3.08} fill={c.glass} stroke="none" />
              {finXs.map((x, i) => (
                <line key={x} x1={x} y1={y(e)} x2={x} y2={y(e + 3.08)} stroke={i % every === 0 ? c.accent : c.soft} strokeWidth={i % every === 0 ? 0.16 : 0.06} />
              ))}
              <line x1={-HALF_W + PIER} y1={y(e + 1.05)} x2={HALF_W - PIER} y2={y(e + 1.05)} stroke={c.faint} strokeWidth={0.04} />
              {balconyCache[t].map(([x0, x1]) => (
                <g key={`${x0}`}>
                  <rect x={x0} y={y(e)} width={x1 - x0} height={0.26} fill={theme === 'light' ? '#ddd3c2' : '#4a4c4a'} stroke={c.line} strokeWidth={0.05} />
                  <line x1={x0} y1={y(e + 1.1)} x2={x1} y2={y(e + 1.1)} stroke={c.accent} strokeWidth={0.08} />
                  <rect x={x0} y={y(e + 1.1)} width={x1 - x0} height={1.1} fill={c.glass} stroke="none" />
                </g>
              ))}
              {labels && level % 5 === 0 && (
                <text x={-HALF_W - 4.2} y={y(e + 1.2)} fontSize={1.5} fill={c.label} stroke="none" textAnchor="end" fontFamily="var(--font-manrope), sans-serif" letterSpacing={0.3}>
                  L{level}
                </text>
              )}
            </g>
          );
        })}
        <rect x={-HALF_W - 0.25} y={y(ROOF_ELEVATION)} width={2 * HALF_W + 0.5} height={SLAB_T} fill={theme === 'light' ? '#e7e0d2' : '#3a3c3a'} stroke={c.line} strokeWidth={0.06} />
        {finXs.map((x, i) => (
          <line key={`cr${x}`} x1={x} y1={y(ROOF_ELEVATION)} x2={x} y2={y(top)} stroke={i % 2 === 0 ? c.accent : c.soft} strokeWidth={i % 2 === 0 ? 0.18 : 0.07} />
        ))}
        <rect x={-HALF_W - 0.9} y={y(top)} width={2 * HALF_W + 1.8} height={0.22} fill={c.accent} stroke="none" />
        <rect x={-12} y={y(ROOF_ELEVATION + 1.25)} width={24} height={1.25} fill="rgba(90,167,181,0.16)" stroke={c.soft} strokeWidth={0.05} />
        <rect x={-4.8} y={y(ROOF_ELEVATION + 4.4)} width={9.6} height={4.4} fill={c.faint} stroke={c.soft} strokeWidth={0.05} />
        {[-1, 1].map((s) => (
          <rect key={`pier${s}`} x={s < 0 ? -HALF_W - 0.06 : HALF_W - PIER} y={y(top)} width={PIER + 0.06} height={top} fill={theme === 'light' ? '#efe6d6' : '#34332f'} stroke={c.line} strokeWidth={0.08} />
        ))}
        {[-30, -24, 23, 31, 41, -41].map((x, i) => (
          <g key={`tree${x}`} stroke={c.green} strokeWidth={0.07}>
            <line x1={x} y1={0} x2={x} y2={y(3 + (i % 2))} />
            <circle cx={x} cy={y(5.2 + (i % 2))} r={2.6 + (i % 3) * 0.5} fill={theme === 'light' ? 'rgba(52,87,74,0.12)' : 'rgba(108,138,106,0.12)'} />
          </g>
        ))}
        {labels && (
          <g stroke={c.accent} strokeWidth={0.06}>
            <line x1={HALF_W + 5} y1={0} x2={HALF_W + 5} y2={y(top)} />
            <line x1={HALF_W + 4.3} y1={0} x2={HALF_W + 5.7} y2={0} />
            <line x1={HALF_W + 4.3} y1={y(top)} x2={HALF_W + 5.7} y2={y(top)} />
            <text x={HALF_W + 6.4} y={y(top / 2)} fontSize={1.5} fill={c.accent} stroke="none" fontFamily="var(--font-manrope), sans-serif" letterSpacing={0.3}>
              +{top.toFixed(1)} m
            </text>
            <line x1={-HALF_W} y1={2} x2={HALF_W} y2={2} />
            <text x={0} y={3.7} fontSize={1.4} fill={c.accent} stroke="none" textAnchor="middle" fontFamily="var(--font-manrope), sans-serif" letterSpacing={0.3}>
              32.0 m
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}
