// Реквизит: дверь, петля, часы, флакон. Всё пером с переменной толщиной.
import React from "react";
import { inkPath, P, ringPts } from "../theme/ink";
import { mixHex, Palette } from "../theme/brand";
import { FAMILY } from "../theme/fonts";

const box = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y - 2]];
export const Line: React.FC<{ pts: P[]; w: number; ink: string; seed: number; t0?: number; t1?: number; opacity?: number; wobble?: number }> = ({ pts, w, ink, seed, t0 = 0.12, t1 = 0.12, opacity, wobble = 0.22 }) =>
  <path d={inkPath(pts, w, { seed, taper0: t0, taper1: t1, wobble })} fill={ink} opacity={opacity} />;

// Дверь анфас в стене. ajar: 0 закрыта, больше 1 распахнута; створка петлями слева, при открытии
// рисуется трапецией (свободный край короче), чтобы читалась открытая дверь, а не шкаф.
// beyond: "room" — за проёмом комната (стена, окно, пол) при ровном свете; иначе цвет (по умолчанию темнота).
export const Door: React.FC<{ x: number; y: number; w: number; h: number; ajar: number; pal: Palette; seed?: number; lw?: number; beyond?: string }> = ({ x, y, w, h, ajar, pal, seed = 100, lw = 4, beyond }) => {
  const trim = w * 0.08, ix = x + trim, iw = w - 2 * trim, iy = y + trim, ih = h - trim;
  const slab = Math.max(iw * 0.16, iw * (1 - 0.3 * ajar));
  const d = (1 - slab / iw) * ih * 0.1;
  const M = (u: number, v: number): P => { const yt = iy + d * u, yb = iy + ih - d * u * 0.35; return [ix + u * slab, yt + v * (yb - yt)]; };
  const quad = (u0: number, v0: number, u1: number, v1: number): P[] => [M(u0, v0), M(u1, v0), M(u1, v1), M(u0, v1)];
  const pts = (q: P[]) => q.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
  const fy = iy + ih * 0.86;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={pal.ochre} />
      {beyond === "room" ? (
        <g>
          <rect x={ix} y={iy} width={iw} height={ih} fill={mixHex(pal.mustard, pal.shade, 0.2)} />
          <rect x={ix} y={fy} width={iw} height={iy + ih - fy} fill={mixHex(pal.ochre, pal.shade, 0.2)} />
          <Line pts={[[ix, fy], [ix + iw, fy]]} w={lw * 0.6} ink={pal.ink} seed={seed + 7} />
          <rect x={ix + iw * 0.5} y={iy + ih * 0.18} width={iw * 0.36} height={ih * 0.3} fill={mixHex(pal.paper, pal.mustard, 0.3)} />
          <rect x={ix + iw * 0.5 + iw * 0.17} y={iy + ih * 0.18} width={iw * 0.02} height={ih * 0.3} fill={pal.ink} />
          <rect x={ix + iw * 0.5} y={iy + ih * 0.32} width={iw * 0.36} height={ih * 0.012} fill={pal.ink} />
          <Line pts={box(ix + iw * 0.5, iy + ih * 0.18, iw * 0.36, ih * 0.3)} w={lw * 0.55} ink={pal.ink} seed={seed + 8} />
        </g>
      ) : <rect x={ix} y={iy} width={iw} height={ih} fill={beyond ?? pal.ink} />}
      <polygon points={pts(quad(0, 0, 1, 1))} fill={pal.ochre} />
      <polygon points={pts(quad(0.14, 0.07, 0.86, 0.43))} fill={pal.shade} opacity={0.35} />
      <polygon points={pts(quad(0.14, 0.5, 0.86, 0.92))} fill={pal.shade} opacity={0.35} />
      <Line pts={box(x, y, w, h)} w={lw} ink={pal.ink} seed={seed} />
      <Line pts={[[ix, y + h], [ix, iy], [ix + iw, iy], [ix + iw, y + h]]} w={lw * 0.7} ink={pal.ink} seed={seed + 1} />
      <Line pts={[M(1, 0), M(1, 1)]} w={lw * 0.8} ink={pal.ink} seed={seed + 2} />
      {d > 1 && <Line pts={[M(0, 0), M(1, 0)]} w={lw * 0.6} ink={pal.ink} seed={seed + 5} />}
      {d > 1 && <Line pts={[M(0, 1), M(1, 1)]} w={lw * 0.6} ink={pal.ink} seed={seed + 6} />}
      <Line pts={[...quad(0.14, 0.07, 0.86, 0.43), M(0.14, 0.065)]} w={lw * 0.5} ink={pal.ink} seed={seed + 3} />
      <Line pts={[...quad(0.14, 0.5, 0.86, 0.92), M(0.14, 0.495)]} w={lw * 0.5} ink={pal.ink} seed={seed + 4} />
      {[0.12, 0.47, 0.84].map((k, i) => <rect key={i} x={ix - lw * 0.6} y={iy + ih * k} width={lw * 1.8} height={ih * 0.07} fill={pal.ink} />)}
      <circle cx={M(0.88, 0.52)[0]} cy={M(0.88, 0.52)[1]} r={Math.max(3, w * 0.035)} fill={pal.ink} />
    </g>
  );
};

