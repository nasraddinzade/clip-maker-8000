# Общие функции ElevenLabs. Ключ читается из файла .env (путь в переменной ELEVENLABS_ENV, по умолчанию .env рядом с проектом) и нигде не печатается и не сохраняется.
import json, os, urllib.request, urllib.error, sys
sys.stdout.reconfigure(encoding="utf-8")
def _key():
    for l in open(os.environ.get("ELEVENLABS_ENV", ".env"), encoding="utf-8"):
        if l.startswith("ELEVENLABS_API_KEY="):
            return l.split("=", 1)[1].strip()
    raise SystemExit("нет ELEVENLABS_API_KEY в файле .env (ELEVENLABS_ENV)")
API = "https://api.elevenlabs.io"
def call(path, body=None, method=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"xi-api-key": _key(), "Content-Type": "application/json"}, method=method or ("POST" if body is not None else "GET"))
    try:
        return json.load(urllib.request.urlopen(req, timeout=300))
    except urllib.error.HTTPError as e:
        txt = e.read().decode("utf-8", "replace")[:400]
        return {"_error": e.code, "_detail": txt}
