import { getInventoryProvider } from '@/lib/inventory';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const inventory = await getInventoryProvider().getInventory();
  return Response.json(inventory, { headers: { 'Cache-Control': 'no-store' } });
}
