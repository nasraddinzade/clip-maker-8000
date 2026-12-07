// Крупные планы в координатах SET (1080×540). В окне 4:3 видна полоса шириной 720 вокруг view.cx
// (для view.cx 540: x 180–900), поэтому всё важное стоит в ней. Реплика внутри картинки занимает
// полосу y 439–480 (x 373–705 при view {cx 540, y0 0}): в крупных планах туда ничего не заходит.
import React from "react";
import { mixHex, Palette, SET } from "../theme/brand";
import { easeInOut, easeIn, inkPath, lerp, P, ringPts } from "../theme/ink";
import { Clock, Hinge, Line, Vial, vialDims } from "./props";

const Wall: React.FC<{ pal: Palette }> = ({ pal }) => <rect x={-200} y={-300} width={SET.w + 400} height={SET.h + 600} fill={pal.mustard} />;
const ring = (cx: number, cy: number, rx: number, ry: number, w: number, seed: number, pal: Palette, a0 = -2.1) =>
  <path d={inkPath(ringPts(cx, cy, rx, ry, a0, 0.3, 48), w, { seed, taper0: 0.1, taper1: 0.1, min: 0.3 })} fill={pal.ink} />;

// Голова крупно: круг, глаз, очки, бровь. look — куда смотрит глаз (радианы).
const BigHead: React.FC<{ pal: Palette; x: number; y: number; r: number; look: number; brow?: number; seed: number }> = ({ pal, x, y, r, look, brow = 0, seed }) => {
  const eye: P = [x + Math.cos(look) * r * 0.52, y + Math.sin(look) * r * 0.52];
  const gr = r * 0.25;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={pal.paper} />
      {ring(x, y, r, r, r * 0.065, seed, pal, -2.3)}
      <circle cx={eye[0]} cy={eye[1]} r={r * 0.065} fill={pal.ink} />
      {ring(eye[0], eye[1], gr, gr * 0.9, r * 0.035, seed + 1, pal, -1.2)}
      <Line pts={[[eye[0] - gr, eye[1] - gr * 0.1], [eye[0] - gr * 2.5, eye[1] - gr * 0.4]]} w={r * 0.032} ink={pal.ink} seed={seed + 2} />
      <Line pts={[[eye[0] - gr * 1.1, eye[1] - gr * 1.45 + brow], [eye[0] + gr * 0.8, eye[1] - gr * 1.7 - brow]]} w={r * 0.04} ink={pal.ink} seed={seed + 3} t0={0.3} t1={0.3} />
    </g>
  );
};

// Край двери крупно: наличник слева от петли, полотно справа с филёнкой. x — ось петли.
// open — на сколько пикселей полотно отошло от наличника (дверь начала открываться): в щели темно
export const DoorEdge: React.FC<{ pal: Palette; x: number; seed: number; open?: number }> = ({ pal, x, seed, open = 0 }) => (
  <g>
    <rect x={x - 38} y={-300} width={38} height={1200} fill={mixHex(pal.ochre, pal.shade, 0.25)} />
    {open > 0 && <rect x={x} y={-300} width={open + 2} height={1200} fill={pal.ink} />}
    <g transform={`translate(${open} 0)`}>
      <rect x={x} y={-300} width={700} height={1200} fill={pal.ochre} />
      <rect x={x + 70} y={40} width={600} height={1000} fill={pal.shade} opacity={0.3} />
      <Line pts={[[x + 70, 1040], [x + 70, 40], [x + 670, 40]]} w={4} ink={pal.ink} seed={seed + 3} />
      <Line pts={[[x, -310], [x, 700]]} w={6} ink={pal.ink} seed={seed} />
    </g>
    <Line pts={[[x - 38, -310], [x - 38, 700]]} w={5} ink={pal.ink} seed={seed + 1} />
  </g>
);

// u 0..1 по вставке; turns — сколько оборотов минутной стрелки проходит за вставку.
export const ClockInsert: React.FC<{ pal: Palette; u: number; from: [number, number]; turns: number }> = ({ pal, u, from, turns }) => {
  const e = easeInOut(u);
  return (
    <g>
      <Wall pal={pal} />
      <Clock cx={540} cy={250} r={190} pal={pal} hands={[from[0] + (turns * e) / 12, from[1] + turns * e]} seed={210} />
    </g>
  );
};

