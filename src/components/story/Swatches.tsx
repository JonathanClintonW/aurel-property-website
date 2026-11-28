import type { CSSProperties } from 'react';
import type { InteriorTheme } from '@/lib/interior/themes';

export const MATERIALS: Array<{ id: string; name: string; origin: string; note: string; style: CSSProperties }> = [
  {
    id: 'travertine',
    name: 'Roman Travertine',
    origin: 'Corner piers & lobby',
    note: 'Honed, vein-cut, filled',
    style: {
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(150,124,90,0.09) 0 2px, transparent 2px 9px), repeating-linear-gradient(0deg, rgba(255,250,240,0.18) 0 1px, transparent 1px 23px), radial-gradient(ellipse 14px 4px at 30% 40%, rgba(140,118,90,0.35), transparent), radial-gradient(ellipse 18px 5px at 70% 72%, rgba(140,118,90,0.3), transparent), linear-gradient(176deg, #efe6d4 0%, #e1d3ba 38%, #ecdfc9 58%, #d8c6a8 100%)',
    },
  },
  {
    id: 'bronze',
    name: 'Champagne Bronze',
    origin: 'Facade fins & crown',
    note: 'Brushed, PVD-coated',
    style: {
      backgroundImage:
        'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 1px, transparent 1px 3px), linear-gradient(118deg, #6e5638 0%, #c4a47c 32%, #8a6d48 52%, #dcc39a 72%, #7a6040 100%)',
    },
  },
  {
    id: 'walnut',
    name: 'Smoked Walnut',
    origin: 'Floors & joinery',
    note: 'Wide plank, oiled',
    style: {
      backgroundImage:
        'linear-gradient(180deg, rgba(0,0,0,0.18), transparent 40%, rgba(0,0,0,0.22)), repeating-linear-gradient(91deg, #4a3326 0 7px, #5c412f 7px 10px, #3e2a1f 10px 17px, #523a2b 17px 22px), linear-gradient(0deg, #4a3326, #4a3326)',
    },
  },
  {
    id: 'marquina',
    name: 'Nero Marquina',
    origin: 'Kitchens & ensuites',
    note: 'Book-matched slabs',
    style: {
      backgroundImage:
        'linear-gradient(116deg, transparent 38%, rgba(232,226,216,0.62) 39%, transparent 40.6%), linear-gradient(64deg, transparent 60%, rgba(232,226,216,0.32) 60.6%, transparent 61.6%), linear-gradient(150deg, transparent 72%, rgba(232,226,216,0.28) 72.4%, transparent 73.4%), radial-gradient(circle at 30% 30%, #2a2a2c, #161617 70%)',
    },
  },
];

export function MaterialSwatch({ m, className = '' }: { m: (typeof MATERIALS)[number]; className?: string }) {
  return (
    <figure className={`group relative min-w-0 ${className}`}>
      <div data-mask="x" className="aspect-[3/4] w-full overflow-hidden" style={m.style} role="img" aria-label={`${m.name} material sample`} />
      <figcaption className="mt-4">
        <span className="block font-serif text-2xl leading-tight">{m.name}</span>
        <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.22em] opacity-60">{m.origin}</span>
        <span className="block text-[12px] opacity-50">{m.note}</span>
      </figcaption>
    </figure>
  );
}

function chip(color: string, label: string, extra?: CSSProperties) {
  return { color, label, extra };
}

export function ThemeSwatches({ theme }: { theme: InteriorTheme }) {
  const stone = theme.stone[0];
  const items = [
    chip(theme.floor.color, 'Floor', {
      backgroundImage: `repeating-linear-gradient(${theme.floor.pattern === 'herringbone' ? '45deg' : '90deg'}, rgba(0,0,0,0.14) 0 1px, transparent 1px 10px), linear-gradient(${theme.floor.color}, ${theme.floor.color})`,
    }),
    chip(theme.joinery[0].color, theme.joinery[0].name),
    chip(stone.color, stone.name, {
      backgroundImage: `linear-gradient(120deg, transparent 44%, ${stone.vein} 45%, transparent 47%), linear-gradient(60deg, transparent 70%, ${stone.vein}88 70.5%, transparent 72%), linear-gradient(${stone.color}, ${stone.color})`,
    }),
    chip(theme.fabric[0].color, theme.fabric[0].name),
    chip(theme.fabric[1].color, theme.fabric[1].name),
    chip(theme.metal.color, theme.id === 'japandi' ? 'Black steel' : theme.id === 'modern-luxury' ? 'Brushed brass' : 'Polished nickel', {
      backgroundImage: `linear-gradient(135deg, ${theme.metal.color}, #ffffff55 48%, ${theme.metal.color} 52%, #00000033)`,
    }),
  ];
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6" aria-label={`${theme.name} material palette`}>
      {items.map((i) => (
        <li key={i.label} className="min-w-0">
          <span className="block aspect-square w-full border border-[var(--hairline)]" style={{ backgroundColor: i.color, ...i.extra }} />
          <span className="mt-2 block break-words text-[9px] font-semibold uppercase leading-snug tracking-[0.12em] text-ivory/55">{i.label}</span>
        </li>
      ))}
    </ul>
  );
}
