# Source layers -> clean planar partition + placements. Metres, x east, y north.
import json,math,random,os,numpy as np,shapely,mapbox_earcut as ec
from shapely.geometry import *
from shapely.ops import unary_union,polygonize,nearest_points
from shapely import STRtree
from PIL import Image,ImageDraw,ImageFilter
random.seed(7);np.random.seed(7)
OUT=os.environ.get('OUT','public/data');EXT=(-1200,-800,3000,1200);TILE=200;X=box(*EXT)
d=json.load(open('raw/layers.json'));rd=lambda v:round(float(v),2)
DRV={'motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified'}
ways=[w for w in d['ways'] if len(w['g'])>1]
roadw=[w for w in ways if w['t'].get('highway') in DRV]
parts=lambda g:list(getattr(g,'geoms',[g]))
polys=lambda g:[p for p in parts(g) if p.geom_type=='Polygon']

# ---- road surface from the kerb linework
k=[LineString(f['g']) for f in d['kerb'] if len(f['g'])>1]
u=unary_union(k+[X.exterior]);cnt={}
for l in u.geoms:
    for p in (l.coords[0],l.coords[-1]): cnt[p]=cnt.get(p,0)+1
dang=[p for p,n in cnt.items() if n==1];used=set();ext=[]
for i,p in enumerate(dang): # close small gaps between loose ends
    if i in used: continue
    c=[(math.dist(p,q),j) for j,q in enumerate(dang) if j!=i and j not in used and math.dist(p,q)<9]
    if c:
        m,j=min(c);ext.append(LineString([p,dang[j]]));used|={i,j}
faces=[f for f in polygonize(unary_union(list(u.geoms)+ext)) if f.representative_point().within(X)]
rl=[LineString(w['g']) for w in roadw];rt=STRtree(rl)
mk=[LineString(l['g']) for l in d['lane'] if len(l['g'])>1 and l['p']['TYP_CD'] in 'BCDEIJMNG']
mk=[m for m in mk if m.length>2];mt=STRtree(mk)
road=[]
for f in faces:
    rlen=sum(rl[i].intersection(f).length for i in rt.query(f));inner=f.buffer(-.25)
    mlen=0 if inner.is_empty else sum(mk[i].intersection(inner).length for i in mt.query(inner))
    if (rlen>4 or mlen>4) and f.area/(rlen+mlen+1)<45: road.append(f)
road=unary_union(road)
# a missing kerb can join a whole field to the road: where the surface runs far past any lane or marking, keep only the part near them
wide=unary_union([l.buffer(16) for l in rl]+[m.buffer(9) for m in mk]);bad=[p for p in polys(road.difference(wide)) if p.area>1500]
if bad:
    near=unary_union([l.buffer(5.6) for l in rl]+[m.buffer(2.4) for m in mk]).buffer(6).buffer(-6);cut=unary_union(bad).buffer(17).difference(near);print('fields cut from road',[round(p.area) for p in bad]);road=road.difference(cut)
road=road.buffer(.02).buffer(-.02).intersection(X)
roads=[p for p in polys(road) if p.area>40];road=unary_union(roads)
print('faces',len(faces),'road area',round(road.area),'pieces',len(roads),'dangles left',len(dang)-len(used))
core=box(-1140,-740,2940,1140)
tot=sum(l.intersection(core).length for l in rl);on=sum(l.intersection(core).intersection(road).length for l in rl)
print('OSM centreline on built road: %.1f%% of %d m'%(100*on/tot,tot))

# ---- buildings
bl=[]
def addb(ring,t,holes=()):
    p=Polygon(ring,holes)
    if not p.is_valid: p=p.buffer(0)
    for q in polys(p):
        if q.area>=6: bl.append((q,t))
for w in ways:
    if w['t'].get('building') and len(w['g'])>3: addb(w['g'],w['t'])