// Кисть, держащая маслёнку: круглая, как кругляши персонажа. Ладонь кружком сбоку, три пальца-подушечки
// (бумага с контуром, круглые концы) поперёк низа корпуса ниже пояска, большой палец кругляшом сверху ладони.
// (hx, hy) — верх хвата, w — ширина корпуса.
const Hand: React.FC<{ pal: Palette; hx: number; hy: number; w: number; seed: number }> = ({ pal, hx, hy, w, seed }) => {
  const pr = w * 0.2, px = hx - w * 0.56, py = hy + w * 0.36, fh = w * 0.1;
  return (
    <g>
      <circle cx={px} cy={py} r={pr} fill={pal.paper} />
      {ring(px, py, pr, pr, w * 0.035, seed, pal, -2.6)}
      {[0, 1, 2].map((i) => {
        const y = hy + w * 0.23 + i * fh * 1.08, x0 = px + pr * 0.4, len = w * (0.48 - i * 0.05);
        return (
          <g key={i}>
            <rect x={x0} y={y} width={len} height={fh} rx={fh / 2} fill={pal.paper} stroke={pal.ink} strokeWidth={w * 0.03} />
          </g>
        );
      })}
      <ellipse cx={px + pr * 0.35} cy={py - pr * 1.05} rx={fh * 0.62} ry={fh * 0.95} fill={pal.paper} stroke={pal.ink} strokeWidth={w * 0.03} transform={`rotate(25 ${px + pr * 0.35} ${py - pr * 1.05})`} />
    </g>
  );
};

// Подъём флакона: голова слева, плечо и рука от плеча, кисть держит флакон, дрожь; ребро двери с петлёй справа.
// Всё выше полосы реплики (y < 439) или левее неё (x < 373).
export const VialLift: React.FC<{ pal: Palette; u: number; t: number; name: string }> = ({ pal, u, t, name }) => {
  const e = easeInOut(u);
  // волнение, а не сбой: мелкая медленная дрожь 1,7–2,9 Гц (полупериод не короче 5 кадров), размах около ±2 px
  const amp = 1.1, w = 6.2832;
  const dx = amp * (Math.sin(t * w * 1.7) + 0.5 * Math.sin(t * w * 2.9 + 1.3)), dy = amp * 0.6 * Math.sin(t * w * 2.3 + 0.7);
  const hx = lerp(575, 640, e) + dx, hy = lerp(340, 245, e) + dy;
  const head = { x: 315, y: 215, r: 118 };
  const S: P = [345, 405], E: P = [lerp(470, 500, e), lerp(415, 380, e)];
  const look = Math.atan2(hy - 60 - head.y, hx - head.x);
  const vh = 230, vw = vialDims(vh).w, vby = hy + vw * 0.22 + vialDims(vh).bodyH * 0.37 - 4;  // пальцы начинаются под пояском
  return (
    <g>
      <Wall pal={pal} />
      <DoorEdge pal={pal} x={800} seed={301} />
      <Hinge x={800} y={70} h={230} pal={pal} seed={320} />
      {/* туловище и шея: голова принадлежит человеку */}
      <path d={inkPath([[head.x + 20, head.y + head.r - 6], S, [330, 640]], 12, { seed: 333, taper0: 0.04, taper1: 0.04 })} fill={pal.ink} />
      <BigHead pal={pal} x={head.x} y={head.y} r={head.r} look={look} brow={4} seed={330} />
      {/* рука от плеча: плечо → локоть → кисть */}
      <path d={inkPath([S, E, [hx - vw * 0.62, hy + vw * 0.48]], 12, { seed: 340, taper0: 0.05, taper1: 0.05 })} fill={pal.ink} />
      <Vial bx={hx} by={vby} h={vh} pal={pal} name={name} shadow={false} seed={350} />
      <Hand pal={pal} hx={hx} hy={hy} w={vw} seed={360} />
    </g>
  );
};

// Капля на петлю крупно: флакон наклонён носиком вниз над верхним коленом петли, капля растёт на носике и падает.
// u 0..1: 0–0.45 капля набухает, 0.45–0.85 падает, 0.85–1 масляный блик на петле.
export const HingeDrop: React.FC<{ pal: Palette; u: number; touch?: number; open?: number }> = ({ pal, u, touch = 0.85, open = 0 }) => {
  const tip: P = [566, 140], hingeTop = 222;
  const oil = mixHex(pal.paper, pal.mustard, 0.62);
  // касание в доле плана touch (по умолчанию 0,85): набухание и падение масштабируются, растекание 0,15 плана после касания
  const k = touch / 0.85, grow = Math.min(1, u / (0.45 * k)), fall = easeIn(Math.max(0, (u - 0.45 * k) / (0.4 * k))), land = Math.min(1, Math.max(0, (u - touch) / 0.15));
  const dy = fall * (hingeTop - tip[1] - 10), s = 0.4 + 0.6 * grow;
  const drop = (cx: number, cy: number, k: number) => `M${cx} ${cy - 16 * k} C${cx + 4 * k} ${cy - 6 * k} ${cx + 12 * k} ${cy + 2 * k} ${cx + 12 * k} ${cy + 9 * k} A${12 * k} ${12 * k} 0 0 1 ${cx - 12 * k} ${cy + 9 * k} C${cx - 12 * k} ${cy + 2 * k} ${cx - 4 * k} ${cy - 6 * k} ${cx} ${cy - 16 * k}Z`;
  return (
    <g>
      <Wall pal={pal} />
      <DoorEdge pal={pal} x={566} seed={501} open={open} />
      <Hinge x={566} y={hingeTop} h={290} pal={pal} seed={520} />
      {land > 0 && <path d={inkPath([[560, hingeTop + 6], [566, hingeTop + 30 + 40 * land], [572, hingeTop + 6]], 7, { seed: 530 })} fill={oil} opacity={0.9} />}
      <g transform={`translate(${tip[0]} ${tip[1]}) rotate(122) translate(${-tip[0]} ${-tip[1]})`}>
        <Vial bx={tip[0]} by={tip[1] + 300} h={300} pal={pal} name="" shadow={false} seed={540} />
      </g>
      {u < touch && <path d={drop(tip[0], tip[1] + 14 * s + dy, s * 1.25)} fill={oil} stroke={pal.ink} strokeWidth={3.5} />}
    </g>
  );
};

