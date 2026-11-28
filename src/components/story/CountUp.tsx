'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatedCounter } from '@/components/ui/Motion';

export function CountUp({
  value,
  format,
  className = '',
  duration = 1.6,
}: {
  value: number;
  format?: (v: number) => string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <span ref={ref} className={className}>
      <AnimatedCounter value={seen ? value : 0} format={format} duration={duration} />
    </span>
  );
}
