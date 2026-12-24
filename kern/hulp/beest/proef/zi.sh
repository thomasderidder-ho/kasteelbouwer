cd /root/lab; rm -f uit/zi*-*; for q in "eik 1" "$1 $2"; do set -- $q; sed "s/__k/$1/;s/__z/$2/g" zi.js > zi-$1.js; REPO=${REPO:-/root/v9} K=vol B=900 HH=600 timeout 118 node land.mjs zi-$1.js "uit/zi$1-#.jpg" 2>&1 | grep -E "rror|T " | cut -c1-300 & done; wait
python3 plak.py "uit/zi*-*.jpg" uit/k.jpg 3 .62
