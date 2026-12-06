#!/usr/bin/env bash
# Writes web-sized copies of source-img/ and commons-img/ into img/.
# Each photo becomes WebP at 480, 960 and 1600 px wide (never upscaled) plus one JPEG fallback.
# File names carry the real width, e.g. img/katedral-lama/1-960.webp, so srcset descriptors stay honest.
# Run from the repo root when photos change: tools/resize-images.sh   (needs sips + cwebp: brew install webp)
set -euo pipefail
cd "$(dirname "$0")/.."

find source-img commons-img -type f \( -iname '*.jpg' -o -iname '*.jpeg' \) | while read -r src; do
  rel="${src#*/}"                                   # drop the top folder
  base="img/$(echo "${rel%.*}" | tr '[:upper:]' '[:lower:]')"
  mkdir -p "$(dirname "$base")"
  w=$(sips -g pixelWidth "$src" | awk '/pixelWidth/ {print $2}')

  made=0
  for t in 480 960 1600; do
    if [ "$t" -le "$w" ]; then
      cwebp -quiet -q 75 -resize "$t" 0 "$src" -o "$base-$t.webp"; made=1
    fi
  done
  # Tiny thumbnails (under 480 px) stay at their own size.
  [ "$made" = 1 ] || cwebp -quiet -q 80 "$src" -o "$base-$w.webp"

  fb=$(( w < 960 ? w : 960 ))
  sips -s format jpeg -s formatOptions 70 --resampleWidth "$fb" "$src" --out "$base.jpg" >/dev/null
  echo "$base ($w px)"
done
