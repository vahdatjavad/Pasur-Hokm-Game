#!/bin/bash
# Puts the games (Pasur, Hokm, 7 Khabis) on the internet, or updates it.
# Run it in Terminal:  bash publish.sh
set -u
SRC="$(cd "$(dirname "$0")" && pwd)/pasur-online"
DST="$HOME/pasur-online"
OUT="$(mktemp)"   # the publishing tool writes the web address here
export WRANGLER_OUTPUT_FILE_PATH="$OUT" WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true

stop() { echo; echo "STOPPED: $1"; exit 1; }

echo "1 of 4  Checking Node.js"
command -v node >/dev/null || stop "Node.js is not installed. Download it from https://nodejs.org, install it, open a new Terminal window and run this again."
V="$(node -p 'process.versions.node.split(".")[0]')"
[ "$V" -ge 22 ] || stop "Your Node.js is version $V. The game needs 22 or newer. Download it from https://nodejs.org and run this again."

echo "2 of 4  Copying the game to $DST and installing the tools (1 or 2 minutes the first time)"
[ -f "$SRC/wrangler.jsonc" ] || stop "I cannot find the pasur-online folder next to this script."
if [ -e "$DST" ] && ! grep -q '"name": "pasur-online"' "$DST/package.json" 2>/dev/null; then
  stop "There is already another folder at $DST. Please rename it and run this again."
fi
mkdir -p "$DST" && cp -R "$SRC/." "$DST/" || stop "The files could not be copied. If your Mac asked for permission, press Allow and run this again."
cd "$DST" || stop "I cannot open $DST."
npm install --no-fund --no-audit || stop "The tools could not be installed. Check your internet and run this again."

echo "3 of 4  Signing in to Cloudflare"
if ! npx wrangler whoami --json >/dev/null 2>&1; then
  echo "        Your browser opens now. Sign in to your Cloudflare account and press Allow."
  npx wrangler login || stop "The sign-in did not finish. Run this again."
fi

echo "4 of 4  Publishing"
npx wrangler deploy || stop "Cloudflare did not accept the game. Read the message above."

# the address is made of the "name" in wrangler.jsonc and your Cloudflare account's workers.dev name
URL="$(grep '"type":"deploy"' "$OUT" | tail -1 | node -e '
  const t = (JSON.parse(require("fs").readFileSync(0, "utf8") || "{}").targets || []).find(x => /workers\.dev/.test(x)) || "";
  console.log(t && !t.startsWith("http") ? "https://" + t : t)' 2>/dev/null)"
rm -f "$OUT"
[ -n "$URL" ] || { echo; echo "Published. The address is in the message above."; exit 0; }

echo
echo "Published. Waiting for the address to start (a new address can take some minutes)"
for i in $(seq 1 36); do
  if curl -fsS -m 10 "$URL" 2>/dev/null | grep -q 'Pasur'; then
    echo; echo "READY. Send this to your friends:  $URL"
    command -v open >/dev/null && open "$URL"
    exit 0
  fi
  printf '.'; sleep 5
done
echo; echo "The game is published, but the address does not answer yet. Try it again in 10 minutes: $URL"
