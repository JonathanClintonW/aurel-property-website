'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useAurelStore } from '@/store/useAurelStore';

export function Toast() {
  const toast = useAurelStore((s) => s.toast);
  const [visible, setVisible] = useState<{ id: number; message: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    setVisible(toast);
    const t = window.setTimeout(() => setVisible((v) => (v?.id === toast.id ? null : v)), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {visible && (
          <motion.div
            key={visible.id}
            className="glass-strong px-5 py-3 text-[12px] font-medium tracking-wide text-ivory"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {visible.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
