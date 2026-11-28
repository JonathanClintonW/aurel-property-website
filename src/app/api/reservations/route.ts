import { reservationSchema } from '@/lib/forms/schemas';
import { getInventoryProvider } from '@/lib/inventory';
import { parseSubmission, storeOrFail, unitExists, unknownUnitResponse } from '@/lib/server/handleSubmission';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const parsed = await parseSubmission(req, reservationSchema);
  if (!parsed.ok) return parsed.response;
  const data = parsed.data;
  if (!(await unitExists(data.unitId))) return unknownUnitResponse();
  const provider = getInventoryProvider();
  const result = await provider.requestReservation({ unitId: data.unitId, name: data.name, email: data.email, phone: data.phone });
  if (result.status === 'unavailable') {
    return Response.json(
      { ok: false, status: result.status, availability: result.availability, message: result.message },
      { status: 409 },
    );
  }
  const stored = await storeOrFail('reservation', data, parsed.ip, parsed.userAgent, {
    provider: provider.id,
    providerStatus: result.status,
    availabilityAtRequest: result.availability,
  });
  if (!stored.ok) return stored.response;
  return Response.json({
    ok: true,
    reference: stored.reference,
    status: result.status,
    availability: result.availability,
    message: result.message,
  });
}
