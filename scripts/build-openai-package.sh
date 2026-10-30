#!/bin/sh
# Builds the ZIP to upload at platform.openai.com/plugins ("With MCP"): one package for ChatGPT and Codex.
#   sh scripts/build-openai-package.sh [OUT_DIR]     # default: dist/
# Layout: .codex-plugin/plugin.json, .mcp.json (the server https://teraads.co/mcp with OAuth and dynamic client
# registration), skills/<six skills>, assets/icon.svg. No secret is in the ZIP.
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT=${1:-"$ROOT/dist"}
node "$ROOT/scripts/check.mjs"
STAGE=$(mktemp -d)
trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$STAGE/.codex-plugin" "$OUT"
cp "$ROOT/openai/.codex-plugin/plugin.json" "$STAGE/.codex-plugin/"
cp "$ROOT/openai/.mcp.json" "$STAGE/.mcp.json"
cp -R "$ROOT/openai/assets" "$ROOT/skills" "$STAGE/"
ZIP="$(cd "$OUT" && pwd)/tera-ads-openai-plugin.zip"
rm -f "$ZIP"
# -X: no macOS extra attributes; the find keeps AppleDouble files out.
(cd "$STAGE" && find . -name '._*' -delete && COPYFILE_DISABLE=1 zip -qrX "$ZIP" .codex-plugin .mcp.json skills assets)
echo "built $ZIP"
unzip -l "$ZIP" | tail -n +4 | sed '$d' | sed '$d' | awk '{print "  " $4}'
