export interface MortgageInput {
  price: number;
  downPaymentPct: number;
  annualRatePct: number;
  years: number;
}

export interface MortgageResult {
  loan: number;
  downPayment: number;
  monthly: number;
  totalInterest: number;
  totalPaid: number;
}

export const MORTGAGE_DEFAULTS = { downPaymentPct: 25, annualRatePct: 6.1, years: 30 };

export function calculateMortgage({ price, downPaymentPct, annualRatePct, years }: MortgageInput): MortgageResult {
  const downPayment = Math.max(0, Math.min(price, (price * downPaymentPct) / 100));
  const loan = Math.max(0, price - downPayment);
  const n = Math.max(1, Math.round(years * 12));
  const r = annualRatePct / 100 / 12;
  const monthly = loan === 0 ? 0 : r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
  const totalPaid = monthly * n;
  return { loan, downPayment, monthly, totalInterest: Math.max(0, totalPaid - loan), totalPaid };
}

export function estimateMonthly(price: number): number {
  return calculateMortgage({ price, ...MORTGAGE_DEFAULTS }).monthly;
}
