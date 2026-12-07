# Дубли ElevenLabs eleven_v3: весь текст ролика одним запросом с таймкодами, по голосу без тегов (A) и с тегами (B).
# Настройки одинаковые для всех (video-voice): stability 1.0, similarity 0.75, style 0, speed по умолчанию, один seed.
import base64, json, os, sys
from el import call
sys.stdout.reconfigure(encoding="utf-8")
VOICES = {
    "david_trailer": ("FF7KdobWPaiR0vkcALHF", "David - Movie Trailer Narrator"),
    "matt": ("0aXOy31Cjamp6gJcyqYu", "Matt - Deep Authoritative Narrator"),
    "atlas": ("NgBYGKDDq2Z8Hnhatgma", "Atlas - Deep, Professional, Distinctive"),
    "russell": ("NYC9WEgkq1u4jiqBseQ9", "Russell - Dramatic British TV"),
}
TEXT = {
    "A": "Two souls. One hallway. Thirty years. Until today. Silence. Thirty years in the making.",
    "B": "[solemnly] Two souls. [pause] One hallway. [pause] Thirty years. [long pause] [gravely] Until today. [long pause] [solemnly] Silence. [pause] Thirty years in the making.",
}
SEED = 4207
os.makedirs("takes", exist_ok=True)
only = sys.argv[1:]  # можно указать ключи голосов
for key, (vid, name) in VOICES.items():
    if only and key not in only: continue
    for var, text in TEXT.items():
        out = f"takes/{key}_{var}"
        if os.path.exists(out + ".mp3"): print("есть", out); continue
        body = {"text": text, "model_id": "eleven_v3", "seed": SEED,
                "voice_settings": {"stability": 1.0, "similarity_boost": 0.75, "style": 0.0, "use_speaker_boost": True}}
        d = call(f"/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_128", body)
        if "_error" in d:
            print("ошибка", key, var, d["_error"], d["_detail"][:200]); continue
        open(out + ".mp3", "wb").write(base64.b64decode(d["audio_base64"]))
        json.dump({"voice": name, "voice_id": vid, "variant": var, "text": text, "model": "eleven_v3", "seed": SEED,
                   "settings": body["voice_settings"], "alignment": d.get("alignment")}, open(out + ".json", "w", encoding="utf-8"), ensure_ascii=False)
        print("готово", out, len(text), "символов")
