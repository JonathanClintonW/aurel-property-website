'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useSafeReducedMotion } from '@/components/system/MotionProvider';
import { useEffect, useMemo, useState } from 'react';
import { FLOOR_H, LOBBY_H, RESIDENTIAL_FLOORS, ROOF_ELEVATION } from '@/lib/architecture/constants';
import { useAurelStore } from '@/store/useAurelStore';
import { useLoading } from '@/three/assets';
import { requestSkipIntro } from '@/three/director';

const S = 3.2;
const W = 32 * S;
const H = (ROOF_ELEVATION + 5.2) * S;

function TowerWireframe({ progress }: { progress: number }) {
  const lines = useMemo(() => {
    const out: Array<{ d: string; k: number }> = [];
    const x0 = -W / 2;
    const x1 = W / 2;
    const y = (m: number) => H - m * S;
    out.push({ d: `M${x0} ${y(0)} L${x1} ${y(0)}`, k: 0 });
    out.push({ d: `M${x0} ${y(0)} L${x0} ${y(ROOF_ELEVATION + 5.2)}`, k: 0.02 });
    out.push({ d: `M${x1} ${y(0)} L${x1} ${y(ROOF_ELEVATION + 5.2)}`, k: 0.02 });
    out.push({ d: `M${x0 + 1.6 * S} ${y(0)} L${x0 + 1.6 * S} ${y(ROOF_ELEVATION)}`, k: 0.05 });
    out.push({ d: `M${x1 - 1.6 * S} ${y(0)} L${x1 - 1.6 * S} ${y(ROOF_ELEVATION)}`, k: 0.05 });
    out.push({ d: `M${x0} ${y(LOBBY_H)} L${x1} ${y(LOBBY_H)}`, k: 0.08 });
    for (let i = 1; i <= RESIDENTIAL_FLOORS; i++) {
      const m = LOBBY_H + i * FLOOR_H;
      out.push({ d: `M${x0} ${y(m)} L${x1} ${y(m)}`, k: 0.1 + (i / RESIDENTIAL_FLOORS) * 0.5 });
    }
    for (let i = 1; i < 18; i++) {
      const x = x0 + 1.6 * S + i * 1.6 * S;
      out.push({ d: `M${x} ${y(LOBBY_H)} L${x} ${y(ROOF_ELEVATION + (i % 2 ? 5.2 : 4.6))}`, k: 0.6 + (i / 18) * 0.25 });
    }
    out.push({ d: `M${x0 - 3} ${y(ROOF_ELEVATION + 5.2)} L${x1 + 3} ${y(ROOF_ELEVATION + 5.2)}`, k: 0.88 });
    out.push({ d: `M${x0 + 3 * S} ${y(ROOF_ELEVATION + 0.6)} L${x1 - 3 * S} ${y(ROOF_ELEVATION + 0.6)}`, k: 0.92 });
    return out;
  }, []);
  return (
    <svg viewBox={`${-W / 2 - 10} -6 ${W + 20} ${H + 12}`} className="h-[38vh] max-h-[340px] w-auto" aria-hidden>
      {lines.map((l, i) => {
        const local = Math.min(1, Math.max(0, (progress - l.k) / 0.12));
        return (
          <path
            key={i}
            d={l.d}
            pathLength={1}
            stroke="currentColor"
            strokeWidth={l.k < 0.06 ? 1.1 : 0.6}
            fill="none"
            strokeDasharray="1 1"
            strokeDashoffset={1 - local}
            className={l.k >= 0.6 ? 'text-champagne/70' : 'text-ivory/55'}
            style={{ transition: 'stroke-dashoffset 0.6s cubic-bezier(0.22,1,0.36,1)' }}
          />
        );
      })}
    </svg>
  );
}

export function LoadingScreen() {
  const progress = useLoading((s) => s.progress);
  const label = useLoading((s) => s.label);
  const done = useLoading((s) => s.done);
  const error = useLoading((s) => s.error);
  const introSeen = useAurelStore((s) => s.introSeen);
  const phase = useAurelStore((s) => s.introPhase);
  const reduce = useSafeReducedMotion();
  const [skipRequested, setSkipRequested] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setGone(true), reduce ? 50 : 650);
    return () => window.clearTimeout(t);
  }, [done, reduce]);
  const pct = Math.round(progress * 100);
  const letters = 'AUREL'.split('');
  return (
    <>
      <AnimatePresence>
        {!gone && (
          <motion.div
            key="loader"
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-obsidian"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: reduce ? 0.2 : 1.2, ease: [0.22, 1, 0.36, 1] } }}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Loading the AUREL showroom"
          >
            <div className="architect-grid pointer-events-none absolute inset-0 opacity-60" />
            <div className="relative flex flex-col items-center">
              <h1 className="flex gap-[0.35em] font-serif text-[clamp(44px,7vw,84px)] font-light leading-none tracking-[0.08em] text-ivory" aria-label="AUREL">
                {letters.map((l, i) => (
                  <motion.span
                    key={i}
                    aria-hidden
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 26, filter: 'blur(8px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{ duration: 1.2, delay: 0.15 + i * 0.09, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {l}
                  </motion.span>
                ))}
              </h1>
              <motion.p
                className="eyebrow mt-5 text-champagne"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 1 }}
              >
                Residences Beyond Ordinary
              </motion.p>
              <div className="mt-10">
                <TowerWireframe progress={progress} />
              </div>
              <div className="mt-10 flex w-[min(320px,78vw)] flex-col items-center gap-3">
                <div className="relative h-px w-full bg-[var(--hairline)]">
                  <motion.div className="absolute inset-y-0 left-0 bg-champagne" animate={{ width: `${pct}%` }} transition={{ duration: 0.4, ease: 'easeOut' }} />
                </div>
                <div className="flex w-full items-baseline justify-between">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={label}
                      className="text-[10px] font-semibold uppercase tracking-[0.24em] text-ivory/55"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.3 }}
                    >
                      {error ?? label}
                    </motion.span>
                  </AnimatePresence>
                  <span className="font-serif text-xl tabular text-ivory">{pct}%</span>
                </div>
              </div>
              {introSeen && (
                <button
                  type="button"
                  onClick={() => {
                    setSkipRequested(true);
                    requestSkipIntro();
                  }}
                  className="mt-8 text-[10px] font-semibold uppercase tracking-[0.26em] text-ivory/60 underline-offset-4 transition-colors hover:text-champagne-soft hover:underline"
                >
                  {skipRequested ? 'Introduction will be skipped' : 'Skip introduction'}
                </button>
              )}
            </div>
            <p className="absolute bottom-6 px-6 text-center text-[10px] uppercase tracking-[0.24em] text-ivory/35">
              Fictional development &middot; Sample data for demonstration
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {gone && phase === 'intro' && (
          <motion.button
            key="skip"
            type="button"
            onClick={() => requestSkipIntro()}
            className="fixed bottom-8 left-1/2 z-[60] -translate-x-1/2 border border-[var(--hairline-strong)] bg-obsidian/40 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-ivory/80 backdrop-blur transition-colors hover:border-champagne hover:text-champagne-soft"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.6 }}
          >
            Skip introduction
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
