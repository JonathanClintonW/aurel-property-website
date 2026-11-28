'use client';

import { motion } from 'framer-motion';
import { useSafeReducedMotion } from '@/components/system/MotionProvider';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useIsMobile } from './useMedia';

export function SidePanel({ eyebrow, title, children, footer, peek }: { eyebrow: string; title: string; children: ReactNode; footer?: ReactNode; peek?: ReactNode }) {
  const mobile = useIsMobile();
  const reduce = useSafeReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const id = useId();
  if (mobile) {
    return (
      <motion.section
        aria-labelledby={id}
        className="glass-strong pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[62dvh] flex-col border-x-0 border-b-0 pb-[calc(64px+env(safe-area-inset-bottom))]"
        initial={reduce ? { opacity: 0 } : { y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reduce ? { opacity: 0 } : { y: 60, opacity: 0, transition: { duration: 0.3 } }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-controls={`${id}-body`}
          className="flex w-full items-center justify-between gap-4 px-5 pb-3 pt-3 text-left"
        >
          <span>
            <span className="eyebrow block text-champagne">{eyebrow}</span>
            <span id={id} className="display mt-1 block text-[28px] text-ivory">
              {title}
            </span>
          </span>
          <span className="flex items-center gap-3">
            {collapsed && peek}
            {collapsed ? <ChevronUp size={18} strokeWidth={1.5} /> : <ChevronDown size={18} strokeWidth={1.5} />}
          </span>
        </button>
        {!collapsed && (
          <div id={`${id}-body`} className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-4">
            {children}
            {footer && <div className="mt-5">{footer}</div>}
          </div>
        )}
      </motion.section>
    );
  }
  return (
    <motion.section
      aria-labelledby={id}
      className="glass pointer-events-auto flex max-h-[calc(100dvh-196px)] w-[400px] flex-col"
      initial={reduce ? { opacity: 0 } : { x: -24, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={reduce ? { opacity: 0 } : { x: -16, opacity: 0, transition: { duration: 0.3 } }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="border-b border-[var(--hairline)] px-7 pb-5 pt-6">
        <p className="eyebrow text-champagne">{eyebrow}</p>
        <h2 id={id} className="display mt-2 text-[44px] text-ivory">
          {title}
        </h2>
      </header>
      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto px-7 py-6">{children}</div>
      {footer && <footer className="border-t border-[var(--hairline)] px-7 py-4">{footer}</footer>}
    </motion.section>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <dt className="eyebrow text-ivory/45">{label}</dt>
      <dd className="mt-1.5 text-[15px] text-ivory">
        {value}
        {sub && <span className="block text-[11px] text-ivory/50">{sub}</span>}
      </dd>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-2 text-left text-[12px] text-ivory/80 transition-colors hover:text-ivory"
    >
      {label}
      <span className={`relative h-[18px] w-8 shrink-0 border transition-colors ${checked ? 'border-champagne bg-champagne/25' : 'border-[var(--hairline-strong)]'}`}>
        <span className={`absolute top-[2px] h-3 w-3 transition-all duration-300 ${checked ? 'left-[15px] bg-champagne' : 'left-[2px] bg-ivory/50'}`} />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ id: T; label: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid border border-[var(--hairline)]" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`h-9 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors ${value === o.id ? 'bg-champagne/15 text-champagne-soft' : 'text-ivory/65 hover:text-ivory'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
