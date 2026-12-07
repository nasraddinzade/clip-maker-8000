#!/bin/bash
# Все проверки готового ролика одной командой, из корня шаблона:
#   bash checks/run_checks.sh <мастер.mp4> <сведение.wav>
# Нужны: рендеры без зерна out/frozen.mp4 (с титрами) и out/frozen_nt.mp4 (без титров) —
#   npx remotion render src/index.ts Film out/frozen.mp4 --props='{"frozen":true}' --muted
#   npx remotion render src/index.ts Film out/frozen_nt.mp4 --props='{"frozen":true,"noTitles":true}' --muted
# Python с numpy, soundfile, scipy, Pillow (PY), репозиторий правил рядом (REPO, для tools/motion.py и tools/audio_check.py).
set -e
M=$1; MIX=$2
[ -f "$M" ] && [ -f "$MIX" ] || { echo "запуск: bash checks/run_checks.sh <мастер.mp4> <сведение.wav>"; exit 2; }
PY=${PY:-python}
# репозиторий правил: ищем вверх папку с tools/motion.py (templates/<шаблон> или projects/<имя>/reel)
if [ -z "$REPO" ]; then d=$(pwd); while [ "$d" != "/" ] && [ ! -f "$d/tools/motion.py" ]; do d=$(dirname "$d"); done; REPO=$d; fi
[ -f "$REPO/tools/motion.py" ] || { echo "не найден репозиторий правил (tools/motion.py): задай REPO"; exit 1; }
FF=${FFMPEG:-node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe}
FP=${FFPROBE:-node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe}
# абсолютные пути: tools/audio_check.py запускает ffmpeg из Python, относительный путь с «/» там не находится
FF=$(cd "$(dirname "$FF")" && pwd)/$(basename "$FF"); FP=$(cd "$(dirname "$FP")" && pwd)/$(basename "$FP")
T=${FRAMES:-out/frames}; export FRAMES=$T FFMPEG=$FF FFPROBE=$FP PYTHONIOENCODING=utf-8
rm -rf $T/ti $T/nt $T/ca $T/cb $T/mf $T/dec && mkdir -p $T/ti $T/nt $T/ca $T/cb $T/mf $T/dec out
# кадры для проверок: полоса картинки уменьшенная вдвое (синхронность), полоса титров (рамки), маленькие кадры (неподвижность)
$FF -v error -i out/frozen.mp4 -vf "crop=1080:760:0:500,scale=540:380" $T/ti/%04d.png
$FF -v error -i out/frozen_nt.mp4 -vf "crop=1080:760:0:500,scale=540:380" $T/nt/%04d.png
# окно картинки целиком (верх и высота из config.json): рамки титров ищутся по всему окну
WIN=$($PY -c "import json,os;c=json.load(open(os.environ.get('CONFIG','config.json'),encoding='utf-8'))['brand']['frame'];print(c['top'], round(1080/c['aspect']))")
set -- $WIN; WTOP=$1; WH=$2
$FF -v error -i out/frozen.mp4 -vf "crop=1080:$WH:0:$WTOP" $T/ca/%04d.png
$FF -v error -i out/frozen_nt.mp4 -vf "crop=1080:$WH:0:$WTOP" $T/cb/%04d.png
$FF -v error -i out/frozen.mp4 -vf scale=108:192 $T/mf/f_%06d.png
LOG=out/run_checks.log; : > $LOG
# шаг: вывод в журнал; упавший шаг (исключение, ненулевой код) тоже нарушение, а не тишина
run() { echo "== $1"; shift; set +e; "$@" > out/_step.log 2>&1; rc=$?; set -e; cat out/_step.log | tee -a $LOG
        [ $rc -eq 0 ] || echo "✘ шаг упал (код $rc): $*" | tee -a $LOG; }
run "синхронность (скрипы, реплики, капля и обрыв музыки)" env MIX=$MIX $PY checks/sync_check.py
CFG=${CONFIG:-config.json}
if $PY -c "import json,sys;sys.exit(0 if json.load(open('$CFG',encoding='utf-8'))['film'].get('sfx') else 1)"; then
  run "момент тишины (событие звука, обрыв музыки, дверь, [SILENCE])" $PY checks/silence_sync.py $CFG $MIX run
fi
run "титры внутри картинки" $PY checks/overlap_all.py
run "нормы чтения, участки без текста, длины планов" $PY checks/timeline_check.py
run "неподвижность (до карточки, кроме принятых пауз checks.acceptedHolds)" $PY checks/stillness.py $T/mf $REPO
run "мастер: длины видео и звука" $PY $REPO/tools/audio_check.py lengths $M
run "мастер: громкость и true peak" $PY $REPO/tools/audio_check.py loud $M
# ffmpeg Remotion без null-выхода: все кадры в PNG с -xerror, звук в WAV
run "мастер открывается: все кадры" "$FF" -v error -xerror -i $M -map 0:v -vf scale=108:192 $T/dec/%04d.png
echo "кадров: $(ls $T/dec | wc -l)" | tee -a $LOG
run "мастер открывается: звук" "$FF" -v error -xerror -y -i $M -vn out/_decoded.wav
# общий итог: нарушения проверок и превышения неподвижности вне принятых пауз
BAD=$(grep -cE "✘|нарушений:? [1-9]|ПРЕВЫШЕНИЕ|ВНЕ НОРМЫ|РАЗНЫЕ ДЛИНЫ|Traceback" $LOG || true)
echo "== ИТОГ run_checks: строк с нарушениями $BAD (подробно в $LOG)"
[ "$BAD" -eq 0 ] || exit 1
