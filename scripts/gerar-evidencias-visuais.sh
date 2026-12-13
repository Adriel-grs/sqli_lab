#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/docs/evidencias/screenshots"
VIDEO_DIR="$ROOT/docs/evidencias/video"
BASE="http://127.0.0.1:3000/usuarios/busca"
CHROME=(google-chrome --headless --disable-gpu --hide-scrollbars --window-size=1400,900)
mkdir -p "$OUT" "$VIDEO_DIR"
shot() { "${CHROME[@]}" "--screenshot=$OUT/$1" "$2"; echo "screenshot: $1"; }
slide() {
  convert -size 1400x900 "xc:#0f172a" -gravity center -fill '#e2e8f0' -font DejaVu-Sans -pointsize 52 \
    -annotate +0-40 "$2" -fill '#94a3b8' -pointsize 28 -annotate +0+50 "${3:-}" "$OUT/$1"
}
wait_api() { for i in $(seq 1 30); do curl -sf -o /dev/null "$BASE?nome=Ana" 2>/dev/null && return 0; sleep 2; done; return 1; }
rebuild_api() { (cd "$ROOT" && docker compose up -d --build api >/dev/null); wait_api; }
encode() { python3 -c "import urllib.parse,sys; print(urllib.parse.quote(sys.argv[1]))" "$1"; }
capture_vulnerable() {
  slide "00-titulo-vulneravel.png" "Demonstração — endpoint vulnerável" "Branch vulneravel | dados fictícios"
  shot "01-busca-legitima.png" "$BASE?nome=Ana"
  shot "02-bypass-or.png" "$BASE?nome=$(encode "' OR '1'='1' --")"
  shot "03-union-configuracoes.png" "$BASE?nome=$(encode "' UNION SELECT id, chave, valor, 'x' FROM configuracoes --")"
}
capture_fixed() {
  slide "04-titulo-corrigido.png" "Após correção" "Query parametrizada (Prisma findMany)"
  shot "05-bypass-bloqueado.png" "$BASE?nome=$(encode "' OR '1'='1' --")"
  shot "06-union-bloqueado.png" "$BASE?nome=$(encode "' UNION SELECT id, chave, valor, 'x' FROM configuracoes --")"
  shot "07-busca-legitima-apos-fix.png" "$BASE?nome=Ana"
}
build_video() {
  local list="$VIDEO_DIR/concat-list.txt"
  slide "99-encerramento.png" "Fim da demonstração" "Ver docs/evidencias/ e README.md"
  : >"$list"
  for f in 00-titulo-vulneravel.png 01-busca-legitima.png 02-bypass-or.png 03-union-configuracoes.png \
    04-titulo-corrigido.png 05-bypass-bloqueado.png 06-union-bloqueado.png 07-busca-legitima-apos-fix.png 99-encerramento.png; do
    echo "file '$OUT/$f'" >>"$list"; echo "duration 5" >>"$list"
  done
  echo "file '$OUT/99-encerramento.png'" >>"$list"
  ffmpeg -y -f concat -safe 0 -i "$list" \
    -vf "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=#0f172a" \
    -c:v libx264 -pix_fmt yuv420p -movflags +faststart "$VIDEO_DIR/demo-sql-injection-lab.mp4"
}
main() {
  local branch; branch="$(git -C "$ROOT" branch --show-current)"
  trap 'git -C "$ROOT" checkout -q "$branch"; rebuild_api' EXIT
  git -C "$ROOT" checkout -q vulneravel; rebuild_api; capture_vulnerable
  git -C "$ROOT" checkout -q main; rebuild_api; capture_fixed; build_video
  git -C "$ROOT" checkout -q "$branch"; rebuild_api; trap - EXIT
  echo "OK: $OUT e $VIDEO_DIR/demo-sql-injection-lab.mp4"
}
main "$@"