for r in d['rels']:
    if r['t'].get('building'):
        o=[m['g'] for m in r['m'] if m.get('g') and m['role']=='outer'];h=[m['g'] for m in r['m'] if m.get('g') and m['role']=='inner']
        if not o: continue
        for g in polygonize(unary_union([LineString(x) for x in o if len(x)>1])):
            addb(g.exterior.coords,r['t'],[x for x in h if len(x)>3 and Polygon(x).buffer(0).within(g.buffer(.1))])
bl=[(p,t) for p,t in bl if p.distance(road)>.5 or t['building']=='train_station']
def kind(t):
    b=t['building']
    if t.get('residential')=='HDB' or (b in('residential','apartments') and int(float(t.get('building:levels',4)))>=4): return 'hdb'
    if b in('house','terrace','semidetached_house','detached'): return 'house'
    return {'parking':'carpark','school':'school','train_station':'station','roof':'roof','pavilion':'roof','industrial':'industrial'}.get(b,'small' if b=='residential' else 'other')
B=[];solid=[]
for p,t in bl:
    kd=kind(t);lv=t.get('building:levels');q=shapely.geometry.polygon.orient(p.simplify(.12))
    if kd=='other' and p.area<45: kd='shed'
    L=int(float(lv)) if lv else {'hdb':12,'house':2,'school':4,'station':3,'roof':1,'shed':1}.get(kd,3)
    cl=lambda r:[[rd(a),rd(b)] for a,b in r.coords[:-1]]
    B.append({'k':kd,'l':L,'est':0 if lv else 1,'n':t.get('addr:housenumber',''),'s':t.get('addr:street',''),'nm':t.get('name',''),'o':cl(q.exterior),'h':[cl(r) for r in q.interiors]})
    if kd not in('roof','station'): solid.append(p)
kc={}
for b in B: kc[b['k']]=kc.get(b['k'],0)+1
print('buildings',len(B),kc,'height guessed',sum(b['est'] for b in B))
solidu=unary_union(solid)

# ---- land partition
svc=[]
for w in ways:
    t=w['t']
    if t.get('highway')=='service' and t.get('tunnel')!='yes' and t.get('layer','0') in('0','1'):
        svc.append(LineString(w['g']).buffer(3.0 if t.get('service')=='parking_aisle' else 2.7))
    if t.get('amenity')=='parking' and not t.get('building') and len(w['g'])>3: svc.append(Polygon(w['g']).buffer(0))
svcu=unary_union(svc).buffer(1.2).buffer(-1.2).intersection(X).difference(road).difference(solidu)
fl=[LineString(f['g']) for f in d['foot'] if len(f['g'])>1]
fw=[LineString(w['g']) for w in ways if w['t'].get('highway') in('footway','cycleway','path','pedestrian') and w['t'].get('footway')!='crossing' and w['t'].get('tunnel')!='yes' and w['t'].get('bridge')!='yes']
lta=unary_union([l.buffer(.95,cap_style=2,join_style=1) for l in fl]) # LTA paths where they exist, OSM elsewhere
osmf=unary_union([l.buffer(.9) for l in fw]).difference(lta.buffer(2.2))
hd=unary_union([p.buffer(2.6,join_style=2) for p,t in bl if kind(t) in('hdb','school','other','carpark')])
stn=unary_union([p.buffer(5,join_style=2) for p,t in bl if kind(t)=='station'])
links=[Polygon(f['g']).buffer(0) for f in d['link'] if len(f['g'])>3];linku=unary_union(links)
stopp=unary_union([Point(b['g']).buffer(8) for b in d['busstop']])
small=[] # islands too narrow for planting become paving
isl=polys(X.difference(road))
for p in isl:
    if p.area<900 and p.buffer(-.85).is_empty: small.append(p)
