import { getInventoryProvider } from '@/lib/inventory';
import { formatArea } from '@/lib/format';
import { unitPlanSvg } from '@/lib/plan/planSvg';

export const runtime = 'nodejs';

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const inv = await getInventoryProvider().getInventory();
  const unit = inv.units.find((u) => u.unitId === code.toUpperCase());
  if (!unit) return Response.json({ ok: false, message: 'Residence not found' }, { status: 404 });
  const svg = unitPlanSvg(unit.layout.template, unit.layout.unit, {
    theme: 'light',
    labels: true,
    areas: true,
    dimensions: true,
    standalone: true,
    width: 1600,
    title: `Residence ${unit.code}`,
    subtitle: `${unit.typeLabel} · Level ${unit.level} · ${formatArea(unit.interiorArea)} interior + ${formatArea(unit.balconyArea)} balcony`,
    ariaLabel: `Floor plan of Residence ${unit.code}`,
  });
  const inline = new URL(req.url).searchParams.get('inline') === '1';
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="AUREL-Residence-${unit.code}-plan.svg"`,
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
