'use client';

import { motion } from 'framer-motion';
import { useSafeReducedMotion } from '@/components/system/MotionProvider';
import { ArrowUpRight } from 'lucide-react';
import { useMemo } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { AnimatedCounter, Magnetic, RevealText } from '@/components/ui/Motion';
import { formatPrice } from '@/lib/format';
import { useAurelStore } from '@/store/useAurelStore';

export function HeroPanel() {
  const inventory = useAurelStore((s) => s.inventory);
  const setPanel = useAurelStore((s) => s.setPanel);
  const reduce = useSafeReducedMotion();
  const stats = useMemo(() => {
    const units = inventory?.units ?? [];
    const available = units.filter((u) => u.availability === 'available');
    return {
      total: units.length,
      available: available.length,
      from: available.length ? Math.min(...available.map((u) => u.price)) : 0,
    };
  }, [inventory]);
  return (
    <motion.section
      aria-label="Introduction"
      className="pointer-events-auto max-w-[600px]"
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12, transition: { duration: 0.4 } }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.p className="eyebrow text-champagne" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.8 }}>
        Marina District &middot; Port Calder
      </motion.p>
      <RevealText
        as="h2"
        text={'Architecture Meets\nExtraordinary Living.'}
        delay={0.25}
        className="display mt-4 text-[clamp(32px,8.4vw,92px)] text-ivory md:mt-5 lg:text-[clamp(42px,5.6vw,92px)]"
      />
      <motion.p
        className="mt-4 max-w-[440px] text-[14px] leading-relaxed text-ivory/72 md:mt-6 md:text-[15px]"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.75, duration: 0.9 }}
      >
        Explore every level. Discover every detail. Find your next home.
      </motion.p>
      <motion.div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.95, duration: 0.9 }}>
        <Magnetic className="w-full sm:w-auto">
          <Button size="lg" className="w-full sm:w-auto" onClick={() => setPanel('search')}>
            Explore Residences
          </Button>
        </Magnetic>
        <Magnetic className="w-full sm:w-auto">
          <ButtonLink href="/architecture" variant="ghost" size="lg" className="w-full sm:w-auto" icon={<ArrowUpRight size={15} strokeWidth={1.5} />}>
            <span className="sm:hidden">The Architecture</span>
            <span className="hidden sm:inline">Discover the Architecture</span>
          </ButtonLink>
        </Magnetic>
      </motion.div>
      <motion.dl
        className="mt-12 hidden max-w-[520px] grid-cols-3 gap-6 border-t border-[var(--hairline)] pt-6 md:grid"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 1 }}
      >
        <div>
          <dt className="eyebrow text-ivory/50">Residences</dt>
          <dd className="mt-2 font-serif text-3xl text-ivory">
            <AnimatedCounter value={stats.total} />
          </dd>
        </div>
        <div>
          <dt className="eyebrow text-ivory/50">Available now</dt>
          <dd className="mt-2 font-serif text-3xl text-ivory">
            <AnimatedCounter value={stats.available} />
          </dd>
        </div>
        <div>
          <dt className="eyebrow text-ivory/50">From</dt>
          <dd className="mt-2 font-serif text-3xl text-ivory">{stats.from ? formatPrice(stats.from, 'USD', true) : '—'}</dd>
        </div>
      </motion.dl>
      <p className="mt-6 hidden text-[10px] uppercase tracking-[0.22em] text-ivory/40 md:block">Sample development &middot; demonstration prices and availability</p>
    </motion.section>
  );
}
