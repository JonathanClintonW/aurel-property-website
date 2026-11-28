import { getInventoryProvider } from '@/lib/inventory';
import { buildUnitBrochure } from '@/lib/server/brochure';

export const runtime = 'nodejs';

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const inv = await getInventoryProvider().getInventory();
  const unit = inv.units.find((u) => u.unitId === code.toUpperCase());
  if (!unit) return Response.json({ ok: false, message: 'Residence not found' }, { status: 404 });
  const bytes = await buildUnitBrochure(unit, inv.building);
  const inline = new URL(req.url).searchParams.get('inline') === '1';
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="AUREL-Residence-${unit.code}-brochure.pdf"`,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'public, max-age=600',
    },
  });
}
