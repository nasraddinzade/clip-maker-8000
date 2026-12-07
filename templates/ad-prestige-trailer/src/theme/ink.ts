// Перо: линия с переменной толщиной (сужение к концам, лёгкий нажим), чтобы не было линии постоянной толщины.
export type P = [number, number];
export const rng = (seed: number) => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

const densify = (pts: P[], step = 5): P[] => {
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
};

export type InkOpt = { taper0?: number; taper1?: number; min?: number; seed?: number; wobble?: number };
// Контур мазка вдоль ломаной; заливать цветом туши.
export const inkPath = (pts: P[], width: number, o: InkOpt = {}): string => {
  const { taper0 = 0.2, taper1 = 0.25, min = 0.35, seed = 1, wobble = 0.12 } = o;
  const p = densify(pts);
  const r = rng(seed), f1 = r() * 6.28, f2 = r() * 6.28, k1 = 0.8 + r(), k2 = 2.2 + r() * 2;
  const len: number[] = [0];
  for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = len[len.length - 1] || 1;
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const wAt = (t: number) => {
    let a = 1;
    if (taper0 > 0 && t < taper0) a *= min + (1 - min) * smooth(t / taper0);
    if (taper1 > 0 && t > 1 - taper1) a *= min + (1 - min) * smooth((1 - t) / taper1);
    const pr = 1 + wobble * (0.6 * Math.sin(6.283 * t * k1 + f1) + 0.4 * Math.sin(6.283 * t * k2 + f2));
    return (width * a * pr) / 2;
  };
  const left: P[] = [], right: P[] = [], hw: number[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = wAt(len[i] / L); hw.push(w);
    left.push([p[i][0] - dy * w, p[i][1] + dx * w]);
    right.push([p[i][0] + dy * w, p[i][1] - dx * w]);
  }
  const f = (q: P) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
  const e = hw[hw.length - 1], s = hw[0];
  let d = `M${f(left[0])}`;
  for (let i = 1; i < left.length; i++) d += `L${f(left[i])}`;
  d += `A${e.toFixed(1)} ${e.toFixed(1)} 0 0 0 ${f(right[right.length - 1])}`;
  for (let i = right.length - 2; i >= 0; i--) d += `L${f(right[i])}`;
  d += `A${s.toFixed(1)} ${s.toFixed(1)} 0 0 0 ${f(left[0])}Z`;
  return d;
};

// Окружность одним мазком с нахлёстом, как рукой.
export const ringPts = (cx: number, cy: number, rx: number, ry: number, a0 = -2.2, over = 0.35, n = 48): P[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((Math.PI * 2 + over) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P; });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
// Кривые: только кубические (без линейных).
export const easeInOut = (t: number) => { t = clamp01(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeIn = (t: number) => Math.pow(clamp01(t), 3);
