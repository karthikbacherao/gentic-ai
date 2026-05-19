#!/usr/bin/env bash
# Regenerate telephony preamble PCM assets from source WAVs.
# Usage: ./apps/askable/scripts/generate-telephony-preambles.sh [source_dir]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC_DIR="${1:-$HOME/Documents/Gentic}"
OUT_DIR="$ROOT/apps/askable/src/lib/websocket/protocols/assets/exotel/preambles"

mkdir -p "$OUT_DIR"

for variant in indian-english us-english; do
  wav="$SRC_DIR/askable-preamble-${variant}.wav"
  if [[ ! -f "$wav" ]]; then
    echo "Missing source WAV: $wav" >&2
    exit 1
  fi
  for rate in 8000 16000 24000; do
    out="$OUT_DIR/${variant}-${rate}.pcm"
    echo "Generating $out from $wav @ ${rate}Hz"
    ffmpeg -y -i "$wav" -f s16le -acodec pcm_s16le -ac 1 -ar "$rate" "$out"
  done
done

echo "Done. Files in $OUT_DIR"
