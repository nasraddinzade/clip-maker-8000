// Шрифт бренда (SIL OFL 1.1, @fontsource). Промис уровня модуля: его ждут FontGate и проверки текста.
import { staticFile } from "remotion";
const FILES: [string, string, string][] = ([300, 400, 500, 600] as const).flatMap((w) =>
  (["normal", "italic"] as const).map((st) => [`fonts/cormorant-garamond-latin-${w}-${st}.woff2`, String(w), st] as [string, string, string]));
export const FAMILY = "Cormorant Garamond";
export const fontsReady: Promise<void> = Promise.all(
  FILES.map(([file, weight, style]) => new FontFace(FAMILY, `url(${staticFile(file)}) format("woff2")`, { weight, style }).load().then((f) => { document.fonts.add(f); })),
).then(() => document.fonts.ready).then(() => undefined);
