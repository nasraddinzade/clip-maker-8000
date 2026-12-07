# Покадровая синхронность ролика 34 с (по рендерам без зерна с титрами и без, по сведённому звуку):
# 1) скрип: начало движения двери (кадры без титров) и появление титра для глухих совпадают с кадром скрипа (±1 кадр);
#    звук скрипа: начало скрипа в файле + место в сведении;
# 2) реплики: титр появляется не позже 0,3 с после начала фразы голоса (огибающая дорожки голоса);
# 3) капля: кадр касания (капля исчезает с носика, на петле блик) совпадает с кадром обрыва музыки;
# 4) таблица событий в out/events.md. Рамки двери и капли — config.json, checks.doorBox (по виду плана) и checks.dropBox; у новой истории свои.
import json, os, sys
import numpy as np, soundfile as sf
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
FPS = 30
c = json.load(open(os.environ.get("CONFIG", "config.json"), encoding="utf-8")); F = c["film"]
T = os.environ.get("FRAMES", "out/frames")   # кадры ti/nt готовит checks/run_checks.sh
def fr(i, d): return np.asarray(Image.open(f"{T}/{d}/{i + 1:04d}.png").convert("L")).astype(float)
def frame(t): return int(np.floor(t * FPS + 1e-6))
def txt_on(i):  # в полосе титров внутри картинки есть текст: заметная доля пикселей сильно отличается от кадра без титров
    d = np.abs(fr(i, "ti")[SUB0:SUB1] - fr(i, "nt")[SUB0:SUB1])
    return (d > 40).mean() > 0.002
rows, bad = [], 0

