import * as THREE from 'three';

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: false })!;
  return [c, ctx];
}

function clouds(ctx: CanvasRenderingContext2D, size: number, cells: number, alpha: number, seed: number, light = '#ffffff', dark = '#000000') {
  const rand = mulberry(seed);
  const [small, sctx] = makeCanvas(cells);
  const img = sctx.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) {
    const v = rand();
    img.data[i * 4] = 255;
    img.data[i * 4 + 1] = 255;
    img.data[i * 4 + 2] = 255;
    img.data[i * 4 + 3] = Math.round(v * 255);
  }
  sctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'source-over';
  const tint = (color: string, op: GlobalCompositeOperation) => {
    const [tc, tctx] = makeCanvas(cells);
    tctx.drawImage(small, 0, 0);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = color;
    tctx.fillRect(0, 0, cells, cells);
    ctx.globalCompositeOperation = op;
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) ctx.drawImage(tc, ox * size, oy * size, size, size);
  };
  tint(light, 'soft-light');
  ctx.globalAlpha = alpha * 0.6;
  tint(dark, 'multiply');
  ctx.restore();
}

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, color: string, alpha: number, seed: number, rmin = 0.5, rmax = 1.5) {
  const rand = mulberry(seed);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.4 + rand() * 0.6);
    const r = rmin + rand() * (rmax - rmin);
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function finish(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

export function travertineTexture(size: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  const rand = mulberry(11);
  ctx.fillStyle = '#ddd2c0';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const y = rand() * size;
    const h = 1 + rand() * size * 0.03;
    ctx.globalAlpha = 0.05 + rand() * 0.12;
    ctx.fillStyle = rand() > 0.5 ? '#f1e8d9' : '#b9a98f';
    ctx.fillRect(0, y, size, h);
  }
  ctx.globalAlpha = 1;
  clouds(ctx, size, 24, 0.35, 12, '#fff6e6', '#8f7c62');
  const pr = mulberry(13);
  ctx.fillStyle = '#9d8b72';
  for (let i = 0; i < size * 1.2; i++) {
    ctx.globalAlpha = 0.25 + pr() * 0.4;
    const w = 1 + pr() * size * 0.012;
    ctx.beginPath();
    ctx.ellipse(pr() * size, pr() * size, w, w * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return finish(c);
}

export function concreteTexture(size: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  ctx.fillStyle = '#d2cec6';
  ctx.fillRect(0, 0, size, size);
  clouds(ctx, size, 16, 0.45, 21, '#ffffff', '#6f6a62');
  clouds(ctx, size, 96, 0.22, 22, '#ffffff', '#6f6a62');
  speckle(ctx, size, size * 3, '#8c877e', 0.3, 23, 0.4, 1.1);
  speckle(ctx, size, size, '#ffffff', 0.25, 24, 0.4, 0.9);
  return finish(c);
}

export type WoodPattern = 'plank' | 'wide' | 'herringbone' | 'deck';

function grainedBoard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, horizontal: boolean) {
  const rand = mulberry(seed);
  const tone = 0.78 + rand() * 0.2;
  const v = Math.round(tone * 255);
  ctx.fillStyle = `rgb(${v},${Math.round(v * 0.97)},${Math.round(v * 0.93)})`;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const lines = Math.max(6, Math.round((horizontal ? h : w) / 2.2));
  for (let i = 0; i < lines; i++) {
    ctx.globalAlpha = 0.05 + rand() * 0.12;
    ctx.strokeStyle = rand() > 0.3 ? '#3b2a1c' : '#ffffff';
    ctx.lineWidth = 0.4 + rand() * 1.2;
    ctx.beginPath();
    const off = rand() * (horizontal ? h : w);
    const amp = 0.6 + rand() * 2.4;
    const freq = 0.004 + rand() * 0.02;
    const phase = rand() * 10;
    const len = horizontal ? w : h;
    for (let s = 0; s <= len; s += 6) {
      const d = off + Math.sin(s * freq + phase) * amp;
      if (horizontal) {
        if (s === 0) ctx.moveTo(x + s, y + d);
        else ctx.lineTo(x + s, y + d);
      } else if (s === 0) ctx.moveTo(x + d, y + s);
      else ctx.lineTo(x + d, y + s);
    }
    ctx.stroke();
  }
  if (rand() > 0.7) {
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#3b2a1c';
    const kx = x + rand() * w;
    const ky = y + rand() * h;
    ctx.beginPath();
    ctx.ellipse(kx, ky, horizontal ? 5 : 2.5, horizontal ? 2.5 : 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = '#2a1d13';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.globalAlpha = 1;
}

export function woodTexture(size: number, pattern: WoodPattern): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  const base = pattern === 'herringbone' ? 3100 : pattern === 'wide' ? 3200 : pattern === 'deck' ? 3400 : 3300;
  const rand = mulberry(base);
  ctx.fillStyle = '#d8cbbb';
  ctx.fillRect(0, 0, size, size);
  if (pattern === 'herringbone') {
    const L = size / 4;
    const W = L / 4;
    const mod = (n: number) => ((n % 16) + 16) % 16;
    for (let s = -8; s <= 8; s++) {
      for (let k = -40; k <= 40; k++) {
        const bx = s * L + k * W;
        const by = -s * L + k * W;
        if (bx > size + L || bx < -2 * L || by > size + L || by < -2 * L) continue;
        const id = mod(k + 4 * s) * 16 + mod(k - 4 * s);
        grainedBoard(ctx, bx, by, L, W, base + id * 2, true);
        grainedBoard(ctx, bx, by + W, W, L, base + id * 2 + 1, false);
      }
    }
  } else {
    const rows = pattern === 'wide' ? 5 : pattern === 'deck' ? 8 : 7;
    const h = size / rows;
    for (let r = 0; r < rows; r++) {
      const segments = pattern === 'deck' ? 1 : 2;
      const len = size / segments;
      const offset = rand() * size;
      for (let k = 0; k < segments; k++) {
        const x = (offset + k * len) % size;
        const seed = base + r * 17 + k;
        grainedBoard(ctx, x, r * h, len, h, seed, true);
        if (x + len > size) grainedBoard(ctx, x - size, r * h, len, h, seed, true);
      }
      if (pattern === 'deck') {
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = '#1c140e';
        ctx.fillRect(0, r * h, size, Math.max(1, h * 0.06));
        ctx.globalAlpha = 1;
      }
    }
  }
  clouds(ctx, size, 12, 0.18, 35, '#ffffff', '#5a4330');
  return finish(c);
}

export function marbleTexture(size: number, base: string, vein: string, kind: 'marble' | 'terrazzo' | 'limestone', seed = 41): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  const rand = mulberry(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  clouds(ctx, size, 10, 0.3, seed + 1, '#ffffff', '#000000');
  clouds(ctx, size, 40, 0.15, seed + 2, '#ffffff', '#000000');
  if (kind === 'marble') {
    const drawVein = (width: number, alpha: number) => {
      const pts: Array<[number, number]> = [];
      let x = rand() * size;
      let y = rand() * size;
      let a = Math.PI * (0.15 + rand() * 0.25) * (rand() > 0.5 ? 1 : -1);
      for (let i = 0; i < 90; i++) {
        pts.push([x, y]);
        a += (rand() - 0.5) * 0.5;
        x += Math.cos(a) * size * 0.012;
        y += Math.sin(a) * size * 0.012;
      }
      ctx.strokeStyle = vein;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          ctx.globalAlpha = alpha;
          ctx.lineWidth = width;
          ctx.beginPath();
          pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px + ox * size, py + oy * size) : ctx.lineTo(px + ox * size, py + oy * size)));
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.25;
          ctx.lineWidth = width * 4;
          ctx.stroke();
        }
      }
    };
    for (let i = 0; i < 5; i++) drawVein((1.2 + rand() * 2.2) * (size / 512), 0.55 + rand() * 0.35);
    for (let i = 0; i < 12; i++) drawVein((0.4 + rand() * 0.6) * (size / 512), 0.3 + rand() * 0.3);
  } else if (kind === 'terrazzo') {
    const chips = ['#f4f0ea', '#9c958b', '#c4a47c', '#5d5a55', vein];
    for (let i = 0; i < size * 2.4; i++) {
      ctx.globalAlpha = 0.6 + rand() * 0.4;
      ctx.fillStyle = chips[Math.floor(rand() * chips.length)];
      const cx = rand() * size;
      const cy = rand() * size;
      const r = (1 + rand() * 4) * (size / 512);
      ctx.beginPath();
      const n = 4 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2 + rand() * 0.6;
        const rr = r * (0.6 + rand() * 0.6);
        if (k === 0) ctx.moveTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
        else ctx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else {
    speckle(ctx, size, size * 2, vein, 0.35, seed + 3, 0.5, 1.6);
    clouds(ctx, size, 64, 0.12, seed + 4, '#ffffff', vein);
  }
  ctx.globalAlpha = 1;
  return finish(c);
}

export function grassTexture(size: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  const rand = mulberry(51);
  ctx.fillStyle = '#56713f';
  ctx.fillRect(0, 0, size, size);
  clouds(ctx, size, 8, 0.5, 52, '#b6c97a', '#1f3318');
  clouds(ctx, size, 48, 0.3, 53, '#9fb86a', '#2c4220');
  ctx.lineWidth = 1;
  for (let i = 0; i < size * 14; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.globalAlpha = 0.12 + rand() * 0.2;
    ctx.strokeStyle = rand() > 0.5 ? '#8fae5c' : '#2f4a22';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3, y - 2 - rand() * 4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return finish(c);
}

export function asphaltTexture(size: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  ctx.fillStyle = '#2e3031';
  ctx.fillRect(0, 0, size, size);
  clouds(ctx, size, 20, 0.35, 61, '#5e6264', '#101213');
  speckle(ctx, size, size * 6, '#8a8e90', 0.35, 62, 0.4, 1.0);
  speckle(ctx, size, size * 3, '#141515', 0.5, 63, 0.4, 1.2);
  return finish(c);
}

export function paverTexture(size: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  const rand = mulberry(71);
  ctx.fillStyle = '#8f887c';
  ctx.fillRect(0, 0, size, size);
  const cols = 4;
  const rows = 8;
  const w = size / cols;
  const h = size / rows;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : w / 2;
    for (let k = -1; k <= cols; k++) {
      const tone = 196 + Math.round(rand() * 34);
      ctx.fillStyle = `rgb(${tone},${tone - 6},${tone - 16})`;
      ctx.fillRect(k * w + off + 2, r * h + 2, w - 4, h - 4);
    }
  }
  clouds(ctx, size, 32, 0.25, 72, '#ffffff', '#4d473f');
  speckle(ctx, size, size * 2, '#6d665c', 0.3, 73, 0.4, 1);
  return finish(c);
}

export function waterNormalTexture(size: number): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const waves = [
    [3, 1, 0.9, 0.2],
    [1, 4, 0.7, 1.3],
    [7, -3, 0.35, 2.1],
    [-5, 6, 0.3, 0.7],
    [11, 9, 0.15, 3.2],
    [-13, 4, 0.12, 1.9],
  ];
  const h = (x: number, y: number) => {
    let v = 0;
    for (const [kx, ky, a, p] of waves) v += a * Math.sin(((kx * x + ky * y) / size) * Math.PI * 2 + p);
    return v;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = h(x + 1, y) - h(x - 1, y);
      const dy = h(x, y + 1) - h(x, y - 1);
      const n = new THREE.Vector3(-dx * 2.4, -dy * 2.4, 1).normalize();
      const i = (y * size + x) * 4;
      data[i] = Math.round((n.x * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((n.y * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((n.z * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function fabricTexture(size: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  ctx.fillStyle = '#e6e6e6';
  ctx.fillRect(0, 0, size, size);
  const step = Math.max(2, size / 128);
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  for (let y = 0; y < size; y += step * 2) ctx.fillRect(0, y, size, step);
  ctx.fillStyle = '#9a9a9a';
  for (let x = 0; x < size; x += step * 2) ctx.fillRect(x, 0, step, size);
  ctx.globalAlpha = 1;
  clouds(ctx, size, 24, 0.2, 81, '#ffffff', '#777777');
  return finish(c);
}

export function rugTexture(size: number, color: string, accent: string, seed = 91): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size);
  const rand = mulberry(seed);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  clouds(ctx, size, 64, 0.25, seed + 1, '#ffffff', '#000000');
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = size * 0.012;
  ctx.strokeRect(size * 0.06, size * 0.06, size * 0.88, size * 0.88);
  ctx.lineWidth = size * 0.004;
  ctx.strokeRect(size * 0.1, size * 0.1, size * 0.8, size * 0.8);
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.arc(size * (0.2 + rand() * 0.6), size * (0.2 + rand() * 0.6), size * (0.04 + rand() * 0.12), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  speckle(ctx, size, size * 4, '#ffffff', 0.08, seed + 2, 0.4, 1);
  const t = finish(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export function artTexture(seed: number, palette: string[]): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size);
  const rand = mulberry(seed);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.55 + rand() * 0.4;
    ctx.fillStyle = palette[1 + Math.floor(rand() * (palette.length - 1))];
    if (rand() > 0.5) {
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 30 + rand() * 90, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(rand() * size * 0.6, rand() * size * 0.6, 40 + rand() * 140, 20 + rand() * 120);
    }
  }
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = palette[palette.length - 1];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size * (0.3 + rand() * 0.4));
  ctx.bezierCurveTo(size * 0.3, rand() * size, size * 0.7, rand() * size, size, size * (0.3 + rand() * 0.4));
  ctx.stroke();
  ctx.globalAlpha = 1;
  const t = finish(c);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export interface TextureSet {
  travertine: THREE.Texture;
  concrete: THREE.Texture;
  grass: THREE.Texture;
  asphalt: THREE.Texture;
  pavers: THREE.Texture;
  water: THREE.Texture;
  deck: THREE.Texture;
  fabric: THREE.Texture;
  wood: Record<'plank' | 'wide' | 'herringbone', THREE.Texture>;
}

const stoneCache = new Map<string, THREE.Texture>();
const rugCache = new Map<string, THREE.Texture>();

export function stoneTexture(base: string, vein: string, kind: 'marble' | 'terrazzo' | 'limestone', size: number): THREE.Texture {
  const key = `${base}:${vein}:${kind}:${size}`;
  let t = stoneCache.get(key);
  if (!t) {
    t = marbleTexture(size, base, vein, kind, 41 + stoneCache.size * 7);
    stoneCache.set(key, t);
  }
  return t;
}

export function rug(color: string, accent: string): THREE.Texture {
  const key = `${color}:${accent}`;
  let t = rugCache.get(key);
  if (!t) {
    t = rugTexture(256, color, accent, 91 + rugCache.size * 3);
    rugCache.set(key, t);
  }
  return t;
}
