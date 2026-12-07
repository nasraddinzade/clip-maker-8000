# Покадрово до карточки: рамка титров внутри картинки = разница кадра с титрами и без по всему окну картинки
# (вырез от brand.frame.top на высоту окна, его делает run_checks.sh; титр не на своём месте тоже найдётся),
# внутри рамки на кадре без титров ищется тушь (< 80) — элемент в рамке титра. Плюс низ текста не ниже y 1248
# и боковые поля 65 px. Кадры без текста в вырезе пропускаются. Зерно заморожено в обоих рендерах.
import sys, numpy as np
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
import os, json
T = os.environ.get("FRAMES", "out/frames")
C = json.load(open(os.environ.get("CONFIG", "config.json"), encoding="utf-8"))
Y0 = C["brand"]["frame"]["top"]                                     # верх окна картинки в кадре 1080×1920
CARD = next((s["from"] for s in C["film"]["shots"] if s["kind"] == "card"), C["film"]["duration"])
N_END = int(round(CARD * C["video"]["fps"]))
bad, checked, worst = [], 0, 0.0
for i in range(1, N_END + 1):  # до карточки студии: там текст на чёрном, не на картинке
    a = np.asarray(Image.open(f"{T}/ca/{i:04d}.png").convert("L")).astype(float)
    b = np.asarray(Image.open(f"{T}/cb/{i:04d}.png").convert("L")).astype(float)
    d = np.abs(a - b) > 50
    if d.sum() < 200: continue
    # рамка по самому крупному сплошному блоку строк с разницей (разрыв до 4 строк): текст титра — одна полоса,
    # одиночный шум сжатия на контрастном краю (между двумя рендерами) не растягивает рамку
    rs = d.sum(1); on = np.where(rs >= 6)[0]; runs = []; st = None
    for k, r in enumerate(on):
        if st is None: st = r; pr = r
        elif r - pr > 4: runs.append((st, pr)); st = r
        pr = r
    if st is not None: runs.append((st, pr))
    if runs:
        a0, a1 = max(runs, key=lambda q: rs[q[0]:q[1] + 1].sum()); keep = np.zeros_like(rs, bool); keep[a0:a1 + 1] = True; d = d & keep[:, None]
    if d.sum() < 200: continue
    ys, xs = np.where(d); checked += 1
    y0, y1, x0, x1 = max(0, ys.min() - 8), ys.max() + 8, max(0, xs.min() - 8), xs.max() + 8
    ink = (b[y0:y1, x0:x1] < 80).mean() * 100; worst = max(worst, ink)
    low, side = ys.max() + Y0 > 1248, xs.min() < 65 or xs.max() > 1015
    if ink > 0.05 or low or side:
        bad.append((i - 1, round((i - 1) / 30, 2), round(ink, 2), int(ys.max() + Y0), int(xs.min()), int(xs.max())))
print("кадров с титрами внутри картинки:", checked, "| нарушений:", len(bad), "| худшая доля туши в рамке:", round(worst, 2), "%")
for r in bad[:20]: print("  кадр", r[0], f"({r[1]} с): тушь {r[2]} %, низ текста y {r[3]}, x {r[4]}–{r[5]}")
