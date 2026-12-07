// Тема бренда: все значения берутся из config.json (раздел brand). Названий студии в коде нет.
import config from "../../config.json";
export type Palette = { label: string; paper: string; mustard: string; ochre: string; shade: string; ink: string; bar: string; accent: string };
export const CFG = config;
export const W = config.video.width, H = config.video.height, FPS = config.video.fps;
export const palettes = config.brand.palettes as Record<string, Palette>;
export const getPalette = (id?: string): Palette => palettes[id ?? config.brand.palette] ?? palettes[config.brand.palette];
// Широкий кадр внутри вертикали: ширина во весь кадр, высота по соотношению сторон.
export const FRAME = { x: 0, y: config.brand.frame.top, w: W, h: Math.round(W / config.brand.frame.aspect) };
// Пространство, в котором нарисованы декорации (кадр 2:1). В окне другого соотношения декорации
// масштабируются по высоте окна и стоят по центру; видимая ширина в координатах декораций: VIS_X.
export const SET = { w: 1080, h: 540 };
export const SET_SCALE = FRAME.h / SET.h;
export const VIS_X: [number, number] = [SET.w / 2 - FRAME.w / 2 / SET_SCALE, SET.w / 2 + FRAME.w / 2 / SET_SCALE];
// Смесь двух HEX палитры (k — доля второго цвета).
export const mixHex = (a: string, b: string, k: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
