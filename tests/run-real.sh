#!/usr/bin/env bash
set -euo pipefail

app=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
: "${BLOG_HUB_TEST_FIXTURE:?Informe o diretório do DDEV descartável.}"
fixture=$(cd -- "$BLOG_HUB_TEST_FIXTURE" && pwd -P)
test -f "$fixture/.blog-hub-test-fixture"
actual=$(cd "$fixture" && ddev describe -j blog-hub-test | python3 -c 'import json,sys; print(json.load(sys.stdin)["raw"]["approot"])')
[[ "$actual" == "$fixture" ]]
: "${BLOG_HUB_API_USER:?Use uma conta descartável.}"
: "${BLOG_HUB_API_PASSWORD:?Use uma Application Password descartável.}"
test -f "$app/.next/BUILD_ID"
export BLOG_HUB_TEST_FIXTURE="$fixture"
export NODE_EXTRA_CA_CERTS="$fixture/.blog-hub-test-ca.pem"
export BLOG_HUB_API_URL=https://blog-hub-test.ddev.site/wp-json/blog-hub/communications/v1

pids=()
logs=$(mktemp -d "${fixture}/.frontend-logs.XXXXXX")
if [[ $(uname -s) == Linux ]]; then
  if ! command -v certutil >/dev/null; then
    printf 'Instale certutil (libnss3-tools no Debian e Ubuntu) para a CA do Chromium.\n' >&2
    exit 1
  fi
  export BLOG_HUB_TEST_CHROMIUM_DATA="$logs/chromium-data"
  nss="$BLOG_HUB_TEST_CHROMIUM_DATA/pki/nssdb"
  mkdir -p "$nss"
  certutil -N --empty-password -d "sql:$nss"
  certutil -A -d "sql:$nss" -t 'C,,' -n 'Blog Hub DDEV fixture' -i "$NODE_EXTRA_CA_CERTS"
fi
cleanup() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  wait || true
}
trap cleanup EXIT
cd "$app"
start() {
  local port=$1
  shift
  if curl -fsS --connect-timeout 1 "http://127.0.0.1:$port/pf" >/dev/null 2>&1; then
    printf 'Porta local em uso: %s\n' "$port" >&2
    exit 1
  fi
  env "$@" ./node_modules/.bin/next start --hostname 127.0.0.1 --port "$port" > "$logs/$port.log" 2>&1 &
  pids+=("$!")
  for attempt in {1..35}; do
    kill -0 "${pids[-1]}"
    if curl -fsS --max-time 2 "http://127.0.0.1:$port/pf" >/dev/null 2>&1; then return; fi
    sleep 0.3
  done
  printf 'Servidor local sem resposta na porta %s\n' "$port" >&2
  exit 1
}

start 3086
start 3087 BLOG_HUB_API_USER= BLOG_HUB_API_PASSWORD=
start 3088 BLOG_HUB_API_PASSWORD=invalid-fixture-only
start 3089 BLOG_HUB_API_URL=https://127.0.0.1:1/wp-json/blog-hub/communications/v1
npm run test:e2e
node --input-type=module - "$logs" <<'JS'
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = '.next/static';
const secret = process.env.BLOG_HUB_API_PASSWORD;
const encoded = Buffer.from(process.env.BLOG_HUB_API_USER + ':' + secret).toString('base64');
for (const file of readdirSync(root, { recursive: true })) {
  if (!/\.(js|css|map|html)$/.test(file)) continue;
  const content = readFileSync(join(root, file), 'utf8');
  if (content.includes(secret) || content.includes(encoded)) throw new Error('Credential found in a client asset.');
}
const logs = process.argv[2];
for (const file of readdirSync(logs)) {
  if (!file.endsWith('.log')) continue;
  const content = readFileSync(join(logs, file), 'utf8');
  if (content.includes(secret) || content.includes(encoded)) throw new Error('Credential found in a server log.');
}
console.log('Client bundles and Next.js logs contain no test credential.');
JS
