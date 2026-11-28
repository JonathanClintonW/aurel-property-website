'use client';

import { Check, Loader2 } from 'lucide-react';
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Button } from '@/components/ui/Button';

const control =
  'block w-full border bg-obsidian/50 px-4 text-[14px] text-ivory placeholder:text-ivory/30 transition-colors duration-300 focus:border-champagne focus:outline-none';

function controlClass(error?: string) {
  return `${control} ${error ? 'border-danger' : 'border-[var(--hairline-strong)] hover:border-ivory/35'}`;
}

function describedBy(id: string, error?: string, hint?: string) {
  const ids = [error ? `${id}-error` : '', hint ? `${id}-hint` : ''].filter(Boolean).join(' ');
  return ids || undefined;
}

function Shell({
  id,
  label,
  error,
  hint,
  required,
  className = '',
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label-caps mb-2 block text-ivory/65">
        {label}
        {required ? (
          <span aria-hidden className="ml-1 text-champagne">
            *
          </span>
        ) : (
          <span className="ml-2 normal-case tracking-normal text-ivory/35">(optional)</span>
        )}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[12px] leading-snug text-ivory/45">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[12px] leading-snug text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; error?: string; hint?: string; className?: string };

export function TextField({ name, label, error, hint, required, className, ...rest }: TextFieldProps) {
  const id = `${useId()}-${name}`;
  return (
    <Shell id={id} label={label} error={error} hint={hint} required={required} className={className}>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-required={required}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass(error)} h-12`}
        {...rest}
      />
    </Shell>
  );
}

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { name: string; label: string; error?: string; hint?: string; className?: string };

export function TextAreaField({ name, label, error, hint, required, className, rows = 4, ...rest }: TextAreaProps) {
  const id = `${useId()}-${name}`;
  return (
    <Shell id={id} label={label} error={error} hint={hint} required={required} className={className}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-required={required}
        aria-describedby={describedBy(id, error, hint)}
        className={`${controlClass(error)} resize-y py-3 leading-relaxed`}
        {...rest}
      />
    </Shell>
  );
}

export interface Option {
  value: string;
  label: string;
  group?: string;
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  name: string;
  label: string;
  options: Option[];
  placeholder?: string;
  error?: string;
  hint?: string;
  className?: string;
};

export function SelectField({ name, label, options, placeholder, error, hint, required, className, ...rest }: SelectProps) {
  const id = `${useId()}-${name}`;
  const groups = [...new Set(options.map((o) => o.group).filter((g): g is string => Boolean(g)))];
  const ungrouped = options.filter((o) => !o.group);
  return (
    <Shell id={id} label={label} error={error} hint={hint} required={required} className={className}>
      <div className="relative">
        <select
          id={id}
          name={name}
          aria-invalid={Boolean(error)}
          aria-required={required}
          aria-describedby={describedBy(id, error, hint)}
          className={`${controlClass(error)} h-12 appearance-none truncate pr-10 [&>optgroup]:bg-obsidian [&_option]:bg-obsidian`}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {ungrouped.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {options
                .filter((o) => o.group === g)
                .map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 border-b border-r border-ivory/60" />
      </div>
    </Shell>
  );
}

export function ChoiceGroup({
  name,
  label,
  options,
  defaultValue,
  error,
  required,
  columns = 'auto',
}: {
  name: string;
  label: string;
  options: Option[];
  defaultValue?: string;
  error?: string;
  required?: boolean;
  columns?: 'auto' | 2 | 3;
}) {
  const id = `${useId()}-${name}`;
  const grid = columns === 'auto' ? 'flex flex-wrap' : columns === 2 ? 'grid grid-cols-2' : 'grid grid-cols-3';
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined} aria-invalid={Boolean(error)}>
      <legend className="label-caps mb-2 block text-ivory/65">
        {label}
        {required && (
          <span aria-hidden className="ml-1 text-champagne">
            *
          </span>
        )}
      </legend>
      <div className={`${grid} gap-2`}>
        {options.map((o) => (
          <label key={o.value} className="group relative cursor-pointer">
            <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} className="peer sr-only" />
            <span
              className={`flex h-full min-h-11 items-center justify-center border px-2 py-2 text-center text-[11px] sm:px-3 font-semibold uppercase leading-snug tracking-[0.14em] transition-colors duration-300 peer-checked:border-champagne peer-checked:bg-champagne/15 peer-checked:text-champagne-soft peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-champagne ${
                error ? 'border-danger/70 text-ivory/75' : 'border-[var(--hairline-strong)] text-ivory/75 group-hover:border-ivory/40'
              }`}
            >
              {o.label}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[12px] text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function CheckboxField({ name, label, error, defaultChecked }: { name: string; label: ReactNode; error?: string; defaultChecked?: boolean }) {
  const id = `${useId()}-${name}`;
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-ivory/75">
        <span className="relative mt-0.5 inline-flex h-5 w-5 shrink-0">
          <input
            id={id}
            name={name}
            type="checkbox"
            defaultChecked={defaultChecked}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`peer h-5 w-5 cursor-pointer appearance-none border bg-obsidian/50 transition-colors checked:border-champagne checked:bg-champagne ${
              error ? 'border-danger' : 'border-[var(--hairline-strong)]'
            }`}
          />
          <Check aria-hidden size={14} strokeWidth={2.5} className="pointer-events-none absolute left-[3px] top-[3px] text-obsidian opacity-0 peer-checked:opacity-100" />
        </span>
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${id}-error`} className="ml-8 mt-1 text-[12px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
      <label>
        Company website
        <input type="text" name="company_website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

export function FormMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="border border-danger/40 bg-danger/10 px-4 py-3 text-[13px] leading-relaxed text-ivory">
      {message}
    </p>
  );
}

export function SubmitButton({ submitting, children, className = '' }: { submitting: boolean; children: ReactNode; className?: string }) {
  return (
    <Button type="submit" size="lg" disabled={submitting} aria-busy={submitting} className={`w-full sm:w-auto ${className}`} icon={submitting ? <Loader2 size={16} className="animate-spin" /> : undefined}>
      {submitting ? 'Sending' : children}
    </Button>
  );
}

export function SuccessPanel({ title, reference, children }: { title: string; reference?: string; children?: ReactNode }) {
  return (
    <div role="status" className="py-4">
      <span className="mb-6 inline-flex h-12 w-12 items-center justify-center border border-champagne text-champagne">
        <Check size={20} strokeWidth={1.5} />
      </span>
      <h3 className="display text-4xl text-ivory">{title}</h3>
      {reference && (
        <p className="mt-4 text-[13px] text-ivory/70">
          Your reference <span className="tabular ml-2 border border-[var(--hairline-strong)] px-2 py-1 font-semibold tracking-[0.18em] text-champagne-soft">{reference}</span>
        </p>
      )}
      <div className="mt-5 space-y-3 text-[14px] leading-relaxed text-ivory/70">{children}</div>
    </div>
  );
}
