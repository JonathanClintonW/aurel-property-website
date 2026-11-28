'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  CircleHelp,
  Layers,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scan,
  Settings2,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconButton } from '@/components/ui/Button';
import { sceneBus, type ViewPreset } from '@/lib/sceneBus';
import { useAurelStore } from '@/store/useAurelStore';
import { TIME_PRESETS, formatHour } from '@/three/timeOfDay';

function Popover({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as HTMLElement).closest('[data-popover-trigger]')) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-label={label}
          className="glass-strong absolute bottom-[calc(100%+10px)] left-1/2 z-50 w-[min(360px,calc(100vw-24px))] -translate-x-1/2 p-5"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function DayNightControl() {
  const time = useAurelStore((s) => s.time);
  const cycle = useAurelStore((s) => s.cycle);
  const setTime = useAurelStore((s) => s.setTime);
  const setCycle = useAurelStore((s) => s.setCycle);
  const nearest = TIME_PRESETS.reduce((best, p) => (Math.abs(p.hour - time) < Math.abs(best.hour - time) ? p : best), TIME_PRESETS[0]);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="eyebrow text-champagne">Time of day</p>
        <p className="font-serif text-2xl tabular text-ivory">{formatHour(time)}</p>
      </div>
      <input
        type="range"
        min={0}
        max={23.99}
        step={0.05}
        value={time}
        onChange={(e) => {
          setCycle(false);
          setTime(Number(e.target.value));
        }}
        className="aurel-range mt-4"
        aria-label="Time of day"
        aria-valuetext={`${formatHour(time)}, ${nearest.label}`}
      />
      <div className="mt-1 flex justify-between text-[9px] uppercase tracking-[0.2em] text-ivory/40">
        <span>00:00</span>
        <span>12:00</span>
        <span>24:00</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1.5">
        {TIME_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={Math.abs(time - p.hour) < 0.3}
            onClick={() => {
              setCycle(false);
              setTime(p.hour);
            }}
            className={`h-9 border text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
              Math.abs(time - p.hour) < 0.3 ? 'border-champagne bg-champagne/15 text-champagne-soft' : 'border-[var(--hairline)] text-ivory/70 hover:text-ivory'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setCycle(!cycle)}
        aria-pressed={cycle}
        className="mt-4 flex h-10 w-full items-center justify-center gap-2 border border-[var(--hairline-strong)] text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory transition-colors hover:border-champagne"
      >
        {cycle ? <Pause size={13} strokeWidth={1.5} /> : <Play size={13} strokeWidth={1.5} />}
        {cycle ? 'Pause day-to-night cycle' : 'Play day-to-night cycle'}
      </button>
    </div>
  );
}

const VIEWS: Array<{ id: ViewPreset; label: string }> = [
  { id: 'front', label: 'Bay front' },
  { id: 'east', label: 'East' },
  { id: 'west', label: 'West' },
  { id: 'north', label: 'North' },
  { id: 'aerial', label: 'Aerial' },
  { id: 'street', label: 'Street' },
  { id: 'top', label: 'Top' },
];

function Divider() {
  return <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[var(--hairline)]" />;
}

export function Toolbar() {
  const nav = useAurelStore((s) => s.nav);
  const navigate = useAurelStore((s) => s.navigate);
  const setPanel = useAurelStore((s) => s.setPanel);
  const floorView = useAurelStore((s) => s.floorView);
  const setFloorView = useAurelStore((s) => s.setFloorView);
  const time = useAurelStore((s) => s.time);
  const lastLevel = useRef(12);
  const [pop, setPop] = useState<'time' | 'views' | null>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (nav.level) lastLevel.current = nav.level;
  }, [nav.level]);
  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const walk = nav.mode === 'WALKTHROUGH';
  const floorish = nav.mode === 'FLOOR' || nav.mode === 'APARTMENT';
  const night = time < 6 || time > 19.2;
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  };
  return (
    <div role="toolbar" aria-label="3D view controls" className="glass pointer-events-auto relative flex max-w-[calc(100vw-24px)] items-center gap-0.5 overflow-visible px-1.5 py-1.5">
      <div className="no-scrollbar flex items-center gap-0.5 overflow-x-auto">
        {!walk && (
          <>
            <IconButton label="Rotate left" size="sm" onClick={() => sceneBus.emit({ type: 'rotate', delta: Math.PI / 8 })}>
              <RotateCcw size={16} strokeWidth={1.5} />
            </IconButton>
            <IconButton label="Rotate right" size="sm" onClick={() => sceneBus.emit({ type: 'rotate', delta: -Math.PI / 8 })}>
              <RotateCw size={16} strokeWidth={1.5} />
            </IconButton>
            <Divider />
            <IconButton label="Zoom out" size="sm" onClick={() => sceneBus.emit({ type: 'zoom', factor: 0.8 })}>
              <ZoomOut size={16} strokeWidth={1.5} />
            </IconButton>
            <IconButton label="Zoom in" size="sm" onClick={() => sceneBus.emit({ type: 'zoom', factor: 1.25 })}>
              <ZoomIn size={16} strokeWidth={1.5} />
            </IconButton>
            <IconButton label="Reset view" size="sm" onClick={() => sceneBus.emit({ type: 'reset' })}>
              <Scan size={16} strokeWidth={1.5} />
            </IconButton>
            {nav.mode === 'BUILDING' && (
              <IconButton label="Viewing angles" size="sm" active={pop === 'views'} data-popover-trigger onClick={() => setPop(pop === 'views' ? null : 'views')}>
                <Camera size={16} strokeWidth={1.5} />
              </IconButton>
            )}
            <Divider />
          </>
        )}
        <IconButton label={`Time of day: ${formatHour(time)}`} size="sm" active={pop === 'time'} data-popover-trigger onClick={() => setPop(pop === 'time' ? null : 'time')}>
          {night ? <Moon size={16} strokeWidth={1.5} /> : <Sun size={16} strokeWidth={1.5} />}
        </IconButton>
        {!walk && (
          <>
            <IconButton
              label={nav.mode === 'EXPLODED' ? 'Reassemble building' : 'Explore structure (exploded view)'}
              size="sm"
              active={nav.mode === 'EXPLODED'}
              onClick={() => navigate(nav.mode === 'EXPLODED' ? { mode: 'BUILDING' } : { mode: 'EXPLODED' })}
            >
              <Layers size={16} strokeWidth={1.5} />
            </IconButton>
            <IconButton
              label={floorish ? (floorView.projection === 'top' ? 'Isometric view' : 'Top-down floor plan') : 'Floor plan mode'}
              size="sm"
              active={floorish && floorView.projection === 'top'}
              onClick={() => {
                if (floorish) setFloorView({ projection: floorView.projection === 'top' ? 'iso' : 'top' });
                else navigate({ mode: 'FLOOR', level: lastLevel.current });
              }}
            >
              <LayoutGrid size={16} strokeWidth={1.5} />
            </IconButton>
          </>
        )}
        <Divider />
        <IconButton label={full ? 'Exit fullscreen' : 'Enter fullscreen'} size="sm" onClick={toggleFull}>
          {full ? <Minimize2 size={16} strokeWidth={1.5} /> : <Maximize2 size={16} strokeWidth={1.5} />}
        </IconButton>
        <IconButton label="Graphics settings" size="sm" onClick={() => setPanel('settings')}>
          <Settings2 size={16} strokeWidth={1.5} />
        </IconButton>
        <IconButton label="Help and controls" size="sm" onClick={() => setPanel('help')}>
          <CircleHelp size={16} strokeWidth={1.5} />
        </IconButton>
      </div>
      <Popover open={pop === 'time'} onClose={() => setPop(null)} label="Time of day">
        <DayNightControl />
      </Popover>
      <Popover open={pop === 'views'} onClose={() => setPop(null)} label="Viewing angles">
        <p className="eyebrow mb-3 text-champagne">Viewing angle</p>
        <div className="grid grid-cols-2 gap-1.5">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                sceneBus.emit({ type: 'view', preset: v.id });
                setPop(null);
              }}
              className="h-10 border border-[var(--hairline)] text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory/75 transition-colors hover:border-champagne hover:text-champagne-soft"
            >
              {v.label}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}
