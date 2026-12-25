#!/bin/bash
# start.sh /map/van/het/spel [poort]   start de speelserver en wacht tot hij klaar is. B, H, K, ZAAD en Q gaan mee uit de omgeving.
BRON=$1 POORT=${2:-8301}; export BRON POORT B=${B:-800} H=${H:-450} NODE_PATH=${NODE_PATH:-$(npm root -g)}; L=/tmp/speel$POORT.log; : > "$L"
curl -s -m 5 -d '{"op":"stop"}' "http://127.0.0.1:$POORT" > /dev/null && sleep 4
nohup node "$(dirname "$0")/speel.mjs" > "$L" 2>&1 &
for i in $(seq 100); do grep -q "klaar in" "$L" && { cat "$L"; exit 0; }; sleep 1; done; cat "$L"; exit 1
