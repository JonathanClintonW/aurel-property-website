import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import { FLOOR_H, LOBBY_H, RESIDENTIAL_FLOORS } from '../architecture/constants';
import { AVAILABILITY_LABEL, ORIENTATION_LABEL, formatArea, formatBaths, formatPrice } from '../format';
import type { Availability, Building, Unit } from '../inventory/types';
import { MORTGAGE_DEFAULTS, calculateMortgage } from '../mortgage';
import { getUnitPlanGeometry } from '../plan/planGeometry';
import { fitLabel } from '../plan/planSvg';

const W = 595.28;
const H = 841.89;
const M = 48;

const c = (r: number, g: number, b: number) => rgb(r / 255, g / 255, b / 255);
const OBSIDIAN = c(16, 17, 16);
const IVORY = c(245, 242, 235);
const PAPER = c(250, 248, 243);
const CHAMPAGNE = c(196, 164, 124);
const CHAMPAGNE_DEEP = c(156, 127, 88);
const STONE = c(140, 145, 141);
const INK = c(29, 32, 30);
const MUTED = c(107, 112, 108);
const STATUS: Record<Availability, RGB> = { available: c(111, 176, 138), reserved: c(224, 168, 78), sold: c(154, 127, 127) };

const WIN_EXTRA = new Set(Array.from('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'));

export function pdfSafe(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if ((code >= 32 && code < 127) || (code >= 160 && code <= 255) || WIN_EXTRA.has(ch)) return ch;
      if (ch === '→') return '->';
      return '-';
    })
    .join('');
}

interface Fonts {
  serif: PDFFont;
  serifItalic: PDFFont;
  sans: PDFFont;
  sansBold: PDFFont;
}

function width(text: string, font: PDFFont, size: number, tracking = 0): number {
  const t = pdfSafe(text);
  return font.widthOfTextAtSize(t, size) + Math.max(0, t.length - 1) * tracking;
}

function draw(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  opts: { font: PDFFont; size: number; color: RGB; tracking?: number; align?: 'left' | 'right' | 'center'; opacity?: number },
) {
  const t = pdfSafe(text);
  const tracking = opts.tracking ?? 0;
  const w = width(t, opts.font, opts.size, tracking);
  let cx = opts.align === 'right' ? x - w : opts.align === 'center' ? x - w / 2 : x;
  if (!tracking) {
    page.drawText(t, { x: cx, y, size: opts.size, font: opts.font, color: opts.color, opacity: opts.opacity });
    return w;
  }
  for (const ch of Array.from(t)) {
    page.drawText(ch, { x: cx, y, size: opts.size, font: opts.font, color: opts.color, opacity: opts.opacity });
    cx += opts.font.widthOfTextAtSize(ch, opts.size) + tracking;
  }
  return w;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function paragraph(page: PDFPage, text: string, x: number, y: number, maxWidth: number, font: PDFFont, size: number, color: RGB, leading = 1.45): number {
  const lines = wrap(text, font, size, maxWidth);
  lines.forEach((l, i) => page.drawText(l, { x, y: y - i * size * leading, size, font, color }));
  return y - lines.length * size * leading;
}

function monogram(page: PDFPage, x: number, y: number, size: number, color: RGB) {
  const s = size / 32;
  const P = (px: number, py: number) => ({ x: x + px * s, y: y + (32 - py) * s });
  const seg = (a: [number, number], b: [number, number]) =>
    page.drawLine({ start: P(a[0], a[1]), end: P(b[0], b[1]), thickness: 0.9, color });
  seg([4, 29], [16, 3]);
  seg([16, 3], [28, 29]);
  seg([9.2, 18], [22.8, 18]);
  seg([12.4, 29], [12.4, 22.5]);
  let prev: [number, number] = [12.4, 22.5];
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    const qx = (1 - t) * (1 - t) * 12.4 + 2 * (1 - t) * t * 16 + t * t * 19.6;
    const qy = (1 - t) * (1 - t) * 22.5 + 2 * (1 - t) * t * 19.5 + t * t * 22.5;
    seg(prev, [qx, qy]);
    prev = [qx, qy];
  }
  seg([19.6, 22.5], [19.6, 29]);
}

function statusMarker(page: PDFPage, status: Availability, x: number, y: number, size: number) {
  const color = STATUS[status];
  if (status === 'available') page.drawCircle({ x: x + size / 2, y: y + size / 2, size: size / 2, color });
  else if (status === 'reserved') page.drawRectangle({ x, y, width: size, height: size, color });
  else page.drawRectangle({ x: x + size / 2, y: y - size * 0.2, width: size * 0.85, height: size * 0.85, color, rotate: degrees(45) });
}

