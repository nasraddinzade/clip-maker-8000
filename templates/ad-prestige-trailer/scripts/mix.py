# Сведение «престижного трейлера» (48 кГц, стерео). Запуск из корня шаблона: python scripts/mix.py <музыка_под_голосом_dB> [метка]
# Все времена из config.json: film.duration, film.voice (dir, lengths, lines), film.music, film.shots (скрипы, дождь).
# Голос: фразы по film.voice.lines (начало речи = speechAt), срез тишины ±30 мс, каждая фраза -16 LUFS, без изменения скорости.
# Музыка (Mixkit «The Farewell»): ролик 0..cutAt ← трек trackStart..trackCut, одно нарастание громкости rampFrom→rampTo
#   (rampDb → 0), обрыв на касании капли cutAt (перед ударом трека 32,25), полная тишина cutAt..resumeAt,
#   на продукте трек продолжается с удара trackResume; затухание fadeFrom..конец.
#   Эквалайзер места голосу: -4 dB на 2,8 кГц, -2 dB полкой ниже 300 Гц, мягкий компрессор 2:1. Без автоприглушения.
# Скрип (Mixkit 195) один и тот же на каждом скрипе, -19 LUFS; дождь (Mixkit 1253) в сцене 3, -30 LUFS.
# Уровень музыки: медиана «музыка минус голос» в окнах речи 0,5 с (где музыка звучит) = аргумент (например -20 или -24).
# Итог: -14 LUFS, true peak <= -1 dBTP (4-кратная передискретизация), длина 26,000 с.
import json, os, sys
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
sys.stdout.reconfigure(encoding="utf-8")
cfg = json.load(open(os.environ.get("CONFIG", "config.json"), encoding="utf-8"))
SR, D = 48000, float(cfg["film"]["duration"])
N = int(round(D * SR))
meter = pyln.Meter(SR)
MU, VO = cfg["film"]["music"], cfg["film"]["voice"]
_S = {x["id"]: x for x in cfg["film"]["shots"]}
PARTS = [("хук 0–3 с", 0, 3.0), ("монтаж лет", _S["s2a"]["from"], _S["s3"]["from"]), ("дождь", _S["s3"]["from"], _S["s4"]["from"]),
         ("маслёнка и капля до обрыва", _S["s4"]["from"], MU["cutAt"]), ("последняя секунда перед обрывом (кульминация)", MU["cutAt"] - 1.0, MU["cutAt"]),
         ("удар на продукте, первые 0,6 с", MU["resumeAt"], MU["resumeAt"] + 0.6), ("продукт после ухода на средний уровень", MU["settleFrom"] + MU["settleDur"], _S["s7"]["from"]),
         ("карточка до затухания", _S["s7"]["from"], MU["fadeFrom"] + 0.01 if MU["fadeFrom"] > _S["s7"]["from"] else _S["s7"]["from"] + 0.5)]
target = float(sys.argv[1]) if len(sys.argv) > 1 else -22.0
tag = sys.argv[2] if len(sys.argv) > 2 else f"m{int(abs(target))}"

def st(a): return np.stack([a, a], 1) if a.ndim == 1 else a
def at(t): return int(round(t * SR))
def norm_lufs(a, lufs): return a * 10 ** ((lufs - meter.integrated_loudness(a)) / 20)
def fade(n, kind):  # косинусная кривая (без линейных)
    x = np.linspace(0, 1, n); c = 0.5 - 0.5 * np.cos(np.pi * x)
    return c if kind == "in" else c[::-1]

# --- голос
L = {x["file"]: x for x in json.load(open(VO["lengths"], encoding="utf-8"))}
voice = np.zeros((N, 2))
vmask = np.zeros(N, bool)
for v in cfg["film"]["voice"]["lines"]:
    it = L[v["file"]]; a, sr = sf.read(f"{VO['dir']}/{v['file']}", dtype="float64")
    a = a[int((it["speech_start"] - 0.03) * sr): int((it["speech_end"] + 0.03) * sr)]
    a = signal.resample_poly(a, SR, sr); a = norm_lufs(st(a), -16.0)
    i0 = at(v["speechAt"] - 0.03); voice[i0:i0 + len(a)] += a; vmask[i0:i0 + len(a)] = True

# --- музыка
tr, sr = sf.read(MU["file"], dtype="float64"); assert sr == SR
def peaking(a, f0, g, q):
    A = 10 ** (g / 40); w = 2 * np.pi * f0 / SR; al = np.sin(w) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; aa = [1 + al / A, -2 * np.cos(w), 1 - al / A]
    return signal.lfilter(b, aa, a, axis=0)
def lowshelf(a, f0, g):
    b, aa = signal.butter(2, f0 / (SR / 2), "low"); low = signal.lfilter(b, aa, a, axis=0)
    return a + (10 ** (g / 20) - 1) * low
