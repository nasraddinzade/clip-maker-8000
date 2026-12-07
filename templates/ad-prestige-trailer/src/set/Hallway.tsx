// Декорации коридора в координатах SET (1080×540). Видимая ширина в окне 16:9: x 60–1020.
// Tableau: плоская мизансцена сбоку, человек и дверь в одном ряду (кадр, к которому ролик возвращается).
// Rain: окно с дождём, человек сидит и смотрит на дверь. HallDepth: вариант B первой секунды (не выбран).
import React from "react";
import { SET as FRAME, mixHex, Palette } from "../theme/brand";
import { P, rng } from "../theme/ink";
import { Figure, figureGeometry, Prop } from "../figure/Figure";
import { Pose } from "../figure/poses";
import { Clock, Door, Line } from "./props";

export const FLOOR = 404;
export type HallState = { ajar: number; pose: Pose; prop?: Prop; clock?: [number, number]; x?: number; beyond?: string; spill?: number; hair?: boolean | number; belly?: number; moustache?: boolean; hat?: boolean; glasses?: boolean; cane2?: boolean; jump?: number; look?: number; lookY?: number; face?: number; faceY?: number; blink?: number };

const Room: React.FC<{ pal: Palette }> = ({ pal }) => (
  <g>
    <rect y={-300} width={FRAME.w} height={FLOOR + 300} fill={pal.mustard} />
    <rect y={FLOOR} width={FRAME.w} height={FRAME.h - FLOOR + 300} fill={pal.ochre} />
    <rect y={FLOOR - 16} width={FRAME.w} height={16} fill={pal.shade} opacity={0.4} />
    <Line pts={[[-10, FLOOR], [FRAME.w + 10, FLOOR]]} w={4.5} ink={pal.ink} seed={11} />
    <Line pts={[[-10, FLOOR - 16], [FRAME.w + 10, FLOOR - 16]]} w={2.6} ink={pal.ink} seed={12} />
  </g>
);

// Свет из открытой двери на полу: трапеция от проёма к зрителю.
const Spill: React.FC<{ pal: Palette; x0: number; x1: number; k: number; color?: string }> = ({ pal, x0, x1, k, color }) => k <= 0 ? null : (
  <polygon points={`${x0},${FLOOR} ${x1},${FLOOR} ${x1 + 120 * k},${FRAME.h + 80} ${x0 - 60 * k},${FRAME.h + 80}`} fill={color ?? pal.paper} opacity={0.5 * k} />
);

export const HallTableau: React.FC<{ pal: Palette; s: HallState }> = ({ pal, s }) => {
  const x = s.x ?? 430, j = s.jump ?? 0;
  return (
    <g>
      <Room pal={pal} />
      <Clock cx={212} cy={166} r={36} pal={pal} hands={s.clock} />
      <Spill pal={pal} x0={666} x1={806} k={s.spill ?? 0} color={s.beyond} />
      <Door x={652} y={84} w={168} h={FLOOR - 84} ajar={s.ajar} pal={pal} beyond={s.beyond} />
      <ellipse cx={x + 22} cy={478} rx={62 * (1 - j / 90)} ry={7} fill={pal.shade} opacity={0.6} />
      <Figure x={x} y={476 - j} height={290} pose={s.pose} facing={1} ink={pal.ink} paper={pal.paper} prop={s.prop} propColor={pal.shade} pal={pal} seed={7} hair={s.hair} belly={s.belly} moustache={s.moustache} hat={s.hat} glasses={s.glasses} cane2={s.cane2} look={s.look} lookY={s.lookY} face={s.face} faceY={s.faceY} blink={s.blink} />
    </g>
  );
};

