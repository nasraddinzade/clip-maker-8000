// Обложки: окно 4:3 с кадром хука (молодой человек подпрыгнул на скрипе, дверь приоткрылась) и кинотитром
// «[DOOR CREAKS]», над окном титр production и название. Размеры: 1:1 (1080×1080), 3:4 (1080×1440),
// 9:16 (1080×1920) — у 9:16 всё важное в центральной полосе 3:4, чтобы сетка профиля не срезала.
import React from "react";
import { AbsoluteFill } from "remotion";
import { CFG, getPalette } from "../theme/brand";
import { Letterbox, Title } from "../theme/Film";
import { FAMILY } from "../theme/fonts";
import { POSES } from "../figure/poses";
import { HallTableau } from "../set/Hallway";

export type CoverProps = { kind: "1x1" | "3x4" | "9x16"; palette?: string };
export const Cover: React.FC<CoverProps> = ({ kind, palette }) => {
  const pal = getPalette(palette), fh = 810;
  const band = kind === "9x16" ? 240 : 0;                 // смещение центральной полосы 3:4 внутри 9:16
  const top = kind === "1x1" ? 270 : band + 380;          // верх окна 4:3
  const w = CFG.brand.studioWords;
  const pose = { ...POSES.young, neck: POSES.young.neck + 6, lean: POSES.young.lean + 2, hunch: POSES.young.hunch + 0.1 };
  return (
    <AbsoluteFill style={{ backgroundColor: pal.bar, overflow: "hidden" }}>
      <Letterbox pal={pal} frozen id={`cover${kind}`} top={top} fh={fh} view={{ cx: 520, y0: 90 }}
        overlay={<>
          <Title lines={[`A ${w[0]} ${w[1]} ${w[2]} PRODUCTION`]} y={top - (kind === "1x1" ? 205 : 255)} size={34} weight={600} track={0.22} color={pal.paper} />
          <Title lines={[CFG.film.title]} y={top - (kind === "1x1" ? 112 : 150)} size={kind === "1x1" ? 120 : 140} weight={500} track={kind === "1x1" ? 0.14 : 0.12} color={pal.paper} />
          <svg width={1080} height={top + fh} style={{ position: "absolute", left: 0, top: 0 }}>
            <text x={540} y={top + fh - 70} textAnchor="middle" fontFamily={FAMILY} fontStyle="italic" fontWeight={600} fontSize={64} fill={pal.paper} stroke={pal.ink} strokeWidth={8} strokeLinejoin="round" paintOrder="stroke">{(CFG.film as any).cover?.caption ?? ""}</text>
          </svg>
        </>}>
        <HallTableau pal={pal} s={{ pose, prop: "none", x: 430, clock: [0.33, 0.9], hair: 2, look: 1, face: 1, ajar: 1.0 } as any} />
      </Letterbox>
    </AbsoluteFill>
  );
};
