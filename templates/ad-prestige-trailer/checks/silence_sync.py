# Покадровая синхронность момента тишины v41 (вариант A, B или C): капля, звук капли / заглушённый скрип, обрыв музыки,
# первый кадр движения двери, кадр появления титров [DOOR CREA—] и [SILENCE]. Рендеры без зерна с титрами и без, сведение варианта.
# Правило кадров: звук начинается в кадре f = floor(t·30), картинка и титр — в следующем кадре (как у всех скрипов ролика).
# Запуск из корня шаблона: python checks/silence_sync.py <config.json> <сведение.wav> <метка>; рендеры без зерна out/frozen.mp4 и out/frozen_nt.mp4.
# Рамки двери (крупный план петли checks.doorBox.hinge, план открывания checks.doorBox.open) и капли (checks.dropBox) — из config.json.
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
CFG_PATH, MIX, V = sys.argv[1], sys.argv[2], sys.argv[3]; FPS = 30; T = os.environ.get("FRAMES", "out/frames")
FF = os.path.abspath(os.environ.get("FFMPEG", "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"))   # абсолютный: относительный путь Windows из Python не находит
CALL = json.load(open(CFG_PATH, encoding="utf-8")); c = CALL["film"]; CH = CALL["checks"]; S = {s["id"]: s for s in c["shots"]}
F0, F1 = 570, 625
for kind in ("frozen", "frozen_nt"):
    d = f"{T}/silence_{kind}"; os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d, f))
    subprocess.run([FF, "-v", "error", "-ss", f"{F0 / FPS:.4f}", "-i", f"out/{kind}.mp4", "-frames:v", str(F1 - F0), f"{d}/%04d.png"], check=True)