pave=unary_union([lta,osmf,hd,stn,linku.buffer(.3)]).buffer(.35).buffer(-.35)
pave=unary_union([pave,stopp.intersection(road.buffer(6))]+small).intersection(X).difference(road).difference(svcu)
pitch=unary_union([Polygon(w['g']).buffer(0) for w in ways if w['t'].get('leisure') in('pitch','playground') and len(w['g'])>3])
pitch=pitch.difference(road).difference(solidu).difference(pave).difference(svcu).intersection(X)
paint=unary_union([Polygon(f['g']).buffer(0) for f in d['paint'] if len(f['g'])>3]).intersection(road)
grass=X.difference(unary_union([road,svcu,pave,pitch]))
CL={'road':road,'svc':svcu,'pave':pave,'grass':grass,'pitch':pitch,'paint':paint}
tiles={}
def tri(poly):
    v=[];r=[]
    for ring in [poly.exterior,*poly.interiors]:
        v+=list(ring.coords)[:-1];r.append(len(v))
    a=np.array([c[:2] for c in v],dtype=np.float64)
    return a,ec.triangulate_float64(a,np.array(r,dtype=np.uint32))
for c,g in CL.items():
    g=shapely.set_precision(g,.01).simplify(.03)
    for ix in range(-6,15):
        for iy in range(-4,6):
            V=[];I=[]
            for p in polys(box(ix*TILE,iy*TILE,ix*TILE+TILE,iy*TILE+TILE).intersection(g)):
                if p.area<.05: continue
                a,i=tri(p);n=len(V)//2;V+=[rd(x) for x in a.reshape(-1)];I+=[int(x)+n for x in i]
            if I: tiles.setdefault(f'{ix}_{iy}',{})[c]={'v':V,'i':I}

# ---- kerbs (m: 0 street edge, 1 median/island, 2 dropped at a car-park entrance)
drops=[]
for w in ways:
    if w['t'].get('highway')=='service':
        for p in parts(LineString(w['g']).intersection(road.boundary)):
            if p.geom_type=='Point': drops.append(p)
dropu=unary_union([p.buffer(3.3) for p in drops])
kerbs=[]
def lines(g): return [s for s in parts(g) if s.geom_type=='LineString' and s.length>.3]
for p in roads:
    p=shapely.geometry.polygon.orient(p.simplify(.03))
    for n,r in enumerate([p.exterior,*p.interiors]):
        l=LineString(r.coords);q=Polygon(r);med=n>0 and q.area<4500 and q.buffer(-4).is_empty
        for s in lines(l.difference(dropu).difference(X.exterior.buffer(.05))): kerbs.append({'g':[[rd(a),rd(b)] for a,b in s.coords],'m':int(med)})
        for s in lines(l.intersection(dropu)): kerbs.append({'g':[[rd(a),rd(b)] for a,b in s.coords],'m':2})

# ---- directed centreline lookup
seg=[]
for w in roadw:
    for a,b in zip(w['g'],w['g'][1:]):
        if math.dist(a,b)>.05: seg.append((LineString([a,b]),math.degrees(math.atan2(b[0]-a[0],b[1]-a[1]))%360,w))
st=STRtree([s[0] for s in seg])
def near(p,R=40):
    P=Point(p);best=None
    for i in st.query(P.buffer(R)):
        q=seg[i][0].distance(P)
        if best is None or q<best[0]: best=(q,seg[i][1],seg[i][2])
    return best
ad=lambda a,b:abs((a-b+180)%360-180)

# ---- signals: heads -> groups -> approaches found from the painted stop lines
heads=[{'p':s['g'],'t':s['p']['TYP_NAM'],'b':float(s['p']['BEARG_NUM'] or 0)} for s in d['signal'] if X.contains(Point(s['g']))]
main=[h for h in heads if h['t'] in('RAG','Ground Signal','Overhead Signal','Ovelhead Signal Centre Median')]
par=list(range(len(main)))
def fd(i):
    while par[i]!=i: i=par[i]
    return i
for i in range(len(main)):
    for j in range(i):
        if math.dist(main[i]['p'],main[j]['p'])<27: par[fd(i)]=fd(j)
