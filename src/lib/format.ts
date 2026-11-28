import type { Availability, Orientation, Unit } from './inventory/types';

const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatPrice(value: number, currency = 'USD', compact = false): string {
  const key = `${currency}:${compact}`;
  let f = currencyFormatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: compact ? 2 : 0,
      notation: compact ? 'compact' : 'standard',
    });
    currencyFormatters.set(key, f);
  }
  return f.format(value);
}

export function formatArea(m2: number): string {
  return `${m2.toLocaleString('en-US', { maximumFractionDigits: 1 })} m²`;
}

export function formatSqft(m2: number): string {
  return `${Math.round(m2 * 10.7639).toLocaleString('en-US')} sq ft`;
}

export function formatBaths(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
};

export const ORIENTATION_LABEL: Record<Orientation, string> = {
  N: 'North',
  NE: 'North-east',
  E: 'East',
  SE: 'South-east',
  S: 'South',
  SW: 'South-west',
  W: 'West',
  NW: 'North-west',
};

export function unitTitle(unit: Pick<Unit, 'code'>): string {
  return `Residence ${unit.code}`;
}

export function formatElevation(m: number): string {
  return `+${m.toFixed(1)} m`;
}
