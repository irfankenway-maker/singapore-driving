# Expressway drive, step 2: raw/cor/layers.json -> ground, bridges, slopes, trees, lights along the route -> raw/cor/geom.json
# Flyover outlines and road levels are LTA's. HEIGHTS ARE A GUESS: deck 6.4 m over the road below (4.5 m limit signs + the beam), slopes under 6 %.
import json,math,random,os,zlib,base64,numpy as np,shapely,mapbox_earcut as ec
from shapely.geometry import *
from shapely.ops import unary_union,polygonize,nearest_points
from shapely import STRtree
from PIL import Image,ImageDraw,ImageFilter
import time,builtins
T0=time.time()
def print(*a): builtins.print('%5.0fs'%(time.time()-T0),*a,flush=True)
random.seed(11);np.random.seed(11)
TILE=200;OLD=box(-1200,-800,3000,1200);d=json.load(open('raw/cor/layers.json'));rd=lambda v:round(float(v),2)
RT=LineString(d['route']);DECK=6.4
parts=lambda g:list(getattr(g,'geoms',[g]))
class Near: # a big shape cut into its parts, so that each question only looks at what is close
    def __init__(s,g):
        s.p=[]
        for q in parts(g):
            if q.is_empty: continue
            x0,y0,x1,y1=q.bounds
            if x1-x0<260 and y1-y0<260: s.p.append(q);continue
            for i in range(math.floor(x0/200),math.floor(x1/200)+1):
                for j in range(math.floor(y0/200),math.floor(y1/200)+1):
                    try: c=shapely.clip_by_rect(q,i*200,j*200,i*200+200,j*200+200)
                    except shapely.errors.GEOSException: c=(q if q.is_valid else q.buffer(0)).intersection(box(i*200,j*200,i*200+200,j*200+200))
                    s.p+=[e for e in parts(c) if not e.is_empty and e.geom_type in('Polygon','LineString')]
        s.t=STRtree(s.p)
    def at(s,g,R=0): return [s.p[i] for i in s.t.query(g.buffer(R) if R else g)]
    def cut(s,g): # what is left of a small shape outside this one
        c=s.at(g);return g.difference(unary_union(c)) if c else g
    def box(s,b): c=[shapely.clip_by_rect(q,*b.bounds) for q in s.at(b)];return unary_union([q for q in c if not q.is_empty]) if c else Polygon()
