'use client';

import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ALL_LEVELS, FLOOR_H, HALF_D, HALF_W, LEVEL_LOBBY, LEVEL_ROOF, levelElevation, levelLabel, templateForLevel } from '@/lib/architecture/constants';
import { getFloorLayout } from '@/lib/architecture/layouts';
import { useAurelStore } from '@/store/useAurelStore';
import { levelAnim, requestRender, world } from '../anim';
import { filterState } from '../filterState';

function categoryOf(level: number): string {
  if (level === LEVEL_LOBBY) return 'Garden Lobby & Pavilions';
  if (level === LEVEL_ROOF) return 'Sky Deck & Infinity Pool';
  const t = templateForLevel(level);
  return t === 'A' ? 'Residences' : t === 'B' ? 'Sky Residences' : 'Penthouses';
}

function ExplodedLabel({ level }: { level: number }) {
  const group = useRef<THREE.Group>(null);
  const el = useRef<HTMLDivElement>(null);
  const navigate = useAurelStore((s) => s.navigate);
  const hovered = useAurelStore((s) => s.hoveredLevel === level);
  const setHovered = useAurelStore((s) => s.setHoveredLevel);
  const units = useAurelStore((s) => s.inventory?.units);
  const available = useMemo(() => units?.filter((u) => u.level === level && u.availability === 'available').length ?? 0, [units, level]);
  useFrame(() => {
    if (!group.current) return;
    const h = level === LEVEL_LOBBY ? 3 : level === LEVEL_ROOF ? 1.5 : FLOOR_H / 2;
    group.current.position.set(HALF_W + 7, levelElevation(level) + levelAnim[level].lift + h, 2);
    if (el.current) {
      const o = world.explodeLabels;
      el.current.style.opacity = String(o);
      el.current.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
      el.current.style.transform = `translateX(${(1 - o) * 24}px)`;
    }
  });
  return (
    <group ref={group}>
      <Html zIndexRange={[18, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={el} style={{ opacity: 0 }} className="-translate-y-1/2 transition-colors">
          <button
            type="button"
            onClick={() => navigate(level === LEVEL_LOBBY ? { mode: 'AMENITIES', amenity: 'lobby' } : level === LEVEL_ROOF ? { mode: 'AMENITIES', amenity: 'pool' } : { mode: 'FLOOR', level })}
            onPointerEnter={() => setHovered(level)}
            onPointerLeave={() => setHovered(null)}
            className={`flex items-center gap-3 whitespace-nowrap py-0.5 pl-0 pr-2 text-left ${hovered ? 'text-champagne-soft' : 'text-ivory/80'}`}
            aria-label={`${level === LEVEL_LOBBY ? 'Garden Lobby' : level === LEVEL_ROOF ? 'Sky Deck' : `Level ${level}`}: ${categoryOf(level)}`}
          >
            <span className={`h-px transition-all duration-300 ${hovered ? 'w-14 bg-champagne' : 'w-8 bg-ivory/40'}`} />
            <span className="w-7 font-serif text-[17px] leading-none tabular">{levelLabel(level)}</span>
            <span className="hidden text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/55 md:inline">
              {categoryOf(level)}
              {level !== LEVEL_LOBBY && level !== LEVEL_ROOF && <span className="ml-2 text-available">{available} avail.</span>}
            </span>
          </button>
        </div>
      </Html>
    </group>
  );
}

const CALLOUTS: Array<{ level: number; p: [number, number, number]; title: string; text: string }> = [
  { level: 21, p: [-HALF_W + 3, 1.0, 7], title: 'Infinity pool', text: '24 m heated edge on the Sky Deck' },
  { level: 19, p: [-HALF_W, 1.6, HALF_D + 1.6], title: 'Penthouse terraces', text: '3.2 m deep, planted, wraparound' },
  { level: 14, p: [-7, 1.2, HALF_D + 1.3], title: 'Sky terrace', text: '16 m of glass balustrade' },
  { level: 9, p: [-HALF_W - 0.3, 1.7, HALF_D - 4], title: 'Bronze fins', text: '1.6 m module, deep fin every third bay' },
  { level: 5, p: [-HALF_W - 0.1, 1.7, -HALF_D + 0.7], title: 'Travertine piers', text: 'Corner piers clad in Roman travertine' },
  { level: 6, p: [-HALF_W + 2, -0.2, HALF_D + 0.2], title: 'Post-tensioned slabs', text: '320 mm concrete, 3.4 m floor-to-floor' },
  { level: 0, p: [-27, 5.1, 0], title: 'Green-roof pavilions', text: 'Lounge, co-working, fitness and spa' },
];

function Callout({ c }: { c: (typeof CALLOUTS)[number] }) {
  const group = useRef<THREE.Group>(null);
  const el = useRef<HTMLDivElement>(null);
  const left = c.p[0] < 0;
  useFrame(() => {
    if (!group.current) return;
    group.current.position.set(c.p[0], levelElevation(c.level) + levelAnim[c.level].lift + c.p[1], c.p[2]);
    if (el.current) el.current.style.opacity = String(Math.max(0, world.explodeLabels * 1.4 - 0.4));
  });
  return (
    <group ref={group}>
      <Html zIndexRange={[16, 0]} className="html-label">
        <div ref={el} style={{ opacity: 0 }} className={`hidden items-center gap-2 md:flex ${left ? '-translate-x-full flex-row-reverse' : ''} -translate-y-1/2`}>
          <span className="h-2 w-2 rounded-full border border-champagne bg-obsidian" />
          <span className="h-px w-10 bg-champagne/70" />
          <span className={`max-w-[190px] ${left ? 'text-right' : ''}`}>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne-soft">{c.title}</span>
            <span className="block text-[11px] leading-snug text-ivory/75">{c.text}</span>
          </span>
        </div>
      </Html>
    </group>
  );
}

export function ExplodedAnnotations() {
  const active = useAurelStore((s) => s.nav.mode === 'EXPLODED');
  const [mounted, setMounted] = useState(active);
  useEffect(() => {
    if (active) setMounted(true);
  }, [active]);
  useFrame(() => {
    if (!active && mounted && world.explodeLabels < 0.01) setMounted(false);
  });
  if (!mounted && !active) return null;
  return (
    <group name="ExplodedAnnotations">
      {ALL_LEVELS.map((l) => (
        <ExplodedLabel key={l} level={l} />
      ))}
      {CALLOUTS.map((c) => (
        <Callout key={c.title} c={c} />
      ))}
    </group>
  );
}

export function AmenityHotspots() {
  const mode = useAurelStore((s) => s.nav.mode);
  const current = useAurelStore((s) => s.nav.amenity);
  const amenities = useAurelStore((s) => s.inventory?.amenities);
  const navigate = useAurelStore((s) => s.navigate);
  if (mode !== 'AMENITIES' || !amenities) return null;
  return (
    <group name="AmenityHotspots">
      {amenities.map((a, i) => (
        <Html key={a.id} position={a.hotspot} center zIndexRange={[22, 0]} style={{ pointerEvents: 'auto' }}>
          <button
            type="button"
            onClick={() => navigate({ mode: 'AMENITIES', amenity: a.id })}
            className={`group flex items-center gap-2.5 whitespace-nowrap ${current && current !== a.id ? 'opacity-45 hover:opacity-100' : ''}`}
            aria-label={`${a.name}, ${a.location}`}
            aria-pressed={current === a.id}
          >
            <span className="relative flex h-6 w-6 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-champagne/30" style={{ animationDuration: '2.4s', animationDelay: `${i * 0.2}s` }} />
              <span className={`relative h-3 w-3 rounded-full border border-obsidian ${current === a.id ? 'bg-ivory' : 'bg-champagne'}`} />
            </span>
            <span className={`glass px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors ${current === a.id ? 'border-champagne text-champagne-soft' : 'text-ivory/85 group-hover:text-ivory'}`}>
              {a.name}
            </span>
          </button>
        </Html>
      ))}
    </group>
  );
}

const VOLUME_MAT = new THREE.MeshBasicMaterial({ color: '#d8b88a', transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
const VOLUME_GEO = new THREE.BoxGeometry(1, 1, 1);

export function UnitVolumes() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const inventory = useAurelStore((s) => s.inventory);
  const filters = useAurelStore((s) => s.filters);
  const mode = useAurelStore((s) => s.nav.mode);
  const max = 400;
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh || !inventory) return;
    const m = new THREE.Matrix4();
    let i = 0;
    if (filterState.active) {
      for (const u of inventory.units) {
        if (!filterState.units.has(u.unitId)) continue;
        const lu = getFloorLayout(u.layout.template).units.find((x) => x.id === u.layout.unit);
        if (!lu) continue;
        const y = levelElevation(u.level);
        for (const r of lu.rooms) {
          if (i >= max) break;
          const w = r.rect.x1 - r.rect.x0 - 0.3;
          const d = r.rect.z1 - r.rect.z0 - 0.3;
          m.makeScale(w, 2.6, d).setPosition((r.rect.x0 + r.rect.x1) / 2, y + 1.4, (r.rect.z0 + r.rect.z1) / 2);
          mesh.setMatrixAt(i++, m);
        }
      }
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    requestRender();
  }, [inventory, filters]);
  return <instancedMesh ref={ref} args={[VOLUME_GEO, VOLUME_MAT, max]} visible={mode === 'BUILDING'} renderOrder={4} frustumCulled={false} />;
}

export const PLATE = { HALF_W, HALF_D };
