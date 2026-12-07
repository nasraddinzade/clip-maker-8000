// Персонаж из палочек и кругляша. Пропорции в радиусах головы; линия пера с переменной толщиной.
import React from "react";
import { inkPath, P, ringPts } from "../theme/ink";
import { Palette } from "../theme/brand";
import { Vial } from "../set/props";
import { Pose } from "./poses";

const R = { neck: 0.45, torso: 3.3, upper: 1.75, fore: 1.65, thigh: 2.2, shin: 2.2 };
const rad = (d: number) => (d * Math.PI) / 180;
// Вектор длины l под углом a от вертикали вниз; facing задаёт, куда «вперёд».
const down = (o: P, a: number, l: number, f: number): P => [o[0] + Math.sin(rad(a)) * l * f, o[1] + Math.cos(rad(a)) * l];
const up = (o: P, a: number, l: number, f: number): P => [o[0] + Math.sin(rad(a)) * l * f, o[1] - Math.cos(rad(a)) * l];

export type Prop = "none" | "case" | "cane" | "vial";
export type FigureProps = {
  x: number; y: number; height: number; pose: Pose; facing?: 1 | -1; ink: string; paper: string;
  prop?: Prop; seed?: number; eye?: boolean; propColor?: string; hair?: boolean | number; belly?: number; moustache?: boolean; hat?: boolean; glasses?: boolean; cane2?: boolean; pal?: Palette;
  look?: number; lookY?: number; face?: number; faceY?: number; blink?: number;  // зрачок: 1 — в профиль вперёд, 0 — центр, минус — назад; lookY плюс — вниз; лицо (очки, усы) face/faceY; моргание 0..1
};

export const figureGeometry = (p: FigureProps) => {
  const f = p.facing ?? 1, r = p.height / 10.4, s = p.pose;
  const hip0: P = [0, 0];
  const legs = [s.legF, s.legB].map(([a, k]) => { const knee = down(hip0, a, R.thigh * r, f); return { knee, foot: down(knee, a + k, R.shin * r, f) }; });
  const drop = Math.max(...legs.map((l) => l.foot[1]));
  const off = (q: P): P => [q[0] + p.x, q[1] - drop + p.y];
  const hip = off(hip0);
  const sh = up(hip, s.lean, R.torso * r * (1 - 0.05 * s.hunch), f);
  const neckLen = R.neck * r * (1 - 0.8 * s.hunch);
  const head = up(sh, s.lean + s.neck, neckLen + r, f);
  const shoulder: P = down(sh, s.lean, 0.35 * r - s.hunch * 0.3 * r, f);
  const arms = [s.armF, s.armB].map(([a, e]) => { const elbow = down(shoulder, a, R.upper * r, f); return { elbow, hand: down(elbow, a + e, R.fore * r, f) }; });
  return { f, r, hip, sh, head, shoulder, arms, legs: legs.map((l) => ({ knee: off(l.knee), foot: off(l.foot) })) };
};

