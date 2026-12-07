# Таблица реакций на скрипы по формулам рендера (копия react() из src/film/Film.tsx), по кадрам 30 fps.
# Копию сверяем с замером по готовым кадрам там, где замер надёжен (без очков: скрипы 1 и 2, v38/measure_v38.py).
# Видимость: зрачок сдвинулся на 0,03 r (около 1,3 px в 1080, видно в 100 %) или шея/корпус на 0,5°.
import json, math, sys
sys.stdout.reconfigure(encoding="utf-8")
FPS = 30
cfg = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "config.json", encoding="utf-8"))["film"]
c01 = lambda x: max(0.0, min(1.0, x))
def eio(t): t = c01(t); return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2
def eo(t): return 1 - (1 - c01(t)) ** 3
def bump(d, rise, fall): return 0 if d <= 0 else eio(d / rise) if d < rise else 1 - eio((d - rise) / fall)
def prog(d, n):
    tu, ho, bk = n.get("turn", .3), n.get("hold", .2), n.get("back", .5)
    if d <= 0: return 0
    up = eo if n.get("legacy") else eio
    return up(d / tu) if d < tu else 1 if d < tu + ho else 1 - eio((d - tu - ho) / bk)
def state(t, rest, creaks, specs):
    ve = vf = 0; sp = {}; neck = lean = 0
    for i, c in enumerate(creaks):
        n = specs[i] if i < len(specs) else None
        if not n: continue
        d = t - c - n.get("delay", 0); tu = n.get("turn", .3)
        e = prog(d, n); f = prog(d - n.get("lead", 0), n)
        if max(e, f) > max(ve, vf): ve, vf, sp = e, f, n
        neck += n.get("neck", 0) * f + n.get("prep", 0) * bump(d + 0.12, 0.3, tu * 0.7); lean += n.get("lean", 0) * f
    look = rest["look"] + (sp.get("look", rest["look"]) - rest["look"]) * ve
    face = rest["face"] + (sp.get("face", rest["face"]) - rest["face"]) * vf
    return look * 0.48, face * 0.48, neck, lean   # зрачок и лицо в долях радиуса головы (как в Figure.tsx)
rows = []
for s in cfg["shots"]:
    p = s.get("p", {})
    if "notice" not in p: continue
    rest = p["rest"]
    for k, ct in enumerate(p["creaks"]):
        n = p["notice"][k]; f0 = int(math.floor(ct * FPS + 1e-6))
        end = int(math.floor(s["to"] * FPS)) - 1
        if k + 1 < len(p["creaks"]): end = min(end, int(math.floor((p["creaks"][k + 1] + p["notice"][k + 1].get("delay", 0)) * FPS)))
        fr = range(f0, end + 1)
        S = {i: state(i / FPS, rest, p["creaks"], p["notice"]) for i in fr}
        L0, F0, N0, B0 = S[f0]
        dl = {i: abs(S[i][0] - L0) for i in fr}; df = {i: abs(S[i][1] - F0) for i in fr}
        db = {i: max(abs(S[i][2] - N0), abs(S[i][3] - B0)) for i in fr}
        mx = max(dl.values())
        body = next((i for i in fr if db[i] >= 0.5), None)
        eye0 = next((i for i in fr if dl[i] >= 0.03 * 0.48 / 0.48 * 1 and dl[i] >= 0.03), None)
        face0 = next((i for i in fr if df[i] >= 0.03), None)
        pk = [i for i in fr if dl[i] >= 0.95 * mx] if mx > 0 else []
        back = next((i for i in fr if pk and i > pk[-1] and dl[i] <= 0.05 * mx), None)
        steps = [abs(S[i][0] - S[i - 1][0]) for i in fr if i - 1 in S]
        blink = n.get("blink")
        bl = None
        if blink:
            b0 = ct + n.get("delay", 0); bl = (int(math.floor(b0 * FPS)) + 1, int(math.floor((b0 + 0.333) * FPS)))
        first_any = min([x for x in (body, eye0, face0, bl[0] if bl else None) if x is not None], default=None)
        rows.append(dict(shot=s["id"], k=k + 1, creak=ct, f0=f0, delay=n.get("delay", 0), first_any=first_any, body=body, eye0=eye0, face0=face0,
                         peak=(pk[0], pk[-1]) if pk else None, back=back, travel=mx, max_step=max(steps) if steps else 0, blink=bl, cut=end))
json.dump(rows, open(sys.argv[2] if len(sys.argv) > 2 else "out/reaction_table.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for r in rows:
    fa = r["first_any"]
    print(f"{r['shot']:4} #{r['k']} скрип {r['creak']:.3f} (кадр {r['f0']}): задано {r['delay']:.2f} с; первое видимое движение кадр {fa} ({(fa - r['f0']) / FPS:.2f} с: "
          f"тело {r['body']}, зрачок {r['eye0']}, лицо {r['face0']}{', моргание ' + str(r['blink']) if r['blink'] else ''});"
          f" зрачок переезжает {r['eye0']}–{r['peak'][0] if r['peak'] else '—'} ({(r['peak'][0] - r['eye0'] + 1) if r['peak'] and r['eye0'] else '—'} кадр.) на {r['travel']:.2f} r,"
          f" шаг за кадр до {r['max_step']:.3f} r; лицо отстаёт на {(r['face0'] - r['eye0']) if r['face0'] and r['eye0'] else '—'} кадр.;"
          f" держит {r['peak'][0] if r['peak'] else '—'}–{r['peak'][1] if r['peak'] else '—'}; вернулся к кадру {r['back']} (план до кадра {r['cut']})")
