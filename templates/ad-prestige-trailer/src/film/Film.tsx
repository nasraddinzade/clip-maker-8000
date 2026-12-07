// Ролик целиком: план и титры берутся из config.json (film.shots, film.titles), вид — из темы бренда.
// Время в конфиге в секундах ролика. Кадр — чистая функция номера кадра.
import React from "react";
import { useCurrentFrame } from "remotion";
import { CFG, FPS, FRAME, getPalette, H, mixHex, Palette, W } from "../theme/brand";
import { Letterbox, Title } from "../theme/Film";
import { FAMILY } from "../theme/fonts";
import { clamp01, easeInOut, easeOut } from "../theme/ink";
import { Pose, POSES } from "../figure/poses";
import { Prop } from "../figure/Figure";
import { HallRain, HallTableau } from "../set/Hallway";
import { ProductShot } from "../set/Product";
import { ClockInsert, HingeDrop, Tear, VialLift } from "../set/Closeups";

type Shot = { id: string; kind: string; from: number; to: number; p?: Record<string, any> };
type TitleCue = { place: "credit" | "top" | "sub" | "sdh" | "product"; lines?: string[]; from: number; to: number; slot?: "top"; row?: number };
const SHOTS = CFG.film.shots as Shot[];
const TITLES = CFG.film.titles as TitleCue[];
export const DURATION_S = CFG.film.duration as number;

// Скрип: дверь подаётся на шаг одной монотонной кривой с быстрым стартом (синхронно со звуком); вздрагивание с атакой 0,1 с и медленным отпуском.
const creakAjar = (t: number, base: number, creaks: number[], step = 0.3) =>
  creaks.reduce((a, c) => a + step * easeOut((t - c) / 0.6), base);  // дверь дёргается вместе со скрипом и плавно доходит
// Скрип замечают, а не пугаются: персонаж слышит его всю жизнь. Дверь и титр — в кадре скрипа, реакция человека — через delay
// (растёт с возрастом). Поворот: глаза (look, lookY) ведут, лицо и голова (face) идут следом с отставанием lead; разгон и торможение
// (easeInOut), у скрипа 1 принятая в v37 кривая easeOut без задержки (legacy). Тело: prep — шея чуть вытягивается перед поворотом
// («прислушался»), hunch — плечи чуть поднимаются на повороте, lean/neck — корпус и голова подаются к двери и возвращаются,
// exhale — выдох на возврате (плечи опускаются). idle — движения в покое с причиной: выдох, сдвиг веса. Без отрыва от пола и стула.
type Notice = { delay?: number; turn?: number; hold?: number; back?: number; lead?: number; legacy?: boolean;
  look?: number; lookY?: number; face?: number; neck?: number; lean?: number; hunch?: number; prep?: number; exhale?: number; blink?: number };
type Rest = { look: number; lookY: number; face: number };
type Idle = { at: number; kind: "exhale" | "shift"; k?: number };
const bump = (d: number, rise: number, fall: number) => d <= 0 ? 0 : d < rise ? easeInOut(d / rise) : 1 - easeInOut((d - rise) / fall);
const prog = (d: number, n: Notice) => { const tu = n.turn ?? 0.3, ho = n.hold ?? 0.2, bk = n.back ?? 0.5;
  if (d <= 0) return 0; const up = n.legacy ? easeOut : easeInOut;
  return d < tu ? up(d / tu) : d < tu + ho ? 1 : 1 - easeInOut((d - tu - ho) / bk); };
