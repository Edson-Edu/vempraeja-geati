#!/bin/sh
set -eu
test "$#" -eq 1 || { echo "Uso: sh scripts/vlibras/rebuild.sh PASTA_NOVA" >&2; exit 2; }
repo=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
mkdir -- "$1"
saida=$(CDPATH= cd -- "$1" && pwd)
trabalho="$saida/source-work"
mkdir "$trabalho"

preparar() {
  nome=$1 upstream=$2 ref=$3
  git init -q "$trabalho/$nome"
  git -C "$trabalho/$nome" fetch -q --depth=1 "$upstream" "$ref"
  git -C "$trabalho/$nome" checkout -q --detach FETCH_HEAD
  git -C "$trabalho/$nome" apply "$repo/public/vlibras/source/$nome/geati.patch"
  cp "$repo/public/vlibras/source/$nome/package.json" "$trabalho/$nome/"
  cp "$repo/public/vlibras/source/$nome/package-lock.json" "$trabalho/$nome/"
}

preparar widget https://github.com/spbgovbr-vlibras/vlibras-web-browsers.git 43249f10c3324496167b130cd393efc7d16f2268
preparar vlibras-player-webjs https://github.com/spbgovbr-vlibras/vlibras-player-webjs.git b0ae2ce9b84d6a7e0bd7daefca613c0e90416510
runtime=node:24-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5
docker run --rm -v "$trabalho:/src" -w /src/vlibras-player-webjs "$runtime" npm ci --omit=dev --ignore-scripts --legacy-peer-deps --no-audit
docker run --rm -v "$trabalho:/src" -w /src/widget "$runtime" npm ci --ignore-scripts --legacy-peer-deps --no-audit
docker run --rm -e MODE=production -v "$trabalho:/src" -w /src/widget "$runtime" npm run gulp -- build:widget
mkdir "$saida/widget-geati"
app="$trabalho/widget/widget/app"
cp -R "$app/assets" "$saida/widget-geati/"
cp "$trabalho/widget/LICENSE" "$saida/widget-geati/"
cp "$app/vlibras-plugin.js" "$app/vlibras-plugin.chunk.js" "$app/vlibras-plugin.chunk.js.LICENSE.txt" "$saida/widget-geati/"
echo "Artefatos exportados em $saida/widget-geati"
