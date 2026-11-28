import { inquirySchema } from '@/lib/forms/schemas';
import { parseSubmission, storeOrFail, unitExists, unknownUnitResponse } from '@/lib/server/handleSubmission';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const parsed = await parseSubmission(req, inquirySchema);
  if (!parsed.ok) return parsed.response;
  if (!(await unitExists(parsed.data.unitId || undefined))) return unknownUnitResponse();
  const stored = await storeOrFail('inquiry', parsed.data, parsed.ip, parsed.userAgent);
  if (!stored.ok) return stored.response;
  return Response.json({
    ok: true,
    reference: stored.reference,
    status: 'received',
    message: 'Thank you. A member of the AUREL sales team will be in touch within one business day.',
  });
}