polys=lambda g:[p for p in parts(g) if p.geom_type=='Polygon' and p.area>.01]
rl=[LineString([(d['route'][i]),d['route'][i+1]]) for i in range(len(d['route'])-1)];TL=set()
b=RT.bounds
for ix in range(int(b[0]//TILE)-1,int(b[2]//TILE)+2):
    for iy in range(int(b[1]//TILE)-1,int(b[3]//TILE)+2):
        q=box(ix*TILE,iy*TILE,ix*TILE+TILE,iy*TILE+TILE)
        if q.distance(RT)<125 and not OLD.buffer(-1).contains(q) and not OLD.buffer(-1).intersects(q): TL.add((ix,iy))
X=unary_union([box(i*TILE,j*TILE,i*TILE+TILE,j*TILE+TILE) for i,j in TL]);core=X.buffer(-50);print('tiles',len(TL),'km2',round(X.area/1e6,2),'bounds',X.bounds)
DRV={'motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified'}
XB=X.buffer(260);ways=[w for w in d['ways'] if len(w['g'])>1 and LineString(w['g']).intersects(XB)]
roadw=[w for w in ways if w['t'].get('highway') in DRV and LineString(w['g']).intersects(X.buffer(230))]
lay=lambda t:int(float(t.get('layer','1' if t.get('bridge') not in(None,'no') else '-1' if t.get('tunnel') not in(None,'no') else '0')))
isb=lambda w:w['t'].get('bridge') not in(None,'no');ist=lambda w:w['t'].get('tunnel') not in(None,'no')

# ---- decks: LTA outlines that really carry a road bridge
k1=[LineString(k['g']) for k in d['kerbL'] if len(k['g'])>1 and k['p'].get('LVL_NUM')=='1st level elevated'];k2=[LineString(k['g']) for k in d['kerbL'] if len(k['g'])>1 and k['p'].get('LVL_NUM')=='2nd level elevated']
bw=[w for w in roadw if isb(w)];bwl=[LineString(w['g']) for w in bw];deck1=[];deck2=[]
for q in d['bridge']:
    if q['p'].get('TYP_CD') not in('Flyover','Vehicular Bridge') or len(q['g'])<4: continue
    p=Polygon(q['g']).buffer(0)
    hit=[(l.intersection(p).length,lay(w['t'])) for w,l in zip(bw,bwl) if l.intersects(p)]
    if not hit or max(hit)[0]<8 or not p.intersects(X): continue
    e=p.boundary.buffer(1.5);(deck2 if sum(k.intersection(e).length for k in k2 if k.intersects(e))>sum(k.intersection(e).length for k in k1 if k.intersects(e)) else deck1).append(p)
D1=unary_union(deck1);D2=unary_union(deck2);shapely.prepare(D1);shapely.prepare(D2);print('decks',len(deck1),'upper decks',len(deck2),'names',sorted({q['p'].get('STRUCTURE_NAME') or '-' for q in d['bridge']}))

UP2=set()
for w,l in zip(bw,bwl):
    a,b_=l.intersection(D1).length if D1.intersects(l) else 0,l.intersection(D2).length if D2.intersects(l) else 0
    if b_>.5*l.length and b_>a*1.2: UP2.add(w['id'])
lv2=lambda w:w['id'] in UP2
# ---- heights on the road network: full on a bridge, easing down along the road over R metres, forced to 0 where a road passes below
ease=lambda t:(lambda u:u*u*(3-2*u))(max(0,min(1,t)));P={};adj={}
for w in roadw:
    for i,(n,p) in enumerate(zip(w['n'],w['g'])): P[n]=p
    if len(w['n'])!=len(w['g']): continue
    for a,b_,p,q in zip(w['n'],w['n'][1:],w['g'],w['g'][1:]):
        l=math.dist(p,q);
        if not isb(w) and not ist(w): adj.setdefault(a,[]).append((b_,l));adj.setdefault(b_,[]).append((a,l))
import heapq
def flood(src):
    D=dict.fromkeys(src,0.);Q=[(0.,n) for n in D];heapq.heapify(Q)
    while Q:
        x,u=heapq.heappop(Q)
        if x>D[u] or x>420: continue
        for v,l in adj.get(u,[]):
            if x+l<D.get(v,1e9): D[v]=x+l;heapq.heappush(Q,(x+l,v))
    return D
# split long pieces so that a slope has points to bend at
nid=[-1]
def dens(w):
    n,g=[w['n'][0]],[w['g'][0]]
    for a,b_,p,q in zip(w['n'],w['n'][1:],w['g'],w['g'][1:]):
        k=max(1,int(math.dist(p,q)//12))
        for i in range(1,k): nid[0]-=1;g.append([p[0]+(q[0]-p[0])*i/k,p[1]+(q[1]-p[1])*i/k]);n.append(nid[0])
        n.append(b_);g.append(q)
    w['n'],w['g']=n,g
adj={}
for w in roadw: dens(w)
for w in roadw:
    if isb(w) and not lv2(w) or ist(w): continue
    for a,b_,p,q in zip(w['n'],w['n'][1:],w['g'],w['g'][1:]): l=math.dist(p,q);adj.setdefault(a,[]).append((b_,l));adj.setdefault(b_,[]).append((a,l))
up=[n for w in bw if not lv2(w) for n in w['n']];D1b=D1.buffer(8);shapely.prepare(D1b);up2=[n for w in bw if lv2(w) for n,p in zip(w['n'],w['g']) if D1b.contains(Point(p))];dn=[n for w in roadw if ist(w) for n in (w['n'][0],w['n'][-1])]
DU=unary_union([D1,D2]);below=[]
BL=[LineString(w['g']) for w in bw];BT=STRtree(BL)
def undr(p): # a bridge road really passes over this spot: LTA's outlines run on past the end of a bridge, and there the road is still the one coming off it
    q=Point(p)
    for i in BT.query(q.buffer(16)):
        l=BL[i];d=l.project(q)
        if l.distance(q)<16 and 3<d<l.length-3: return True
    return False
for w in roadw:
    if isb(w) or ist(w): continue
    l=LineString(w['g'])
    if l.intersects(DU):
        for n,p in zip(w['n'],w['g']):
            q=Point(p)
            # under a deck, and not simply the first metres of the same road coming off it
            if DU.contains(q) and DU.boundary.distance(q)>1 and undr(p): below.append(n)
A,A2,Z,B0=flood(up),flood(up2),flood(dn),flood([])
ends=set(up)|set(up2);below=[n for n in below if min(A.get(n,999),A2.get(n,999))>25];B0=flood(below);RL=175.
def hn(n):
    h=max(DECK*ease(1-A.get(n,1e9)/RL),2*DECK*ease(1-A2.get(n,1e9)/260.))
    if n in B0: h=min(h,DECK*ease(B0[n]/150.))
    if h<.02 and n in Z: h=-5.6*ease(1-Z[n]/120.)
    return h
for w in roadw:
    if lv2(w): w['h']=[max(hn(n),.0) for n in w['n']]
    elif isb(w): w['h']=[DECK]*len(w['g'])
    elif ist(w): w['h']=[-5.6]*len(w['g'])
    else: w['h']=[hn(n) for n in w['n']]
for w in roadw:
    w['lv']='U' if ist(w) else 'D2' if lv2(w) else 'T' if max(map(abs,w['h']))>.04 or isb(w) else 'G'
# a long road that is flat first and climbs later: the flat part belongs to the ground, also where it passes under a bridge
def split(w):
    if w['lv']!='T' or isb(w): return [w]
    f=[abs(h)<=.04 for h in w['h']];o=[];i=0;n=len(f)
    while i<n-1:
        k=f[i] and f[i+1];j=i+1
        while j<n-1 and (f[j] and f[j+1])==k: j+=1
        o.append([k,i,j]);i=j
    if len(o)<2 or not any(k and math.dist(w['g'][a],w['g'][b])>30 for k,a,b in o): return [w]
    return [{**w,'g':w['g'][a:b+1],'n':w['n'][a:b+1],'h':w['h'][a:b+1],'lv':'G' if k else 'T'} for k,a,b in o]
_r=[q for w in roadw for q in split(w)];print('flat parts split off',len(_r)-len(roadw));roadw=_r
print('levels',{k:sum(w['lv']==k for w in roadw) for k in('G','T','D2','U')},'steepest %.1f %%'%(100*max(abs(a-b_)/max(.5,math.dist(p,q)) for w in roadw if w['lv'] in 'GT' for a,b_,p,q in zip(w['h'],w['h'][1:],w['g'],w['g'][1:]))))
for q in sorted(((100*abs(a-b_)/max(.5,math.dist(p,q)),round(p[0]),round(p[1]),w['t'].get('name',w['t']['highway']),round(a,1),round(b_,1)) for w in roadw if w['lv'] in 'GT' for a,b_,p,q in zip(w['h'],w['h'][1:],w['g'],w['g'][1:])),reverse=True)[:9]: print('  steep',q)
half=lambda w:max(3.2,int(w['t'].get('lanes',0) or {'motorway':3,'trunk':3,'primary':3}.get(w['t']['highway'],1 if 'link' in w['t']['highway'] else 2))*1.8+.6)
SG=[];
for w in roadw:
    if w['lv']=='U': continue
    for p,q,a,b_ in zip(w['g'],w['g'][1:],w['h'],w['h'][1:]):
        if math.dist(p,q)>.05: SG.append((p[0],p[1],q[0],q[1],a,b_,half(w),w['lv'],w))
sgl=[LineString([(s[0],s[1]),(s[2],s[3])]) for s in SG];sgt=STRtree(sgl)
Tseg=[i for i,s in enumerate(SG) if s[7]=='T'];Tn=np.array([SG[i][:7] for i in Tseg]);Gseg=[i for i,s in enumerate(SG) if s[7]=='G'];Gn=np.array([SG[i][:7] for i in Gseg]);U2=np.array([s[:7] for s in SG if s[7]=='D2']).reshape(-1,7)
Tt=STRtree([sgl[i] for i in Tseg]);Gt=STRtree([sgl[i] for i in Gseg])
def dseg(S,x,y): # squared distance and height of every segment at every point
    dx,dy=S[:,2]-S[:,0],S[:,3]-S[:,1];L=dx*dx+dy*dy;t=np.clip(((x[:,None]-S[:,0])*dx+(y[:,None]-S[:,1])*dy)/L,0,1)
    return (x[:,None]-S[:,0]-t*dx)**2+(y[:,None]-S[:,1]-t*dy)**2,S[:,4]+(S[:,5]-S[:,4])*t
def field(tree,arr,x,y,R=34):
    i=tree.query(box(x.min()-R,y.min()-R,x.max()+R,y.max()+R))
    if not len(i): return None,None,None
    q,h=dseg(arr[i],x,y);w=1/(q+1.2)**2.6;return (w*h).sum(1)/w.sum(1),np.sqrt(q.min(1)),(np.sqrt(q)-arr[i][:,6]).min(1)
def bankf(x,y): # the grass slope beside a raised road; never over a road at ground level
    R=26;i=Tt.query(box(x.min()-R,y.min()-R,x.max()+R,y.max()+R));o=np.zeros(len(x))
    if not len(i): return o
    S=Tn[i];q,h=dseg(S,x,y);g=np.clip(np.sqrt(q)-S[:,6],0,None);k=h*np.clip(1-g/(np.abs(h)*1.9+.01),0,1);k=np.where(np.minimum(abs(S[:,4]),abs(S[:,5]))>=DECK-.01,0,k)
    o=k[np.arange(len(x)),np.abs(k).argmax(1)]
    j=Gt.query(box(x.min()-20,y.min()-20,x.max()+20,y.max()+20))
    if len(j): e=np.sqrt(dseg(Gn[j],x,y)[0])-Gn[j][:,6];o=o*np.clip((e.min(1)-.6)/4,0,1)
    return o
def tiles_h(ix,iy): # both height layers on a 2 m grid, shared by the pictures and the wheels
    gx=np.arange(101)*2.+ix*TILE;gy=np.arange(101)*2.+iy*TILE;xx,yy=np.meshgrid(gx,gy);x,y=xx.ravel(),yy.ravel();T=field(Tt,Tn,x,y,40)
    t=np.zeros(len(x)) if T[0] is None else np.where(T[1]<40,T[0],0);g=bankf(x,y)
    # a low ramp beside a road on the ground slopes down to it: no step between the two lanes
    j=Gt.query(box(x.min()-9,y.min()-9,x.max()+9,y.max()+9))
    if len(j): e=(np.sqrt(dseg(Gn[j],x,y)[0])-Gn[j][:,6]).min(1);t=t*(1-(1-np.clip(e/3.5,0,1))*np.clip((1.4-np.abs(t))/.6,0,1))
    und=shapely.contains_xy(D1,x,y);g=np.where(und,0,g)
    return np.round(t.reshape(101,101),2),np.round(g.reshape(101,101),2)
HT={};HG={}
for t in sorted(TL): HT[t],HG[t]=tiles_h(*t)
def samp(H,x,y,at=None):
    # the tile of the middle of a piece also serves its edges
    i,j=at or (math.floor(x/TILE),math.floor(y/TILE));a=H.get((i,j))
    if a is None: return 0.
    u,v=min(99.999,max(0,(x-i*TILE)/2)),min(99.999,max(0,(y-j*TILE)/2));m,n=int(u),int(v);u-=m;v-=n
    return float((a[n,m]*(1-u)+a[n,m+1]*u)*(1-v)+(a[n+1,m]*(1-u)+a[n+1,m+1]*u)*v)

# ---- road surface from LTA's kerb lines, one level at a time
kg=[LineString(k['g']) for k in d['kerbL'] if len(k['g'])>1 and k['p'].get('LVL_NUM') in('At-grade','1st level depressed','temporary',None)]
kg=[k for k in kg if k.intersects(XB)]
u=unary_union(kg+[X.buffer(200).exterior,D1.boundary]);cnt={}
for l in parts(u):
    for p in (l.coords[0],l.coords[-1]): cnt[p]=cnt.get(p,0)+1
dang=[p for p,n in cnt.items() if n==1];dt=STRtree([Point(p) for p in dang]);used=set();ext=[];db=D1.boundary
for i,p in enumerate(dang): # close small gaps between loose ends, or up to the deck they belong to
    if i in used: continue
    c=[(math.dist(p,dang[j]),j) for j in dt.query(Point(p).buffer(11)) if j!=i and j not in used];c=[q for q in c if q[0]<11];e=db.distance(Point(p))
    if e<14 and (not c or e<min(c)[0]): q=nearest_points(db,Point(p))[0];ext.append(LineString([p,q.coords[0]]));used.add(i)
    elif c: m,j=min(c);ext.append(LineString([p,dang[j]]));used|={i,j}
faces=[f for f in polygonize(unary_union(parts(u)+ext)) if f.representative_point().within(X.buffer(199))]
gw=[w for w in roadw if w['lv'] in 'GT' and not isb(w)];gl=[LineString(w['g']) for w in gw];gt=STRtree(gl)
mk=[LineString(l['g']) for l in d['lane'] if len(l['g'])>1 and (l['p']['TYP_CD'] or '-')[0] in 'BCDEIJMNGASL'];mk=[m for m in mk if m.length>2];mt=STRtree(mk)
road=[];under=[]
for f in faces:
    rlen=sum(gl[i].intersection(f).length for i in gt.query(f));inn=D1.contains(f.representative_point())
    if inn:
        if rlen>4: under.append(f)
        continue
    inner=f.buffer(-.25);mlen=0 if inner.is_empty else sum(mk[i].intersection(inner).length for i in mt.query(inner))
    if (rlen>4 or mlen>4) and f.area/(rlen+mlen+1)<45: road.append(f)
print('faces sorted');wide=unary_union([l.buffer(17) for l in gl]+[m.buffer(9) for m in mk]);road=unary_union(road);bad=[p for p in polys(road.difference(wide)) if p.area>1200]
core_=unary_union([LineString(w['g']).buffer(half(w)-.4,cap_style=2) for w in gw])
if bad:
    near_=unary_union([core_.buffer(1)]+[m.buffer(2.4) for m in mk]).buffer(6).buffer(-6);cut=unary_union(bad).buffer(17).difference(near_);print('fields cut from road',[round(p.area) for p in bad]);road=road.difference(cut)
# LTA's kerb lines and flyover outlines stop short here and there. The main roads must not have a strip of grass across them.
FAST=('motorway','motorway_link','trunk','trunk_link','primary','primary_link');fc=lambda ws,k:unary_union([LineString(w['g']).buffer(half(w)+k,cap_style=2) for w in ws if w['t']['highway'] in FAST])
def strips(ws,have): # only what lies in the middle of the road, then out to its edges; not the slivers along a kerb
    have=have.buffer(.05);mid=[p for p in polys(fc(ws,-1.6).intersection(X).difference(have)) if p.area>1.5 and p.buffer(-.2).area>.2]
    if not mid: return []
    return [p.buffer(.3) for p in polys(fc(ws,-.2).difference(have).intersection(unary_union([p.buffer(2.6) for p in mid])))]
gapD=strips([w for w in bw if not lv2(w)],unary_union([D1,D2]));D1=unary_union([D1]+gapD)
# the joint between two decks of one road: a few metres that neither shape covers
_b=[w for w in bw if not lv2(w)];gapJ=[p.buffer(.15) for p in polys(D1.buffer(4.5).buffer(-4.5).difference(D1.buffer(.02)).intersection(fc(_b,-.1))) if p.area>.4];print('deck joints closed',len(gapJ),round(sum(p.area for p in gapJ)),[(round(p.centroid.x),round(p.centroid.y)) for p in sorted(gapJ,key=lambda p:-p.area)[:14]]);D1=unary_union([D1]+gapJ);shapely.prepare(D1)
gapR=strips(gw,unary_union([road,D1,D2]));road=unary_union([road]+gapR);print('strips closed on main roads',len(gapR),'m2',round(sum(p.area for p in gapR)),'on decks',len(gapD),round(sum(p.area for p in gapD)),sorted([(round(p.area),round(p.centroid.x),round(p.centroid.y)) for p in gapR],reverse=True)[:12])
# where a kerb is missing, the lanes themselves
miss=[p for p in polys(core_.difference(unary_union([road,D1,D2]).buffer(1.2)).intersection(X)) if p.area>60];print('road filled from lane counts m2',round(sum(p.area for p in miss)))
_lo=lambda w:LineString(w['g']).buffer(half(w)-.4,cap_style=2) if w['lv']=='G' else unary_union([LineString([p,q]).buffer(half(w)-.4,cap_style=1) for p,q,a,b_ in zip(w['g'],w['g'][1:],w['h'],w['h'][1:]) if max(abs(a),abs(b_))<2.4 and math.dist(p,q)>.05]) # also the low part of a road that climbs later
# a high road crossing over a low one where LTA's flyover outline is too narrow: that strip is deck as well
_hi=unary_union([LineString([p,q]).buffer(half(w)+.2,cap_style=1) for w in roadw if w['lv']=='T' for p,q,a,b_ in zip(w['g'],w['g'][1:],w['h'],w['h'][1:]) if min(a,b_)>2.4 and math.dist(p,q)>.05])
gapH=[p for p in polys(_hi.intersection(unary_union([_lo(w).buffer(1.2) for w in gw])).difference(D1)) if p.area>3 and not p.buffer(-.3).is_empty];print('deck widened over a road',len(gapH),round(sum(p.area for p in gapH)));D1=unary_union([D1]+[p.buffer(.1) for p in gapH]);shapely.prepare(D1)
und=unary_union(under+[_lo(w).intersection(D1) for w in gw]).buffer(.6).buffer(-.6).intersection(D1)
road=unary_union([road]+[p.buffer(1.3) for p in miss]).buffer(.02).buffer(-.02).difference(D1).intersection(X)
roads=[p for p in polys(road) if p.area>40];road=unary_union(roads);D1x=D1.intersection(X);und=unary_union([p for p in polys(und.intersection(X)) if p.area>8])
RDX=unary_union([road,D1x]);tot=unary_union(gl).intersection(core).length;print('faces',len(faces),'road',round(road.area),'deck',round(D1x.area),'under',round(und.area),'centreline on road %.1f%%'%(100*unary_union(gl).intersection(core).intersection(RDX).length/tot),'route on road %.1f%%'%(100*RT.intersection(X).intersection(unary_union([road,D1x]).buffer(.5)).length/RT.intersection(X).length))

# ---- buildings
bl=[]
def addb(ring,t,holes=()):
    p=Polygon(ring,holes);p=p if p.is_valid else p.buffer(0)
    for q in polys(p):
        if q.area>=6: bl.append((q,t))
for w in ways:
    if w['t'].get('building') and len(w['g'])>3: addb(w['g'],w['t'])
for r in d['rels']:
    if r['t'].get('building'):
        o=[m['g'] for m in r['m'] if m.get('g') and m['role']=='outer'];h=[m['g'] for m in r['m'] if m.get('g') and m['role']=='inner']
        for g in polygonize(unary_union([LineString(x) for x in o if len(x)>1])) if o else []: addb(g.exterior.coords,r['t'],[x for x in h if len(x)>3 and Polygon(x).buffer(0).within(g.buffer(.1))])
allr=unary_union([road,D1x,D2]);shapely.prepare(allr)
alN=Near(allr);bl=[(p,t) for p,t in bl if min((e.distance(p) for e in alN.at(p,1)),default=9)>.5 and not (OLD.contains(p.representative_point()))]
def kind(t):
    b=t['building']
    if t.get('residential')=='HDB' or (b in('residential','apartments') and int(float(t.get('building:levels',4)))>=4): return 'hdb'
    if b in('house','terrace','semidetached_house','detached'): return 'house'
    return {'parking':'carpark','school':'school','train_station':'school','roof':'roof','pavilion':'roof','industrial':'industrial'}.get(b,'small' if b=='residential' else 'other')
B=[];solid=[]
for p,t in bl:
    kd=kind(t);lv=t.get('building:levels');q=shapely.geometry.polygon.orient(p.simplify(.15))
    if kd=='other' and p.area<45: kd='shed'
    try: L=int(float(lv)) if lv else None
    except ValueError: L=None
    est=0 if L else 1;L=L or {'hdb':12,'house':2,'school':4,'roof':1,'shed':1}.get(kd,3);cl=lambda r:[[rd(a),rd(b)] for a,b in r.coords[:-1]]
    B.append({'k':kd,'l':L,'est':est,'n':t.get('addr:housenumber',''),'s':t.get('addr:street',''),'nm':t.get('name',''),'o':cl(q.exterior),'h':[cl(r) for r in q.interiors]})
    if kd!='roof': solid.append(p)
kc={}
for b in B: kc[b['k']]=kc.get(b['k'],0)+1
print('buildings',len(B),kc,'height guessed',sum(b['est'] for b in B));solidu=unary_union(solid)

print('land');
# ---- land partition
svc=[]
for w in ways:
    t=w['t']
    if t.get('highway')=='service' and t.get('tunnel')!='yes' and t.get('bridge')!='yes': svc.append(LineString(w['g']).buffer(3.0 if t.get('service')=='parking_aisle' else 2.7))
    if t.get('amenity')=='parking' and not t.get('building') and len(w['g'])>3: svc.append(Polygon(w['g']).buffer(0))
solidn=solidu.buffer(.01);svcu=unary_union(svc).buffer(1.2).buffer(-1.2).intersection(X).difference(allr).difference(solidn)
fl=[LineString(f['g']) for f in d['foot'] if len(f['g'])>1];fw=[LineString(w['g']) for w in ways if w['t'].get('highway') in('footway','cycleway','path','pedestrian') and w['t'].get('footway')!='crossing' and w['t'].get('tunnel')!='yes' and w['t'].get('bridge')!='yes']
lta=unary_union([l.buffer(.95,cap_style=2,join_style=1) for l in fl]);osmf=unary_union([l.buffer(.9) for l in fw]).difference(lta.buffer(2.2))
hd=unary_union([p.buffer(2.6,join_style=2) for p,t in bl if kind(t) in('hdb','school','other','carpark')])
links=[Polygon(f['g']).buffer(0) for f in d['link'] if len(f['g'])>3];linku=unary_union(links) if links else Polygon();stopp=unary_union([Point(b['g']).buffer(8) for b in d['busstop']])
isl=polys(X.difference(allr));small=[p for p in isl if p.area<900 and p.buffer(-.85).is_empty]
pave=unary_union([lta,osmf,hd,linku.buffer(.3)]).buffer(.35).buffer(-.35);pave=unary_union([pave,stopp.intersection(road.buffer(6))]+small).intersection(X).difference(allr).difference(svcu)
pave=unary_union([pave,D1x.difference(und)]) # bare ground under a bridge
pitch=unary_union([Polygon(w['g']).buffer(0) for w in ways if w['t'].get('leisure') in('pitch','playground') and len(w['g'])>3]).difference(allr).difference(solidn).difference(pave).difference(svcu).intersection(X)
water=unary_union([Polygon(w['g']).buffer(0) for w in ways if (w['t'].get('natural')=='water' or w['t'].get('waterway') in('riverbank','dock')) and len(w['g'])>3]).intersection(X).difference(allr.buffer(2)).difference(solidn)
water=water.difference(pave).difference(svcu);paint=unary_union([Polygon(f['g']).buffer(0) for f in d['paint'] if len(f['g'])>3]).intersection(road)
grass=X.difference(unary_union([road,D1x,svcu,pave,pitch,water]))

# ---- meshes: flat where the ground is flat, a 4 m grid of small pieces where it slopes
hill=unary_union([sgl[i].buffer(SG[i][6]+16) for i in Tseg if max(abs(SG[i][4]),abs(SG[i][5]))>.03]).buffer(.5).simplify(1);shapely.prepare(hill);hillN=Near(hill);tiles={}
def tri(poly):
    v=[];r=[]
    for ring in [poly.exterior,*poly.interiors]: v+=list(ring.coords)[:-1];r.append(len(v))
    a=np.array([c[:2] for c in v],dtype=np.float64);return a,ec.triangulate_float64(a,np.array(r,dtype=np.uint32))
def put(key,name,p,H,at):
    if p.area<.02: return
    o=tiles.setdefault(f'{key[0]}_{key[1]}',{}).setdefault(name,{'v':[],'i':[],'z':[]});a,i=tri(p);n=len(o['z']);o['v']+=[rd(x) for x in a.reshape(-1)];o['i']+=[int(x)+n for x in i];o['z']+=[rd(samp(H,x,y,at)) if H else 0 for x,y in a]
def mesh(name,g,H,all_=False):
    g=Near(shapely.set_precision(g,.01).simplify(.03))
    for t in sorted(TL):
        bx=box(t[0]*TILE,t[1]*TILE,t[0]*TILE+TILE,t[1]*TILE+TILE);q=g.box(bx);hl=hillN.box(bx)
        if q.is_empty: continue
        if not np.abs(H[t]).max()>.01:
            for p in polys(q): put(t,name,p,None,t)
            continue
        for p in polys(q.difference(hl)) if not all_ else []: put(t,name,p,None,t)
        s=q if all_ else q.intersection(hl)
        for p in polys(s):
            x0,y0,x1,y1=p.bounds;shapely.prepare(p)
            for gx in np.arange(math.floor(x0/4)*4,x1,4):
                for gy in np.arange(math.floor(y0/4)*4,y1,4):
                    c=box(gx,gy,gx+4,gy+4)
                    if p.contains(c): put(t,name,c,H,t)
                    elif p.intersects(c):
                        for e in polys(p.intersection(c)): put(t,name,e,H,t)
# a ramp is road on the upper layer, everything else lies on the ground layer
near_lv=lambda p:min(((sgl[i].distance(p)-SG[i][6],SG[i][7]) for i in sgt.query(p.buffer(30)) if SG[i][7] in 'GT'),default=(0,'G'))[1]
tw=unary_union([sgl[i].buffer(SG[i][6]+7,cap_style=1) for i in Tseg]);gwb=unary_union([sgl[i].buffer(SG[i][6]+2.2,cap_style=1) for i in Gseg]).difference(unary_union([sgl[i].buffer(SG[i][6]+.4,cap_style=1) for i in Tseg]))
rT=road.intersection(tw).difference(gwb);rT=unary_union([p for p in polys(rT) if p.area>6]);rG=road.difference(rT);paintT=paint.intersection(rT)
mesh('road',unary_union([rG,und]),HG);mesh('roadT',unary_union([rT]),HT);mesh('deck',D1x,HT,True)
for n,g in(('svc',svcu),('pave',pave),('grass',grass),('pitch',pitch),('water',water)): mesh(n,g,HG)
mesh('paint',paint.difference(rT),HG);mesh('paintT',paintT,HT)
upper=unary_union([rT,D1x]);shapely.prepare(upper);shapely.prepare(D1x)

print('mesh');
# ---- edges: kerbs, retaining walls, bridge sides
drops=[]
rb=road.boundary
for w in ways:
    if w['t'].get('highway')=='service':
        for p in parts(LineString(w['g']).intersection(rb)):
            if p.geom_type=='Point': drops.append(p)
dropu=unary_union([p.buffer(3.3) for p in drops]) if drops else Polygon();kerbs=[];walls=[];lines=lambda g:[s for s in parts(g) if s.geom_type=='LineString' and s.length>.3]
def chop(l,m=4.):
    c=list(l.coords);o=[c[0]]
    for a,b_ in zip(c,c[1:]):
        k=max(1,math.ceil(math.dist(a,b_)/m))
        for i in range(1,k+1): o.append((a[0]+(b_[0]-a[0])*i/k,a[1]+(b_[1]-a[1])*i/k))
    return o
print('meshes done');dropN=Near(dropu) if not dropu.is_empty else None
trans=rT.buffer(.05).intersection(rG.buffer(.05));DB=D1x.buffer(.6);XE=X.exterior if X.geom_type=='Polygon' else unary_union([p.exterior for p in polys(X)])
cutA=Near(unary_union([XE.buffer(.05),trans.buffer(.15),DB]));cutB=Near(unary_union([XE.buffer(.05),D1x.boundary.buffer(.6)]))
for src,H,L_ in((rG,HG,'G'),(rT,HT,'T'),(und,HG,'G')):
    for p in polys(src):
        p=shapely.geometry.polygon.orient(p.simplify(.03));shapely.prepare(p)
        for n,r in enumerate([p.exterior,*p.interiors]):
            l=LineString(r.coords);q=Polygon(r);med=n>0 and q.area<4500 and q.buffer(-4).is_empty
            l=(cutA if src is not und else cutB).cut(l);dl=unary_union(dropN.at(l)) if dropN else Polygon()
            for dr,g in((0,l.difference(dl)),(2,l.intersection(dl))):
                for s in lines(g):
                    hl=s.intersects(hill);c=chop(s) if hl else list(s.coords);at=lambda a,b_:(math.floor((a[0]+b_[0])/2/TILE),math.floor((a[1]+b_[1])/2/TILE))
                    z=[samp(H,x,y) for x,y in c];kerbs.append({'g':[[rd(a),rd(b)] for a,b in c],'z':[rd(v) for v in z],'m':dr or int(med)})
                    if L_=='T' and hl:
                        for a,b_,za,zb in zip(c,c[1:],z,z[1:]):
                            m=math.dist(a,b_)
                            if m<.05: continue
                            nx,ny=(b_[1]-a[1])/m,-(b_[0]-a[0])/m;ga,gb=samp(HG,a[0]+nx*.5,a[1]+ny*.5),samp(HG,b_[0]+nx*.5,b_[1]+ny*.5)
                            if max(abs(za-ga),abs(zb-gb))>.22: walls.append([rd(a[0]),rd(a[1]),rd(b_[0]),rd(b_[1]),rd(ga),rd(gb),rd(za),rd(zb),1 if max(za-ga,zb-gb)>1.1 else 0])
fas=[];flat=Near(unary_union([rT.buffer(.9),XE.buffer(.05)]))
for p in polys(D1x):
    p=shapely.geometry.polygon.orient(p.simplify(.05))
    for r in [p.exterior,*p.interiors]:
        for s in lines(flat.cut(LineString(r.coords))):
            c=chop(s,5)
            for a,b_ in zip(c,c[1:]): fas.append([rd(a[0]),rd(a[1]),rd(b_[0]),rd(b_[1]),rd(samp(HT,*a)),rd(samp(HT,*b_))])
# piers under the decks, clear of the roads below
piers=[];ub=und.buffer(1.4);shapely.prepare(ub)
for w,l in zip(bw,bwl):
    if lv2(w): continue
    s=9
    while s<l.length-6:
        for o in(0,3,-3,6,-6):
            q=l.interpolate(s+o);r=l.interpolate(s+o+.5)
            if D1x.contains(q) and not ub.intersects(q.buffer(1.1)) and all(math.dist(p[:2],q.coords[0])>14 for p in piers): piers.append([rd(q.x),rd(q.y),rd(math.degrees(math.atan2(r.x-q.x,r.y-q.y))),rd(half(w)*2),rd(samp(HT,q.x,q.y))]);break
        s+=27
# decks two levels up: drawn, not driven
over=[]
for p in polys(D2.intersection(X)):
    segs=U2;x0,y0,x1,y1=p.bounds;v=[];ii=[]
    for gx in np.arange(math.floor(x0/6)*6,x1,6):
        for gy in np.arange(math.floor(y0/6)*6,y1,6):
            for e in polys(p.intersection(box(gx,gy,gx+6,gy+6))):
                a,i=tri(e);q,h=dseg(segs,a[:,0],a[:,1]);ww=1/(q+1)**2.5;zz=(ww*h).sum(1)/ww.sum(1);n=len(v)//3;v+=[rd(t) for t in np.column_stack([a,zz]).reshape(-1)];ii+=[int(t)+n for t in i]
    ed=[]
    for r in [p.exterior,*p.interiors]:
        c=chop(LineString(shapely.geometry.polygon.orient(Polygon(r)).exterior.coords),6)
        a=np.array(c);q,h=dseg(segs,a[:,0],a[:,1]);ww=1/(q+1)**2.5;zz=(ww*h).sum(1)/ww.sum(1);ed+=[[rd(c[i][0]),rd(c[i][1]),rd(c[i+1][0]),rd(c[i+1][1]),rd(zz[i]),rd(zz[i+1])] for i in range(len(c)-1)]
    over.append({'v':v,'i':ii,'e':ed})
print('kerbs',len(kerbs),'walls',len(walls),'bridge sides',len(fas),'piers',len(piers),'over',len(over))

# ---- directed centreline lookup
def near(p,R=40,lv=None):
    q=Point(p);best=None
    for i in sgt.query(q.buffer(R)):
        if lv and SG[i][7]!=lv: continue
        m=sgl[i].distance(q)
        if best is None or m<best[0]: s=SG[i];best=(m,math.degrees(math.atan2(s[2]-s[0],s[3]-s[1]))%360,s[8])
    return best
ad=lambda a,b:abs((a-b+180)%360-180)
# ---- signals (same method as the first map)
heads=[{'p':s['g'],'t':s['p']['TYP_NAM'],'b':float(s['p']['BEARG_NUM'] or 0)} for s in d['signal'] if X.contains(Point(s['g']))]
main=[h for h in heads if h['t'] in('RAG','Ground Signal','Overhead Signal','Ovelhead Signal Centre Median')];par=list(range(len(main)))
def fd(i):
    while par[i]!=i: i=par[i]
    return i
for i in range(len(main)):
    for j in range(i):
        if math.dist(main[i]['p'],main[j]['p'])<27: par[fd(i)]=fd(j)
groups={}
for i,h in enumerate(main): groups.setdefault(fd(i),[]).append(h)
stopl=[LineString(l['g']) for l in d['lane'] if l['p']['TYP_CD'] in('J','M') and len(l['g'])>1];stopl=[s for s in stopl if 1.5<s.length<25];J=[]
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
J=[j for j in J if core.contains(Point(j['c'])) and j['ap']];print('signal groups',len(J));json.dump({'heads':heads,'J':J},open('raw/cor/sig.json','w'))

# ---- lamps
upN=Near(upper)
lamps=[];alld=unary_union([road,D1x]);aN=Near(alld);rbN=Near(road.boundary)
for l in d['lamp']:
    p=Point(l['g'])
    if not X.contains(p): continue
    ond=D1x.contains(p)
    if not ond and road.contains(p) and min((e.distance(p) for e in rbN.at(p,1)),default=9)>.9: continue
    n=near(l['g'],40,'T' if ond else None) or near(l['g'])
    if n is None: continue
    a=nearest_points(unary_union(aN.at(p,40)) if aN.at(p,40) else alld,p)[0];dist=a.distance(p);big=n[2]['t']['highway'].split('_')[0] in('primary','secondary','trunk','motorway')
    # on a bridge or in a narrow median the arm points across the nearest carriageway
    q=nearest_points(LineString(n[2]['g']),p)[0];ang=math.degrees(math.atan2(a.x-p.x,a.y-p.y)) if .02<dist<14 else math.degrees(math.atan2(q.x-p.x,q.y-p.y))
    dbl=any(q.distance(p)<.2 for q in small);lamps.append([rd(p.x),rd(p.y),rd(ang%360),2 if dbl else int(big),l['p']['LAMPPOST_NUM'],1 if ond or min((e.distance(p) for e in upN.at(p,2)),default=9)<1.6 and n[2]['lv']=='T' else 0])

# ---- trees (GUESS: rows on the verges, thicker planting further back, forest where the map says forest)
no=unary_union([solidu.buffer(3.6),svcu.buffer(1.2),pitch.buffer(1.5),linku.buffer(2),stopp,water.buffer(1),D1x.buffer(5),D2.buffer(4)]+[Point(h['p']).buffer(13) for h in main]+[Point(s['g']).buffer(2.4) for s in d['sign']]+[p.buffer(9) for p in drops]+[Point(l[0],l[1]).buffer(2.5) for l in lamps]+[LineString(f['g']).buffer(9) for f in d['cross'] if len(f['g'])>1])
fr=unary_union([Polygon(w['g']).buffer(0) for w in ways if (w['t'].get('landuse') in('forest','military') or w['t'].get('natural')=='wood') and len(w['g'])>3]);trees=[];cell={}
soN=Near(solidu)
for g in (grass,no,X,fr,road): shapely.prepare(g)
def tryt(x,y,kd,s,mn):
    p=Point(x,y)
    if not X.contains(p) or no.contains(p) or not grass.contains(p.buffer(.55)): return
    k=(int(x//9),int(y//9))
    for i in(-1,0,1):
        for j in(-1,0,1):
            for q in cell.get((k[0]+i,k[1]+j),()):
                if (q[0]-x)**2+(q[1]-y)**2<mn*mn: return
    if kd==0 and soN.at(p,7): kd=1;s*=.8
    z=samp(HG,x,y)
    t=[rd(x),rd(y),kd,rd(s),rd(random.random()*360),rd(z)];trees.append(t);cell.setdefault(k,[]).append(t)
for p in roads:
    for r in [p.exterior,*p.interiors]:
        L=LineString(r.coords);s=3
        while s<L.length:
            q=L.interpolate(s);w=near((q.x,q.y),25);a=L.interpolate(max(0,s-1));b=L.interpolate(min(L.length,s+1));s+=random.uniform(9.5,13)
            if not w: continue
            hw=w[2]['t']['highway'].split('_')[0];mw=hw in('motorway','trunk');maj=hw!='residential';dx,dy=b.x-a.x,b.y-a.y;m=math.hypot(dx,dy) or 1
            for sg in (1,-1):
                for o in ((4.2,6.5) if mw else (2.3,3.1)):
                    x,y=q.x-dy/m*o*sg,q.y+dx/m*o*sg
                    if not road.contains(Point(x,y)): tryt(x,y,(0 if random.random()<.72 else 1) if maj else random.choice([1,1,2]),random.uniform(.85,1.2) if maj else random.uniform(.8,1.1),8.6);break
nv=len(trees)
for ix,iy in sorted(TL):
    for _ in range(210):
        x,y=ix*TILE+random.random()*TILE,iy*TILE+random.random()*TILE;f=fr.contains(Point(x,y));e=RT.distance(Point(x,y))>45 or random.random()<.3
        if e or f: tryt(x,y,random.choice([0,1,1,1,2] if f else [1,1,1,2,3]),random.uniform(.85,1.35) if f else random.uniform(.75,1.15),6.5 if f else 8.6)
print('trees on verges',nv,'all',len(trees));hedge=[]
for q in isl:
    if q.area<4500 and q.buffer(-4).is_empty and not q.buffer(-.85).is_empty:
        for e in polys(q.buffer(-.8)):
            if e.area>3 and not e.intersects(hill): hedge.append([[rd(a),rd(b)] for a,b in e.exterior.coords])

# ---- per tile: what the wheels stand on (0.5 m, both layers) and light / shade / glow (1 m)
rN={}
def ras(g,ix,iy,S,m=0):
    g=rN.setdefault(id(g),None) or rN.__setitem__(id(g),Near(g)) or rN[id(g)]
    n=int((TILE+2*m)*S);im=Image.new('L',(n,n),0);dr=ImageDraw.Draw(im);x0,y1=ix*TILE-m,iy*TILE+TILE+m;tx=lambda r:[((x-x0)*S,(y1-y)*S) for x,y in r.coords]
    for p in sorted(polys(g.box(box(x0,y1-TILE-2*m,x0+TILE+2*m,y1))),key=lambda p:-Polygon(p.exterior).area): # big shapes first: a hole must not rub out a piece that lies in it
        dr.polygon(tx(p.exterior),fill=255)
        for h in p.interiors: dr.polygon(tx(h),fill=0)
    return np.array(im)>0
lt=STRtree([Point(l[0],l[1]) for l in lamps]);tt=STRtree([Point(t[0],t[1]) for t in trees]);blur=lambda a,r:np.array(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
rGu=unary_union([rG,und]);print('trees done');raster={};z64=lambda a:base64.b64encode(zlib.compress(a.tobytes(),9)).decode()
for t in sorted(TL):
    s=np.zeros((400,400),np.uint8)
    for v,g in((1,pave),(2,svcu),(3,rGu),(4,solidu)): s[ras(g,*t,2)]=v
    s[ras(upper,*t,2)]|=8;m=20;n=TILE+2*m;yy,xx=np.mgrid[0:n,0:n];xx=xx+t[0]*TILE-m+.5;yy=t[1]*TILE+TILE+m-yy-.5;lit=np.zeros((n,n),np.float32);bx=box(t[0]*TILE-m,t[1]*TILE-m,t[0]*TILE+TILE+m,t[1]*TILE+TILE+m)
    for i in lt.query(bx.buffer(48)):
        x,y,a,b,_,_=lamps[i];H=9.5 if b else 7;R=46
        for q in([a] if b<2 else [a,a+180]):
            lx,ly=x+math.sin(math.radians(q))*1.8,y+math.cos(math.radians(q))*1.8;r2=(xx-lx)**2+(yy-ly)**2;c=H/np.sqrt(H*H+r2);lit+=(.62*c**3.2+.38*c**1.6)*np.clip(1-r2/R**2,0,1)*(1 if b else .8)
    bm=ras(solidu,*t,1,m).astype(np.float32);tm=np.zeros((n,n),np.float32);dk=ras(D1x,*t,1,m).astype(np.float32)
    for i in tt.query(bx.buffer(9)):
        x,y,kd,sc,_,_=trees[i];r=(7,3.6,3.2,1.8)[kd]*sc;tm=np.maximum(tm,np.clip(1.2-np.hypot(xx-x,yy-y)/r,0,1))
    ao=1-np.clip(.62*blur(bm,3.2)+.4*blur(tm,1.4),0,.8);glow=np.clip(blur(bm,4)*1.5,0,1);L3=np.dstack([np.clip(lit/2*255,0,255),ao*255,glow*255]).astype(np.uint8)[m:-m,m:-m]
    raster[f'{t[0]}_{t[1]}']={'s':z64(s),'l':z64(L3),**({'t':z64((HT[t]*100).astype(np.int16))} if np.abs(HT[t]).max()>.01 else {}),**({'g':z64((HG[t]*100).astype(np.int16))} if np.abs(HG[t]).max()>.01 else {})}

# ---- hand over
print('pictures done');uN=Near(upper);uD=lambda q:min((e.distance(q) for e in uN.at(q,3)),default=99)
def lvl(g): # which layer a painted line, a rail or a sign belongs to
    g=g if isinstance(g[0],(list,tuple)) else [g];m=g[len(g)//2] if len(g)>2 else [(g[0][0]+g[-1][0])/2,(g[0][1]+g[-1][1])/2]
    if uD(Point(m))>1.3: return 0
    if not D1x.contains(Point(m)): return 1
    if len(g)<2 or math.dist(g[0],g[-1])<.6: return 1
    b_=math.degrees(math.atan2(g[-1][0]-g[0][0],g[-1][1]-g[0][1]));a,c=near(m,14,'T'),near(m,14,'G');f=lambda n:999 if not n else min(ad(b_,n[1]),ad(b_+180,n[1]))
    return 1 if f(a)<=f(c)+4 else 0
inX=lambda g:LineString(g).intersects(X) if len(g)>1 else X.contains(Point(g[0]))
def one(p,bear=None): # a single thing: bridge if it stands on one
    q=Point(p)
    if uD(q)>1.6: return 0
    if not D1x.contains(q): return 1
    if bear is None: return 1
    a,c=near(p,16,'T'),near(p,16,'G');f=lambda n:999 if not n else min(ad(bear,n[1]),ad(bear+180,n[1]));return 1 if f(a)<=f(c)+4 else 0
fnum=lambda v:float(v or 0)
def limit(t):
    try: return int(str(t.get('maxspeed','50')).split()[0])
    except ValueError: return 50
out={'ext':[int(v) for v in X.bounds],'tile':TILE,'TL':sorted(TL),'tiles':tiles,'raster':raster,'kerbs':kerbs,'walls':walls,'fas':fas,'piers':piers,'over':over,'B':B,'lamps':lamps,'trees':trees,'hedge':hedge,
 'links':[[[rd(a),rd(b)] for a,b in q.exterior.coords] for p in links for q in polys(p) if q.area>1 and q.within(X)],'pob':[p['g'] for p in d['pob'] if inX(p['g'])],
 'lane':[{**l,'y':lvl(l['g'])} for l in d['lane'] if len(l['g'])>1 and inX(l['g'])],'arrow':[{**a,'y':one(a['g'],fnum(a['p']['BEARG_NUM']))} for a in d['arrow'] if X.contains(Point(a['g']))],'word':[{**a,'y':one(a['g'],fnum(a['p']['BEARG_NUM']))} for a in d['word'] if X.contains(Point(a['g']))],
 'cross':[c['g'] for c in d['cross'] if inX(c['g'])],'hump':[c['g'] for c in d['hump'] if inX(c['g'])],'railing':[c['g'] for c in d['rail'] if inX(c['g'])],'guard':[{'g':c['g'],'y':lvl(c['g'])} for c in d['guard'] if inX(c['g'])],'boll':[c['g'][0] for c in d['boll'] if X.contains(Point(c['g'][0]))],'drops':[[rd(p.x),rd(p.y)] for p in drops],
 'gantry':[c['g'] for c in d['gantry'] if inX(c['g'])],
 'ways':[{'g':[[rd(a),rd(b)] for a,b in w['g']],'z':[rd(v) for v in w['h']],'n':w['t'].get('name',''),'h':w['t']['highway'],'o':int(w['t'].get('oneway')=='yes' or w['t']['highway'].startswith('motorway')),'l':int(w['t'].get('lanes',0) or 0),'s':limit(w['t']),'t':w['t'].get('turn:lanes',''),'d':w['t'].get('destination',''),'y':w['lv'],'id':w['id']} for w in roadw],
 'rail':[w['g'] for w in ways if w['t'].get('railway')=='subway' and w['t'].get('bridge')=='yes'],
 'exits':[{'p':n['p'],'r':n['t'].get('ref',''),'n':n['t'].get('name','')} for n in d['nodes'] if n['t'].get('highway')=='motorway_junction'],
 'signs':[{'p':s['g'],'c':s['p']['TYP_CD'],'b':fnum(s['p']['BEARG_NUM']),'m':s['p']['MOUNT_MTD1'],'d':s['p']['TYP_CD_DES'],'y':1 if 'elevated' in s['p'].get('LVL_NUM_DE','') else one(s['g'],fnum(s['p']['BEARG_NUM'])) if not D1x.contains(Point(s['g'])) else 0} for s in d['sign'] if X.contains(Point(s['g']))],'route':d['route']}
bs=[]
for b in d['busstop']:
    p=Point(b['g']);n=near(b['g'],40,'G')
    if X.contains(p): bs.append({'p':b['g'],'n':b['p']['BUS_STOP_NUM'],'b':rd(n[1]) if n else 0,'q':[rd(c) for c in nearest_points(road,p)[0].coords[0]]})
out['stops']=bs;json.dump(out,open('raw/cor/geom.json','w'));print('triangles',{c:sum(len(t[c]['i'])//3 for t in tiles.values() if c in t) for c in('road','roadT','deck','svc','pave','grass','pitch','water','paint')},'lamps',len(lamps),'stops',len(bs),'signs',len(out['signs']))