export const Figure: React.FC<FigureProps> = (p) => {
  const g = figureGeometry(p), w = g.r * 0.25, seed = p.seed ?? 3;
  const limb = (a: P, b: P, c: P, k: number) => <path key={k} d={inkPath([a, b, c], w, { seed: seed + k, taper0: 0.12, taper1: 0.22 })} fill={p.ink} />;
  const hand = g.arms[0].hand, hand2 = g.arms[1].hand;
  return (
    <g>
      {g.legs.map((l, i) => limb(g.hip, l.knee, l.foot, 10 + i))}
      {/* стопы: короткий штрих вперёд */}
      {g.legs.map((l, i) => <path key={`ft${i}`} d={inkPath([l.foot, [l.foot[0] + g.f * g.r * 0.55, l.foot[1]]], w * 0.9, { seed: seed + 30 + i, taper0: 0.05, taper1: 0.5 })} fill={p.ink} />)}
      {(() => { const b = p.belly ?? 0; const mid: P = [(g.hip[0] + g.sh[0]) / 2 + g.f * g.r * 0.7 * b, (g.hip[1] + g.sh[1]) / 2 + g.r * 0.15 * b];
        return <path d={inkPath(b > 0 ? [g.hip, [g.hip[0] + g.f * g.r * 0.35 * b, g.hip[1] - g.r * 0.6], mid, [g.sh[0] + g.f * g.r * 0.2 * b, g.sh[1] + g.r * 0.7], g.sh] : [g.hip, g.sh], w * 1.05, { seed: seed + 20, taper0: 0.1, taper1: 0.1 })} fill={p.ink} />; })()}
      {g.arms.slice().reverse().map((a, i) => limb(g.shoulder, a.elbow, a.hand, 40 + i))}
      {p.prop === "case" && (
        <g>
          <rect x={hand[0] - g.r * 0.95} y={hand[1] + g.r * 0.25} width={g.r * 1.9} height={g.r * 1.35} fill={p.propColor ?? p.ink} />
          <path d={inkPath([[hand[0] - g.r * 0.95, hand[1] + g.r * 0.25], [hand[0] + g.r * 0.95, hand[1] + g.r * 0.25], [hand[0] + g.r * 0.95, hand[1] + g.r * 1.6], [hand[0] - g.r * 0.95, hand[1] + g.r * 1.6], [hand[0] - g.r * 0.95, hand[1] + g.r * 0.2]], w * 0.8, { seed: seed + 50, taper0: 0.02, taper1: 0.02 })} fill={p.ink} />
          <path d={inkPath([[hand[0] - g.r * 0.3, hand[1] + g.r * 0.25], [hand[0], hand[1] - g.r * 0.05], [hand[0] + g.r * 0.3, hand[1] + g.r * 0.25]], w * 0.6, { seed: seed + 51 })} fill={p.ink} />
        </g>
      )}
      {p.prop === "cane" && (
        <path d={inkPath([[hand[0] - g.f * g.r * 0.35, hand[1] - g.r * 0.15], [hand[0], hand[1] - g.r * 0.2], [hand[0] + g.f * g.r * 0.1, p.y]], w * 0.85, { seed: seed + 52, taper0: 0.05, taper1: 0.1 })} fill={p.ink} />
      )}
      {p.cane2 && (
        <path d={inkPath([[hand2[0] + g.f * g.r * 0.4, hand2[1] - g.r * 0.05], [hand2[0] + g.f * g.r * 0.25, hand2[1] - g.r * 0.4], [hand2[0], hand2[1] - g.r * 0.3], [hand2[0] - g.f * g.r * 0.05, hand2[1]], [hand2[0] - g.f * g.r * 0.25, p.y]], w * 1.05, { seed: seed + 53, taper0: 0.05, taper1: 0.05 })} fill={p.ink} />
      )}
      {p.prop === "vial" && <Vial bx={hand[0]} by={hand[1] + g.r * 0.45} h={g.r * 2.7} pal={p.pal ?? { paper: p.paper, ink: p.ink } as Palette} name="" shadow={false} seed={seed + 90} />}
      {/* голова: бумажная заливка перекрывает шею, контур одним мазком с нахлёстом */}
      <circle cx={g.head[0]} cy={g.head[1]} r={g.r} fill={p.paper} />
      <path d={inkPath(ringPts(g.head[0], g.head[1], g.r, g.r, -2.3 + (seed % 5) * 0.2, 0.4), w * 0.95, { seed: seed + 60, taper0: 0.12, taper1: 0.12, min: 0.2 })} fill={p.ink} />
      {(p.hair === true || p.hair === 2 ? [-0.75, -0.45, -0.15, 0.15, 0.45] : p.hair === 1 ? [-0.2] : []).map((a, i) => { const ang = -Math.PI / 2 + a - 0.25 * g.f; const b0: P = [g.head[0] + Math.cos(ang) * g.r * 0.95, g.head[1] + Math.sin(ang) * g.r * 0.95]; const L = p.hair === 1 ? 0.9 : 0.55, tw = p.hair === 1 ? 1.1 * g.f : 0.5 * g.f; const b1: P = [b0[0] + Math.cos(ang - tw) * g.r * L, b0[1] + Math.sin(ang - tw) * g.r * L];
        return <path key={`h${i}`} d={inkPath([b0, b1], w * 0.75, { seed: seed + 70 + i, taper0: 0.1, taper1: 0.6 })} fill={p.ink} />; })}
      {p.hat && (() => { const hx = g.head[0] - g.f * g.r * 0.05, by = g.head[1] - g.r * 0.5, cx0 = hx - g.r * 0.72, cx1 = hx + g.r * 0.72, top = by - g.r * 0.95;
        const crown = `M${cx0} ${by} L${hx - g.r * 0.6} ${top} Q${hx} ${top + g.r * 0.22} ${hx + g.r * 0.6} ${top} L${cx1} ${by} Z`;
        return <g><path d={crown} fill={p.propColor ?? p.ink} />
          <path d={inkPath([[cx0, by], [hx - g.r * 0.6, top], [hx, top + g.r * 0.2], [hx + g.r * 0.6, top], [cx1, by]], w * 0.7, { seed: seed + 86, taper0: 0.05, taper1: 0.05 })} fill={p.ink} />
          <rect x={cx0 + 1} y={by - g.r * 0.28} width={cx1 - cx0 - 2} height={g.r * 0.18} fill={p.ink} />
          <path d={inkPath([[hx - g.r * 1.3, by + g.r * 0.06], [hx, by - g.r * 0.02], [hx + g.r * 1.3, by + g.r * 0.06]], w * 0.95, { seed: seed + 87, taper0: 0.15, taper1: 0.15 })} fill={p.ink} /></g>; })()}
      {p.glasses && (() => { const ex = g.head[0] + g.f * g.r * 0.48 * (p.face ?? p.look ?? 1), ey = g.head[1] - g.r * 0.08 + g.r * 0.4 * (p.faceY ?? 0), rr = g.r * 0.33;
        // очки: стекло (светлое), оправа, дужка от оправы назад к уху и загиб за ухо
        return <g><circle cx={ex} cy={ey} r={rr} fill={p.paper} />
          <path d={inkPath(ringPts(ex, ey, rr, rr, -1.2, 0.25, 28), w * 0.7, { seed: seed + 80, taper0: 0.1, taper1: 0.1, min: 0.5 })} fill={p.ink} />
          <path d={inkPath([[ex - g.f * rr * 0.95, ey - rr * 0.1], [g.head[0] - g.f * g.r * 0.45, ey - g.r * 0.06], [g.head[0] - g.f * g.r * 0.62, ey + g.r * 0.12]], w * 0.55, { seed: seed + 81, taper0: 0.05, taper1: 0.3 })} fill={p.ink} /></g>; })()}
      {p.moustache && (() => { const mx = g.head[0] + g.f * g.r * 0.48 * ((p.face ?? 1) - 1); return <path d={inkPath([[mx + g.f * g.r * 0.3, g.head[1] + g.r * 0.66], [mx + g.f * g.r * 0.6, g.head[1] + g.r * 0.6], [mx + g.f * g.r * 0.84, g.head[1] + g.r * 0.68]], w * 0.85, { seed: seed + 85, taper0: 0.3, taper1: 0.4 })} fill={p.ink} />; })()}
      {p.eye !== false && (() => { let ex = g.head[0] + g.f * g.r * 0.48 * (p.look ?? 1), ey = g.head[1] - g.r * 0.08 + g.r * 0.4 * (p.lookY ?? 0);
        // в очках зрачок не выходит за стекло: смещение от центра линзы не больше 0,22 r
        if (p.glasses) { const cx = g.head[0] + g.f * g.r * 0.48 * (p.face ?? p.look ?? 1), cy = g.head[1] - g.r * 0.08 + g.r * 0.4 * (p.faceY ?? 0); const dx = ex - cx, dy = ey - cy, L = Math.hypot(dx, dy), m = g.r * 0.22; if (L > m) { ex = cx + dx * m / L; ey = cy + dy * m / L; } }
        return <ellipse cx={ex} cy={ey} rx={g.r * 0.085 * (1 + 0.4 * (p.blink ?? 0))} ry={g.r * 0.085 * Math.max(0.18, 1 - (p.blink ?? 0))} fill={p.ink} />; })()}
    </g>
  );
};
