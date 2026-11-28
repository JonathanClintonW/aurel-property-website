'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Blinds, Crosshair, Lightbulb, LightbulbOff, LogOut, MousePointer2, Palette, Pause, Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getFloorLayout } from '@/lib/architecture/layouts';
import { THEMES, THEME_ORDER } from '@/lib/interior/themes';
import { getUnitPlanGeometry } from '@/lib/plan/planGeometry';
import { sceneBus } from '@/lib/sceneBus';
import { useAurelStore, useUnit } from '@/store/useAurelStore';
import { player, touchInput } from '@/three/components/InteriorWalkthrough';
import { rig } from '@/three/rig';
import { tourRequest } from './tour';
import { useIsMobile } from './useMedia';

const TOUR_ORDER = ['living', 'dining', 'kitchen', 'family', 'balcony', 'library', 'master', 'dressing', 'ensuite', 'bedroom', 'study', 'media'];

function MiniMap({ template, unitId }: { template: 'A' | 'B' | 'C'; unitId: string }) {
  const geo = useMemo(() => getUnitPlanGeometry(template, unitId, { pad: 0.6 }), [template, unitId]);
  const marker = useRef<SVGGElement>(null);
  const [room, setRoom] = useState<string | null>(null);
  useEffect(() => {
    let raf = 0;
    let seen = -1;
    const tick = () => {
      if (player.version !== seen && marker.current) {
        seen = player.version;
        marker.current.setAttribute('transform', `translate(${player.x} ${player.z}) rotate(${(-player.yaw * 180) / Math.PI})`);
        marker.current.style.opacity = player.active ? '1' : '0';
        setRoom((r) => (r === player.room ? r : player.room));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const vb = geo.viewBox;
  return (
    <figure className="glass pointer-events-auto w-full p-3">
      <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className="h-auto w-full" role="img" aria-label="Mini-map of the residence. Select a room to walk there.">
        {[...geo.rooms, ...geo.balconies].map((r) => (
          <rect
            key={r.id}
            x={r.rect.x0}
            y={r.rect.z0}
            width={r.rect.x1 - r.rect.x0}
            height={r.rect.z1 - r.rect.z0}
            fill={room === r.id ? 'rgba(196,164,124,0.32)' : r.type === 'balcony' ? 'rgba(140,145,141,0.12)' : 'rgba(245,242,235,0.06)'}
            className="cursor-pointer transition-[fill] hover:fill-[rgba(196,164,124,0.22)]"
            onClick={() => sceneBus.emit({ type: 'focusRoom', roomId: r.id })}
          >
            <title>{r.label || 'Room'}</title>
          </rect>
        ))}
        {geo.walls.map((w, i) => (
          <rect key={i} x={Math.min(w.x0, w.x1)} y={Math.min(w.y0, w.y1)} width={Math.abs(w.x1 - w.x0)} height={Math.abs(w.y1 - w.y0)} fill="#f5f2eb" opacity={0.82} pointerEvents="none" />
        ))}
        {geo.glazing.map((g, i) => (
          <line key={i} x1={g.x0} y1={g.y0} x2={g.x1} y2={g.y1} stroke="#9fc3c9" strokeWidth={0.12} pointerEvents="none" />
        ))}
        <g ref={marker} pointerEvents="none" style={{ opacity: 0 }}>
          <path d="M0 0 L-1.6 -3.4 A3.8 3.8 0 0 1 1.6 -3.4 Z" fill="rgba(196,164,124,0.35)" />
          <circle r={0.42} fill="#c4a47c" stroke="#101110" strokeWidth={0.12} />
        </g>
      </svg>
      <figcaption className="mt-2 flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory/55">
        <span>{[...geo.rooms, ...geo.balconies].find((r) => r.id === room)?.label || 'Residence'}</span>
        <span>N &uarr;</span>
      </figcaption>
    </figure>
  );
}

function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<number | null>(null);
  const update = (clientX: number, clientY: number) => {
    const r = base.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = (clientX - cx) / (r.width / 2);
    let dy = (clientY - cy) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    touchInput.x = Math.abs(dx) < 0.12 ? 0 : dx;
    touchInput.y = Math.abs(dy) < 0.12 ? 0 : dy;
    setKnob({ x: dx, y: dy });
  };
  const end = () => {
    active.current = null;
    touchInput.x = 0;
    touchInput.y = 0;
    setKnob({ x: 0, y: 0 });
  };
  return (
    <div
      ref={base}
      className="pointer-events-auto relative h-32 w-32 touch-none rounded-full border border-[var(--hairline-strong)] bg-obsidian/35 backdrop-blur-sm"
      onPointerDown={(e) => {
        active.current = e.pointerId;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        update(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => active.current === e.pointerId && update(e.clientX, e.clientY)}
      onPointerUp={end}
      onPointerCancel={end}
      role="application"
      aria-label="Movement joystick"
    >
      <span className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-champagne bg-champagne/20" style={{ transform: `translate(calc(-50% + ${knob.x * 38}px), calc(-50% + ${knob.y * 38}px))` }} />
    </div>
  );
}

export function WalkthroughHUD() {
  const nav = useAurelStore((s) => s.nav);
  const unit = useUnit(nav.unit);
  const back = useAurelStore((s) => s.back);
  const fov = useAurelStore((s) => s.fov);
  const setFov = useAurelStore((s) => s.setFov);
  const theme = useAurelStore((s) => s.interior.theme);
  const setTheme = useAurelStore((s) => s.setTheme);
  const lights = useAurelStore((s) => s.interior.lights);
  const setAllLights = useAurelStore((s) => s.setAllLights);
  const curtains = useAurelStore((s) => s.interior.curtains);
  const setAllCurtains = useAurelStore((s) => s.setAllCurtains);
  const cycle = useAurelStore((s) => s.cycleMaterial);
  const interior = useAurelStore((s) => s.interior);
  const showToast = useAurelStore((s) => s.showToast);
  const locked = useAurelStore((s) => s.pointerLocked);
  const transitioning = useAurelStore((s) => s.transitioning);
  const mobile = useIsMobile();
  const [hint, setHint] = useState(true);
  const [touring, setTouring] = useState(false);
  const [designOpen, setDesignOpen] = useState(false);
  const tourTimer = useRef<number | null>(null);
  const rooms = useMemo(() => {
    if (!unit) return [];
    const lu = getFloorLayout(unit.layout.template).units.find((u) => u.id === unit.layout.unit);
    return lu ? [...lu.rooms, ...lu.balconies] : [];
  }, [unit]);
  const roomIds = rooms.map((r) => r.id);
  const lightsOn = roomIds.some((id) => lights[id] ?? true);
  const curtainsOpen = roomIds.some((id) => curtains[id] ?? true);
  const t = THEMES[theme];

  useEffect(() => {
    const h = window.setTimeout(() => setHint(false), 7000);
    return () => window.clearTimeout(h);
  }, []);

  const stopTour = () => {
    if (tourTimer.current) window.clearTimeout(tourTimer.current);
    tourTimer.current = null;
    setTouring(false);
  };

  const startTour = () => {
    const ordered = TOUR_ORDER.flatMap((type) => rooms.filter((r) => r.type === type));
    if (!ordered.length) return;
    setTouring(true);
    let i = 0;
    const next = () => {
      if (i >= ordered.length) {
        stopTour();
        showToast('Tour complete. Keep exploring freely.');
        return;
      }
      const r = ordered[i++];
      sceneBus.emit({ type: 'focusRoom', roomId: r.id });
      showToast(r.label || 'Next room');
      tourTimer.current = window.setTimeout(next, 6500);
    };
    next();
  };

  useEffect(() => {
    if (!tourRequest.pending || transitioning) return;
    const wait = window.setInterval(() => {
      if (rig.fpActive) {
        window.clearInterval(wait);
        tourRequest.pending = false;
        startTour();
      }
    }, 200);
    return () => window.clearInterval(wait);
  });

  useEffect(() => {
    if (!touring) return;
    const stop = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) stopTour();
    };
    window.addEventListener('keydown', stop);
    return () => window.removeEventListener('keydown', stop);
  }, [touring]);

  useEffect(() => () => stopTour(), []);

  if (!unit) return null;
  const say = (slot: 'fabric' | 'joinery' | 'stone') => {
    cycle(slot);
    const list = slot === 'fabric' ? t.fabric : slot === 'joinery' ? t.joinery : t.stone;
    const idx = (interior[slot] + 1) % list.length;
    showToast(`${slot === 'fabric' ? 'Upholstery' : slot === 'joinery' ? 'Joinery' : 'Stone'}: ${list[idx].name}`);
  };
  const ctl = 'inline-flex min-h-10 items-center justify-center gap-2 border border-[var(--hairline)] px-2.5 py-1.5 text-center text-[10px] font-semibold uppercase leading-tight tracking-[0.14em] text-ivory/80 transition-colors hover:border-champagne hover:text-ivory';

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      <div className="absolute left-5 top-[88px] flex flex-col gap-3 sm:left-10 lg:top-[104px]">
        <div className="glass pointer-events-auto px-5 py-4">
          <p className="eyebrow text-champagne">Virtual tour &middot; {t.name}</p>
          <p className="display mt-1 text-[30px] text-ivory">Residence {unit.code}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={ctl} onClick={() => (touring ? stopTour() : startTour())}>
              {touring ? <Pause size={13} strokeWidth={1.5} /> : <Play size={13} strokeWidth={1.5} />}
              {touring ? 'Stop tour' : 'Guided tour'}
            </button>
            <button type="button" className={ctl} onClick={back}>
              <LogOut size={13} strokeWidth={1.5} /> Exit
            </button>
            {mobile && (
              <button type="button" className={ctl} aria-expanded={designOpen} onClick={() => setDesignOpen((v) => !v)}>
                <Palette size={13} strokeWidth={1.5} /> Design
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="absolute bottom-[calc(80px+env(safe-area-inset-bottom))] left-3 flex items-end gap-3 sm:left-10">
        {mobile ? (
          <Joystick />
        ) : (
          <div className="w-[260px]">
            <MiniMap template={unit.layout.template} unitId={unit.layout.unit} />
          </div>
        )}
      </div>
      {mobile && (
        <div className="absolute bottom-[calc(80px+env(safe-area-inset-bottom))] right-3 w-[150px]">
          <MiniMap template={unit.layout.template} unitId={unit.layout.unit} />
        </div>
      )}
      <div
        className={`absolute ${mobile ? 'left-3 right-3 top-[236px]' : 'bottom-[96px] right-10'} flex flex-col items-end gap-2`}
        style={{ display: !mobile || designOpen ? undefined : 'none' }}
      >
        <div className="glass pointer-events-auto w-[min(300px,calc(100vw-24px))] p-4">
          <p className="eyebrow mb-2 text-ivory/55">Interior design theme</p>
          <div className="grid grid-cols-1 gap-1">
            {THEME_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={theme === id}
                onClick={() => {
                  setTheme(id);
                  showToast(`${THEMES[id].name}: ${THEMES[id].description}`);
                }}
                className={`flex min-h-9 items-center justify-between gap-3 border px-3 py-1.5 text-left text-[10px] font-semibold uppercase leading-tight tracking-[0.14em] transition-colors ${theme === id ? 'border-champagne bg-champagne/15 text-champagne-soft' : 'border-[var(--hairline)] text-ivory/70 hover:text-ivory'}`}
              >
                <span className="min-w-0">{THEMES[id].name}</span>
                <span aria-hidden className="flex shrink-0 gap-1">
                  {[THEMES[id].joinery[0].color, THEMES[id].stone[0].color, THEMES[id].fabric[0].color].map((c) => (
                    <span key={c} className="h-2.5 w-2.5 border border-ivory/20" style={{ background: c }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <p className="eyebrow mb-2 mt-4 text-ivory/55">Materials</p>
          <div className="grid grid-cols-3 gap-1">
            <button type="button" className={ctl} onClick={() => say('fabric')} title={t.fabric[interior.fabric % t.fabric.length].name}>
              <Palette size={13} strokeWidth={1.5} /> Fabric
            </button>
            <button type="button" className={ctl} onClick={() => say('joinery')} title={t.joinery[interior.joinery % t.joinery.length].name}>
              <Palette size={13} strokeWidth={1.5} /> Wood
            </button>
            <button type="button" className={ctl} onClick={() => say('stone')} title={t.stone[interior.stone % t.stone.length].name}>
              <Palette size={13} strokeWidth={1.5} /> Stone
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1">
            <button type="button" className={ctl} aria-pressed={lightsOn} onClick={() => setAllLights(roomIds, !lightsOn)}>
              {lightsOn ? <LightbulbOff size={13} strokeWidth={1.5} /> : <Lightbulb size={13} strokeWidth={1.5} />}
              {lightsOn ? 'Lights off' : 'Lights on'}
            </button>
            <button type="button" className={ctl} aria-pressed={!curtainsOpen} onClick={() => setAllCurtains(roomIds, !curtainsOpen)}>
              <Blinds size={13} strokeWidth={1.5} />
              {curtainsOpen ? 'Close curtains' : 'Open curtains'}
            </button>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <label htmlFor="fov" className="eyebrow text-ivory/55">
              Field of view
            </label>
            <span className="text-[11px] tabular text-champagne-soft">{Math.round(fov)}&deg;</span>
          </div>
          <input id="fov" type="range" min={50} max={95} step={1} value={fov} onChange={(e) => setFov(Number(e.target.value))} className="aurel-range mt-1" />
          {!mobile && (
            <button
              type="button"
              className={`${ctl} mt-3 w-full`}
              aria-pressed={locked}
              onClick={() => {
                const c = document.querySelector('canvas');
                if (locked) document.exitPointerLock();
                else void c?.requestPointerLock?.();
              }}
            >
              <MousePointer2 size={13} strokeWidth={1.5} /> {locked ? 'Release mouse (Esc)' : 'Mouse look'}
            </button>
          )}
        </div>
      </div>
      {locked && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-ivory/80" aria-hidden>
          <Crosshair size={22} strokeWidth={1.2} />
        </div>
      )}
      <AnimatePresence>
        {hint && (
          <motion.div
            className="glass absolute left-1/2 top-[45%] -translate-x-1/2 px-6 py-4 text-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 2.4, duration: 0.6 }}
          >
            <p className="eyebrow text-champagne">How to explore</p>
            <p className="mt-2 text-[13px] text-ivory/85">
              {mobile ? 'Use the joystick to walk · Drag on the right to look' : 'W A S D or arrow keys to walk · Drag to look · Shift to stride'}
            </p>
            <p className="mt-1 text-[12px] text-ivory/60">Select room markers or the mini-map to glide between rooms. Click doors, curtains, lamps and furniture to change them.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
