#!/bin/bash
# four close views of the car on one sheet: tools/carshots.sh out.png [query]
cd "$(dirname "$0")/.."; Q="cam=out&at=-60,-140&quality=high&${2:-time=10&weather=clear}"
V='const c=__g.car,s=Math.sin(c.h),k=Math.cos(c.h),v=(r,f,y,t,p)=>{__g.free=[c.x+k*r+s*f,y,c.z+s*r-k*f,c.h+t,p]};'
node tools/shot.mjs "[{\"o\":\"shots/k1.png\",\"q\":\"$Q\",\"js\":\"$V v(-3.2,4.6,1.35,2.55,-.12)\"},{\"o\":\"shots/k2.png\",\"q\":\"$Q\",\"js\":\"$V v(5.2,0,1.2,-1.571,-.09)\"},{\"o\":\"shots/k3.png\",\"q\":\"$Q\",\"js\":\"$V v(3,-4.6,1.35,-.6,-.12)\"},{\"o\":\"shots/k4.png\",\"q\":\"$Q\",\"js\":\"$V v(0,5,1.1,3.1416,-.08)\"}]" >/dev/null
.venv/bin/python -I - "$1" <<'P'
import sys
from PIL import Image
W=Image.new('RGB',(1280,720))
for i in range(4): im=Image.open(f'shots/k{i+1}.png').convert('RGB').crop((160,90,1120,630)).resize((640,360));W.paste(im,(i%2*640,i//2*360))
W.save(sys.argv[1])
P