// Окно с дождём: струи — короткие наклонные штрихи, детерминированные по времени.
const RainWindow: React.FC<{ pal: Palette; x: number; y: number; w: number; h: number; t: number }> = ({ pal, x, y, w, h, t }) => {
  const r = rng(77), drops = Array.from({ length: 46 }, () => ({ u: r(), v: r(), sp: 0.55 + r() * 0.5, len: 14 + r() * 22 }));
  return (
    <g>
      <defs><clipPath id="win"><rect x={x} y={y} width={w} height={h} /></clipPath></defs>
      <rect x={x} y={y} width={w} height={h} fill={mixHex(pal.ink, pal.shade, 0.45)} />
      <g clipPath="url(#win)">
        {[0.15, 0.55].map((k, i) => <polygon key={`r${i}`} points={`${x + w * k},${y} ${x + w * (k + 0.12)},${y} ${x + w * (k - 0.12)},${y + h} ${x + w * (k - 0.24)},${y + h}`} fill={pal.paper} opacity={0.1} />)}
        {drops.map((d, i) => {
          const yy = y + (((d.v + t * d.sp) % 1) * (h + 60)) - 30, xx = x + d.u * w;
          return <line key={i} x1={xx} y1={yy} x2={xx - d.len * 0.25} y2={yy + d.len} stroke={pal.paper} strokeWidth={1.6} opacity={0.5} strokeLinecap="round" />;
        })}
      </g>
      {/* рама окна светлая (крашеное дерево), стекло тёмное с бликами и дождём */}
      <path d={`M${x - 12} ${y - 12} H${x + w + 12} V${y + h + 12} H${x - 12} Z M${x} ${y} V${y + h} H${x + w} V${y} Z`} fill={pal.paper} fillRule="evenodd" />
      <rect x={x + w / 2 - 5} y={y} width={10} height={h} fill={pal.paper} />
      <rect x={x} y={y + h * 0.45 - 5} width={w} height={10} fill={pal.paper} />
      <Line pts={[[x - 12, y - 12], [x + w + 12, y - 12], [x + w + 12, y + h + 12], [x - 12, y + h + 12], [x - 12, y - 14]]} w={4} ink={pal.ink} seed={91} t0={0.02} t1={0.02} />
      <Line pts={[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y - 2]]} w={3} ink={pal.ink} seed={92} t0={0.02} t1={0.02} />
      <rect x={x - 14} y={y + h} width={w + 28} height={12} fill={pal.ochre} />
      <Line pts={[[x - 14, y + h + 12], [x + w + 14, y + h + 12]]} w={3} ink={pal.ink} seed={94} />
    </g>
  );
};

