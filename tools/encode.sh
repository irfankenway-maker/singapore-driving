#!/bin/bash
# one track: measure loudness, bring it to -20 LUFS without squashing, strip tags. tools/encode.sh in out.mp3
F=ffmpeg
J=$($F -hide_banner -nostdin -i "$1" -af loudnorm=I=-20:TP=-2:LRA=20:print_format=json -f null - 2>&1 | grep -E '"input_(i|tp|lra|thresh)"|target_offset' | tr -d ' ",\t' | tr '\n' ':')
v() { echo "$J" | tr ':' '\n' | grep -A1 "^$1$" | tail -1; }
D=$($F -hide_banner -nostdin -i "$1" 2>&1 | grep Duration | sed 's/.*Duration: \([0-9:.]*\).*/\1/' | awk -F: '{print $1*3600+$2*60+$3}')
O=$(echo "$D - 1.5" | bc)
$F -hide_banner -nostdin -loglevel error -y -i "$1" -map 0:a:0 -map_metadata -1 -af "loudnorm=I=-20:TP=-2:LRA=20:linear=true:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset),aresample=44100,afade=t=in:d=0.03,afade=t=out:st=$O:d=1.5" -c:a libmp3lame -b:a 112k "$2"
R=$($F -hide_banner -nostdin -i "$2" -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E " I:|Peak:|LRA:" | tr -s ' ' | tr '\n' ' ')
echo "$(basename $2) ${D}s $R"