# --- 1. скрипы: движение двери (вырез двери, кадры без титров sy) и титр для глухих (разница с титрами и без в полосе титров)
shots = {s["id"]: s for s in F["shots"]}
CH = c["checks"]   # рамки в координатах полного кадра 1080×1920: [x0, y0, x1, y1]
# полоса реплик внутри картинки в полосе ti/nt (вырез с y 500, вдвое): от базовой линии brand.frame.subInside −212 до +38 px
SUB0, SUB1 = (c["brand"]["frame"]["subInside"] - 212 - 500) // 2, (c["brand"]["frame"]["subInside"] + 38 - 500) // 2
def half(b):  # полный кадр → полоса картинки, вырезанная с y 500 и уменьшенная вдвое (кадры ti/nt из run_checks.sh)
    x0, y0, x1, y1 = b; return (x0 // 2, (y0 - 500) // 2, x1 // 2, (y1 - 500) // 2)
def door_box(sid):  # дверь плана по его виду (hall, rain, …), в координатах полосы ti/nt
    return half(CH["doorBox"][shots[sid]["kind"]])
sdh = [t for t in F["titles"] if t["place"] == "sdh"]
cr_audio_onset = None
a, sr = sf.read(F.get("sounds", {}).get("creak", "mix/creak_48k.wav"), dtype="float64"); a = a.mean(1) if a.ndim > 1 else a
h = int(0.005 * sr); e = np.array([20 * np.log10(np.sqrt((a[j:j + h] ** 2).mean()) + 1e-9) for j in range(0, len(a) - h, h)])
cr_audio_onset = round(np.where(e > e.max() - 30)[0][0] * 0.005, 3)  # начало скрипа в файле: -30 dB от пика
for sid, s in shots.items():
    for k, ct in enumerate(s.get("p", {}).get("creaks", [])):
        f0 = frame(ct); x0, y0, x1, y1 = door_box(sid)
        diffs = [np.abs(fr(i, "nt")[y0:y1, x0:x1] - fr(i - 1, "nt")[y0:y1, x0:x1]).mean() for i in range(max(1, f0 - 3), f0 + 8)]
        mv = next((max(1, f0 - 3) + j for j, d in enumerate(diffs) if d > 0.4), None)
        tt = next(t for t in sdh if abs(t["from"] - ct) < 0.01) if any(abs(t["from"] - ct) < 0.01 for t in sdh) else None
        on = None
        if tt:
            for i in range(max(0, f0 - 2), f0 + 8):
                if txt_on(i):
                    on = i; break
        audio_t = round(ct - 0.10 + cr_audio_onset, 3)
        ok = mv is not None and abs(mv - f0) <= 1 and on is not None and abs(on - f0) <= 1 and abs(frame(audio_t) - f0) <= 1
        bad += not ok
        rows.append(("скрип", f"{sid}", ct, f0, f"дверь двинулась: кадр {mv}; титр {tt['lines'][0] if tt else '—'}: кадр {on}; звук скрипа {audio_t} с (кадр {frame(audio_t)})", ok))

# --- 2. реплики и голос
v, vsr = sf.read("mix/voice_only.wav", dtype="float64"); v = v.mean(1)
L = {x["file"]: x for x in json.load(open(F["voice"]["lengths"], encoding="utf-8"))}
subs = [t for t in F["titles"] if t["place"] == "sub"]
for line in F["voice"]["lines"]:
    t0 = line["speechAt"]; seg = v[int((t0 - 0.3) * vsr): int((t0 + 0.5) * vsr)]; hh = int(0.01 * vsr)
    ee = np.array([20 * np.log10(np.sqrt((seg[j:j + hh] ** 2).mean()) + 1e-9) for j in range(0, len(seg) - hh, hh)])
    real = round(t0 - 0.3 + np.where(ee > -42)[0][0] * 0.01, 2)
    txt = L[line["file"]]["text"]
    sub = next(t for t in subs if t["from"] <= real + 0.3 and t["to"] >= real and txt.split()[0] in " ".join(t["lines"]))
    on = next((i for i in range(frame(sub["from"]) - 2, frame(sub["from"]) + 10) if txt_on(i)), None)
    lag = round(on / FPS - real, 2) if on is not None else None
    ok = lag is not None and lag <= 0.3; bad += not ok
    seen = f"виден с кадра {on} ({on / FPS:.2f} с), задержка {lag} с" if on is not None else "НЕ НАЙДЕН в полосе реплик"
    rows.append(("реплика", f"«{txt}»", real, frame(real), f"титр «{' / '.join(sub['lines'])}» {seen}", ok))

# --- 3. капля и обрыв музыки
s4b = shots["s4b"]; touch = s4b["from"] + s4b.get("p", {}).get("touch", 0.85) * (s4b["to"] - s4b["from"])
mx, msr = sf.read(os.environ.get("MIX", "mix/mix_m20.wav"), dtype="float64"); mm = np.abs(mx).max(1)
cut_i = int(F["music"]["cutAt"] * msr); last = cut_i - 1 - np.argmax(mm[cut_i - int(0.2 * msr):cut_i][::-1] > 1e-6)
first_zero = last + 1; cut_t = first_zero / msr
# капля по картинке: на носике есть капля (светлая, масло) до касания, после касания на петле блик
def drop_present(i):
    x0, y0, x1, y1 = half(CH["dropBox"]); im = fr(i, "nt")  # капля на носике: светлое в зоне checks.dropBox
    return (im[y0:y1, x0:x1] > 190).mean()
seq = [(i, round(drop_present(i), 3)) for i in range(frame(touch) - 4, frame(touch) + 4)]
gone = next((i for i, p in seq if p < seq[0][1] * 0.35), None)
# первый кадр без музыки: обрыв кончается затуханием 8 мс, последние отсчёты ниже порога, поэтому граница кадра, а не floor
SHIFT = float(sys.argv[sys.argv.index("--bad-shift") + 1]) if "--bad-shift" in sys.argv else 0.0   # плохой вход: сдвиг обрыва, с
cut_t += SHIFT; silent = int(np.ceil(cut_t * FPS - 1e-3))
ok = gone is not None and abs(cut_t * FPS - gone) <= 0.1; bad += not ok   # обрыв на границе кадра, где капля пропала (допуск 0,1 кадра)
rows.append(("капля", "касание петли", round(touch, 3), frame(touch), f"капля исчезает с кадра {gone}; музыка обрывается в {cut_t:.4f} с, первый кадр без музыки {silent}; доля светлого в зоне капли по кадрам {seq}", ok))

with open("out/events.md", "w", encoding="utf-8") as fo:
    fo.write("| Событие | Что | Время, с | Кадр | Проверка по рендеру и звуку | Итог |\n|---|---|---|---|---|---|\n")
    for r in rows: fo.write(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]} | {'✔' if r[5] else '✘'} |\n")
for r in rows: print(('✔' if r[5] else '✘'), r[0], r[1], r[2], 'кадр', r[3], '|', r[4][:150])
print("ИТОГ:", "нарушений нет" if not bad else f"нарушений {bad}")
