'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { FloorPlan } from '@/components/plan/FloorPlan';
import { SalesInquiryForm } from '@/components/forms/SalesInquiryForm';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Magnetic } from '@/components/ui/Motion';
import { RESIDENTIAL_FLOORS } from '@/lib/architecture/constants';
import { EMPTY_FILTERS } from '@/lib/filters';
import { formatPrice } from '@/lib/format';
import { AMENITIES } from '@/lib/inventory/amenities';
import { THEMES, THEME_ORDER } from '@/lib/interior/themes';
import { useAurelStore } from '@/store/useAurelStore';
import { updateFilterState } from '@/three/filterState';
import { AvailabilityBoard, categoryStats } from './AvailabilityBoard';
import { CountUp } from './CountUp';
import { ElevationDrawing } from './ElevationDrawing';
import { LocationMap } from './LocationMap';
import { POSES, blendPose, resetStoryCamera, storyCamera, type PoseId } from './storyCamera';
import { MATERIALS, MaterialSwatch, ThemeSwatches } from './Swatches';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

const StoryCanvas = dynamic(() => import('./StoryCanvas'), { ssr: false });

const GUTTER = 'mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-16';

function Numeral({ n, tone = 'dark' }: { n: string; tone?: 'dark' | 'light' }) {
  return (
    <span
      aria-hidden
      data-speed="1"
      className={`pointer-events-none absolute right-2 top-16 select-none font-serif text-[34vw] leading-none sm:right-8 sm:text-[22vw] lg:right-16 lg:text-[16vw] ${tone === 'dark' ? 'text-ivory/[0.045]' : 'text-obsidian/[0.06]'}`}
    >
      {n}
    </span>
  );
}

function Head({ eyebrow, title, lead, tone = 'dark' }: { eyebrow: string; title: string; lead?: ReactNode; tone?: 'dark' | 'light' }) {
  return (
    <header className="max-w-2xl">
      <p data-rise className={`eyebrow mb-6 flex items-center gap-4 ${tone === 'dark' ? 'text-champagne' : 'text-champagne-deep'}`}>
        <span className={`h-px w-10 ${tone === 'dark' ? 'bg-champagne/70' : 'bg-champagne-deep/70'}`} />
        {eyebrow}
      </p>
      <h2 data-split lang="en" className="display hyphens-auto break-words text-[12vw] leading-[0.95] sm:text-7xl lg:text-[clamp(52px,5.4vw,88px)]">
        {title}
      </h2>
      {lead && (
        <div data-rise className={`mt-8 max-w-xl text-base leading-relaxed sm:text-lg ${tone === 'dark' ? 'text-ivory/72' : 'text-obsidian/70'}`}>
          {lead}
        </div>
      )}
    </header>
  );
}

function useBackdropMode() {
  const [mode, setMode] = useState<'pending' | 'canvas' | 'fallback'>('pending');
  useEffect(() => {
    const decide = () => {
      const q = useAurelStore.getState().resolvedQuality;
      let supported = false;
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2');
        supported = !!gl;
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        supported = false;
      }
      setMode(supported && q !== 'low' ? 'canvas' : 'fallback');
    };
    if (useAurelStore.persist.hasHydrated()) {
      decide();
      return;
    }
    const off = useAurelStore.persist.onFinishHydration(decide);
    const t = window.setTimeout(decide, 1500);
    return () => {
      off();
      window.clearTimeout(t);
    };
  }, []);
  return [mode, setMode] as const;
}

function Backdrop({ mode, onError }: { mode: 'pending' | 'canvas' | 'fallback'; onError: () => void }) {
  return (
    <div className="sticky top-0 z-0 h-svh w-full overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-obsidian">
        <div className="absolute inset-x-0 bottom-0 top-24 flex items-end justify-center opacity-25">
          <ElevationDrawing theme="dark" labels={false} className="h-[88%] w-auto max-w-[94vw]" title="" />
        </div>
      </div>
      {mode === 'canvas' && <StoryCanvas onError={onError} />}
      <div className="pointer-events-none absolute inset-0 bg-obsidian/45 lg:bg-transparent lg:bg-linear-to-r lg:from-obsidian/85 lg:via-obsidian/30 lg:to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-linear-to-b from-obsidian/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-obsidian/70 to-transparent" />
    </div>
  );
}