function coverPage(doc: PDFDocument, f: Fonts, unit: Unit, building: Building) {
  const page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: OBSIDIAN });
  for (let gx = M; gx < W; gx += 49.9) page.drawLine({ start: { x: gx, y: 0 }, end: { x: gx, y: H }, thickness: 0.4, color: IVORY, opacity: 0.045 });
  for (let gy = 40; gy < H; gy += 49.9) page.drawLine({ start: { x: 0, y: gy }, end: { x: W, y: gy }, thickness: 0.4, color: IVORY, opacity: 0.045 });

  monogram(page, M, H - 84, 26, CHAMPAGNE);
  draw(page, 'AUREL', M + 38, H - 74, { font: f.serif, size: 19, color: IVORY, tracking: 7 });
  draw(page, building.tagline.toUpperCase(), W - M, H - 72, { font: f.sansBold, size: 6.5, color: STONE, tracking: 2, align: 'right' });
  page.drawLine({ start: { x: M, y: H - 100 }, end: { x: W - M, y: H - 100 }, thickness: 0.6, color: CHAMPAGNE, opacity: 0.8 });

  const ex = W - M - 92;
  const ey = 170;
  const eh = 500;
  const total = LOBBY_H + RESIDENTIAL_FLOORS * FLOOR_H + 5.2;
  const k = eh / total;
  page.drawRectangle({ x: ex, y: ey, width: 92, height: LOBBY_H * k, borderColor: STONE, borderWidth: 0.5, opacity: 0, borderOpacity: 0.7 });
  for (let l = 1; l <= RESIDENTIAL_FLOORS; l++) {
    const y0 = ey + (LOBBY_H + (l - 1) * FLOOR_H) * k;
    const isUnit = l === unit.level;
    page.drawRectangle({
      x: ex,
      y: y0,
      width: 92,
      height: FLOOR_H * k,
      color: isUnit ? CHAMPAGNE : OBSIDIAN,
      opacity: isUnit ? 0.9 : 1,
      borderColor: isUnit ? CHAMPAGNE : STONE,
      borderWidth: 0.5,
      borderOpacity: isUnit ? 1 : 0.55,
    });
    if (isUnit) {
      page.drawLine({ start: { x: ex - 34, y: y0 + (FLOOR_H * k) / 2 }, end: { x: ex - 4, y: y0 + (FLOOR_H * k) / 2 }, thickness: 0.6, color: CHAMPAGNE });
      draw(page, `L${l}`, ex - 38, y0 + (FLOOR_H * k) / 2 - 3, { font: f.sansBold, size: 8, color: CHAMPAGNE, align: 'right', tracking: 1 });
    }
  }
  const roofY = ey + (LOBBY_H + RESIDENTIAL_FLOORS * FLOOR_H) * k;
  page.drawRectangle({ x: ex + 8, y: roofY, width: 76, height: 5.2 * k, borderColor: STONE, borderWidth: 0.5, borderOpacity: 0.7, opacity: 0 });
  page.drawLine({ start: { x: ex - 24, y: ey }, end: { x: ex + 116, y: ey }, thickness: 0.6, color: STONE, opacity: 0.8 });
  draw(page, 'SOUTH ELEVATION', ex + 46, ey - 16, { font: f.sansBold, size: 6, color: STONE, tracking: 1.6, align: 'center' });

  const orientation = ORIENTATION_LABEL[unit.orientation].toUpperCase();
  draw(page, `LEVEL ${unit.level}  ·  ${orientation} ASPECT`, M, 560, { font: f.sansBold, size: 7.5, color: CHAMPAGNE, tracking: 2.2 });
  draw(page, 'Residence', M, 498, { font: f.serif, size: 56, color: IVORY });
  draw(page, unit.code, M, 430, { font: f.serif, size: 78, color: IVORY });
  draw(page, unit.typeLabel, M, 398, { font: f.serifItalic, size: 21, color: CHAMPAGNE });
  paragraph(page, unit.viewDescription, M, 374, 300, f.sans, 9.5, STONE);

  const stats: Array<[string, string]> = [
    ['INTERIOR', formatArea(unit.interiorArea)],
    ['BALCONY', formatArea(unit.balconyArea)],
    ['TOTAL', formatArea(unit.totalArea)],
    ['BEDROOMS', String(unit.bedrooms)],
    ['BATHROOMS', formatBaths(unit.bathrooms)],
  ];
  const colW = (W - 2 * M - 120) / 5;
  page.drawLine({ start: { x: M, y: 330 }, end: { x: W - M - 120, y: 330 }, thickness: 0.5, color: IVORY, opacity: 0.2 });
  stats.forEach(([label, value], i) => {
    const x = M + i * colW;
    draw(page, label, x, 312, { font: f.sansBold, size: 6, color: STONE, tracking: 1.6 });
    draw(page, value, x, 290, { font: f.serif, size: 15, color: IVORY });
  });
  page.drawLine({ start: { x: M, y: 276 }, end: { x: W - M - 120, y: 276 }, thickness: 0.5, color: IVORY, opacity: 0.2 });

  const monthly = calculateMortgage({ price: unit.price, ...MORTGAGE_DEFAULTS }).monthly;
  draw(page, 'INDICATIVE PRICE (SAMPLE)', M, 246, { font: f.sansBold, size: 6.5, color: STONE, tracking: 1.8 });
  draw(page, formatPrice(unit.price, unit.currency), M, 214, { font: f.serif, size: 34, color: IVORY });
  draw(page, `Est. ${formatPrice(monthly, unit.currency)} per month with ${MORTGAGE_DEFAULTS.downPaymentPct}% down at ${MORTGAGE_DEFAULTS.annualRatePct}% over ${MORTGAGE_DEFAULTS.years} years`, M, 196, {
    font: f.sans,
    size: 8,
    color: STONE,
  });
  statusMarker(page, unit.availability, M, 166, 7);
  draw(page, AVAILABILITY_LABEL[unit.availability].toUpperCase(), M + 14, 166, { font: f.sansBold, size: 7.5, color: STATUS[unit.availability], tracking: 2 });

  page.drawLine({ start: { x: M, y: 100 }, end: { x: W - M, y: 100 }, thickness: 0.5, color: IVORY, opacity: 0.2 });
  draw(page, `${building.address}, ${building.district}, ${building.city}`.toUpperCase(), M, 82, { font: f.sansBold, size: 6.5, color: IVORY, tracking: 1.4 });
  paragraph(page, building.sampleNotice, M, 66, W - 2 * M, f.sans, 7, STONE, 1.4);
}

