'use client';

import Link from 'next/link';
import { forwardRef, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from 'react';

type Variant = 'primary' | 'ghost' | 'quiet' | 'forest';
type Size = 'sm' | 'md' | 'lg';

const base =
  'group/btn relative inline-flex select-none items-center justify-center gap-2.5 text-center font-sans leading-tight [&>svg]:shrink-0 font-semibold uppercase tracking-[0.2em] transition-[background,color,border-color,opacity,transform] duration-300 ease-[var(--ease-architect)] disabled:pointer-events-none disabled:opacity-40';

const variants: Record<Variant, string> = {
  primary: 'bg-champagne text-obsidian hover:bg-champagne-soft',
  ghost: 'border border-[var(--hairline-strong)] text-ivory hover:border-champagne hover:text-champagne-soft',
  quiet: 'text-ivory/80 hover:text-champagne-soft',
  forest: 'bg-forest text-ivory hover:bg-forest-light',
};

const sizes: Record<Size, string> = {
  sm: 'min-h-9 px-4 py-1.5 text-[10px]',
  md: 'min-h-11 px-6 py-2 text-[11px]',
  lg: 'min-h-14 px-8 py-3 text-[11px]',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra = ''): string {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, className = '', children, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...rest}>
      <span className="relative min-w-0 text-balance">{children}</span>
      {icon}
    </button>
  );
});

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  children,
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; icon?: ReactNode }) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      <span className="relative min-w-0 text-balance">{children}</span>
      {icon}
    </Link>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
  size?: 'sm' | 'md';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, active, size = 'md', className = '', children, type = 'button', ...rest },
  ref,
) {
  const dim = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      className={`${dim} inline-flex shrink-0 items-center justify-center border transition-colors duration-300 ${
        active
          ? 'border-champagne bg-champagne/15 text-champagne-soft'
          : 'border-transparent text-ivory/80 hover:border-[var(--hairline-strong)] hover:text-ivory'
      } disabled:pointer-events-none disabled:opacity-35 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
});

export function Chip({
  active,
  onClick,
  children,
  className = '',
  label,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={`inline-flex h-9 items-center gap-2 border px-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300 ${
        active
          ? 'border-champagne bg-champagne/15 text-champagne-soft'
          : 'border-[var(--hairline)] text-ivory/75 hover:border-[var(--hairline-strong)] hover:text-ivory'
      } ${className}`}
    >
      {children}
    </button>
  );
}
