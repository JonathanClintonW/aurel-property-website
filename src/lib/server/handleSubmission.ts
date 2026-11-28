import type { z } from 'zod';
import { firstErrors } from '@/lib/forms/schemas';
import { getInventoryProvider } from '@/lib/inventory';
import { clientIp, newReference, rateLimit, recordSubmission, type SubmissionKind } from './submissions';

export type ParseResult<T> = { ok: true; data: T; ip: string; userAgent: string } | { ok: false; response: Response };

export async function parseSubmission<S extends z.ZodType>(req: Request, schema: S): Promise<ParseResult<z.output<S>>> {
  const ip = clientIp(req);
  const userAgent = req.headers.get('user-agent')?.slice(0, 300) ?? '';
  const limit = rateLimit(ip);
  if (!limit.ok) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, message: 'Too many requests. Please wait a few minutes and try again.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
      ),
    };
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return { ok: false, response: Response.json({ ok: false, message: 'The request could not be read.' }, { status: 400 }) };
  }
  if (body && typeof body === 'object' && typeof (body as Record<string, unknown>).company_website === 'string' && (body as Record<string, string>).company_website.trim() !== '') {
    return { ok: false, response: Response.json({ ok: true, reference: newReference(), status: 'received' }) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: Response.json(
        { ok: false, message: 'Please check the highlighted fields.', fieldErrors: firstErrors(parsed.error) },
        { status: 400 },
      ),
    };
  }
  return { ok: true, data: parsed.data, ip, userAgent };
}

export async function unitExists(unitId: string | undefined): Promise<boolean> {
  if (!unitId) return true;
  const inv = await getInventoryProvider().getInventory();
  return inv.units.some((u) => u.unitId === unitId);
}

export function unknownUnitResponse(): Response {
  return Response.json(
    { ok: false, message: 'Please check the highlighted fields.', fieldErrors: { unitId: 'This residence does not exist.' } },
    { status: 400 },
  );
}

export async function storeOrFail(
  kind: SubmissionKind,
  data: Record<string, unknown>,
  ip: string,
  userAgent: string,
  context?: Record<string, unknown>,
): Promise<{ ok: true; reference: string } | { ok: false; response: Response }> {
  const result = await recordSubmission(kind, data, { ip, userAgent }, context);
  if (!result.ok) {
    return {
      ok: false,
      response: Response.json(
        {
          ok: false,
          message: 'We could not record your request right now. Please try again shortly or contact the sales gallery directly.',
        },
        { status: 503 },
      ),
    };
  }
  return { ok: true, reference: result.reference };
}
