import { z } from 'zod';

export const TIME_SLOTS = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30'] as const;
export const VIEWING_TYPES = ['in-person', 'video'] as const;
export const INTERESTS = ['purchase', 'investment', 'relocation', 'general'] as const;
export const BUDGETS = ['under-1.5m', '1.5m-3m', '3m-5m', 'over-5m'] as const;
export const CONTACT_METHODS = ['email', 'phone', 'whatsapp'] as const;
export const FINANCING = ['cash', 'mortgage', 'undecided'] as const;

export const INTEREST_LABEL: Record<(typeof INTERESTS)[number], string> = {
  purchase: 'Buying a home',
  investment: 'Investment',
  relocation: 'Relocation',
  general: 'General question',
};

export const BUDGET_LABEL: Record<(typeof BUDGETS)[number], string> = {
  'under-1.5m': 'Under $1.5M',
  '1.5m-3m': '$1.5M – $3M',
  '3m-5m': '$3M – $5M',
  'over-5m': 'Over $5M',
};

export const CONTACT_METHOD_LABEL: Record<(typeof CONTACT_METHODS)[number], string> = {
  email: 'Email',
  phone: 'Phone call',
  whatsapp: 'WhatsApp',
};

export const FINANCING_LABEL: Record<(typeof FINANCING)[number], string> = {
  cash: 'Cash purchase',
  mortgage: 'Mortgage financing',
  undecided: 'Not decided yet',
};

const name = z.string('Please enter your full name').trim().min(2, 'Please enter your full name').max(120, 'Please use 120 characters or fewer');
const email = z.string('Please enter a valid email address').trim().max(200, 'Please use a shorter email address').pipe(z.email('Please enter a valid email address'));
const phonePattern = /^\+?[0-9()\s.-]{7,22}$/;
const phone = z.string('Please enter a valid phone number, including the country code').trim().regex(phonePattern, 'Please enter a valid phone number, including the country code');
const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === '' || phonePattern.test(v), 'Please enter a valid phone number, including the country code')
  .optional()
  .default('');
const unitCode = z.string().trim().regex(/^\d{1,2}[A-Z]$/, 'Please choose a residence');
const optionalUnit = z
  .string()
  .trim()
  .refine((v) => v === '' || /^\d{1,2}[A-Z]$/.test(v), 'Please choose a residence')
  .optional()
  .default('');
const consent = z.boolean().refine((v) => v === true, 'Please agree so our sales team can contact you');
const honeypot = z.string().max(0).optional().default('');

export const inquirySchema = z.object({
  name,
  email,
  phone: optionalPhone,
  interest: z.enum(INTERESTS, 'Please choose what you are interested in'),
  budget: z.union([z.enum(BUDGETS), z.literal('')]).optional().default(''),
  unitId: optionalUnit,
  preferredContact: z.enum(CONTACT_METHODS, 'Please choose how we should contact you'),
  message: z.string().trim().min(10, 'Please tell us a little more (at least 10 characters)').max(2000, 'Please keep your message under 2,000 characters'),
  consent,
  company_website: honeypot,
});

export const contactSchema = inquirySchema;

export function localDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return localDateString(dt);
}

export function createViewingSchema(toleranceDays = 0) {
  return z.object({
    name,
    email,
    phone,
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a date')
      .refine((v) => v >= addDays(localDateString(), -toleranceDays), 'Please choose today or a later date')
      .refine((v) => v <= addDays(localDateString(), 180), 'Viewings can be booked up to six months ahead'),
    time: z.enum(TIME_SLOTS, 'Please choose a time'),
    viewingType: z.enum(VIEWING_TYPES, 'Please choose an in-person or video viewing'),
    unitId: optionalUnit,
    guests: z.coerce.number().int().min(1, 'At least one guest').max(6, 'Up to six guests').optional().default(1),
    message: z.string().trim().max(1000, 'Please keep your note under 1,000 characters').optional().default(''),
    consent,
    company_website: honeypot,
  });
}

export const viewingSchema = createViewingSchema(0);

export const reservationSchema = z.object({
  unitId: unitCode,
  name,
  email,
  phone,
  country: z.string().trim().min(2, 'Please enter your country of residence').max(80),
  financing: z.enum(FINANCING, 'Please choose how you plan to finance the purchase'),
  message: z.string().trim().max(1000, 'Please keep your note under 1,000 characters').optional().default(''),
  acknowledge: z
    .boolean()
    .refine((v) => v === true, 'Please confirm you understand this is a request, not a confirmed reservation'),
  consent,
  company_website: honeypot,
});

export type InquiryInput = z.input<typeof inquirySchema>;
export type InquiryData = z.output<typeof inquirySchema>;
export type ViewingData = z.output<typeof viewingSchema>;
export type ReservationData = z.output<typeof reservationSchema>;

export type FieldErrors = Record<string, string>;

export function firstErrors(error: z.ZodError): FieldErrors {
  const flat = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  const out: FieldErrors = {};
  for (const [k, v] of Object.entries(flat)) if (v && v.length) out[k] = v[0];
  const form = z.flattenError(error).formErrors;
  if (form.length && !out._form) out._form = form[0];
  return out;
}
