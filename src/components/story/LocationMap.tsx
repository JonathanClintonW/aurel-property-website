'use client';

import { useState } from 'react';

export interface PointOfInterest {
  id: string;
  name: string;
  kind: string;
  time: string;
  x: number;
  y: number;
}

export const POIS: PointOfInterest[] = [
  { id: 'marina', name: 'Calder Marina', kind: 'Yachting & dining', time: '4 min walk', x: 610, y: 432 },
  { id: 'ferry', name: 'Harbour Ferry Pier', kind: 'Cross-bay ferry', time: '6 min walk', x: 505, y: 414 },
  { id: 'market', name: 'Old Town Market', kind: 'Food hall & ateliers', time: '9 min walk', x: 190, y: 232 },
  { id: 'station', name: 'Calder Central', kind: 'Rail & metro', time: '7 min drive', x: 652, y: 178 },
  { id: 'park', name: 'Botanic Hills Park', kind: 'Gardens & trails', time: '12 min walk', x: 318, y: 92 },
  { id: 'school', name: 'Calder Academy', kind: 'International school', time: '8 min drive', x: 112, y: 330 },
  { id: 'lido', name: 'Promenade Lido', kind: 'Beach club & pools', time: '10 min walk', x: 150, y: 440 },
];

const BLOCK_ROWS = [128, 186, 244];
const BLOCK_COLS = [40, 112, 184, 256, 328, 400, 472, 544, 616, 688];