def comp(a, thr=-24, ratio=2.0, att=0.02, rel=0.25):
    x = np.abs(a).max(1); env = signal.lfilter([1 - np.exp(-1 / (rel * SR))], [1, -np.exp(-1 / (rel * SR))], x)
    lvl = 20 * np.log10(env + 1e-9); over = np.maximum(0, lvl - thr)
    return a * (10 ** (-(over - over / ratio) / 20))[:, None]
tr = comp(lowshelf(peaking(tr, 2800, -4, 1.0), 300, -2))
music = np.zeros((N, 2))
A0, A1, T0 = 0.0, MU["cutAt"], MU["trackStart"]   # ролик 0..cutAt ← трек trackStart..trackCut
seg = tr[at(T0): at(T0) + at(A1 - A0)].copy()
tt = np.arange(len(seg)) / SR
ru = np.clip((tt - MU["rampFrom"]) / (MU["rampTo"] - MU["rampFrom"]), 0, 1)
ramp_db = MU["rampDb"] * (1 - ru * ru * (3 - 2 * ru))   # одна кривая smoothstep, без линейных
seg *= (10 ** (ramp_db / 20))[:, None]
CF = MU.get("cutFade", 0.008)
seg[-at(CF):] *= fade(at(CF), "out")[:, None]                  # обрыв без щелчка (8 мс; у заглушённого скрипа — вместе со скрипом)
music[:len(seg)] = seg
B0, T1 = MU["resumeAt"], MU["trackResume"]   # продукт ← удар трека
seg2 = tr[at(T1): at(T1) + (N - at(B0))].copy()
seg2[:at(0.008)] *= fade(at(0.008), "in")[:, None]
# средний уровень после удара: плавный уход на settleDb за settleDur (уровень части ролика, не приглушение под голос)
if "settleDb" in MU:
    tt2 = np.arange(len(seg2)) / SR + B0; su = np.clip((tt2 - MU["settleFrom"]) / MU["settleDur"], 0, 1)
    seg2 *= (10 ** (MU["settleDb"] * (su * su * (3 - 2 * su)) / 20))[:, None]
f0 = at(MU["fadeFrom"]) - at(B0); seg2[f0:] *= fade(len(seg2) - f0, "out")[:, None]
music[at(B0):at(B0) + len(seg2)] = seg2

# уровень музыки по медиане в окнах речи, где музыка звучит
def win_db(x, i, n): return 20 * np.log10(np.sqrt((x[i:i + n] ** 2).mean()) + 1e-12)
w = at(0.5); diffs = []
for i in range(0, N - w, w):
    if vmask[i:i + w].mean() > 0.6 and win_db(music, i, w) > -60:
        diffs.append(win_db(music, i, w) - win_db(voice, i, w))
g = target - float(np.median(diffs)); music *= 10 ** (g / 20)
check = [win_db(music, i, w) - win_db(voice, i, w) for i in range(0, N - w, w) if vmask[i:i + w].mean() > 0.6 and win_db(music, i, w) > -60 + g]

# --- скрипы и дождь
SND = cfg["film"].get("sounds", {"creak": "mix/creak_48k.wav", "creakLufs": -19.0, "ambience": [{"file": "mix/rain_48k.wav", "shot": "s3", "lufs": -30.0}]})
cr, _ = sf.read(SND["creak"], dtype="float64"); cr = norm_lufs(cr, SND.get("creakLufs", -19.0))
creaks = sorted({c for s in cfg["film"]["shots"] for c in s.get("p", {}).get("creaks", [])})
sfx = np.zeros((N, 2))
for c in creaks:
    i0 = at(c - 0.10); n = min(len(cr), N - i0); sfx[i0:i0 + n] += cr[:n]
for amb in SND.get("ambience", []):   # фон сцены (дождь): на весь план, вход 0,3 с, выход 0,4 с
    rn, _ = sf.read(amb["file"], dtype="float64"); rn = norm_lufs(rn, amb.get("lufs", -30.0))
    s3 = next(s for s in cfg["film"]["shots"] if s["id"] == amb["shot"])
    r0, r1 = at(s3["from"]), at(s3["to"]); seg3 = rn[:r1 - r0].copy()
    seg3[:at(0.3)] *= fade(at(0.3), "in")[:, None]; seg3[-at(0.4):] *= fade(at(0.4), "out")[:, None]
    sfx[r0:r1] += seg3
