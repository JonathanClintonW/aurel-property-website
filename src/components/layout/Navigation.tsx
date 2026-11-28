'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Menu, Scale, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Magnetic } from '@/components/ui/Motion';
import { Wordmark } from '@/components/ui/Wordmark';
import { useAurelStore } from '@/store/useAurelStore';

type Item = { id: string; label: string };

const ITEMS: Item[] = [
  { id: 'architecture', label: 'Architecture' },
  { id: 'residences', label: 'Residences' },
  { id: 'amenities', label: 'Amenities' },
  { id: 'location', label: 'Location' },
  { id: 'contact', label: 'Contact' },
];

export function Navigation({ variant = 'site', hidden = false }: { variant?: 'showroom' | 'site'; hidden?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const savedCount = useAurelStore((s) => s.saved.length);
  const compareCount = useAurelStore((s) => s.compare.length);
  const setPanel = useAurelStore((s) => s.setPanel);
  const openForm = useAurelStore((s) => s.openForm);
  const navigate = useAurelStore((s) => s.navigate);

  useEffect(() => {
    if (variant === 'showroom') return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  const go = (id: string) => {
    setMenuOpen(false);
    switch (id) {
      case 'architecture':
        router.push('/architecture');
        break;
      case 'location':
        router.push('/architecture#location');
        break;
      case 'residences':
        if (variant === 'showroom') setPanel('search');
        else router.push('/residences');
        break;
      case 'amenities':
        if (variant === 'showroom') navigate({ mode: 'AMENITIES' });
        else router.push('/?view=amenities');
        break;
      case 'contact':
        openForm('contact');
        break;
    }
  };

  const isActive = (id: string) =>
    (id === 'architecture' && pathname?.startsWith('/architecture')) || (id === 'residences' && pathname?.startsWith('/residences'));

  return (
    <>
      <motion.header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${
          variant === 'site' && scrolled ? 'border-b border-[var(--hairline)] bg-obsidian/80 backdrop-blur-xl' : ''
        }`}
        initial={false}
        animate={{ opacity: hidden ? 0 : 1, y: hidden ? -16 : 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{ pointerEvents: hidden ? 'none' : 'auto' }}
      >
        <nav aria-label="Primary" className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-6 px-5 sm:px-8 lg:h-[84px] lg:px-10">
          <Link href="/" aria-label={'AUREL home — interactive showroom'} className="shrink-0" onClick={() => variant === 'showroom' && navigate({ mode: 'BUILDING' })}>
            <Wordmark />
          </Link>
          <ul className="hidden items-center gap-7 xl:flex 2xl:gap-9">
            {ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => go(item.id)}
                  className={`group relative py-2 text-[11px] font-semibold uppercase tracking-[0.24em] transition-colors duration-300 ${
                    isActive(item.id) ? 'text-champagne-soft' : 'text-ivory/75 hover:text-ivory'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden
                    className={`absolute -bottom-0.5 left-0 h-px bg-champagne transition-all duration-500 ease-[var(--ease-architect)] ${
                      isActive(item.id) ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setPanel('saved')}
              aria-label={`Saved residences (${savedCount})`}
              className="relative hidden h-10 w-10 items-center justify-center text-ivory/75 transition-colors hover:text-ivory sm:inline-flex"
            >
              <Heart size={17} strokeWidth={1.5} />
              {savedCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center bg-champagne px-1 text-[9px] font-bold text-obsidian">
                  {savedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setPanel('compare')}
              aria-label={`Compare residences (${compareCount})`}
              className="relative hidden h-10 w-10 items-center justify-center text-ivory/75 transition-colors hover:text-ivory sm:inline-flex"
            >
              <Scale size={17} strokeWidth={1.5} />
              {compareCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center bg-champagne px-1 text-[9px] font-bold text-obsidian">
                  {compareCount}
                </span>
              )}
            </button>
            <div className="ml-2 hidden sm:block">
            <Magnetic>
              <Button size="sm" onClick={() => openForm('viewing')}>
                Book a Viewing
              </Button>
            </Magnetic>
            </div>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center text-ivory xl:hidden"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={20} strokeWidth={1.5} />
            </button>
          </div>
        </nav>
      </motion.header>
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fixed inset-0 z-[65] flex flex-col bg-obsidian/96 backdrop-blur-xl xl:hidden"
            role="dialog"
            aria-modal
            aria-label="Menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="flex h-[72px] items-center justify-between px-5">
              <Wordmark />
              <button type="button" aria-label="Close menu" className="inline-flex h-10 w-10 items-center justify-center" onClick={() => setMenuOpen(false)}>
                <X size={20} strokeWidth={1.5} />
              </button>
            </div>
            <ul className="flex flex-1 flex-col justify-center gap-2 px-8">
              {ITEMS.map((item, i) => (
                <motion.li key={item.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i + 0.1, duration: 0.5 }}>
                  <button type="button" onClick={() => go(item.id)} className="display py-2 text-5xl text-ivory">
                    {item.label}
                  </button>
                </motion.li>
              ))}
              <li className="mt-6 flex gap-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-ivory/70">
                <button type="button" onClick={() => { setMenuOpen(false); setPanel('saved'); }}>
                  Saved ({savedCount})
                </button>
                <button type="button" onClick={() => { setMenuOpen(false); setPanel('compare'); }}>
                  Compare ({compareCount})
                </button>
              </li>
            </ul>
            <div className="p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
              <Button className="w-full" size="lg" onClick={() => { setMenuOpen(false); openForm('viewing'); }}>
                Book a Viewing
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