groups={}
for i,h in enumerate(main): groups.setdefault(fd(i),[]).append(h)
stopl=[LineString(l['g']) for l in d['lane'] if l['p']['TYP_CD'] in('J','M') and len(l['g'])>1]
stopl=[s for s in stopl if 1.5<s.length<25]
J=[];hyp={0:0,180:0}
for g in groups.values():
    c=np.mean([h['p'] for h in g],0);hull=MultiPoint([h['p'] for h in g]).convex_hull.buffer(7);ap=[]
    for s in stopl:
        if s.distance(hull)>6: continue
        m=s.interpolate(.5,normalized=True);n=near((m.x,m.y),9)
        if not n: continue
        a,b=s.coords[0],s.coords[-1];nb=(math.degrees(math.atan2(b[0]-a[0],b[1]-a[1]))+90)%360
        if min(ad(nb,n[1]),ad(nb+180,n[1]))>35: continue
        br=n[1]
        if n[2]['t'].get('oneway')!='yes': br=min((n[1],(n[1]+180)%360),key=lambda q:ad(q,math.degrees(math.atan2(c[0]-m.x,c[1]-m.y))))
        if (c[0]-m.x)*math.sin(math.radians(br))+(c[1]-m.y)*math.cos(math.radians(br))<-4: continue
        ap.append({'p':[rd(m.x),rd(m.y)],'b':br,'L':[[rd(x),rd(y)] for x,y in (a,b)],'w':s.length,'n':n[2]['t'].get('name','')})
    mg=[]
    for a in sorted(ap,key=lambda a:-a['w']):
        o=next((m for m in mg if ad(m['b'],a['b'])<30 and math.dist(m['p'],a['p'])<14),None)
        if o: o['ls'].append(a['L'])
        else: mg.append({**a,'ls':[a['L']]})
    J.append({'c':[rd(c[0]),rd(c[1])],'ap':mg,'h':g})
J=[j for j in J if core.buffer(60).contains(Point(j['c']))]
for j in J:
    for h in j['h']:
        if h['t']=='Ground Signal' and j['ap']:
            for q in hyp: hyp[q]+=int(min(ad(h['b']+q,a['b']) for a in j['ap'])<25)
print('signal groups',len(J))
for j in J: print('  ',j['c'],'heads',len(j['h']),'approaches',[(round(a['b']),a['n']) for a in j['ap']])
print('ground-signal facing hypothesis hits',hyp)
json.dump({'heads':heads,'J':J},open('raw/sig.json','w'))

# ---- lamps: the arm points to the nearest carriageway; posts in islands get two arms
lamps=[]
for l in d['lamp']:
    p=Point(l['g'])
    if not X.contains(p) or road.contains(p): continue
    a=nearest_points(road,p)[0];dist=a.distance(p);n=near(l['g'])
    if n is None: continue
    big=n[2]['t']['highway'] in('primary','secondary','trunk','motorway')
    ang=math.degrees(math.atan2(a.x-p.x,a.y-p.y)) if .02<dist<14 else n[1]+90
    dbl=any(q.distance(p)<.2 for q in small)
    lamps.append([rd(p.x),rd(p.y),rd(ang%360),2 if dbl else int(big),l['p']['LAMPPOST_NUM']])

# ---- trees (GUESS: no open tree map). Rows on the verges, scattered inside the estates
rail=unary_union([LineString(w['g']).buffer(8.5) for w in ways if w['t'].get('railway')=='subway' and w['t'].get('bridge')=='yes'])
no=unary_union([solidu.buffer(3.6),svcu.buffer(1.2),pitch.buffer(1.5),linku.buffer(2),rail,stopp,stn]+[Point(h['p']).buffer(13) for h in main]+[Point(s['g']).buffer(2.2) for s in d['sign']]+[p.buffer(9) for p in drops]+[LineString(f['g']).buffer(9) for f in d['cross'] if len(f['g'])>1]+[Polygon(p['g']).buffer(3) for p in d['pob'] if len(p['g'])>3])
trees=[]
def tryt(x,y,kd,s,mn):
    p=Point(x,y)
    if not X.contains(p) or no.contains(p) or not grass.contains(p.buffer(.55)): return
    if any((q[0]-x)**2+(q[1]-y)**2<mn*mn for q in trees): return
    if kd==0 and solidu.distance(p)<7: kd=1;s*=.8
    trees.append([rd(x),rd(y),kd,rd(s),rd(random.random()*360)])