# события film.sfx: файл, момент атаки в ролике (at), атака в файле (onset), громкость (lufs), обрыв через cut с после атаки
# с затуханием cutFade (заглушённый скрип) или естественный хвост с мягким концом tailFade (капля)
ev_end = 0.0
for ev in cfg["film"].get("sfx", []):
    a, sr = sf.read(ev["file"], dtype="float64"); a = st(a)
    if sr != SR: a = signal.resample_poly(a, SR // 100, sr // 100, axis=0) if sr != 44100 else signal.resample_poly(a, 160, 147, axis=0)
    a = a[int(round(ev["onset"] * SR)) - at(ev.get("pre", 0.02)):]
    if "cut" in ev:
        n = at(ev.get("pre", 0.02) + ev["cut"]); a = a[:n].copy(); cf = at(ev.get("cutFade", 0.03)); a[-cf:] *= fade(cf, "out")[:, None]
    else:
        tf = at(ev.get("tailFade", 0.05)); a = a.copy(); a[-tf:] *= fade(tf, "out")[:, None]
    if "peakRelCreak" in ev:   # короткий звук (капля): LUFS на 0,4 с не считается — уровень по пику относительно пика скрипа
        pk = lambda x: 20 * np.log10(np.abs(x).max() + 1e-12); a = a * 10 ** ((pk(cr) + ev["peakRelCreak"] - pk(a)) / 20)
    else:
        a = norm_lufs(a, ev.get("lufs", -26.0)) if "lufs" in ev else a * 10 ** (ev.get("gainDb", 0) / 20)
    i0 = at(ev["at"] - ev.get("pre", 0.02)); n = min(len(a), N - i0); sfx[i0:i0 + n] += a[:n]
    ev_end = max(ev_end, (i0 + n) / SR)
    print(f"событие {ev['file']}: атака {ev['at']:.4f} с, конец {(i0 + n) / SR:.4f} с")

# --- сумма, тишина, громкость, пики
mix = voice + music + sfx
q0, q1 = at(max(MU["cutAt"], ev_end if ev_end < MU["resumeAt"] else 0)), at(MU["resumeAt"])
assert np.abs(mix[q0 + at(0.01):q1]).max() == 0, "в тишине есть звук"
SIL0 = q0 / SR
def true_peak(x): return 20 * np.log10(np.abs(signal.resample_poly(x, 4, 1, axis=0)).max() + 1e-12)
from scipy.ndimage import minimum_filter1d
def limit(x, ceil_db=-2.6, look=0.0015, rel=0.08):
    # пики по 4-кратной передискретизации, упреждение 1,5 мс, мгновенная атака, отпуск 80 мс
    os = np.abs(signal.resample_poly(x, 4, 1, axis=0)).max(1)[: len(x) * 4].reshape(len(x), 4).max(1)
    g = np.minimum(1.0, 10 ** (ceil_db / 20) / np.maximum(os, 1e-9))
    g = minimum_filter1d(g, size=int(look * SR) * 2 + 1)
    k = 1 - np.exp(-1 / (rel * SR)); out = np.empty_like(g); y = 1.0
    for n in range(len(g)):
        y = g[n] if g[n] < y else y + (g[n] - y) * k
        out[n] = y
    return x * out[:, None]
# громкость и пики: несколько проходов «-14 LUFS → ограничитель с потолком -2,9 dBTP» (запас под выброс AAC ~2 dB);
# каждый проход сжимает пики, громкость сходится к -14, последний шаг — ограничитель, пик гарантированно под потолком
for _ in range(8):
    mix = norm_lufs(mix, -14.0)
    if true_peak(mix) <= -2.6: break
    mix = limit(mix, ceil_db=-2.9)
lufs, tp = meter.integrated_loudness(mix), true_peak(mix)
sf.write(f"mix/mix_{tag}.wav", mix.astype(np.float32), SR, subtype="PCM_24")
sf.write("mix/voice_only.wav", norm_lufs(voice, -16).astype(np.float32), SR, subtype="PCM_24")
# уровни музыки по частям ролика (LUFS кратковременно, средний RMS части, dBFS итоговой дорожки музыки после усиления)
def part_db(x, t0, t1): seg = x[at(t0):at(t1)]; return 20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-12)
mus_final = music * (10 ** ((meter.integrated_loudness(mix) - meter.integrated_loudness(voice + music + sfx)) / 20)) if False else None
print("уровни музыки по частям (RMS дорожки музыки до общей нормализации, dB относительно кульминации):")
ref = part_db(music, MU["cutAt"] - 1.0, MU["cutAt"])
for name, t0, t1 in PARTS:
    print(f"  {name}: {part_db(music, t0, t1) - ref:+.1f} dB")
print(f"{tag}: музыка под голосом медиана {np.median(check):.1f} dB (окон {len(check)}), усиление музыки {g:+.1f} dB | итог {lufs:.2f} LUFS, true peak {tp:.2f} dBTP, длина {len(mix)/SR:.3f} с")
print("скрипы:", creaks, f"| музыка обрывается {MU['cutAt']} с; цифровой ноль {SIL0 + 0.01:.3f}–{MU['resumeAt']} с ✔")