export function StoryPage() {
  const root = useRef<HTMLDivElement>(null);
  const inventory = useAurelStore((s) => s.inventory);
  const loadInventory = useAurelStore((s) => s.loadInventory);
  const openForm = useAurelStore((s) => s.openForm);
  const setTheme = useAurelStore((s) => s.setTheme);
  const [mode, setMode] = useBackdropMode();
  const [stage, setStage] = useState(false);
  const [activeTheme, setActiveTheme] = useState(0);
  const onCanvasError = useCallback(() => setMode('fallback'), [setMode]);

  useEffect(() => {
    if (!inventory) void loadInventory();
  }, [inventory, loadInventory]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)');
    const apply = () => setStage(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [inventory, mode]);

  useEffect(() => {
    resetStoryCamera();
    return () => {
      const s = useAurelStore.getState();
      updateFilterState(s.inventory, s.filters);
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        { reduce: '(prefers-reduced-motion: reduce)', motion: '(prefers-reduced-motion: no-preference)', mobile: '(max-width: 767px)' },
        (ctx) => {
          const reduce = Boolean(ctx.conditions?.reduce);
          storyCamera.reduced = reduce;
          const sections = gsap.utils.toArray<HTMLElement>('[data-pose]');
          const ids = sections.map((el) => (el.dataset.pose as PoseId) ?? 'hero');
          const triggers: ScrollTrigger[] = [];
          const sync = () => {
            let last = -1;
            let p = 0;
            triggers.forEach((t, i) => {
              if (t.progress > 0) {
                last = i;
                p = t.progress;
              }
            });
            if (last < 0) blendPose(POSES[ids[0]], POSES[ids[0]], 1);
            else blendPose(POSES[ids[last]], POSES[ids[last + 1]], p);
          };
          sections.forEach((el, i) => {
            if (i === 0) return;
            triggers.push(
              ScrollTrigger.create({
                trigger: el,
                start: 'top bottom',
                end: reduce ? 'top 50%' : 'top 22%',
                onUpdate: sync,
                onRefresh: sync,
              }),
            );
          });
          ScrollTrigger.create({
            trigger: '#availability',
            start: 'top 65%',
            end: 'bottom 35%',
            onToggle: (self) => {
              const inv = useAurelStore.getState().inventory;
              updateFilterState(inv, self.isActive ? { ...EMPTY_FILTERS, availability: ['available'] } : EMPTY_FILTERS);
            },
          });
          if (reduce) return;
          const mobile = Boolean(ctx.conditions?.mobile);
          gsap.utils.toArray<HTMLElement>('[data-split]').forEach((el) => {
            SplitText.create(el, {
              type: 'lines',
              mask: 'lines',
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.lines, {
                  yPercent: 108,
                  duration: 1.25,
                  stagger: 0.09,
                  ease: 'expo.out',
                  scrollTrigger: { trigger: el, start: 'top 86%', once: true },
                }),
            });
          });
          gsap.utils.toArray<HTMLElement>('[data-rise]').forEach((el) => {
            gsap.from(el, { y: 34, autoAlpha: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
          });
          gsap.utils.toArray<HTMLElement>('[data-stagger]').forEach((el) => {
            gsap.from(el.children, { y: 40, autoAlpha: 0, duration: 1, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
          });
          gsap.utils.toArray<HTMLElement>('[data-mask]').forEach((el, i) => {
            const from = el.dataset.mask === 'x' ? 'inset(0% 100% 0% 0%)' : 'inset(100% 0% 0% 0%)';
            gsap.fromTo(
              el,
              { clipPath: from },
              { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, delay: (i % 4) * 0.08, ease: 'power3.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } },
            );
          });
          gsap.utils.toArray<HTMLElement>('[data-speed]').forEach((el) => {
            gsap.to(el, {
              yPercent: -Number(el.dataset.speed ?? 1) * (mobile ? 18 : 36),
              ease: 'none',
              scrollTrigger: { trigger: el.closest('section') ?? el, start: 'top bottom', end: 'bottom top', scrub: true },
            });
          });
          gsap.utils.toArray<HTMLElement>('[data-grid-parallax]').forEach((el) => {
            gsap.fromTo(el, { backgroundPositionY: '0px' }, { backgroundPositionY: '-220px', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
          });
          const drawing = document.querySelector<HTMLElement>('[data-rise-drawing]');
          if (drawing) {
            gsap.fromTo(
              drawing,
              { clipPath: 'inset(100% 0% 0% 0%)' },
              { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: drawing, start: 'top 82%', end: 'bottom 55%', scrub: 0.6 } },
            );
          }
          const hero = document.querySelector<HTMLElement>('[data-hero-fade]');
          if (hero) {
            gsap.to(hero, { autoAlpha: 0, y: -60, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom 30%', scrub: true } });
          }
          const pin = document.querySelector<HTMLElement>('[data-pin-themes]');
          const panels = gsap.utils.toArray<HTMLElement>('[data-theme-panel]');
          if (pin && panels.length > 1 && stage) {
            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: pin,
                start: 'top top',
                end: '+=210%',
                pin: true,
                scrub: 0.8,
                anticipatePin: 1,
                onUpdate: (self) => {
                  const idx = Math.min(panels.length - 1, Math.floor(self.progress * panels.length * 0.999 + 0.0001));
                  setActiveTheme((cur) => (cur === idx ? cur : idx));
                },
              },
            });
            panels.forEach((p, i) => {
              if (i === 0) return;
              tl.fromTo(p, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' });
              tl.to(panels[i - 1], { scale: 0.96, autoAlpha: 0.35, duration: 1, ease: 'power2.inOut' }, '<');
            });
            tl.to({}, { duration: 0.4 });
          }
        },
      );
      return () => mm.revert();
    },
    { scope: root, dependencies: [stage], revertOnUpdate: true },
  );

  const units = inventory?.units ?? [];
  const amenities = inventory?.amenities ?? AMENITIES;
  const height = inventory?.building.height ?? 80;
  const unitCount = inventory?.units.length ?? 67;
  const cats = (['A', 'B', 'C'] as const).map((t) => categoryStats(units, t));

  return (
    <div ref={root} className="relative">
      <Backdrop mode={mode} onError={onCanvasError} />
      <div className="relative z-10 -mt-[100svh]">
        <section data-pose="hero" className="relative flex min-h-svh items-end">
          <div data-hero-fade className={`${GUTTER} pb-20 pt-40 sm:pb-28`}>
            <p className="eyebrow mb-8 flex items-center gap-4 text-champagne">
              <span className="h-px w-10 bg-champagne/70" />
              AUREL &middot; The Architecture
            </p>
            <h1 data-split className="display max-w-5xl text-[15vw] leading-[0.9] sm:text-8xl lg:text-[128px]">
              Twenty levels of light, stone and bronze.
            </h1>
            <p data-rise className="mt-8 max-w-xl text-base leading-relaxed text-ivory/75 sm:text-lg">
              A residential tower on the Marina bay, composed on a 1.6-metre module and finished in travertine, champagne bronze and glass. Scroll to follow the thinking behind it.
            </p>
            <div data-rise className="mt-10 flex flex-wrap items-center gap-3">
              <Magnetic>
                <ButtonLink href="/" size="lg">
                  Explore in 3D
                </ButtonLink>
              </Magnetic>
              <ButtonLink href="/residences" variant="ghost" size="lg">
                All Residences
              </ButtonLink>
            </div>
            <div className="mt-16 flex items-center justify-between gap-6 border-t border-[var(--hairline)] pt-6 text-[10px] font-semibold uppercase tracking-[0.26em] text-ivory/45">
              <span className="flex items-center gap-3">
                <ArrowDown size={14} strokeWidth={1.5} className="animate-bounce motion-reduce:animate-none" />
                Scroll
              </span>
              <span className="text-right">A fictional development, presented for demonstration</span>
            </div>
          </div>
        </section>

        <section id="vision" data-pose="vision" className="relative flex min-h-svh items-center overflow-hidden py-28">
          <Numeral n="01" />
          <div className={GUTTER}>
            <Head
              eyebrow="The architectural vision"
              title="A quiet landmark on the bay."
              lead={
                <p>
                  AUREL is conceived as a slender lantern where the city meets the water. Rather than competing with the skyline it gathers the light of the bay, reflective by day and softly glowing by night, and gives every residence a long, uninterrupted view.
                </p>
              }
            />
            <dl data-stagger className="mt-16 grid max-w-3xl grid-cols-2 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-4">
              {(
                [
                  [RESIDENTIAL_FLOORS, 'Residential levels', (v: number) => String(Math.round(v))],
                  [height, 'Metres to the crown', (v: number) => String(Math.round(v))],
                  [unitCount, 'Residences', (v: number) => String(Math.round(v))],
                  [0.9, 'Hectares of gardens', (v: number) => v.toFixed(1)],
                ] as const
              ).map(([value, label, format]) => (
                <div key={label} className="bg-obsidian/70 p-5 backdrop-blur-sm">
                  <dt className="eyebrow text-ivory/50">{label}</dt>
                  <dd className="display mt-3 text-5xl text-ivory sm:text-6xl">
                    <CountUp value={value} format={format} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="drawings" className="relative overflow-hidden bg-ivory py-28 text-obsidian sm:py-36">
          <div data-grid-parallax className="pointer-events-none absolute inset-0 opacity-70" style={{ backgroundImage: 'linear-gradient(to right, rgba(16,17,16,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,17,16,0.05) 1px, transparent 1px)', backgroundSize: '64px 64px' }} />
          <Numeral n="1.6" tone="light" />
          <div className={`${GUTTER} relative`}>
            <Head
              tone="light"
              eyebrow="Drawn to a module"
              title="Every line answers to 1.6 metres."
              lead={
                <p>
                  Fins, mullions, balconies and partitions all fall on a single 1.6-metre grid. A deeper bronze fin marks every third bay on the lower levels and every second bay at the crown, so the facade gathers rhythm as it rises.
                </p>
              }
            />
            <div className="mt-16 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <figure className="min-w-0">
                <div data-rise-drawing className="border border-obsidian/10 bg-[#fbf9f4] p-4 sm:p-8">
                  <ElevationDrawing theme="light" className="mx-auto h-[62vh] max-h-[640px] w-auto max-w-full" />
                </div>
                <figcaption className="mt-4 flex justify-between text-[10px] font-semibold uppercase tracking-[0.22em] text-obsidian/55">
                  <span>South elevation</span>
                  <span>Indicative, not to scale</span>
                </figcaption>
              </figure>
              <figure className="min-w-0">
                <div data-mask="y" className="border border-obsidian/10 bg-[#fbf9f4] p-4 sm:p-8">
                  <FloorPlan template="A" theme="light" labels dimensions ariaLabel="Typical residences floor plan, levels 1 to 10" />
                </div>
                <figcaption className="mt-4 flex justify-between text-[10px] font-semibold uppercase tracking-[0.22em] text-obsidian/55">
                  <span>Typical floor &middot; Levels 1&ndash;10</span>
                  <span>Four residences around a central core</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section id="philosophy" data-pose="philosophy" className="relative min-h-svh overflow-hidden py-28 sm:py-36">
          <Numeral n="02" />
          <div className={GUTTER}>
            <Head eyebrow="Design philosophy" title="Proportion. Material. Light." />
            <ol data-stagger className="mt-14 grid max-w-5xl grid-cols-1 gap-px border border-[var(--hairline)] bg-[var(--hairline)] md:grid-cols-3">
              {[
                ['Proportion', 'A slender plate of 32 by 24 metres, a 3.4-metre floor-to-floor and a crown of open bronze fins give the tower a calm, vertical proportion from every street.'],
                ['Material honesty', 'Travertine where hands touch, bronze where light strikes, glass where views open. Each material is detailed to be seen and to age gracefully.'],
                ['Light', 'Floor-to-ceiling glazing, 2.75-metre ceilings and dual-aspect corners carry daylight deep into each plan, while the fins temper the low western sun.'],
              ].map(([title, text], i) => (
                <li key={title} className="bg-obsidian/75 p-6 backdrop-blur-sm sm:p-8">
                  <span className="eyebrow text-champagne">0{i + 1}</span>
                  <h3 className="mt-4 font-serif text-3xl leading-tight text-ivory">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ivory/65">{text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-20 grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
              {MATERIALS.map((m) => (
                <MaterialSwatch key={m.id} m={m} className="text-ivory" />
              ))}
            </div>
          </div>
        </section>

        <section id="residences" data-pose="residences" className="relative">
          <div data-pin-themes className="relative flex min-h-svh items-center overflow-hidden">
            <Numeral n="03" />
            <div className={`${GUTTER} grid grid-cols-1 gap-12 py-28 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16`}>
              <div className="min-w-0">
                <Head
                  eyebrow="Residences & interiors"
                  title="Three ways to live at height."
                  lead={<p>Sixty-seven residences in three collections, each offered in three interior schemes that you can try, room by room, in the virtual tour.</p>}
                />
                <ul data-stagger className="mt-12 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                  {[
                    ['Residences', 'Levels 1–10 · 1–3 bedrooms', cats[0]],
                    ['Sky Residences', 'Levels 11–17 · up to 4 bedrooms', cats[1]],
                    ['Penthouses', 'Levels 18–20 · dual-aspect', cats[2]],
                  ].map(([name, meta, s]) => {
                    const st = s as ReturnType<typeof categoryStats>;
                    return (
                      <li key={name as string} className="flex items-baseline justify-between gap-6 py-4">
                        <span>
                          <span className="block font-serif text-2xl text-ivory">{name as string}</span>
                          <span className="text-[10px] uppercase tracking-[0.2em] text-ivory/50">{meta as string}</span>
                        </span>
                        <span className="text-right text-sm tabular text-champagne-soft">
                          {inventory ? (st.from ? `from ${formatPrice(st.from, 'USD', true)}` : 'Sold out') : '—'}
                          <span className="block text-[10px] uppercase tracking-[0.18em] text-ivory/45">{inventory ? `${st.available} available` : 'Sample pricing'}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 text-[11px] text-ivory/45">Sample pricing for a fictional development.</p>
              </div>
              <div className="min-w-0">
                {stage && (
                  <div className="mb-5 flex items-center gap-4 text-[10px] font-semibold uppercase tracking-[0.26em] text-ivory/55" aria-hidden>
                    <span className="tabular text-champagne">0{activeTheme + 1}</span>
                    <span className="relative block h-px w-24 bg-ivory/15">
                      <span className="absolute inset-y-0 left-0 bg-champagne transition-[width] duration-500" style={{ width: `${((activeTheme + 1) / THEME_ORDER.length) * 100}%` }} />
                    </span>
                    <span className="tabular">0{THEME_ORDER.length}</span>
                  </div>
                )}
                <div className={stage ? 'grid' : 'space-y-6'}>
                  {THEME_ORDER.map((id, i) => {
                    const t = THEMES[id];
                    return (
                      <article key={id} data-theme-panel className={`glass-strong p-6 sm:p-9 ${stage ? '[grid-area:1/1]' : ''}`} aria-label={`${t.name} interior scheme`}>
                        <p className="eyebrow text-champagne">Interior scheme 0{i + 1}</p>
                        <h3 className="display mt-4 text-5xl text-ivory sm:text-6xl">{t.name}</h3>
                        <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/70">{t.description}</p>
                        <div className="mt-8">
                          <ThemeSwatches theme={t} />
                        </div>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                          <ButtonLink href="/?residence=12B&view=tour" size="sm" onClick={() => setTheme(id)} icon={<ArrowUpRight size={14} strokeWidth={1.5} />}>
                            Tour this scheme
                          </ButtonLink>
                          <span className="text-[10px] uppercase tracking-[0.2em] text-ivory/45">Residence 12B &middot; virtual tour</span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="lifestyle" data-pose="lifestyle" className="relative min-h-svh overflow-hidden py-28 sm:py-36">
          <Numeral n="04" />
          <div className={GUTTER}>
            <Head
              eyebrow="Lifestyle & amenities"
              title="A resort, arranged vertically."
              lead={<p>From the Garden Lobby to the Sky Deck, nine shared spaces are woven through the building and its grounds, each a short lift ride from home.</p>}
            />
            <ul data-stagger className="mt-14 grid grid-cols-1 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-2 xl:grid-cols-3">
              {amenities.map((a) => (
                <li key={a.id} className="min-w-0 bg-obsidian/78 backdrop-blur-sm">
                  <Link href={`/?view=amenities&amenity=${a.id}`} className="group flex h-full flex-col p-6 transition-colors hover:bg-obsidian-3/80 sm:p-7">
                    <span className="eyebrow text-ivory/45">{a.location}</span>
                    <span className="mt-3 flex items-start justify-between gap-4">
                      <span className="font-serif text-[27px] leading-tight text-ivory">{a.name}</span>
                      <ArrowUpRight size={16} strokeWidth={1.4} className="mt-2 shrink-0 text-champagne transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </span>
                    <span className="mt-3 text-sm leading-relaxed text-ivory/62">{a.summary}</span>
                    <span className="mt-auto pt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne-soft">{a.hours}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="location" data-pose="location" className="relative min-h-svh overflow-hidden py-28 sm:py-36">
          <Numeral n="05" />
          <div className={GUTTER}>
            <Head
              eyebrow="Neighbourhood & location"
              title="On the water, in the city."
              lead={
                <p>
                  AUREL faces the Marina bay across a tree-lined promenade, with the old town market, the ferry pier and the botanic hills all within an easy walk. Port Calder and its Marina District are fictional places created for this showcase.
                </p>
              }
            />
            <div data-mask="y" className="glass-strong mt-14 p-4 sm:p-8">
              <LocationMap />
            </div>
          </div>
        </section>

        <section id="sustainability" data-pose="sustainability" className="relative min-h-svh overflow-hidden py-28 sm:py-36">
          <Numeral n="06" />
          <div className={GUTTER}>
            <Head
              eyebrow="Sustainability"
              title="Built to age gracefully."
              lead={<p>Planted roofs cool the pavilions, the Sky Deck pergolas carry solar canopies, and rainwater collected across the site waters the gardens below.</p>}
            />
            <dl data-stagger className="mt-14 grid max-w-5xl grid-cols-1 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-2 lg:grid-cols-3">
              {(
                [
                  [2180, 'm²', 'Planted roofs and terraces', (v: number) => Math.round(v).toLocaleString('en-US')],
                  [140, 'kWp', 'Solar canopy on the Sky Deck pergolas', (v: number) => String(Math.round(v))],
                  [62, '%', 'Garden irrigation from harvested rainwater', (v: number) => String(Math.round(v))],
                  [140, 'bays', 'EV-ready basement parking', (v: number) => String(Math.round(v))],
                  [35, '%', 'Lower operational energy than the code baseline', (v: number) => String(Math.round(v))],
                  [0.9, 'W/m²K', 'Triple-glazed curtain wall U-value', (v: number) => v.toFixed(1)],
                ] as const
              ).map(([value, unit, label, format]) => (
                <div key={label} className="flex flex-col-reverse bg-obsidian/75 p-6 backdrop-blur-sm">
                  <dt className="mt-3 text-sm leading-snug text-ivory/62">{label}</dt>
                  <dd className="display flex items-baseline gap-2 text-5xl text-ivory">
                    <CountUp value={value} format={format} />
                    <span className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-champagne">{unit}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[11px] text-ivory/45">Design targets for a fictional development. These are sample figures, not certified performance data.</p>
          </div>
        </section>

        <section id="availability" data-pose="availability" className="relative min-h-svh overflow-hidden py-28 sm:py-36">
          <Numeral n="07" />
          <div className={GUTTER}>
            <Head
              eyebrow="Property availability"
              title="Residences remaining."
              lead={<p>Floors with residences still available are outlined in champagne on the tower. Choose a level or a residence to open it in the 3D showroom.</p>}
            />
            <div className="mt-14">
              <AvailabilityBoard inventory={inventory} />
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/" icon={<ArrowUpRight size={14} strokeWidth={1.5} />}>
                Open the 3D showroom
              </ButtonLink>
              <ButtonLink href="/residences" variant="ghost">
                Browse all residences
              </ButtonLink>
            </div>
          </div>
        </section>

        <section id="inquire" data-pose="inquire" className="relative overflow-hidden bg-obsidian/80 py-28 backdrop-blur-md sm:py-36">
          <Numeral n="08" />
          <div className={`${GUTTER} grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]`}>
            <div className="min-w-0">
              <Head
                eyebrow="Sales inquiries"
                title="Begin a conversation."
                lead={<p>Tell us how you would like to live and a sales advisor will prepare a shortlist, floor plans and a private viewing of the sales gallery.</p>}
              />
              <div data-rise className="mt-12 space-y-6 border-t border-[var(--hairline)] pt-8">
                <div>
                  <p className="eyebrow text-ivory/45">Sales gallery</p>
                  <p className="mt-2 font-serif text-2xl text-ivory">1 Aurel Promenade, Marina District</p>
                  <p className="text-sm text-ivory/55">By appointment, daily 10:00 &ndash; 19:00</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={() => openForm('viewing')}>Book a viewing</Button>
                  <Button variant="ghost" onClick={() => openForm('contact')}>
                    Other ways to reach us
                  </Button>
                </div>
              </div>
            </div>
            <div data-rise className="glass-strong min-w-0 p-6 sm:p-10">
              <SalesInquiryForm />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
