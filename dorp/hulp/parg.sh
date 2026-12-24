#!/bin/bash
# par.sh map f1.json f2.json ... : elk in een eigen proces, hoogstens 3 tegelijk; daarna een blad
m=$1; shift; cd /tmp; i=0; for f in "$@"; do timeout 150 node schietg.mjs $f $m 2>&1 | grep -v "^geladen\|^{" & i=$((i+1)); [ $((i%3)) = 0 ] && wait; done; wait
