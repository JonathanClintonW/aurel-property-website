import { createHmac, randomInt } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export type SubmissionKind = 'inquiry' | 'viewing' | 'reservation';

export interface SubmissionMeta {
  ip: string;
  userAgent: string;
}

export interface SubmissionRecord {
  reference: string;
  kind: SubmissionKind;
  receivedAt: string;
  data: Record<string, unknown>;
  meta: SubmissionMeta;
  context?: Record<string, unknown>;
}

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

export function newReference(): string {
  let s = '';
  for (let i = 0; i < 5; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `AUR-${s}`;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? 'local';
}

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 8;
const hits = new Map<string, number[]>();

export function rateLimit(ip: string, now = Date.now()): { ok: boolean; retryAfter: number } {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(ip, recent);
    return { ok: false, retryAfter: Math.ceil((WINDOW_MS - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}

function fileStoreEnabled(): boolean {
  return (process.env.SUBMISSIONS_FILE_STORE ?? 'true').toLowerCase() !== 'false';
}

async function writeToFile(record: SubmissionRecord): Promise<boolean> {
  if (!fileStoreEnabled()) return false;
  try {
    const dir = resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.SUBMISSIONS_DIR || '.data');
    await mkdir(dir, { recursive: true });
    const file = record.kind === 'inquiry' ? 'inquiries' : `${record.kind}s`;
    await appendFile(join(/*turbopackIgnore: true*/ dir, `${file}.jsonl`), `${JSON.stringify(record)}\n`, 'utf8');
    return true;
  } catch (err) {
    console.error('[aurel] could not write submission to file store', err);
    return false;
  }
}

function summary(record: SubmissionRecord): string {
  const d = record.data as Record<string, string | undefined>;
  const label = record.kind === 'viewing' ? 'Viewing request' : record.kind === 'reservation' ? 'Reservation request' : 'Sales inquiry';
  const unit = d.unitId ? ` · Residence ${d.unitId}` : '';
  const when = record.kind === 'viewing' && d.date ? ` · ${d.date} ${d.time ?? ''}` : '';
  return `${label} ${record.reference}${unit}${when} — ${d.name ?? ''} <${d.email ?? ''}>`;
}

async function sendWebhook(record: SubmissionRecord): Promise<boolean> {
  const url = process.env.SALES_WEBHOOK_URL;
  if (!url) return false;
  const body = JSON.stringify({ text: summary(record), ...record });
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'User-Agent': 'aurel-sales-webhook/1.0' };
  const secret = process.env.SALES_WEBHOOK_SECRET;
  if (secret) headers['X-Aurel-Signature'] = `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
  try {
    const res = await fetch(url, { method: 'POST', headers, body, signal: AbortSignal.timeout(6000) });
    if (!res.ok) console.error(`[aurel] sales webhook responded ${res.status}`);
    return res.ok;
  } catch (err) {
    console.error('[aurel] sales webhook failed', err);
    return false;
  }
}

export async function recordSubmission(
  kind: SubmissionKind,
  data: Record<string, unknown>,
  meta: SubmissionMeta,
  context?: Record<string, unknown>,
): Promise<{ ok: true; reference: string } | { ok: false }> {
  const { company_website: _honeypot, ...clean } = data;
  const record: SubmissionRecord = {
    reference: newReference(),
    kind,
    receivedAt: new Date().toISOString(),
    data: clean,
    meta,
    context,
  };
  const [stored, sent] = await Promise.all([writeToFile(record), sendWebhook(record)]);
  return stored || sent ? { ok: true, reference: record.reference } : { ok: false };
}
