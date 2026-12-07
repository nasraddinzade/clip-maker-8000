# Перестройка длины ролика кусочным отображением времени (урок «длину менять кусочным отображением, от сохранённого конфига»).
# Запуск из корня шаблона: python scripts/retime.py <сохранённый_конфиг.json> <план.json> <новый_конфиг.json>
#   план: {"shots": {"s1": 3.0, "s5a": 1.78, ...}  — новые длины планов в секундах (не названные остаются как были),
#          "fixedHead": 1.0}                        — первые N секунд ролика (хук) не растягиваются
# Что делает:
#   - границы планов пересчитываются по новым длинам; внутри плана время отображается линейно (кроме fixedHead в первом плане);
#   - мгновенные события (скрипы, моменты open/tear/turn, начала реплик, титры) переносятся отображением;
#   - короткие привязки к событию (flinch = скрип + реакция) сохраняют свою разницу, не растягиваются;
#   - длительности медленных действий (openDur, tearDur, lift, delay у подъёма) масштабируются вместе со своим планом;
#   - музыку (cutAt, trackStart, resumeAt и т. д.) скрипт НЕ трогает: обрыв привязан к кадру события, его пересчитывают
#     и проверяют отдельно (checks/sync_check.py, обрыв на границе кадра события).
# Всегда запускать от сохранённой копии конфига, не от текущего: повторный прогон на уже перестроенном конфиге складывает изменения.
import json, sys
sys.stdout.reconfigure(encoding="utf-8")
src, plan_p, dst = sys.argv[1:4]
c = json.load(open(src, encoding="utf-8")); plan = json.load(open(plan_p, encoding="utf-8"))
F = c["film"]; shots = F["shots"]; head = float(plan.get("fixedHead", 0.0))
old = {s["id"]: (s["from"], s["to"]) for s in shots}
new, t = {}, 0.0
for s in shots:
    d = float(plan["shots"].get(s["id"], s["to"] - s["from"])); new[s["id"]] = (t, t + d); t += d
def k_of(sid):
    a, b = old[sid]; na, nb = new[sid]
    if sid == shots[0]["id"] and head > 0: return (nb - head) / (b - head) if b > head else 1.0
    return (nb - na) / (b - a)
def f(x):
    if x <= head: return x
    for s in shots:
        a, b = old[s["id"]]; na, nb = new[s["id"]]
        if a <= x <= b + 1e-9:
            if s is shots[0] and head > 0: return head + (x - head) * k_of(s["id"])
            return na + (x - a) * k_of(s["id"])
    return new[shots[-1]["id"]][1]
R = lambda x: round(x, 4)
for s in shots:
    sid = s["id"]; p = s.get("p", {}); k = k_of(sid); s["from"], s["to"] = map(R, new[sid])
    if "creaks" in p:
        oc = list(p["creaks"]); p["creaks"] = [R(f(x)) for x in oc]
        if "flinch" in p: p["flinch"] = [R(f(oc[i]) + (p["flinch"][i] - oc[i])) for i in range(len(p["flinch"]))]
    for key in ("turn", "openAt", "tearAt"):
        if key in p: p[key] = R(f(p[key]))
    for key in ("openDur", "tearDur", "lift", "delay"):
        if key in p: p[key] = R(p[key] * k)
    for ev in p.get("idle", []): ev["at"] = R(f(ev["at"]))
for line in F["voice"]["lines"]: line["speechAt"] = R(f(line["speechAt"]))
for ti in F["titles"]:
    if ti["from"] >= 0: ti["from"] = R(f(ti["from"]))
    ti["to"] = R(f(ti["to"]))
F["duration"] = R(new[shots[-1]["id"]][1])
json.dump(c, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(f"длина {F['duration']} с; планы:", {k: (R(v[0]), R(v[1])) for k, v in new.items()})
print("музыку и обрыв пересчитать отдельно и проверить покадрово (checks/sync_check.py)")
