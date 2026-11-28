import { createViewingSchema } from '@/lib/forms/schemas';
import { parseSubmission, storeOrFail, unitExists, unknownUnitResponse } from '@/lib/server/handleSubmission';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = createViewingSchema(1);

export async function POST(req: Request) {
  const parsed = await parseSubmission(req, schema);
  if (!parsed.ok) return parsed.response;
  if (!(await unitExists(parsed.data.unitId || undefined))) return unknownUnitResponse();
  const stored = await storeOrFail('viewing', parsed.data, parsed.ip, parsed.userAgent);
  if (!stored.ok) return stored.response;
  return Response.json({
    ok: true,
    reference: stored.reference,
    status: 'requested',
    message:
      parsed.data.viewingType === 'video'
        ? 'Your video viewing request is in. We will confirm the time and send a call link by email.'
        : 'Your viewing request is in. We will confirm the appointment at the sales gallery by email.',
  });
}