for g in (grass,no,X,road): shapely.prepare(g)
for p in roads:
    for r in [p.exterior,*p.interiors]:
        L=LineString(r.coords);s=3
        while s<L.length:
            q=L.interpolate(s);w=near((q.x,q.y),25);a=L.interpolate(max(0,s-1));b=L.interpolate(min(L.length,s+1));s+=random.uniform(9.5,12.5)
            if not w: continue
            maj=w[2]['t']['highway'] in('primary','secondary','tertiary');dx,dy=b.x-a.x,b.y-a.y;m=math.hypot(dx,dy) or 1
            for sg in (1,-1):
                for o in (2.3,3.1):
                    x,y=q.x-dy/m*o*sg,q.y+dx/m*o*sg
                    if not road.contains(Point(x,y)):
                        tryt(x,y,0 if maj else random.choice([1,1,2]),random.uniform(.85,1.15) if maj else random.uniform(.8,1.1),8.5);break
nv=len(trees)
for _ in range(56000): tryt(random.uniform(EXT[0],EXT[2]),random.uniform(EXT[1],EXT[3]),random.choice([1,1,1,2,3]),random.uniform(.75,1.15),8.5)
print('trees on verges',nv,'all',len(trees))
hedge=[]
for q in isl:
    if q.area<4500 and q.buffer(-4).is_empty and not q.buffer(-.85).is_empty:
        for e in polys(q.buffer(-.8)):
            if e.area>3: hedge.append([[rd(a),rd(b)] for a,b in e.exterior.coords])

# ---- rasters: surface classes (0.5 m) and light / occlusion / building glow (1 m)
S=2
def ras(g,S=S):
    im=Image.new('L',(int((EXT[2]-EXT[0])*S),int((EXT[3]-EXT[1])*S)),0);dr=ImageDraw.Draw(im)
    tx=lambda r:[((x-EXT[0])*S,(EXT[3]-y)*S) for x,y in r.coords]
    for p in polys(g):
        dr.polygon(tx(p.exterior),fill=255)
        for h in p.interiors: dr.polygon(tx(h),fill=0)
    return np.array(im)>0
HH,WW=int((EXT[3]-EXT[1])*S),int((EXT[2]-EXT[0])*S);surf=np.zeros((HH,WW),np.uint8)
for v,g in ((1,pave),(2,svcu),(3,road),(4,solidu)): surf[ras(g)]=v
os.makedirs(OUT,exist_ok=True);Image.fromarray(surf*60).save('raw/surf.png',optimize=True)
h2,w2=HH//S,WW//S;yy,xx=np.mgrid[0:h2,0:w2];xx=xx+EXT[0]+.5;yy=EXT[3]-yy-.5;lit=np.zeros((h2,w2),np.float32)
for x,y,a,b,_ in lamps:
    H=9.5 if b else 7;R=46
    for q in ([a] if b<2 else [a,a+180]):
        lx,ly=x+math.sin(math.radians(q))*1.8,y+math.cos(math.radians(q))*1.8
        i0,i1=max(0,int(EXT[3]-ly-R)),min(h2,int(EXT[3]-ly+R));j0,j1=max(0,int(lx-EXT[0]-R)),min(w2,int(lx-EXT[0]+R))
        if i0>=i1 or j0>=j1: continue
        r2=(xx[i0:i1,j0:j1]-lx)**2+(yy[i0:i1,j0:j1]-ly)**2;c=H/np.sqrt(H*H+r2)
        lit[i0:i1,j0:j1]+=(.62*c**3.2+.38*c**1.6)*np.clip(1-r2/R**2,0,1)*(1 if b else .8)