export function LocationMap({ className = '' }: { className?: string }) {
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className={`grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_280px] ${className}`}>
      <figure className="relative min-w-0">
        <svg viewBox="0 0 800 560" className="h-auto w-full" role="img" aria-label="Stylised map of the fictional Marina District of Port Calder with AUREL at the centre">
          <defs>
            <linearGradient id="bay" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#24434c" />
              <stop offset="1" stopColor="#152a31" />
            </linearGradient>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(245,242,235,0.06)" strokeWidth="2" />
            </pattern>
          </defs>
          <rect width="800" height="560" fill="#161816" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M0 ${24 + i * 14} C 140 ${6 + i * 16}, 260 ${48 + i * 12}, 400 ${28 + i * 14} S 660 ${10 + i * 15}, 800 ${36 + i * 13}`}
              fill="none"
              stroke="rgba(108,138,106,0.35)"
              strokeWidth="1"
            />
          ))}
          <path d="M250 60 C 300 40, 360 58, 390 92 C 410 116, 360 130, 300 124 C 250 118, 228 86, 250 60 Z" fill="rgba(52,87,74,0.45)" stroke="rgba(108,138,106,0.6)" />
          {BLOCK_ROWS.map((y) =>
            BLOCK_COLS.map((x) => {
              const site = x >= 328 && x <= 400 && y >= 244;
              if (site) return null;
              return <rect key={`${x}-${y}`} x={x} y={y} width={60} height={46} fill="url(#hatch)" stroke="rgba(245,242,235,0.12)" />;
            }),
          )}
          {[40, 112, 184, 256, 472, 544, 616, 688].map((x) => (
            <rect key={`s${x}`} x={x} y={302} width={60} height={56} fill="url(#hatch)" stroke="rgba(245,242,235,0.12)" />
          ))}
          {[120, 178, 236, 294, 366].map((y) => (
            <line key={`rh${y}`} x1={0} y1={y} x2={800} y2={y} stroke="rgba(245,242,235,0.16)" strokeWidth={y === 366 ? 5 : 2.5} />
          ))}
          {[32, 104, 176, 248, 320, 464, 536, 608, 680, 752].map((x) => (
            <line key={`rv${x}`} x1={x} y1={120} x2={x} y2={366} stroke="rgba(245,242,235,0.12)" strokeWidth={2.5} />
          ))}
          <rect x={326} y={240} width={146} height={122} fill="rgba(52,87,74,0.38)" stroke="rgba(196,164,124,0.55)" />
          <rect x={386} y={290} width={26} height={20} fill="#c4a47c" />
          <rect x={364} y={294} width={22} height={13} fill="rgba(196,164,124,0.4)" />
          <rect x={412} y={294} width={22} height={13} fill="rgba(196,164,124,0.4)" />
          <rect x={392} y={322} width={14} height={22} fill="rgba(90,167,181,0.5)" />
          <path d="M0 384 C 120 376, 220 392, 340 386 S 560 380, 680 392 S 780 388, 800 386 L 800 560 L 0 560 Z" fill="url(#bay)" />
          <path d="M0 384 C 120 376, 220 392, 340 386 S 560 380, 680 392 S 780 388, 800 386" fill="none" stroke="rgba(196,164,124,0.6)" strokeWidth={2} />
          {Array.from({ length: 26 }, (_, i) => 14 + i * 30).map((x) => (
            <circle key={`t${x}`} cx={x} cy={374 + Math.sin(x / 40) * 3} r={3.4} fill="rgba(108,138,106,0.65)" />
          ))}
          {[570, 600, 630, 660].map((x) => (
            <line key={`p${x}`} x1={x} y1={392} x2={x} y2={452} stroke="rgba(245,242,235,0.35)" strokeWidth={2} />
          ))}
          <path d="M505 414 C 580 470, 660 500, 790 548" fill="none" stroke="rgba(196,164,124,0.55)" strokeWidth={1.5} strokeDasharray="5 6" />
          <text x={760} y={552} fill="rgba(245,242,235,0.45)" fontSize={11} letterSpacing={2} textAnchor="end" fontFamily="var(--font-manrope), sans-serif">
            FERRY TO FAR SHORE
          </text>
          <text x={60} y={520} fill="rgba(245,242,235,0.4)" fontSize={13} letterSpacing={6} fontFamily="var(--font-manrope), sans-serif">
            MARINA BAY
          </text>
          <text x={399} y={234} fill="#dcc6a6" fontSize={12} letterSpacing={4} textAnchor="middle" fontFamily="var(--font-manrope), sans-serif">
            AUREL
          </text>
          {POIS.map((p) => {
            const on = active === p.id;
            return (
              <g key={p.id} onMouseEnter={() => setActive(p.id)} onMouseLeave={() => setActive(null)}>
                <line x1={399} y1={300} x2={p.x} y2={p.y} stroke="rgba(196,164,124,0.5)" strokeWidth={1} strokeDasharray="2 4" opacity={on ? 1 : 0} />
                <circle cx={p.x} cy={p.y} r={on ? 7 : 5} fill={on ? '#c4a47c' : '#101110'} stroke="#c4a47c" strokeWidth={1.5} />
                <text x={p.x + 11} y={p.y + 4} fill={on ? '#f5f2eb' : 'rgba(245,242,235,0.75)'} fontSize={12} fontFamily="var(--font-manrope), sans-serif">
                  {p.name}
                </text>
              </g>
            );
          })}
          <g transform="translate(748 64)" stroke="#c4a47c" fill="none">
            <circle r={16} strokeWidth={1} opacity={0.6} />
            <path d="M0 -12 L5 6 L0 2 L-5 6 Z" fill="#c4a47c" stroke="none" />
            <text y={-22} fill="#c4a47c" stroke="none" fontSize={11} textAnchor="middle" fontFamily="var(--font-manrope), sans-serif">
              N
            </text>
          </g>
          <g transform="translate(40 470)">
            <line x1={0} y1={0} x2={100} y2={0} stroke="#f5f2eb" strokeWidth={1.5} />
            <line x1={0} y1={-4} x2={0} y2={4} stroke="#f5f2eb" />
            <line x1={100} y1={-4} x2={100} y2={4} stroke="#f5f2eb" />
            <text x={50} y={-8} fill="rgba(245,242,235,0.7)" fontSize={10} textAnchor="middle" fontFamily="var(--font-manrope), sans-serif">
              200 m
            </text>
          </g>
        </svg>
        <figcaption className="mt-3 text-[10px] uppercase tracking-[0.22em] text-ivory/45">
          Port Calder and its Marina District are fictional. Map not to scale; times are sample estimates from the AUREL lobby.
        </figcaption>
      </figure>
      <ul className="space-y-1" aria-label="Nearby places">
        {POIS.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onMouseEnter={() => setActive(p.id)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(p.id)}
              onBlur={() => setActive(null)}
              className={`flex w-full items-baseline justify-between gap-4 border-b border-[var(--hairline)] py-3 text-left transition-colors ${active === p.id ? 'text-champagne-soft' : 'text-ivory/85'}`}
            >
              <span>
                <span className="block font-serif text-xl leading-tight">{p.name}</span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-ivory/45">{p.kind}</span>
              </span>
              <span className="shrink-0 text-[11px] font-semibold tabular tracking-wide text-champagne">{p.time}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
