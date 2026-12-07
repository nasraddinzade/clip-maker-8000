# Разбор дублей ElevenLabs: распознавание (Whisper large-v3) против текста, особенно «Two souls»;
# нарезка на 6 фраз по самой тихой точке между концом фразы и началом следующей (таймкоды символов);
# длины речи по огибающей (тишина ниже -42 dBFS); файлы на слух -16 LUFS и склейка всех подряд с таймкодами.
import glob, json, os, re, subprocess, sys, difflib
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
sys.stdout.reconfigure(encoding="utf-8")
import os
FF = os.environ.get("FFMPEG", "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe")
SR = 48000
PHRASES = ["Two souls.", "One hallway.", "Thirty years.", "Until today.", "Silence.", "Thirty years in the making."]
NUM = {"30": "thirty"}
norm = lambda t: [NUM.get(w, w) for w in re.findall(r"[a-z0-9']+", re.sub(r"\[[^\]]*\]", " ", t.lower()))]
m = WhisperModel("large-v3", device="cpu", compute_type="int8")
meter = pyln.Meter(SR)
os.makedirs("listen", exist_ok=True); os.makedirs("cuts", exist_ok=True)

def load(mp3):
    wav = mp3[:-4] + "_48k.wav"
    subprocess.run([FF, "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", str(SR), wav], check=True)
    a, _ = sf.read(wav, dtype="float64"); os.remove(wav); return a

def env_db(a, hop=0.01):
    h = int(hop * SR); return np.array([20 * np.log10(np.sqrt((a[i:i + h] ** 2).mean()) + 1e-9) for i in range(0, len(a) - h, h)])

def bounds(a, th=-42):
    e = env_db(a); on = np.where(e > th)[0]
    return (on[0] * 0.01, (on[-1] + 1) * 0.01) if len(on) else (0, 0)

results = {}
for js in sorted(glob.glob("takes/*.json")):
    meta = json.load(open(js, encoding="utf-8")); key = os.path.basename(js)[:-5]
    a = load(js[:-5] + ".mp3")
    al = meta["alignment"]; chars = al["characters"]; st = al["character_start_times_seconds"]; en = al["character_end_times_seconds"]
    text = "".join(chars)
    # позиции фраз в тексте запроса (теги пропускаются)
    pos, cur = [], 0
    for p in PHRASES:
        i = text.find(p, cur); pos.append((i, i + len(p))); cur = i + len(p)
    cutpts = [0.0]
    for k in range(len(PHRASES) - 1):
        t_end = en[pos[k][1] - 1]; t_next = st[pos[k + 1][0]]
        lo, hi = int(max(t_end - 0.05, 0) * SR), int(max(t_next + 0.25, t_end + 0.1) * SR)  # начало следующего слова приходит раньше настоящего
        w = int(0.02 * SR); seg = a[lo:hi]
        rms = [np.sqrt((seg[i:i + w] ** 2).mean()) for i in range(0, max(1, len(seg) - w), int(0.005 * SR))]
        j = int(np.argmin(rms)); cutpts.append((lo + j * int(0.005 * SR) + w // 2) / SR)
    cutpts.append(len(a) / SR)
    pieces = []
    for k in range(len(PHRASES)):
        seg = a[int(cutpts[k] * SR):int(cutpts[k + 1] * SR)]
        sf.write(f"cuts/{key}_{k + 1:02d}.wav", seg.astype(np.float32), SR, subtype="PCM_24")
        b0, b1 = bounds(seg); pieces.append({"phrase": PHRASES[k], "cut": [round(cutpts[k], 2), round(cutpts[k + 1], 2)], "speech": round(b1 - b0, 2), "speech_in_take": [round(cutpts[k] + b0, 2), round(cutpts[k] + b1, 2)], "cut_level_db": None})
    for k in range(1, len(cutpts) - 1):
        i = int(cutpts[k] * SR); pieces[k - 1]["cut_level_db"] = round(20 * np.log10(np.sqrt((a[i - 480:i + 480] ** 2).mean()) + 1e-12), 1)
    gaps = [round(pieces[k + 1]["speech_in_take"][0] - pieces[k]["speech_in_take"][1], 2) for k in range(len(PHRASES) - 1)]
    # распознавание всего дубля и первой фразы отдельно
    segs, _ = m.transcribe(resample_poly(a, 1, 3).astype(np.float32), language="en", beam_size=5, vad_filter=False)
    asr = " ".join(s.text.strip() for s in segs)
    diff = [x for x in difflib.ndiff(norm(" ".join(PHRASES)), norm(asr)) if x[0] in "+-"]
    f1, _ = sf.read(f"cuts/{key}_01.wav", dtype="float32")
    s1, _ = m.transcribe(resample_poly(f1, 1, 3).astype(np.float32), language="en", beam_size=5, vad_filter=False)
    first = " ".join(s.text.strip() for s in s1)
    speech_total = round(sum(p["speech"] for p in pieces), 2)
    results[key] = {"voice": meta["voice"], "variant": meta["variant"], "take_len": round(len(a) / SR, 2), "speech_total": speech_total,
                    "gaps": gaps, "asr": asr, "diff": diff, "first_phrase_asr": first, "pieces": pieces}
    ok = "дословно" if not diff else "РАСХОЖДЕНИЕ " + " ".join(diff)
    print(f"{key}: дубль {len(a)/SR:.2f} с, речь {speech_total:.2f} с | {ok} | первая фраза: «{first}» | паузы {gaps}", flush=True)
    # файл на слух: весь дубль, -16 LUFS
    out = a * 10 ** ((-16 - meter.integrated_loudness(a)) / 20)
    sf.write(f"listen/{key}.wav", out.astype(np.float32), SR, subtype="PCM_24")
json.dump(results, open("analysis.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# склейка всех дублей подряд, 2 с тишины между ними, таймкоды
order = sorted(results)
gap = np.zeros(int(2.0 * SR)); parts, t, table = [], 0.0, []
for k in order:
    x, _ = sf.read(f"listen/{k}.wav", dtype="float64")
    table.append((k, results[k]["voice"], results[k]["variant"], round(t, 2), round(t + len(x) / SR, 2)))
    parts += [x, gap]; t += len(x) / SR + 2.0
allx = np.concatenate(parts)
sf.write("listen/all_takes.wav", allx.astype(np.float32), SR, subtype="PCM_24")
ok = all(table[i][4] <= table[i + 1][3] for i in range(len(table) - 1)) and abs(len(allx) / SR - t) < 0.01
json.dump({"table": table, "no_overlap_and_length_ok": ok, "length": round(len(allx) / SR, 2)}, open("listen/all_takes.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for r in table: print(" | ".join(map(str, r)))
print("склейка: куски не перекрываются и длина сходится:", ok, round(len(allx) / SR, 2), "с")
