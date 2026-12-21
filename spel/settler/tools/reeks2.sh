#!/bin/bash
# tweede reeks met de herstelde versie (dist2 op poort 8151)
cd "$(dirname "$0")/.."
mkdir -p /tmp/speel2
jobs=()
for t in braaf zuinig bouwwoede haastig verkenner kind wild; do jobs+=("$t 37 1 60 1280x800"); done
jobs+=("kind 11 2 60 393x852" "wild 23 2 60 393x852" "braaf 23 2 60 820x1180")
printf '%s\n' "${jobs[@]}" | PORT=8151 UIT=/tmp/speel2/ xargs -P 3 -L 1 bash -c 'timeout 2400 node tools/speeltest.mjs $0 $1 $2 $3 $4 >> /tmp/speel2/reeks.log 2>&1'
echo KLAAR >> /tmp/speel2/reeks.log
