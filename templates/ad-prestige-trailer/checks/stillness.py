# Неподвижность по кадрам без зерна (tools/motion.py репозитория правил) на участках ролика до карточки,
# кроме принятых пауз из config.json, checks.acceptedHolds (каждая с причиной, записанной в rhythm.md/brief.md проекта).
# Запуск из корня шаблона: python checks/stillness.py <папка маленьких кадров f_NNNNNN.png> <репозиторий правил>
import json, os, re, subprocess, sys
sys.stdout.reconfigure(encoding="utf-8")
frames, repo = sys.argv[1], sys.argv[2]
C = json.load(open(os.environ.get("CONFIG", "config.json"), encoding="utf-8")); F = C["film"]; CH = C.get("checks", {})
FPS = C["video"]["fps"]; MAX = CH.get("maxHold", 0.7)
card = next((s["from"] for s in F["shots"] if s["kind"] == "card"), F["duration"])
cuts = sorted((h["from"], h["to"]) for h in CH.get("acceptedHolds", []))
segs, t = [], 0.0
for a, b in cuts:
    if a > t: segs.append((t, a))
    t = max(t, b)
segs.append((t, card))
bad = 0
for a, b in segs:
    f0, f1 = int(round(a * FPS)), int(round(b * FPS)) - 1
    if f1 - f0 < 3: continue
    out = subprocess.run([sys.executable, f"{repo}/tools/motion.py", "--frames", frames, "--fps", str(FPS), "--max-hold", str(MAX),
                          "--from", str(f0), "--to", str(f1)], capture_output=True, text=True, encoding="utf-8").stdout
    m = re.search(r"самый длинный участок.*?: ([\d.]+) с, кончается на ([\d.]+) с", out)
    hold, end = (float(m.group(1)), float(m.group(2))) if m else (0.0, None)
    ok = hold <= MAX; bad += not ok
    print(f"{'ок' if ok else 'ПРЕВЫШЕНИЕ'} {a:.2f}–{b:.2f} с: самый длинный участок без движения {hold:.2f} с" + (f" (кончается на {end:.2f} с)" if end else "") + f", предел {MAX} с")
for h in CH.get("acceptedHolds", []):
    print(f"принятая пауза {h['from']:.2f}–{h['to']:.2f} с не мерится: {h['why']}")
print("ИТОГ неподвижности:", "нарушений нет" if not bad else f"нарушений {bad}")