const react = (t: number, base: Pose, rest: Rest, creaks: number[], specs: Notice[], idles: Idle[]) => {
  let ve = 0, vf = 0, sp: Notice = {}, blink = 0, neck = 0, lean = 0, hunch = 0;
  creaks.forEach((c, i) => { const n = specs[i]; if (!n) return;
    const d = t - c - (n.delay ?? 0), tu = n.turn ?? 0.3, ho = n.hold ?? 0.2;
    const e = prog(d, n), f = prog(d - (n.lead ?? 0), n);
    if (Math.max(e, f) > Math.max(ve, vf)) { ve = e; vf = f; sp = n; }
    neck += (n.neck ?? 0) * f + (n.prep ?? 0) * bump(d + 0.12, 0.3, tu * 0.7);
    lean += (n.lean ?? 0) * f;
    hunch += n.legacy ? (n.hunch ?? 0) * f : (n.hunch ?? 0) * bump(d, tu * 0.6, tu * 0.6 + ho) - (n.exhale ?? 0) * bump(d - (n.lead ?? 0) - tu - ho, 0.4, 0.8);
    if (n.blink) blink = Math.max(blink, n.blink * clamp01(d < 0.067 ? d / 0.067 : d < 0.2 ? 1 : 1 - (d - 0.2) / 0.13)); });
  idles.forEach(({ at, kind, k = 1 }) => { const d = t - at;
    if (kind === "exhale") { const b = bump(d, 0.45, 1.0); hunch -= 0.1 * k * b; neck += 2.5 * k * b; lean -= 1.0 * k * b; }  // выдох: плечи опускаются, голова чуть кивает
    if (kind === "shift") { const b = bump(d, 0.6, 0.9); lean += 3.0 * k * b; neck -= 1.0 * k * b; } });                   // сдвиг веса вперёд и обратно
  const ly = (v: number) => rest.lookY + ((sp.lookY ?? 0) - rest.lookY) * v;
  return { pose: { ...base, neck: base.neck + neck, lean: base.lean + lean, hunch: Math.max(-0.1, Math.min(1, base.hunch + hunch)) },
    look: rest.look + ((sp.look ?? rest.look) - rest.look) * ve, lookY: ly(ve),
    face: rest.face + ((sp.face ?? rest.face) - rest.face) * vf, faceY: 0.5 * ly(vf), blink };
};
const fade = (t: number, from: number, to: number, i = 0.35, o = 0.3) => Math.min(easeOut((t - from) / i), 1 - easeInOut((t - (to - o)) / o));

const ShotView: React.FC<{ s: Shot; t: number; pal: Palette }> = ({ s, t, pal }) => {
  const p = s.p ?? {}, u = clamp01((t - s.from) / (s.to - s.from));
  switch (s.kind) {
    case "hall": {
      const R = react(t, POSES[p.pose ?? "stand"], p.rest ?? { look: 0, lookY: 0, face: 0 }, p.creaks ?? [], p.notice ?? [], p.idle ?? []);
      return <HallTableau pal={pal} s={{ pose: R.pose, look: R.look, lookY: R.lookY, face: R.face, faceY: R.faceY, blink: R.blink, prop: (p.prop ?? "none") as Prop, x: p.x, clock: p.clock, hair: p.hair, belly: p.belly, moustache: p.moustache, hat: p.hat, glasses: p.glasses, cane2: p.cane2, ajar: creakAjar(t, p.ajar ?? 0.22, p.creaks ?? [], p.step ?? 0.3) }} />;
    }
    case "clock":
      return <ClockInsert pal={pal} u={u} from={p.from} turns={p.turns ?? 3} />;
    case "rain": {
      const base = POSES.sit, turn = easeInOut((t - (p.turn ?? 99)) / 0.8);
      const R = react(t, { ...base, neck: base.neck - 8 * turn }, p.rest ?? { look: 0, lookY: 0, face: 0 }, p.creaks ?? [], p.notice ?? [], p.idle ?? []);
      return <HallRain pal={pal} t={t} pose={R.pose} look={R.look} lookY={R.lookY} face={R.face} faceY={R.faceY} blink={R.blink} glasses={p.glasses} ajar={creakAjar(t, p.ajar ?? 0.3, p.creaks ?? [], p.step ?? 0.3)} />;
    }
    case "vial":
      return <VialLift pal={pal} u={clamp01((t - s.from - (p.delay ?? 0.2)) / (p.lift ?? 3.0))} t={t} name={CFG.film.product.name} />;
    case "hinge": {
      // дверь подаётся в крупном плане петли (вариант Б): со скрипом до doorAt+0,4 с на 70 %, дальше медленно в тишине
      const dm = p.door as { at: number; dx: number } | undefined, dd = dm ? t - dm.at : -1;
      const open = !dm || dd <= 0 ? 0 : dm.dx * (0.7 * easeOut(Math.min(1, dd / 0.4)) + 0.3 * Math.min(1, Math.max(0, dd - 0.4) / Math.max(0.01, s.to - dm.at - 0.4)));
      return <HingeDrop pal={pal} u={u} touch={p.touch ?? 0.85} open={open} />;
    }
    case "open": {
      // openEase "sineOut": дверь трогается сразу в кадре после openAt (видимо) и медленно доходит; иначе разгон и торможение
      const ou = clamp01((t - (p.openAt ?? s.from)) / (p.openDur ?? 1.6)), o = p.openEase === "sineOut" ? Math.sin(ou * Math.PI * 0.45) / Math.sin(Math.PI * 0.45) : easeInOut(ou);  // трогается сразу, к склейке ещё идёт
      return <HallTableau pal={pal} s={{ pose: POSES[p.pose ?? "oldHold"], prop: "vial", x: p.x ?? 575, clock: p.clock, glasses: p.glasses, cane2: p.cane2, ajar: (p.ajar0 ?? 0.3) + (3.1 - (p.ajar0 ?? 0.3)) * o, beyond: "room", spill: 0 }} />;
    }
    case "tear":
      return <Tear pal={pal} u={clamp01((t - (p.tearAt ?? s.from)) / (p.tearDur ?? 1.1))} />;
    case "product":
      return <ProductShot pal={pal} name={CFG.film.product.name} push={u} />;
    default:
      return null;
  }
};

