#!/bin/bash
# Esegue la suite di regressione. Da lanciare dalla radice del repository:
#   bash tests/runall.sh              tutti i test
#   bash tests/runall.sh ui12 ui40    solo i test indicati
# Costruisce dist/valico.html dai moduli, lo copia in app.html (il file aperto dai test)
# e termina con codice 1 se un test fallisce, va in errore o supera il tempo massimo.
set -u
cd "$(dirname "$0")/.." || exit 1
node tools/build.js >/dev/null || exit 1
cp dist/valico.html app.html
mkdir -p /tmp/valico-tests
export NODE_PATH="$(npm root -g 2>/dev/null):$(pwd)/node_modules"

if [ $# -gt 0 ]; then
  list=$(for a in "$@"; do echo "${a%.js}.js"; done)
else
  list="test.js test2.js $(ls tests/ui*.js | xargs -n1 basename | grep -E '^ui[0-9]+\.js$' | sort -V)"
fi

bad=0; noassert=""
for f in $list; do
  out=$(timeout 280 node "tests/$f" 2>&1); code=$?
  r=$(printf '%s\n' "$out" | grep -E "pass|PASS|fail|FAIL|Error" | tail -2 | tr '\n' ' ')
  echo "$f: $r"
  if [ $code -ne 0 ]; then
    echo "  -> uscita con codice $code$([ $code -eq 124 ] && echo ' (tempo scaduto)')"; bad=$((bad+1))
    printf '%s\n' "$out" | grep -E 'Error|waiting for (locator|getBy)|FAIL' | head -6 | sed 's/^/     | /'
  elif printf '%s\n' "$out" | grep -qE 'fail [1-9]|FAIL'; then
    bad=$((bad+1))
    printf '%s\n' "$out" | grep -E 'FAIL' | head -10 | sed 's/^/     | /'
  elif ! printf '%s\n' "$out" | grep -qE 'pass [0-9]'; then
    noassert="$noassert $f"
  fi
done

[ -n "$noassert" ] && echo "Script senza riepilogo pass/fail (solo esecuzione):$noassert"
if [ $bad -gt 0 ]; then echo "ESITO: $bad file con errori"; exit 1; fi
echo "ESITO: nessun errore"
