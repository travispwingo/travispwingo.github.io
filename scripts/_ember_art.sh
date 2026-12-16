#!/bin/sh
# Encode original PNGs as small browser assets. Input order: valley, heroes, icons or materials, horizon or moonrise.
set -eu
case "$#" in
  1) names="moonrise" ;;
  2) names="materials horizon" ;;
  3) names="vale heroes icons" ;;
  *) exit 1 ;;
esac
for name in $names; do
  cwebp -quiet -q 93 -alpha_q 100 "$1" -o "embervale/art/$name.webp"
  shift
done