def blur(a,r): return np.array(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
bm=ras(solidu,1).astype(np.float32);tm=np.zeros((h2,w2),np.float32)
for x,y,kd,s,_ in trees:
    r=(7,3.6,3.2,1.8)[kd]*s;i,j=int(EXT[3]-y),int(x-EXT[0]);q=int(r+2);a0,a1,b0,b1=max(0,i-q),min(h2,i+q),max(0,j-q),min(w2,j+q)
    if a0<a1 and b0<b1: tm[a0:a1,b0:b1]=np.maximum(tm[a0:a1,b0:b1],np.clip(1.2-np.hypot(xx[a0:a1,b0:b1]-x,yy[a0:a1,b0:b1]-y)/r,0,1))
vi=ras(rail.buffer(-4),1).astype(np.float32)
ao=1-np.clip(.62*blur(bm,3.2)+.4*blur(tm,1.4)+.35*blur(vi,3),0,.8);glow=np.clip(blur(bm,4)*1.5,0,1)
Image.fromarray(np.dstack([np.clip(lit/2.0*255,0,255),ao*255,glow*255]).astype(np.uint8)).save(OUT+'/light.png',optimize=True)

# ---- hand over to the mesh builder
out={'ext':EXT,'tile':TILE,'tiles':tiles,'kerbs':kerbs,'B':B,'lamps':lamps,'trees':trees,'hedge':hedge,
 'links':[[[rd(a),rd(b)] for a,b in q.exterior.coords] for p in links for q in polys(p) if q.area>1 and q.intersects(X)],
 'pob':[p['g'] for p in d['pob']],'lane':[l for l in d['lane'] if len(l['g'])>1 and LineString(l['g']).intersects(X)],
 'arrow':d['arrow'],'word':d['word'],'cross':[c['g'] for c in d['cross']],'hump':[c['g'] for c in d['hump']],'railing':[c['g'] for c in d['rail']],'guard':[c['g'] for c in d['guard']],'boll':[c['g'][0] for c in d['boll']],'drops':[[rd(p.x),rd(p.y)] for p in drops],
 'ways':[{'g':w['g'],'n':w['t'].get('name',''),'h':w['t']['highway'],'o':int(w['t'].get('oneway')=='yes'),'l':int(w['t'].get('lanes',0) or 0),'s':int(w['t'].get('maxspeed','50').split()[0]),'t':w['t'].get('turn:lanes','')} for w in roadw],
 'rail':[w['g'] for w in ways if w['t'].get('railway')=='subway' and w['t'].get('bridge')=='yes'],'plat':[w['g'] for w in ways if w['t'].get('railway')=='platform'],
 'signs':[{'p':s['g'],'c':s['p']['TYP_CD'],'b':float(s['p']['BEARG_NUM'] or 0),'m':s['p']['MOUNT_MTD1'],'d':s['p']['TYP_CD_DES']} for s in d['sign'] if X.contains(Point(s['g']))]}
bs=[]
for b in d['busstop']:
    p=Point(b['g']);n=near(b['g'])
    if X.contains(p): bs.append({'p':b['g'],'n':b['p']['BUS_STOP_NUM'],'b':rd(n[1]) if n else 0,'q':[rd(c) for c in nearest_points(road,p)[0].coords[0]]})
out['stops']=bs;json.dump(out,open('raw/geom.json','w'))
print('tiles',len(tiles),'tris',{c:sum(len(t[c]['i'])//3 for t in tiles.values() if c in t) for c in CL})
print('kerbs',len(kerbs),'lamps',len(lamps),'drops',len(drops),'hedge',len(hedge),'stops',len(bs))
