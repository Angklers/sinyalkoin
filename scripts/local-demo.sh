#!/usr/bin/env bash
# Demo lokal SinyalKoin: install (bila perlu) -> unit test -> demo CLI live.
# Gagal di langkah mana pun -> exit non-zero.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -d node_modules ]; then
  echo "== npm install =="
  npm install
fi

echo "== npm test =="
npm test

echo "== npm run demo (API CoinMarketCap LIVE) =="
npm run demo
