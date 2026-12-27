#!/bin/bash
# usage: get_layer.sh name datasetId  — downloads one data.gov.sg GeoJSON
for i in 1 2 3 4 5 6; do
 u=$(curl -s "https://api-open.data.gov.sg/v1/public/api/datasets/$2/poll-download" | /usr/bin/python3 -I -c "import json,sys
try: print(json.load(sys.stdin)['data']['url'])
except Exception: pass")
 [ -n "$u" ] && break; sleep $((i*4))
done
[ -z "$u" ] && { echo "$1 NO URL"; exit 1; }
curl -s --retry 3 "$u" -o "geo/$1.geojson" && echo "$1 $(stat -f %z geo/$1.geojson)"
