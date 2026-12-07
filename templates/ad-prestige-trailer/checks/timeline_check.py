# Проверки таймлайна по config.json и голосу (без рендера):
# 1) время показа каждого титра >= слова/2,5 + 0,4 с (video-ad-craft);
# 2) участки без какого-либо текста на экране <= 1,5 с (video-qa, реклама); карточка студии считается текстом;
# 3) реплика появляется не позже 0,3 с после начала своей фразы голоса (CLAUDE.md, «Подписи»);
# 4) длины планов: разброс (max/min) и коэффициент вариации (video-ad-craft: разброс >= 4, CV >= 0,25).
# Плохой вход: --bad подмешивает короткий титр и дыру 2 с, проверка должна их найти.
import json, re, sys, statistics
sys.stdout.reconfigure(encoding="utf-8")
import os
c = json.load(open(os.environ.get("CONFIG", "config.json"), encoding="utf-8"))
T = [dict(t) for t in c["film"]["titles"]]
shots = c["film"]["shots"]; D = c["film"]["duration"]
if "--bad" in sys.argv:
    T.append({"place": "sdh", "lines": ["[ONE TWO THREE FOUR]"], "from": 5.0, "to": 5.6})
    T = [t for t in T if not (t["place"] == "sdh" and t["lines"] == ["[SILENCE]"])]
words = lambda t: len(re.findall(r"[A-Za-z']+", " ".join(t.get("lines", [])))) if t["place"] not in ("credit", "product") else (5 if t["place"] == "credit" else 3)
bad = 0
print("1. Время показа (норма слова/2,5+0,4):")
for t in T:
    dur = min(t["to"], D) - max(t["from"], 0); need = words(t) / 2.5 + 0.4
    ok = dur >= need - 1e-6; bad += not ok
    print(f"   {'✔' if ok else '✘'} {t['place']:7} {' / '.join(t.get('lines', [t['place']]))[:40]:40} {dur:.2f} с, нужно {need:.2f}")
card = next(s for s in shots if s["kind"] == "card")
iv = sorted([(max(t["from"], 0), t["to"]) for t in T] + [(card["from"] + 0.1, D)])
gaps, cur = [], 0.0
for a, b in iv:
    if a > cur: gaps.append((round(cur, 2), round(a, 2), round(a - cur, 2)))
    cur = max(cur, b)
if cur < D: gaps.append((round(cur, 2), D, round(D - cur, 2)))
print("2. Участки без текста:", [g for g in gaps if g[2] > 0.05] or "нет")
long_gaps = [g for g in gaps if g[2] > 1.5]; bad += len(long_gaps)
print("   длиннее 1,5 с:", long_gaps or "нет")
print("3. Реплика после начала фразы (норма <= 0,3 с):")
voice = c["film"]["voice"]["lines"]; L = {x["file"]: x for x in json.load(open(c["film"]["voice"]["lengths"] if "c" in dir() else cfg["film"]["voice"]["lengths"], encoding="utf-8"))}
for v in voice:
    txt = L[v["file"]]["text"]
    sub = next((t for t in T if t["place"] == "sub" and txt.split()[0] in " ".join(t["lines"]) and t["from"] <= v["speechAt"] + 0.3 and t["to"] >= v["speechAt"]), None)
    ok = sub is not None and sub["from"] - v["speechAt"] <= 0.3; bad += not ok
    print(f"   {'✔' if ok else '✘'} «{txt}» голос {v['speechAt']:.2f}, реплика {sub['from'] if sub else '—'}")
lens = [s["to"] - s["from"] for s in shots]
cv = statistics.pstdev(lens) / statistics.mean(lens)
print(f"4. Планы: {len(lens)}, длины {min(lens):.2f}–{max(lens):.2f} с, разброс {max(lens)/min(lens):.1f}×, CV {cv:.2f}")
bad += (round(max(lens) / min(lens), 2) < 4) + (cv < 0.25)  # округление: 4,8/1,2 во float даёт 3,9999
print("ИТОГ:", "нарушений нет" if not bad else f"нарушений {bad}")