// Настенные часы. hands: [часовая, минутная] в оборотах. Толщина линий растёт с радиусом.
export const Clock: React.FC<{ cx: number; cy: number; r: number; pal: Palette; hands?: [number, number]; seed?: number }> = ({ cx, cy, r, pal, hands = [0.33, 0.9], seed = 200 }) => {
  const k = Math.pow(r / 36, 0.75);
  const hand = (turn: number, l: number): P => [cx + Math.sin(turn * 6.283) * l, cy - Math.cos(turn * 6.283) * l];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={pal.paper} />
      <path d={inkPath(ringPts(cx, cy, r, r, -1.9, 0.3, 64), 3.6 * k, { seed, taper0: 0.1, taper1: 0.1, min: 0.3 })} fill={pal.ink} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; const big = i % 3 === 0;
        return r > 80
          ? <Line key={i} pts={[[cx + Math.sin(a) * r * 0.86, cy - Math.cos(a) * r * 0.86], [cx + Math.sin(a) * r * (big ? 0.72 : 0.78), cy - Math.cos(a) * r * (big ? 0.72 : 0.78)]]} w={(big ? 2.4 : 1.5) * k} ink={pal.ink} seed={seed + 20 + i} t0={0.2} t1={0.2} />
          : <circle key={i} cx={cx + Math.sin(a) * r * 0.78} cy={cy - Math.cos(a) * r * 0.78} r={big ? 1.9 : 1.1} fill={pal.ink} />; })}
      <Line pts={[[cx, cy], hand(hands[0], r * 0.5)]} w={3.2 * k} ink={pal.ink} seed={seed + 1} t0={0} t1={0.4} />
      <Line pts={[[cx, cy], hand(hands[1], r * 0.72)]} w={2.4 * k} ink={pal.ink} seed={seed + 2} t0={0} t1={0.4} />
      <circle cx={cx} cy={cy} r={2.6 * k} fill={pal.ink} />
    </g>
  );
};

// Крупная дверная петля на ребре двери (вертикально). x — ось петли.
export const Hinge: React.FC<{ x: number; y: number; h: number; pal: Palette; seed?: number }> = ({ x, y, h, pal, seed = 300 }) => {
  const k = h / 5, lw = 5;
  return (
    <g>
      <rect x={x - h * 0.34} y={y} width={h * 0.34} height={h} fill={pal.shade} />
      <rect x={x} y={y} width={h * 0.34} height={h} fill={pal.shade} opacity={0.8} />
      <Line pts={box(x - h * 0.34, y, h * 0.68, h)} w={lw} ink={pal.ink} seed={seed} />
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          <rect x={x - h * 0.06} y={y + i * k} width={h * 0.12} height={k} fill={i % 2 ? pal.ochre : pal.mustard} />
          <Line pts={box(x - h * 0.06, y + i * k, h * 0.12, k)} w={lw * 0.7} ink={pal.ink} seed={seed + 10 + i} />
        </g>
      ))}
      {[0.18, 0.5, 0.82].flatMap((f, i) => [-1, 1].map((sd) => (
        <g key={`${i}${sd}`}>
          <circle cx={x + sd * h * 0.2} cy={y + h * f} r={h * 0.035} fill={pal.paper} />
          <Line pts={[[x + sd * h * 0.2 - h * 0.025, y + h * f - h * 0.02], [x + sd * h * 0.2 + h * 0.025, y + h * f + h * 0.02]]} w={2.5} ink={pal.ink} seed={seed + 30 + i} t0={0.2} t1={0.2} />
        </g>
      )))}
    </g>
  );
};

// Маслёнка, одна во всех сценах: классическая металлическая, круглый корпус с куполом, длинный тонкий носик,
// поясок-этикетка акцентного цвета (единственный акцент ролика). bx — центр, by — донышко, h — высота с носиком (кончик в (bx, by-h)).
export const vialDims = (h: number) => ({ w: h * 0.56, bodyH: h * 0.4 });
const cubic = (p0: P, p1: P, p2: P, p3: P, n = 10): P[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t;
  return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]] as P; });
