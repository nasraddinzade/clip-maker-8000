// Кадр продукта: маслёнка на полу у двери, петля на краю двери (наличник | щель | ребро полотна), на полотне
// филёнка и ручка — чтобы в 360 читалось «дверь», а не шкафчик. Единственное место акцента — поясок маслёнки.
// Наезд от донышка маслёнки (до 1,22): донышко стоит, рамка реплики внизу свободна; ручка остаётся в кадре
// до конца наезда (видимая полоса декораций при 1,22 вокруг x 340 — x 192–783).
import React from "react";
import { SET as FRAME, mixHex, Palette } from "../theme/brand";
import { Hinge, Line, Vial } from "./props";
import { easeInOut } from "../theme/ink";

export const ProductShot: React.FC<{ pal: Palette; name: string; push?: number }> = ({ pal, name, push = 0 }) => {
  const W = FRAME.w, Hh = FRAME.h, floor = 452, PX = 340, edge = 560;
  const k = 1 + 0.22 * easeInOut(push);
  return (
    <g transform={`translate(${PX} 458) scale(${k}) translate(${-PX} -458)`}>
      <rect y={-300} width={W} height={floor + 300} fill={pal.mustard} />
      <rect x={-100} y={floor - 18} width={edge - 40 + 100} height={18} fill={pal.shade} opacity={0.4} />
      <Line pts={[[-10, floor - 18], [edge - 40, floor - 18]]} w={3} ink={pal.ink} seed={84} />
      {/* наличник */}
      <rect x={edge - 40} y={-300} width={40} height={floor + 300} fill={mixHex(pal.ochre, pal.shade, 0.25)} />
      <Line pts={[[edge - 40, -310], [edge - 40, floor]]} w={4.5} ink={pal.ink} seed={82} />
      {/* полотно двери: ребро, филёнка, ручка с накладкой */}
      <rect x={edge} y={-300} width={W} height={floor + 300} fill={pal.ochre} />
      <rect x={edge + 4} y={-300} width={14} height={floor + 300} fill={pal.shade} opacity={0.55} />
      <rect x={edge + 60} y={40} width={600} height={floor - 90} fill={pal.shade} opacity={0.3} />
      <Line pts={[[edge + 60, floor - 50], [edge + 60, 40], [W + 20, 40]]} w={4} ink={pal.ink} seed={85} />
      <Line pts={[[edge + 60, floor - 50], [W + 20, floor - 50]]} w={3.5} ink={pal.ink} seed={86} />
      <rect x={edge + 150} y={262} width={24} height={70} rx={5} fill={mixHex(pal.paper, pal.shade, 0.35)} />
      <Line pts={[[edge + 150, 262], [edge + 174, 262], [edge + 174, 332], [edge + 150, 332], [edge + 150, 260]]} w={3} ink={pal.ink} seed={87} />
      <circle cx={edge + 162} cy={286} r={15} fill={mixHex(pal.paper, pal.shade, 0.35)} />
      <circle cx={edge + 162} cy={286} r={15} fill="none" stroke={pal.ink} strokeWidth={4} />
      <rect x={edge + 159} y={306} width={6} height={14} rx={3} fill={pal.ink} />
      {/* щель между наличником и полотном, петля на ней */}
      <Line pts={[[edge, -310], [edge, floor]]} w={6} ink={pal.ink} seed={81} />
      <Hinge x={edge} y={118} h={260} pal={pal} />
      <rect x={-100} y={floor} width={W + 200} height={Hh - floor + 300} fill={pal.ochre} />
      <Line pts={[[-10, floor], [W + 10, floor]]} w={4.5} ink={pal.ink} seed={83} />
      <Vial bx={PX} by={floor + 6} h={300} pal={pal} name={name} />
    </g>
  );
};
