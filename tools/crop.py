import sys;from PIL import Image
# crop.py in out x0 y0 x1 y1 : cut a piece at full size so detail can be judged
i,o,*b=sys.argv[1:];Image.open(i).convert('RGB').crop(tuple(map(int,b))).save(o)