// Кинотитр внутри картинки: курсив цвета бумаги с контуром туши (без плашки и без ореола). y — базовая линия нижней строки.
const SubInside: React.FC<{ lines: string[]; y: number; pal: Palette; opacity: number }> = ({ lines, y, pal, opacity }) => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0 }} pointerEvents="none">
    {lines.map((l, i) => (
      <text key={i} x={W / 2} y={y - (lines.length - 1 - i) * 62} textAnchor="middle" fontFamily={FAMILY} fontStyle="italic" fontWeight={600} fontSize={56}
        fill={pal.paper} stroke={pal.ink} strokeWidth={7} strokeLinejoin="round" paintOrder="stroke" opacity={opacity} letterSpacing="0.5">{l}</text>
    ))}
  </svg>
);
// Раскладка окна: высота, точка обзора декораций, где стоит реплика.
export type LayoutSpec = { fh: number; view?: { cx: number; y0?: number }; subInside?: number };
const LAYOUTS = CFG.brand.frameVariants as Record<string, { aspect: number; view?: { cx: number; y0?: number }; subInside?: number }>;
export const layoutSpec = (id?: string): LayoutSpec => {
  const v = id ? LAYOUTS[id] : undefined;
  const d = CFG.brand.frame as { view?: { cx: number; y0?: number }; subInside?: number };
  return v ? { fh: Math.round(FRAME.w / v.aspect), view: v.view, subInside: v.subInside } : { fh: FRAME.h, view: d.view, subInside: d.subInside };
};
const titleStyle = { size: 58, weight: 600, track: 0.22 };
const TitleView: React.FC<{ c: TitleCue; t: number; pal: Palette; L: LayoutSpec }> = ({ c, t, pal, L }) => {
  // кинотитры и титры для глухих появляются мгновенно (как в кино), гаснут за 0,15 с; трейлерные титры растворяются
  const instant = c.place === "sub" || c.place === "sdh";
  const o = instant ? (t >= c.from && t < c.to ? Math.min(1, 1 - easeInOut((t - (c.to - 0.15)) / 0.15)) : 0) : fade(t, c.from, c.to), top = FRAME.y, bottom = FRAME.y + L.fh;
  if (o <= 0) return null;
  const words = CFG.brand.studioWords;
  switch (c.place) {
    case "credit":
      return <Title lines={[`A ${words[0]} ${words[1]}`, words[2], "PRODUCTION"]} y={top - 128} size={58} weight={600} track={0.22} gap={1.2} color={pal.paper} opacity={o} />;
    case "top":
      return <Title lines={c.lines ?? []} y={top - 120} {...titleStyle} gap={1.2} color={pal.paper} opacity={o} />;
    case "sub": {
      const lines = c.lines ?? [];
      if (L.subInside !== undefined) return <SubInside lines={lines} y={L.subInside} pal={pal} opacity={o} />;
      // одна строка по центру полосы под окном; несколько строк от верха полосы, чтобы низ остался в зоне
      if (lines.length > 1) return <Title lines={lines} y={bottom + 8 + (50 * 1.04 * lines.length) / 2} size={50} weight={600} track={0.03} gap={1.04} caps={false} italic color={pal.paper} opacity={o} />;
      return <Title lines={lines} y={bottom + 74} size={54} weight={600} track={0.03} caps={false} italic color={pal.paper} opacity={o} />;
    }
    case "sdh": {
      // титр для глухих: тем же кинотитром; если в его время идёт реплика голоса, встаёт строкой выше
      const over = TITLES.some((q) => q.place === "sub" && q.from < c.to && q.to > c.from);
      // slot "top": в верхней полосе над окном (крупный план, где низ картинки занят ключевым предметом)
      const y = c.slot === "top" ? top - 120 + (c.row ?? 0) * 64 : (L.subInside ?? bottom + 74) - (over ? 62 : 0);
      return <SubInside lines={c.lines ?? []} y={y} pal={pal} opacity={o} />;
    }
    case "product":
      return (
        <>
          <Title lines={[CFG.film.product.name]} y={top - 165} size={120} weight={500} track={0.3} color={pal.paper} opacity={o} />
          <Title lines={[CFG.film.product.kind]} y={top - 62} size={56} weight={600} track={0.4} color={pal.paper} opacity={o} />
        </>
      );
  }
};