// Голова крупно, одна слеза; за головой открытая дверь: наличник, полотно ребром, петли, тёплый свет.
export const Tear: React.FC<{ pal: Palette; u: number }> = ({ pal, u }) => {
  const head = { x: 450, y: 280, r: 185 };
  const look = -0.15, eye: P = [head.x + Math.cos(look) * head.r * 0.52, head.y + Math.sin(look) * head.r * 0.52];
  const e = easeInOut(u);
  const ty = eye[1] + 52 + e * 120, tx = eye[0] + 2 + e * 6, grow = 2.0 * Math.min(1, u * 4);
  const drop = (cx: number, cy: number, s: number) => `M${cx} ${cy - 13 * s} C${cx + 3 * s} ${cy - 5 * s} ${cx + 9 * s} ${cy + 1 * s} ${cx + 9 * s} ${cy + 6 * s} A${9 * s} ${9 * s} 0 0 1 ${cx - 9 * s} ${cy + 6 * s} C${cx - 9 * s} ${cy + 1 * s} ${cx - 3 * s} ${cy - 5 * s} ${cx} ${cy - 13 * s}Z`;
  return (
    <g>
      <Wall pal={pal} />
      {/* открытая дверь за головой: проём с комнатой (стена, окно, пол), наличник, створка распахнута внутрь */}
      <rect x={722} y={-300} width={500} height={1200} fill={mixHex(pal.mustard, pal.shade, 0.2)} />
      <rect x={722} y={455} width={500} height={600} fill={mixHex(pal.ochre, pal.shade, 0.2)} />
      <Line pts={[[722, 455], [1100, 455]]} w={4} ink={pal.ink} seed={405} />
      <rect x={812} y={120} width={70} height={120} fill={mixHex(pal.paper, pal.mustard, 0.3)} />
      <rect x={845} y={120} width={4} height={120} fill={pal.ink} />
      <rect x={812} y={176} width={70} height={4} fill={pal.ink} />
      <Line pts={[[812, 120], [882, 120], [882, 240], [812, 240], [812, 118]]} w={4} ink={pal.ink} seed={404} />
      <rect x={692} y={-300} width={30} height={1200} fill={pal.ochre} />
      <Line pts={[[692, -310], [692, 700]]} w={5} ink={pal.ink} seed={401} />
      <polygon points="722,-300 790,-250 790,560 722,600" fill={pal.ochre} />
      <polygon points="732,40 780,60 780,300 732,310" fill={pal.shade} opacity={0.3} />
      <Line pts={[[722, -310], [722, 700]]} w={4} ink={pal.ink} seed={402} />
      <Line pts={[[790, -250], [790, 560]]} w={4.5} ink={pal.ink} seed={403} />
      <Line pts={[[732, 40], [780, 60], [780, 300], [732, 310], [732, 38]]} w={3} ink={pal.ink} seed={406} />
      <circle cx={778} cy={330} r={6} fill={pal.ink} />
      {[60, 360].map((y, i) => <rect key={i} x={716} y={y} width={12} height={46} fill={pal.ink} />)}
      <BigHead pal={pal} x={head.x} y={head.y} r={head.r} look={look} brow={10} seed={410} />
      {u > 0 && e > 0.05 && <path d={inkPath([[eye[0] + 2, eye[1] + 40], [tx, ty - 10 * grow]], 2.6, { seed: 412, taper0: 0.5, taper1: 0.1, min: 0.2 })} fill={pal.ink} opacity={0.5} />}
      {u > 0 && <path d={drop(tx, ty, grow)} fill={pal.paper} stroke={pal.ink} strokeWidth={4.5} />}
      {u > 0 && <path d={inkPath([[tx - 4 * grow, ty - 2 * grow], [tx - 4.5 * grow, ty + 5 * grow]], 1.8 * grow, { seed: 415, taper0: 0.4, taper1: 0.4 })} fill={pal.paper} />}
    </g>
  );
};
