'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { AnimatedCounter } from '@/components/ui/Motion';
import { formatPrice } from '@/lib/format';
import { MORTGAGE_DEFAULTS, calculateMortgage } from '@/lib/mortgage';

const TERMS = [10, 15, 20, 25, 30];

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="label-caps text-ivory/60">
          {label}
        </label>
        <span className="tabular text-[13px] text-ivory">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        className="aurel-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function MortgageCalculator({ price, currency = 'USD', compact = false }: { price: number; currency?: string; compact?: boolean }) {
  const priceId = useId();
  const [value, setValue] = useState(price);
  const [down, setDown] = useState(MORTGAGE_DEFAULTS.downPaymentPct);
  const [rate, setRate] = useState(MORTGAGE_DEFAULTS.annualRatePct);
  const [years, setYears] = useState(MORTGAGE_DEFAULTS.years);

  useEffect(() => setValue(price), [price]);

  const result = useMemo(() => calculateMortgage({ price: value, downPaymentPct: down, annualRatePct: rate, years }), [value, down, rate, years]);
  const principalShare = result.totalPaid > 0 ? result.loan / result.totalPaid : 1;

  return (
    <section aria-label="Mortgage calculator" className={compact ? 'space-y-5' : 'space-y-7'}>
      <div className={`grid grid-cols-1 gap-6 ${compact ? '' : 'md:grid-cols-2 md:gap-10'}`}>
        <div className="space-y-5">
          <div>
            <label htmlFor={priceId} className="label-caps mb-2 block text-ivory/60">
              Property price
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[14px] text-ivory/45">$</span>
              <input
                id={priceId}
                type="number"
                inputMode="numeric"
                min={50000}
                step={5000}
                value={Number.isFinite(value) ? value : 0}
                onChange={(e) => setValue(Math.max(0, Number(e.target.value) || 0))}
                className="tabular block h-12 w-full border border-[var(--hairline-strong)] bg-obsidian/50 pl-8 pr-4 text-[14px] text-ivory focus:border-champagne focus:outline-none"
              />
            </div>
          </div>
          <SliderRow
            label="Down payment"
            value={down}
            min={10}
            max={70}
            step={1}
            onChange={setDown}
            display={`${down}% · ${formatPrice(result.downPayment, currency)}`}
          />
          <SliderRow label="Interest rate" value={rate} min={1} max={12} step={0.05} onChange={setRate} display={`${rate.toFixed(2)}%`} />
          <fieldset>
            <legend className="label-caps mb-2 block text-ivory/60">Term</legend>
            <div className="grid grid-cols-5 gap-1.5">
              {TERMS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={years === t}
                  onClick={() => setYears(t)}
                  className={`h-10 border text-[11px] font-semibold tracking-[0.12em] transition-colors ${
                    years === t ? 'border-champagne bg-champagne/15 text-champagne-soft' : 'border-[var(--hairline)] text-ivory/70 hover:border-[var(--hairline-strong)]'
                  }`}
                >
                  {t} yrs
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="flex flex-col justify-between border border-[var(--hairline)] bg-ivory/[0.025] p-5 sm:p-6">
          <div>
            <p className="eyebrow text-champagne">Estimated monthly payment</p>
            <p className="display mt-3 text-5xl text-ivory" aria-live="polite">
              <AnimatedCounter value={result.monthly} duration={0.6} format={(v) => formatPrice(v, currency)} />
            </p>
            <p className="mt-1 text-[12px] text-ivory/50">Principal and interest, before taxes and insurance</p>
          </div>
          <dl className="mt-6 space-y-2.5 text-[13px]">
            {[
              ['Loan amount', formatPrice(result.loan, currency)],
              ['Down payment', formatPrice(result.downPayment, currency)],
              ['Total interest', formatPrice(result.totalInterest, currency)],
              ['Total of payments', formatPrice(result.totalPaid, currency)],
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 border-b border-[var(--hairline)] pb-2">
                <dt className="text-ivory/55">{k}</dt>
                <dd className="tabular text-ivory">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5" aria-hidden>
            <div className="flex h-1.5 w-full overflow-hidden bg-stone/30">
              <div className="h-full bg-champagne transition-[width] duration-500" style={{ width: `${principalShare * 100}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[10px] uppercase tracking-[0.18em] text-ivory/50">
              <span>Principal {Math.round(principalShare * 100)}%</span>
              <span>Interest {Math.round((1 - principalShare) * 100)}%</span>
            </div>
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-ivory/45">
        Estimate only, using a fixed-rate repayment formula. Actual terms depend on your lender, credit profile and local taxes. Prices are sample data.
      </p>
    </section>
  );
}
