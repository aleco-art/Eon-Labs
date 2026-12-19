#!/usr/bin/env bash
# Full build: narration → timeline → cues → sound → frames → MP4.
#   KOKORO_DIR  folder with kokoro-v1.0.onnx + voices-v1.0.bin
#   BUILD_DIR   scratch folder for intermediates (default: ./build)
#   FPS         frame rate (default 30)
set -euo pipefail
cd "$(dirname "$0")/.."
KOKORO_DIR=${KOKORO_DIR:?set KOKORO_DIR}
BUILD_DIR=${BUILD_DIR:-build}; FPS=${FPS:-30}; JOBS=${JOBS:-4}; CRF=${CRF:-20}
OUT=dist/hue-labs-the-illusion-of-understanding.mp4
mkdir -p "$BUILD_DIR" dist

[ -f "$BUILD_DIR/vo_timing.json" ] || python3 tools/vo.py "$KOKORO_DIR" "$BUILD_DIR"
python3 tools/timeline.py "$BUILD_DIR" > /dev/null
node tools/render.cjs cues "$BUILD_DIR"
python3 tools/audio.py "$BUILD_DIR"

# frames, rendered in parallel slices
TOTAL=$((60 * FPS)); STEP=$(((TOTAL + JOBS - 1) / JOBS))
rm -rf "$BUILD_DIR/frames"; mkdir -p "$BUILD_DIR/frames"
for ((j = 0; j < JOBS; j++)); do
  A=$((j * STEP)); Z=$(((j + 1) * STEP)); [ $Z -gt $TOTAL ] && Z=$TOTAL
  node tools/render.cjs frames "$BUILD_DIR/frames" "$FPS" $A $Z &
done
wait

# loudness: two-pass EBU R128 to -14 LUFS / -1.5 dBTP (social platforms)
MEAS=$(ffmpeg -hide_banner -nostats -i "$BUILD_DIR/mix.wav" -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$MEAS" | python3 -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
LN="loudnorm=I=-14:TP=-2:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true"

ffmpeg -hide_banner -y -framerate "$FPS" -i "$BUILD_DIR/frames/frame_%05d.png" -i "$BUILD_DIR/mix.wav" \
  -map 0:v -map 1:a -af "$LN,aresample=48000" \
  -c:v libx264 -preset slow -crf "$CRF" -pix_fmt yuv420p -profile:v high -level 4.2 -tune animation \
  -x264-params "keyint=$((FPS * 2)):min-keyint=$FPS" -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart -t 60 \
  -metadata title="Hue Labs — The Illusion of Understanding" "$OUT"
ls -la "$OUT"