// Карточка студии на чёрном (полосы сомкнулись): строка, словесный знак, почта.
// Знак студии: VERY / SERIOUS / PICTURES между тонкими линейками и подпись под ним. y — центр SERIOUS.
export const Wordmark: React.FC<{ y: number; pal: Palette; opacity?: number; k?: number; kind?: boolean }> = ({ y, pal, opacity = 1, k = 1, kind = true }) => {
  const w = CFG.brand.studioWords;
  const rule = (yy: number) => <div style={{ position: "absolute", left: 540 - 240 * k, width: 480 * k, top: yy, height: Math.max(2, 2 * k), background: pal.paper, opacity: 0.55 * opacity }} />;
  return (
    <>
      {rule(y - 156 * k)}
      <Title lines={[w[0]]} y={y - 96 * k} size={58 * k} weight={600} track={0.62} color={pal.paper} opacity={opacity} />
      <Title lines={[w[1]]} y={y} size={170 * k} weight={500} track={0.1} color={pal.paper} opacity={opacity} />
      <Title lines={[w[2]]} y={y + 105 * k} size={58 * k} weight={600} track={0.62} color={pal.paper} opacity={opacity} />
      {rule(y + 144 * k)}
      {kind && <Title lines={[CFG.brand.studioKind]} y={y + 196 * k} size={56 * k} weight={600} track={0.04} color={pal.paper} opacity={opacity} />}
    </>
  );
};

// Карточка студии: три строки (призыв крупно, ник вторым, почта мелко), под ними знак студии.
// Всё проявляется почти сразу (0,05–0,4 с) и держится до конца ролика.
const Card: React.FC<{ t: number; from: number; pal: Palette }> = ({ t, from, pal }) => {
  const c = easeOut((t - from - 0.05) / 0.3), b = easeOut((t - from - 0.1) / 0.3);
  return (
    <>
      <Title lines={[CFG.brand.cta]} y={420} size={96} weight={600} track={0.01} caps={false} italic color={pal.paper} opacity={c} />
      <Title lines={[CFG.brand.handleLine]} y={528} size={66} weight={600} track={0.02} caps={false} color={pal.paper} opacity={c} />
      <div style={{ position: "absolute", left: 65, right: 65, top: 584, textAlign: "center", fontFamily: FAMILY, fontWeight: 500, fontSize: 42, color: pal.paper, opacity: c, letterSpacing: "0.01em" }}>{CFG.brand.email}</div>
      <Wordmark y={830} pal={pal} opacity={b} />
    </>
  );
};

export type FilmProps = { palette?: string; frozen?: boolean; layout?: string; noTitles?: boolean };
export const Film: React.FC<FilmProps> = ({ palette, frozen, layout, noTitles }) => {
  const f = useCurrentFrame(), t = f / FPS, pal = getPalette(palette), L = layoutSpec(layout);
  const shot = SHOTS.find((s) => t >= s.from && t < s.to) ?? SHOTS[SHOTS.length - 1];
  const card = shot.kind === "card";
  // перед карточкой полосы смыкаются (последние close с продукта)
  const next = SHOTS[SHOTS.indexOf(shot) + 1];
  const close = next?.kind === "card" ? (next.p?.close ?? 0.45) : 0;
  const reveal = card ? 0 : close ? 1 - easeInOut((t - (shot.to - close)) / close) : 1;
  return (
    <Letterbox pal={pal} frozen={frozen} id={`f-${shot.id}`} reveal={reveal} fh={L.fh} view={shot.p?.view ?? L.view}
      overlay={<>
        {!noTitles && TITLES.map((c, i) => <TitleView key={i} c={c} t={t} pal={pal} L={L} />)}
        {card && !noTitles && <Card t={t} from={shot.from} pal={pal} />}
      </>}>
      <ShotView s={shot} t={t} pal={pal} />
    </Letterbox>
  );
};
