// Аватарка для соцсетей 1080×1080: знак студии крупно на чёрном с зерном, всё важное внутри круга
// (площадки обрезают аватарку в круг): вписанный круг радиусом 540, текст держится в радиусе ~430.
import React from "react";
import { AbsoluteFill } from "remotion";
import { CFG, getPalette } from "../theme/brand";
import { Grain, Title } from "../theme/Film";

export const Avatar: React.FC<{ palette?: string }> = ({ palette }) => {
  const pal = getPalette(palette), w = CFG.brand.studioWords;
  const rule = (y: number, half: number) => <div style={{ position: "absolute", left: 540 - half, width: half * 2, top: y, height: 4, background: pal.mustard }} />;
  return (
    <AbsoluteFill style={{ backgroundColor: pal.bar, overflow: "hidden" }}>
      {rule(290, 140)}
      <Title lines={[w[0]]} y={376} size={132} weight={600} track={0.3} color={pal.paper} />
      <Title lines={[w[1]]} y={540} size={198} weight={600} track={0.03} color={pal.paper} />
      <Title lines={[w[2]]} y={704} size={128} weight={600} track={0.1} color={pal.paper} />
      {rule(786, 140)}
      <Grain pal={pal} frozen />
    </AbsoluteFill>
  );
};
