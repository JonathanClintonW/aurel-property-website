'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useSafeReducedMotion } from '@/components/system/MotionProvider';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  side?: 'right' | 'left';
  width?: string;
  children: ReactNode;
  footer?: ReactNode;
  modal?: boolean;
}

function useDialogFocus(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => {
      const el = ref.current?.querySelector<HTMLElement>('[data-autofocus], button, [href], input, select, textarea');
      el?.focus({ preventScroll: true });
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
      previous?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);
  return ref;
}

export function Sheet({ open, onClose, title, eyebrow, side = 'right', width = 'sm:w-[440px]', children, footer, modal = true }: SheetProps) {
  const reduce = useSafeReducedMotion();
  const ref = useDialogFocus(open, onClose);
  const id = useId();
  const x = side === 'right' ? '100%' : '-100%';
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex" style={{ pointerEvents: modal ? 'auto' : 'none' }}>
          {modal && (
            <motion.button
              type="button"
              aria-label="Close panel"
              tabIndex={-1}
              className="absolute inset-0 bg-obsidian/40"
              onClick={onClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            />
          )}
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal={modal}
            aria-labelledby={id}
            className={`glass-strong pointer-events-auto absolute bottom-0 flex max-h-[88dvh] w-full flex-col sm:top-0 sm:max-h-none ${width} ${
              side === 'right' ? 'right-0 sm:border-y-0 sm:border-r-0' : 'left-0 sm:border-y-0 sm:border-l-0'
            } border-x-0 border-b-0 sm:h-dvh`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: typeof window !== 'undefined' && window.innerWidth < 640 ? 0 : x, y: typeof window !== 'undefined' && window.innerWidth < 640 ? 40 : 0 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: typeof window !== 'undefined' && window.innerWidth < 640 ? 0 : x, y: typeof window !== 'undefined' && window.innerWidth < 640 ? 40 : 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="flex items-start justify-between gap-6 border-b border-[var(--hairline)] px-6 pb-5 pt-6 sm:px-8 sm:pt-8">
              <div>
                {eyebrow && <p className="eyebrow mb-2 text-champagne">{eyebrow}</p>}
                <h2 id={id} className="display text-3xl text-ivory sm:text-[34px]">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-2 inline-flex h-10 w-10 items-center justify-center text-ivory/70 transition-colors hover:text-ivory"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </header>
            <div className="thin-scrollbar relative min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">{children}</div>
            {footer && <footer className="border-t border-[var(--hairline)] px-6 py-4 sm:px-8">{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  width = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  width?: string;
}) {
  const reduce = useSafeReducedMotion();
  const ref = useDialogFocus(open, onClose);
  const id = useId();
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
          <motion.button
            type="button"
            aria-label="Close dialog"
            tabIndex={-1}
            className="absolute inset-0 bg-obsidian/70 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal
            aria-labelledby={id}
            className={`glass-strong relative flex max-h-[92dvh] w-full ${width} flex-col`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="flex items-start justify-between gap-6 border-b border-[var(--hairline)] px-6 pb-5 pt-6 sm:px-9 sm:pt-8">
              <div>
                {eyebrow && <p className="eyebrow mb-2 text-champagne">{eyebrow}</p>}
                <h2 id={id} className="display text-3xl text-ivory sm:text-4xl">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-2 inline-flex h-10 w-10 items-center justify-center text-ivory/70 transition-colors hover:text-ivory"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </header>
            <div className="thin-scrollbar relative min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-9 sm:py-8">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