function planPage(doc: PDFDocument, f: Fonts, unit: Unit, building: Building) {
  const page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: PAPER });
  monogram(page, M, H - 66, 16, CHAMPAGNE_DEEP);
  draw(page, 'AUREL', M + 24, H - 61, { font: f.serif, size: 12, color: INK, tracking: 4.5 });
  draw(page, `RESIDENCE ${unit.code}  —  FLOOR PLAN`, W - M, H - 60, { font: f.sansBold, size: 6.5, color: MUTED, tracking: 1.8, align: 'right' });
  page.drawLine({ start: { x: M, y: H - 78 }, end: { x: W - M, y: H - 78 }, thickness: 0.5, color: CHAMPAGNE_DEEP });

  const g = getUnitPlanGeometry(unit.layout.template, unit.layout.unit, { pad: 0.6 });
  const vb = g.viewBox;
  const areaTop = H - 104;
  const areaBottom = 372;
  const areaW = W - 2 * M;
  const areaH = areaTop - areaBottom;
  const s = Math.min(areaW / vb.w, areaH / vb.h);
  const ox = M + (areaW - vb.w * s) / 2;
  const oy = areaTop - (areaH - vb.h * s) / 2;
  const X = (x: number) => ox + (x - vb.x) * s;
  const Y = (y: number) => oy - (y - vb.y) * s;
  const rect = (x0: number, y0: number, x1: number, y1: number) => ({ x: X(x0), y: Y(y1), width: (x1 - x0) * s, height: (y1 - y0) * s });

  for (const r of g.rooms) page.drawRectangle({ ...rect(r.rect.x0, r.rect.z0, r.rect.x1, r.rect.z1), color: c(255, 254, 251), borderColor: INK, borderWidth: 0.2, borderOpacity: 0.15 });
  for (const b of g.balconies) {
    page.drawRectangle({ ...rect(b.rect.x0, b.rect.z0, b.rect.x1, b.rect.z1), color: CHAMPAGNE, opacity: 0.1 });
    const pts: Array<[number, number, number, number]> = [
      [b.rect.x0, b.rect.z0, b.rect.x1, b.rect.z0],
      [b.rect.x1, b.rect.z0, b.rect.x1, b.rect.z1],
      [b.rect.x1, b.rect.z1, b.rect.x0, b.rect.z1],
      [b.rect.x0, b.rect.z1, b.rect.x0, b.rect.z0],
    ];
    for (const [a, bb, cc, d] of pts) page.drawLine({ start: { x: X(a), y: Y(bb) }, end: { x: X(cc), y: Y(d) }, thickness: 0.6, color: CHAMPAGNE_DEEP, dashArray: [2.5, 1.5] });
  }
  for (const gl of g.glazing) {
    page.drawRectangle({ ...rect(gl.x0, gl.y0, gl.x1, gl.y1), color: STONE, opacity: 0.25, borderColor: MUTED, borderWidth: 0.35 });
  }
  for (const w of g.walls) page.drawRectangle({ ...rect(w.x0, w.y0, w.x1, w.y1), color: INK });
  for (const d of g.doors) {
    if (d.kind === 'lift') continue;
    page.drawLine({ start: { x: X(d.hinge.x), y: Y(d.hinge.y) }, end: { x: X(d.open.x), y: Y(d.open.y) }, thickness: 0.7, color: INK, opacity: 0.7 });
    const a0 = Math.atan2(d.closed.y - d.hinge.y, d.closed.x - d.hinge.x);
    let a1 = Math.atan2(d.open.y - d.hinge.y, d.open.x - d.hinge.x);
    let delta = a1 - a0;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    a1 = a0 + delta;
    let px = d.closed.x;
    let py = d.closed.y;
    for (let i = 1; i <= 10; i++) {
      const a = a0 + (delta * i) / 10;
      const nx = d.hinge.x + Math.cos(a) * d.radius;
      const ny = d.hinge.y + Math.sin(a) * d.radius;
      page.drawLine({ start: { x: X(px), y: Y(py) }, end: { x: X(nx), y: Y(ny) }, thickness: 0.3, color: INK, opacity: 0.5 });
      px = nx;
      py = ny;
    }
  }
  for (const r of [...g.rooms, ...g.balconies]) {
    if (!r.label) continue;
    const label = r.label.toUpperCase();
    const fit = fitLabel(r.rect, label, 0.32);
    const size = Math.max(4.2, Math.min(7.5, fit.size * s * 0.95));
    const sub = `${r.area.toFixed(1)} m²`;
    const subSize = Math.max(3.8, size * 0.82);
    const cx = X(fit.x);
    const cy = Y(fit.y);
    const lw = width(label, f.sansBold, size, size * 0.12);
    const sw = width(sub, f.sans, subSize);
    if (fit.rotate) {
      const t = pdfSafe(label);
      page.drawText(t, { x: cx + size * 0.2, y: cy - lw / 2, size, font: f.sansBold, color: INK, rotate: degrees(90) });
      page.drawText(sub, { x: cx + size * 0.2 + subSize * 1.3, y: cy - sw / 2, size: subSize, font: f.sans, color: MUTED, rotate: degrees(90) });
    } else {
      draw(page, label, cx, cy + 1, { font: f.sansBold, size, color: INK, tracking: size * 0.12, align: 'center' });
      draw(page, sub, cx, cy - subSize - 1.5, { font: f.sans, size: subSize, color: MUTED, align: 'center' });
    }
  }
  const nx = W - M - 14;
  const ny = areaTop - 14;
  page.drawCircle({ x: nx, y: ny, size: 11, borderColor: MUTED, borderWidth: 0.5, opacity: 0 });
  page.drawSvgPath('M 0 -9 L 4 6 L 0 3 L -4 6 Z', { x: nx, y: ny, color: CHAMPAGNE_DEEP });
  draw(page, 'N', nx, ny + 14, { font: f.sansBold, size: 7, color: INK, align: 'center' });
  const sbx = M;
  const sby = areaBottom - 6;
  for (let i = 0; i < 5; i++) page.drawRectangle({ x: sbx + i * s, y: sby, width: s, height: 3, color: i % 2 === 0 ? INK : PAPER, borderColor: INK, borderWidth: 0.4 });
  [0, 1, 2, 5].forEach((v) => draw(page, v === 5 ? '5 m' : String(v), sbx + v * s, sby - 9, { font: f.sans, size: 6, color: MUTED, align: 'center' }));

  const tableTop = 336;
  draw(page, 'SPECIFICATION', M, tableTop, { font: f.sansBold, size: 7, color: CHAMPAGNE_DEEP, tracking: 2 });
  const monthly = calculateMortgage({ price: unit.price, ...MORTGAGE_DEFAULTS }).monthly;
  const rows: Array<[string, string]> = [
    ['Residence', unit.code],
    ['Level', `${unit.level}  (+${unit.elevation.toFixed(1)} m)`],
    ['Type', unit.typeLabel],
    ['Bedrooms', String(unit.bedrooms)],
    ['Bathrooms', formatBaths(unit.bathrooms)],
    ['Interior area', formatArea(unit.interiorArea)],
    ['Balcony area', formatArea(unit.balconyArea)],
    ['Total area', formatArea(unit.totalArea)],
    ['Aspect', ORIENTATION_LABEL[unit.orientation]],
    ['Status', AVAILABILITY_LABEL[unit.availability]],
    ['Price (sample)', formatPrice(unit.price, unit.currency)],
    ['Price per m²', formatPrice(unit.pricePerSqm, unit.currency)],
    ['Est. monthly', `${formatPrice(monthly, unit.currency)}*`],
  ];
  const colX = M;
  const colW = 250;
  let y = tableTop - 18;
  for (const [k, v] of rows) {
    draw(page, k, colX, y, { font: f.sans, size: 8, color: MUTED });
    draw(page, v, colX + colW, y, { font: f.sansBold, size: 8, color: INK, align: 'right' });
    page.drawLine({ start: { x: colX, y: y - 5 }, end: { x: colX + colW, y: y - 5 }, thickness: 0.3, color: INK, opacity: 0.12 });
    y -= 17;
  }
  draw(page, `* ${MORTGAGE_DEFAULTS.downPaymentPct}% down payment, ${MORTGAGE_DEFAULTS.annualRatePct}% fixed, ${MORTGAGE_DEFAULTS.years} years. Illustrative estimate only.`, colX, y - 2, {
    font: f.sans,
    size: 6,
    color: MUTED,
  });

  const rx = M + colW + 36;
  const rw = W - M - rx;
  draw(page, 'FEATURES', rx, tableTop, { font: f.sansBold, size: 7, color: CHAMPAGNE_DEEP, tracking: 2 });
  let fy = tableTop - 18;
  for (const feat of unit.features) {
    page.drawRectangle({ x: rx, y: fy + 2, width: 3, height: 3, color: CHAMPAGNE_DEEP });
    fy = paragraph(page, feat, rx + 10, fy, rw - 10, f.sans, 8, INK, 1.35) - 4;
  }
  fy -= 8;
  draw(page, 'ROOM SCHEDULE', rx, fy, { font: f.sansBold, size: 7, color: CHAMPAGNE_DEEP, tracking: 2 });
  fy -= 16;
  const schedule = [...g.rooms, ...g.balconies].filter((r) => r.label);
  const half = Math.ceil(schedule.length / 2);
  const cw = (rw - 12) / 2;
  schedule.forEach((r, i) => {
    const col = i < half ? 0 : 1;
    const row = i < half ? i : i - half;
    const x = rx + col * (cw + 12);
    const yy = fy - row * 13;
    draw(page, r.label, x, yy, { font: f.sans, size: 7, color: INK });
    draw(page, `${r.area.toFixed(1)} m²`, x + cw, yy, { font: f.sans, size: 7, color: MUTED, align: 'right' });
  });

  page.drawLine({ start: { x: M, y: 64 }, end: { x: W - M, y: 64 }, thickness: 0.4, color: INK, opacity: 0.2 });
  paragraph(
    page,
    `${building.sampleNotice} Floor plans are indicative, not to scale for construction, and may change. Areas are gross internal areas.`,
    M,
    50,
    W - 2 * M,
    f.sans,
    6.5,
    MUTED,
    1.4,
  );
  draw(page, '2 / 2', W - M, 26, { font: f.sans, size: 6, color: MUTED, align: 'right' });
}

export async function buildUnitBrochure(unit: Unit, building: Building): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`AUREL Residence ${unit.code} — Brochure`);
  doc.setAuthor(building.developer);
  doc.setSubject(`${unit.typeLabel}, Level ${unit.level}. Sample data for demonstration.`);
  doc.setKeywords(['AUREL', 'residence', unit.code, 'brochure', 'sample']);
  doc.setCreator('AUREL Showroom');
  doc.setProducer('AUREL Showroom');
  const fonts: Fonts = {
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    serifItalic: await doc.embedFont(StandardFonts.TimesRomanItalic),
    sans: await doc.embedFont(StandardFonts.Helvetica),
    sansBold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  coverPage(doc, fonts, unit, building);
  planPage(doc, fonts, unit, building);
  return doc.save();
}
