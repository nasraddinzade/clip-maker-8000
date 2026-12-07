// Плёночный слой бренда: чёрные полосы, окно широкого кадра, фактура бумаги, зерно, титры.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CFG, FRAME, H, Palette, SET, W } from "./brand";
import { FAMILY } from "./fonts";

// Фактура бумаги внутри кадра: пятна плотности и волокна, чтобы заливки не были плоскими.
export const PaperTexture: React.FC<{ pal: Palette; w: number; h: number; id: string; seed?: number }> = ({ pal, w, h, id, seed = 7 }) => (
  <g style={{ mixBlendMode: "multiply" }} pointerEvents="none">
    <defs>
      <filter id={`${id}-m`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045 0.06" numOctaves={3} seed={seed} />
        <feColorMatrix type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 -0.55`} />
      </filter>
      <filter id={`${id}-f`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.5 0.04" numOctaves={2} seed={seed + 3} />
        <feColorMatrix type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.2 0 0 0 -1.25`} />
      </filter>
    </defs>
    <rect width={w} height={h} fill={pal.shade} filter={`url(#${id}-m)`} opacity={CFG.brand.grain.paper * 0.6} />
    <rect width={w} height={h} fill={pal.shade} filter={`url(#${id}-f)`} opacity={CFG.brand.grain.paper * 0.8} />
  </g>
);

// Зерно плёнки: новое на каждом кадре (seed от номера кадра), тёмное и светлое.
export const Grain: React.FC<{ pal: Palette; frozen?: boolean }> = ({ pal, frozen }) => {
  const frame = useCurrentFrame();
  const seed = frozen ? 1 : (frame % 997) + 1;
  const o = CFG.brand.grain.opacity;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }} pointerEvents="none">
      <defs>
        <filter id="grain-d" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves={1} seed={seed} />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -1.6" />
        </filter>
        <filter id="grain-l" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves={1} seed={seed + 500} />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3 0 0 0 -1.7" />
        </filter>
      </defs>
      <rect width={W} height={H} fill={pal.ink} filter="url(#grain-d)" opacity={o} />
      <rect width={W} height={H} fill={pal.paper} filter="url(#grain-l)" opacity={o * 0.55} />
    </svg>
  );
};

// Полосы и окно широкого кадра. Дети рисуют в координатах декораций SET (1080×540), окно их масштабирует
// под свою высоту. reveal 1..0: полосы смыкаются к середине окна (переход к карточке на чёрном).
export const Letterbox: React.FC<{ pal: Palette; children?: React.ReactNode; id?: string; frozen?: boolean; overlay?: React.ReactNode; top?: number; fh?: number; reveal?: number; view?: { cx: number; y0?: number } }> = ({ pal, children, id = "lb", frozen, overlay, top = FRAME.y, fh = FRAME.h, reveal = 1, view }) => {
  const k = fh / SET.h, shut = (fh * (1 - Math.max(0, Math.min(1, reveal)))) / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: pal.bar }}>
      {reveal > 0 && (
        <svg width={FRAME.w} height={fh} viewBox={`0 0 ${FRAME.w} ${fh}`} style={{ position: "absolute", left: FRAME.x, top, overflow: "hidden" }}>
          <rect width={FRAME.w} height={fh} fill={pal.paper} />
          <g transform={view?.y0 !== undefined ? `translate(${FRAME.w / 2} 0) scale(${k}) translate(${-view.cx} ${-view.y0})` : `translate(${FRAME.w / 2} ${fh / 2}) scale(${k}) translate(${-(view?.cx ?? SET.w / 2)} ${-SET.h / 2})`}>{children}</g>
          <PaperTexture pal={pal} w={FRAME.w} h={fh} id={`${id}-tex`} />
          {shut > 0 && <><rect width={FRAME.w} height={shut} fill={pal.bar} /><rect y={fh - shut} width={FRAME.w} height={shut} fill={pal.bar} /></>}
        </svg>
      )}
      {overlay}
      <Grain pal={pal} frozen={frozen} />
    </AbsoluteFill>
  );
};

// Титр трейлера: заглавные с разрядкой, тонкие засечки. y — базовая середина строки в кадре 1080×1920.
export const Title: React.FC<{ lines: string[]; y: number; size: number; color: string; weight?: number; track?: number; opacity?: number; italic?: boolean; gap?: number; caps?: boolean }> = ({ lines, y, size, color, weight = 500, track = 0.28, opacity = 1, italic, gap = 1.25, caps = true }) => (
  <div style={{ position: "absolute", left: 65, right: 65, top: y - (size * gap * lines.length) / 2, textAlign: "center", opacity, color, fontFamily: FAMILY, fontWeight: weight, fontStyle: italic ? "italic" : "normal", fontSize: size, lineHeight: `${size * gap}px`, letterSpacing: `${track}em`, textTransform: caps ? "uppercase" : "none" }}>
    {lines.map((l, i) => <div key={i} style={{ paddingLeft: `${track}em` }}>{l}</div>)}
  </div>
);
