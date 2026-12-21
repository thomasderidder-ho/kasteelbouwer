#!/bin/bash
# alle types op drie eilanden, 3 tegelijk
cd "$(dirname "$0")/.."
jobs=()
for e in 11 23 37; do for t in braaf zuinig bouwwoede haastig verkenner kind wild; do jobs+=("$t $e 1 60 1280x800"); done; done
jobs+=("kind 11 2 60 393x852" "wild 23 2 60 393x852" "braaf 37 2 60 820x1180")
printf '%s\n' "${jobs[@]}" | xargs -P 3 -L 1 bash -c 'timeout 1500 node tools/speeltest.mjs $0 $1 $2 $3 $4 >> /tmp/speel/reeks.log 2>&1'
echo KLAAR >> /tmp/speel/reeks.log