export const Vial: React.FC<{ bx: number; by: number; h: number; pal: Palette; name: string; seed?: number; label?: string; shadow?: boolean; lw?: number }> = ({ bx, by, h, pal, name, seed = 400, label, shadow = true, lw }) => {
  const { w, bodyH } = vialDims(h), rb = h * 0.03, cw = h * 0.16;
  const sideTop = by - bodyH * 0.55, domeTop = by - bodyH, colH = h * 0.05, colTop = domeTop - colH, tip = by - h;
  const L = lw ?? Math.max(1.8, h * 0.012);
  const right: P[] = [[bx + w / 2 - rb, by], [bx + w / 2, by - rb], [bx + w / 2, sideTop], ...cubic([bx + w / 2, sideTop], [bx + w / 2, sideTop - bodyH * 0.36], [bx + cw / 2 + w * 0.16, domeTop], [bx + cw / 2, domeTop]).slice(1)];
  const left: P[] = right.map(([x, y]) => [2 * bx - x, y] as P).reverse();
  // контур: от купола слева вниз, по донышку, вверх справа до купола, замыкается по горловине
  const shape: P[] = [...left, ...right];
  const outline = [...left, ...right, left[0]];
  const d = "M" + shape.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join("L") + "Z";
  const metal = mixHex(pal.paper, pal.shade, 0.35), dark = mixHex(pal.shade, pal.ink, 0.25), shine = mixHex(pal.paper, pal.mustard, 0.15);
  const lab = { y: sideTop - bodyH * 0.1, h: bodyH * 0.28 };  // низ пояска на 0,37 высоты корпуса от донышка
  const spout = `M${bx - h * 0.024} ${colTop} L${bx - h * 0.009} ${tip} L${bx + h * 0.009} ${tip} L${bx + h * 0.024} ${colTop} Z`;
  return (
    <g>
      {shadow && <ellipse cx={bx + w * 0.12} cy={by + 2} rx={w * 0.62} ry={w * 0.07} fill={pal.shade} opacity={0.55} />}
      <path d={spout} fill={metal} stroke={pal.ink} strokeWidth={L * 0.8} strokeLinejoin="round" />
      <rect x={bx - h * 0.1} y={colTop} width={h * 0.2} height={colH} rx={h * 0.01} fill={dark} stroke={pal.ink} strokeWidth={L * 0.7} />
      <path d={d} fill={metal} />
      <clipPath id={`vc${seed}`}><path d={d} /></clipPath>
      <g clipPath={`url(#vc${seed})`}>
        <rect x={bx - w} y={by - bodyH * 0.16} width={w * 2} height={bodyH} fill={dark} opacity={0.55} />
        <rect x={bx - w} y={lab.y} width={w * 2} height={lab.h} fill={label ?? pal.accent} />
        <path d={inkPath(cubic([bx - w * 0.34, sideTop - bodyH * 0.08], [bx - w * 0.3, domeTop + bodyH * 0.08], [bx - w * 0.12, domeTop + bodyH * 0.02], [bx - w * 0.02, domeTop + bodyH * 0.02]), Math.max(1.5, h * 0.014), { seed: seed + 9, taper0: 0.3, taper1: 0.4 })} fill={shine} />
        <path d={inkPath([[bx - w * 0.38, lab.y + lab.h + bodyH * 0.04], [bx - w * 0.38, by - bodyH * 0.2]], Math.max(1.5, h * 0.012), { seed: seed + 10 })} fill={shine} opacity={0.8} />
      </g>
      {name && h > 150 && <text x={bx} y={lab.y + lab.h * 0.68} textAnchor="middle" fontFamily={FAMILY} fontWeight={600} fontSize={lab.h * 0.6} letterSpacing={w * 0.025} fill={pal.paper}>{name}</text>}
      <path d={inkPath(outline, L * 1.1, { seed, taper0: 0.02, taper1: 0.02, wobble: 0.15 })} fill={pal.ink} />
      <path d={inkPath([[bx - w / 2, lab.y], [bx + w / 2, lab.y]], L * 0.6, { seed: seed + 3 })} fill={pal.ink} />
      <path d={inkPath([[bx - w / 2, lab.y + lab.h], [bx + w / 2, lab.y + lab.h]], L * 0.6, { seed: seed + 4 })} fill={pal.ink} />
      <path d={inkPath([[bx - h * 0.004, colTop - h * 0.02], [bx - h * 0.004, tip + h * 0.05]], Math.max(1, h * 0.006), { seed: seed + 11 })} fill={pal.paper} />
    </g>
  );
};