def im(kind, i): return np.asarray(Image.open(f"{T}/silence_{kind}/{i - F0 + 1:04d}.png").convert("L")).astype(float)
def moved(i, box): x0, y0, x1, y1 = box; return np.abs(im("frozen_nt", i)[y0:y1, x0:x1] - im("frozen_nt", i - 1)[y0:y1, x0:x1]).mean()
def title_on(i, band): y0, y1 = band; return (np.abs(im("frozen", i)[y0:y1] - im("frozen_nt", i)[y0:y1]) > 40).mean() > 0.002
fr = lambda t: int(np.floor(t * FPS + 1e-6))
rows, bad = [], 0
def row(what, val, ok): global bad; bad += not ok; rows.append((what, val, ok)); print(("✔" if ok else "✘"), what, "|", val)
# капля: пропадает с носика (кадр касания) — та же зона, что в sync_check (уменьшено вдвое, вырез y 500..1260)
s4b = S["s4b"]; touch = s4b["from"] + s4b["p"].get("touch", 0.85) * (s4b["to"] - s4b["from"])
def drop(i):  # та же зона, что в sync_check: полоса с y 500, уменьшенная вдвое
    x0, y0, x1, y1 = CH["dropBox"]; a = im("frozen_nt", i)[500:1260:2, ::2]
    return (a[(y0 - 500) // 2:(y1 - 500) // 2, x0 // 2:x1 // 2] > 190).mean()
seq = [(i, drop(i)) for i in range(fr(touch) - 3, fr(touch) + 4)]
gone = next((i for i, p in seq if p < seq[0][1] * 0.35), None)
# звук: обрыв музыки и события из конфига; ноль в сведении
mx, sr = sf.read(MIX, dtype="float64"); m = np.abs(mx).max(1)
cut = c["music"]["cutAt"]; zero0 = next(i for i in range(int((cut + 0.005) * sr), len(m)) if m[i:int(c["music"]["resumeAt"] * sr) - 10].max() == 0) / sr
ev = c["sfx"][0]
if not any("cut" in e for e in c.get("sfx", [])):   # капля (обрыв на звуке события), иначе — заглушённый звук (вариант «скрип глохнет»)
    row("капля исчезает с носика", f"кадр {gone} (касание {touch:.3f} с)", gone is not None)
    row("обрыв музыки и звук капли в кадре исчезновения капли", f"обрыв {cut:.4f} с = граница кадра {cut * FPS:.2f}; атака капли {ev['at']:.4f} с = граница кадра {ev['at'] * FPS:.2f}; капля пропала с кадра {gone}",
        gone is not None and abs(cut * FPS - gone) <= 0.1 and abs(ev["at"] * FPS - gone) <= 0.1)   # время в конфиге округлено до 0,1 мс: сравнение с границей кадра, допуск 0,1 кадра
    row("хвост капли, потом цифровой ноль", f"ноль с {zero0:.3f} с до {c['music']['resumeAt']} с ({c['music']['resumeAt'] - zero0:.2f} с)", zero0 < c["music"]["resumeAt"] - 2.5)
else:
    row("капля исчезает с носика", f"кадр {gone} (касание {touch:.3f} с)", gone is not None)
    dbox = tuple(CH["doorBox"]["hinge"])                        # щель между наличником и полотном над петлёй, полный кадр
    dm = next((i for i in range(fr(ev["at"]) - 2, fr(ev["at"]) + 6) if moved(i, dbox) > 0.3), None)
    cre = next((i for i in range(fr(ev["at"]) - 2, fr(ev["at"]) + 6) if title_on(i, (300, 520))), None)
    row("скрип: звук, дверь и титр [DOOR CREA—]", f"атака скрипа {ev['at']:.3f} с (кадр {fr(ev['at'])}); дверь двинулась кадр {dm}; титр кадр {cre}",
        dm is not None and cre is not None and dm == fr(ev["at"]) + 1 and cre == fr(ev["at"]) + 1)
    choke = ev["at"] + ev["cut"]
    row("скрип глохнет вместе с музыкой", f"скрип обрывается {choke:.4f} с, музыка {cut:.4f} с (затухание {c['music'].get('cutFade')} с), цифровой ноль с {zero0:.3f} с",
        abs(choke - cut) < 0.002 and zero0 < cut + 0.02)
    st = next((i for i in range(fr(cut) - 2, fr(cut) + 4) if title_on(i, (300, 520)) and i >= fr(cut)), None)
    still = [round(moved(i, dbox), 2) for i in range(fr(cut), fr(S["s5a"]["from"]))]
    row("[SILENCE] в первом кадре тишины, дверь ещё идёт", f"тишина с кадра {fr(cut)}; [SILENCE] кадр {st}; движение двери по кадрам тишины в крупном плане {still}",
        st == fr(cut) and all(v > 0.02 for v in still))
# дверь в плане 5a и [SILENCE] на обычном месте
s5a = S["s5a"]; door5a = tuple(CH["doorBox"]["open"])
o0 = fr(s5a["p"]["openAt"]); c0 = int(np.ceil(s5a["from"] * FPS)) + 1   # первый кадр после склейки сравнивать нельзя: меняется всё
dm5 = next((i for i in range(max(o0 - 1, c0), o0 + 8) if moved(i, door5a) > 0.3), None)
if not any("cut" in e for e in c.get("sfx", [])):   # капля (обрыв на звуке события), иначе — заглушённый звук (вариант «скрип глохнет»)
    sil = next(t for t in c["titles"] if t.get("lines") == ["[SILENCE]"])
    so = next((i for i in range(fr(sil["from"]) - 3, fr(sil["from"]) + 4) if title_on(i, (1100, 1260))), None)
    row("дверь поворачивается в тишине, [SILENCE] в кадре начала движения", f"дверь двинулась кадр {dm5}; [SILENCE] кадр {so}", dm5 is not None and so == dm5)
else:
    row("дверь продолжает поворот в плане 5a (тишина)", f"дверь двинулась кадр {dm5}", dm5 is not None)
print("ИТОГ:", "нарушений нет" if not bad else f"нарушений {bad}")
open(f"out/silence_events_{V}.md", "w", encoding="utf-8").write("| Что | Кадры и время | Итог |\n|---|---|---|\n" + "".join(f"| {a} | {b} | {'✔' if ok else '✘'} |\n" for a, b, ok in rows))