// Сидит у окна и смотрит на дверь. Раскладка под окно 4:3 (видимая полоса x 160–880 при view.cx 520).
export const HallRain: React.FC<{ pal: Palette; t: number; pose: Pose; ajar: number; glasses?: boolean; look?: number; lookY?: number; face?: number; faceY?: number; blink?: number }> = ({ pal, t, pose, ajar, glasses, look, lookY, face, faceY, blink }) => {
  const fx = 470, fy = 476;
  const g = figureGeometry({ x: fx, y: fy, height: 290, pose, ink: pal.ink, paper: pal.paper });
  const seatY = g.hip[1] + 8, bx = g.hip[0] - g.r * 1.1, fxs = g.hip[0] + g.r * 2.3, legY = fy + 4;
  // стул: сиденье ромбом с толщиной, четыре ножки (дальние выше на полу), задние ножки продолжаются стойками спинки,
  // верхняя планка и перекладина между стойками; бруски охрой с контуром, чтобы не сливаться с ногами-палочками
  // дальняя сторона стула уходит влево-вверх (за спину сидящего), чтобы спинка не ложилась на него
  const dx = -26, dy = 15, th = 10, hb = g.r * 3.3, pw = 11;
  const NB: [number, number] = [bx, seatY], NF: [number, number] = [fxs, seatY], FB: [number, number] = [bx + dx, seatY - dy], FF: [number, number] = [fxs + dx, seatY - dy];
  const bar = (x0: number, y0: number, x1: number, y1: number, wd = pw) => { const n = Math.hypot(x1 - x0, y1 - y0) || 1, ox = ((y1 - y0) / n) * wd / 2, oy = (-(x1 - x0) / n) * wd / 2;
    return <path d={`M${x0 + ox} ${y0 + oy} L${x1 + ox} ${y1 + oy} L${x1 - ox} ${y1 - oy} L${x0 - ox} ${y0 - oy} Z`} fill={pal.ochre} stroke={pal.ink} strokeWidth={3} strokeLinejoin="round" />; };
  const P = (q: [number, number][]) => q.map((v) => v.join(",")).join(" ");
  const rail = (y: number, h: number) => <polygon points={P([[NB[0] - 4, NB[1] - y], [FB[0] - 4, FB[1] - y], [FB[0] - 4, FB[1] - y + h], [NB[0] - 4, NB[1] - y + h]])} fill={pal.ochre} stroke={pal.ink} strokeWidth={3} strokeLinejoin="round" />;
  const Chair = (
    <g>
      {bar(FF[0], FF[1] + th, FF[0], legY - dy)}
      {bar(FB[0], FB[1] + th, FB[0], legY - dy)}
      {bar(FB[0], FB[1] + th, FB[0] - 4, FB[1] - hb)}
      {rail(hb, 18)}
      {rail(hb * 0.55, 11)}
      {bar(NB[0], NB[1] + th, NB[0] - 4, NB[1] - hb)}
      <polygon points={P([NB, NF, FF, FB])} fill={pal.ochre} />
      <polygon points={P([NB, NF, [NF[0], NF[1] + th], [NB[0], NB[1] + th]])} fill={pal.shade} />
      <Line pts={[NB, NF, FF, FB, [NB[0], NB[1] - 1]]} w={4} ink={pal.ink} seed={96} t0={0.02} t1={0.02} />
      <Line pts={[[NB[0], NB[1] + th], [NF[0], NF[1] + th], [NF[0], NF[1]]]} w={3.5} ink={pal.ink} seed={97} t0={0.02} t1={0.02} />
      {bar(NF[0] - 6, NF[1] + th, NF[0] - 6, legY)}
      {bar(NB[0] + 6, NB[1] + th, NB[0] + 6, legY)}
    </g>
  );
  return (
    <g>
      <Room pal={pal} />
      <RainWindow pal={pal} x={190} y={96} w={170} h={220} t={t} />
      <Door x={730} y={124} w={140} h={FLOOR - 124} ajar={ajar} pal={pal} />
      <ellipse cx={fx + 30} cy={fy + 6} rx={100} ry={8} fill={pal.shade} opacity={0.6} />
      {Chair}
      <Figure x={fx} y={fy} height={290} pose={pose} facing={1} ink={pal.ink} paper={pal.paper} seed={7} glasses={glasses} look={look} lookY={lookY} face={face} faceY={faceY} blink={blink} />
    </g>
  );
};

export const HallDepth: React.FC<{ pal: Palette; s: HallState }> = ({ pal, s }) => {
  const W = FRAME.w, Hh = FRAME.h;
  const bx0 = 612, bx1 = 862, by0 = 118, by1 = 372;
  const poly = (pts: P[]) => pts.map((p) => p.join(",")).join(" ");
  return (
    <g>
      <polygon points={poly([[0, -300], [W, -300], [bx1, by0], [bx0, by0]])} fill={pal.paper} />
      <polygon points={poly([[0, -300], [bx0, by0], [bx0, by1], [0, Hh + 300]])} fill={pal.mustard} />
      <polygon points={poly([[W, -300], [bx1, by0], [bx1, by1], [W, Hh + 300]])} fill={pal.mustard} />
      <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} fill={pal.mustard} />
      <polygon points={poly([[bx0, by1], [bx1, by1], [W, Hh + 300], [0, Hh + 300]])} fill={pal.ochre} />
      <Door x={694} y={186} w={86} h={by1 - 186} ajar={s.ajar} pal={pal} lw={2.8} />
      <Figure x={300} y={1150} height={900} pose={s.pose} facing={1} ink={pal.ink} paper={pal.paper} seed={7} />
    </g>
  );
};
