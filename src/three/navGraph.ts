import type { TemplateId } from '@/lib/architecture/constants';
import { getFloorLayout, type Room } from '@/lib/architecture/layouts';

interface Edge {
  to: string;
  point: [number, number];
  door?: string;
}

const cache = new Map<string, Map<string, Edge[]>>();

function shared(a: Room, b: Room): [number, number] | null {
  const A = a.rect;
  const B = b.rect;
  const eps = 0.01;
  if (Math.abs(A.x1 - B.x0) < eps || Math.abs(A.x0 - B.x1) < eps) {
    const x = Math.abs(A.x1 - B.x0) < eps ? A.x1 : A.x0;
    const z0 = Math.max(A.z0, B.z0);
    const z1 = Math.min(A.z1, B.z1);
    if (z1 - z0 > 0.8) return [x, (z0 + z1) / 2];
  }
  if (Math.abs(A.z1 - B.z0) < eps || Math.abs(A.z0 - B.z1) < eps) {
    const z = Math.abs(A.z1 - B.z0) < eps ? A.z1 : A.z0;
    const x0 = Math.max(A.x0, B.x0);
    const x1 = Math.min(A.x1, B.x1);
    if (x1 - x0 > 0.8) return [(x0 + x1) / 2, z];
  }
  return null;
}

export function unitGraph(template: TemplateId, unitId: string): Map<string, Edge[]> {
  const key = `${template}:${unitId}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const layout = getFloorLayout(template);
  const unit = layout.units.find((u) => u.id === unitId)!;
  const rooms = [...unit.rooms, ...unit.balconies];
  const g = new Map<string, Edge[]>(rooms.map((r) => [r.id, []]));
  const link = (a: string, b: string, point: [number, number], door?: string) => {
    g.get(a)?.push({ to: b, point, door });
    g.get(b)?.push({ to: a, point, door });
  };
  for (let i = 0; i < unit.rooms.length; i++) {
    for (let j = i + 1; j < unit.rooms.length; j++) {
      const a = unit.rooms[i];
      const b = unit.rooms[j];
      if (a.zone !== b.zone) continue;
      const forcedWall = layout.walls.some((w) => w.rooms.includes(a.id) && w.rooms.includes(b.id));
      if (forcedWall) continue;
      const p = shared(a, b);
      if (p) link(a.id, b.id, p);
    }
  }
  for (const d of layout.doors) {
    if (d.unit !== unitId || d.kind === 'entry') continue;
    const p: [number, number] = d.axis === 'x' ? [d.center, d.line] : [d.line, d.center];
    link(d.rooms[0], d.rooms[1], p, d.id);
  }
  for (const g2 of layout.glazing) {
    if (!g2.slider || g2.unit !== unitId) continue;
    const bal = unit.balconies.find((b) => {
      const r = b.rect;
      return g2.axis === 'x' ? Math.abs(r.z0 - g2.line) < 0.01 || Math.abs(r.z1 - g2.line) < 0.01 : Math.abs(r.x0 - g2.line) < 0.01 || Math.abs(r.x1 - g2.line) < 0.01;
    });
    if (!bal) continue;
    const mid = (g2.from + g2.to) / 2;
    link(g2.room, bal.id, g2.axis === 'x' ? [mid, g2.line] : [g2.line, mid]);
  }
  cache.set(key, g);
  return g;
}

export function findPath(template: TemplateId, unitId: string, from: string, to: string): { points: Array<[number, number]>; doors: string[] } | null {
  if (from === to) return { points: [], doors: [] };
  const g = unitGraph(template, unitId);
  const prev = new Map<string, { node: string; edge: Edge }>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const n = queue.shift()!;
    if (n === to) break;
    for (const e of g.get(n) ?? []) {
      if (seen.has(e.to)) continue;
      seen.add(e.to);
      prev.set(e.to, { node: n, edge: e });
      queue.push(e.to);
    }
  }
  if (!prev.has(to)) return null;
  const points: Array<[number, number]> = [];
  const doors: string[] = [];
  let cur = to;
  while (cur !== from) {
    const p = prev.get(cur)!;
    points.unshift(p.edge.point);
    if (p.edge.door) doors.unshift(p.edge.door);
    cur = p.node;
  }
  return { points, doors };
}
