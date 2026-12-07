// Первая секунда: кадр 0 уже несёт образ и титр production; скрип, вздрагивание, голос.
// layout "low": широкий кадр ниже, титр production тремя равными строками над ним.
// layout "high": кадр выше, титры трейлера в верхней полосе (имя студии крупно, «A» и «PRODUCTION» мелко).
import React from "react";
import { useCurrentFrame } from "remotion";
import { CFG, FPS, FRAME, getPalette } from "../theme/brand";
import { Letterbox, Title } from "../theme/Film";
import { easeInOut, easeOut } from "../theme/ink";
import { mixPose, POSES } from "../figure/poses";
import { HallDepth, HallTableau } from "../set/Hallway";
import { ProductShot } from "../set/Product";

export type Layout = "low" | "high";
export const FRAME_TOP: Record<Layout, number> = { low: FRAME.y, high: 420 };

export type OpeningProps = { palette?: string; variant?: "A" | "B"; frozen?: boolean; layout?: Layout; aspect?: number };
// Высота окна по соотношению сторон (ширина всегда во весь кадр); без aspect берётся значение бренда.
export const frameH = (aspect?: number) => (aspect ? Math.round(FRAME.w / aspect) : FRAME.h);

const Credit: React.FC<{ layout: Layout; top: number; color: string }> = ({ layout, top, color }) => {
  const w = CFG.brand.studioWords.join(" ");
  if (layout === "low") return <Title lines={[`A ${CFG.brand.studioWords[0]} ${CFG.brand.studioWords[1]}`, CFG.brand.studioWords[2], "PRODUCTION"]} y={top - 128} size={58} weight={600} track={0.22} gap={1.2} color={color} />;
  return (
    <>
      <Title lines={["A"]} y={top - 128} size={26} weight={600} track={0.4} color={color} />
      <Title lines={[w]} y={top - 82} size={56} weight={600} track={0.14} color={color} />
      <Title lines={["PRODUCTION"]} y={top - 34} size={26} weight={600} track={0.4} color={color} />
    </>
  );
};

export const Opening: React.FC<OpeningProps> = ({ palette, variant = "A", frozen, layout = "low", aspect }) => {
  const f = useCurrentFrame(), t = f / FPS, pal = getPalette(palette), o = CFG.film.opening, top = FRAME_TOP[layout], fh = frameH(aspect);
  // Скрип: дверь подаётся на щель одной монотонной кривой; вздрагивание с быстрой атакой и медленным отпуском.
  const ajar = 0.32 + 0.22 * easeInOut((t - o.creak[0]) / (o.creak[1] - o.creak[0]));
  const atk = easeOut((t - o.flinch) / 0.1), rel = easeInOut((t - o.flinch - 0.55) / 0.9);
  const k = 0.65 * atk * (1 - rel);
  const pose = mixPose(POSES.stare, POSES.flinch, k);
  const Set = variant === "A" ? HallTableau : HallDepth;
  const voice = easeOut((t - o.voiceAt) / 0.4);
  return (
    <Letterbox pal={pal} frozen={frozen} id={`op${variant}${layout}`} top={top} fh={fh}
      overlay={<>
        <Credit layout={layout} top={top} color={pal.paper} />
        <Title lines={["Two souls. One hallway."]} y={top + fh + 80} size={50} weight={500} track={0.04} caps={false} italic color={pal.paper} opacity={voice} />
      </>}>
      <Set pal={pal} s={{ ajar, pose }} />
    </Letterbox>
  );
};

export const ProductStill: React.FC<{ palette?: string; layout?: Layout; aspect?: number }> = ({ palette, layout = "low", aspect }) => {
  const pal = getPalette(palette), p = CFG.film.product, top = FRAME_TOP[layout], fh = frameH(aspect);
  const hi = layout === "high";
  return (
    <Letterbox pal={pal} frozen id={`prod${layout}`} top={top} fh={fh}
      overlay={<>
        <Title lines={[p.name]} y={top - (hi ? 98 : 150)} size={hi ? 100 : 120} weight={500} track={0.3} color={pal.paper} />
        <Title lines={[p.kind]} y={top - (hi ? 28 : 58)} size={hi ? 30 : 38} weight={600} track={0.45} color={pal.paper} />
        <Title lines={[p.tagline]} y={top + fh + 80} size={50} weight={500} track={0.03} caps={false} italic color={pal.paper} />
      </>}>
      <ProductShot pal={pal} name={p.name} />
    </Letterbox>
  );
};
