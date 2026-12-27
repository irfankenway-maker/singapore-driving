# Original saloon car + right-hand-drive cabin. X right, Y forward, Z up, metres.
import bpy,bmesh,math,sys
from mathutils import Vector as V,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
MAT={}
def mat(n,c=(.5,.5,.5),r=.6,m=0):
    if n not in MAT:
        a=bpy.data.materials.new(n);a.use_nodes=True;b=a.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;MAT[n]=a
    return MAT[n]
mat('paint',(.10,.24,.30),.28,.35);mat('black',(.018,.018,.02),.55);mat('trim',(.03,.03,.033),.4);mat('chrome',(.62,.64,.66),.18,1);mat('glass',(.02,.03,.035),.05)
mat('dash',(.045,.047,.052),.78);mat('dash2',(.30,.27,.23),.8);mat('soft',(.20,.185,.165),.85);mat('liner',(.52,.50,.46),.95);mat('leather',(.035,.034,.034),.5);mat('silver',(.42,.43,.44),.3,.9)
mat('tyre',(.02,.02,.02),.9);mat('skin',(.33,.15,.07));mat('shirt',(.6,.62,.64));mat('hair',(.01,.01,.01));mat('rim',(.5,.52,.54),.28,.9);mat('lampf',(.85,.88,.92),.1);mat('lampr',(.35,.01,.012),.18);mat('ind',(.8,.32,.03),.2);mat('rev',(.8,.8,.8),.2);mat('plate',(.015,.015,.015),.5);mat('cluster',(0,0,0),.2);mat('screen',(0,0,0),.15);mat('mirror',(.6,.6,.6),.02,1);mat('wind',(.5,.6,.6),.02);mat('side',(.5,.6,.6),.02);mat('under',(.01,.01,.01),.95)
OUT=[]
def mk(name,verts,faces,mats,grp,mi=None,smooth=True,bevel=0,seg=2,sub=0,ang=40):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in verts],[],faces);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    for m in (mats if isinstance(mats,(list,tuple)) else [mats]): me.materials.append(mat(m))
    if mi: 
        for p,i in zip(me.polygons,mi): p.material_index=i
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    if bevel:
        b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(35);b.harden_normals=False
    if sub: s=o.modifiers.new('s','SUBSURF');s.levels=sub;s.render_levels=sub
    if smooth:
        for p in me.polygons: p.use_smooth=True
    o['grp']=grp;o['ang']=ang;OUT.append(o);return o
def loft(name,rings,mats,grp,mi=None,cap=(True,True),closed=True,**k):
    n=len(rings[0]);v=[p for r in rings for p in r];f=[];m=[]
    for i in range(len(rings)-1):
        for j in range(n if closed else n-1):
            a=i*n+j;b=i*n+(j+1)%n;f.append((a,b,b+n,a+n));m.append(mi(i,j) if mi else 0)
    if cap[0] and closed: f.append(tuple(range(n-1,-1,-1)));m.append(mi(0,-1) if mi else 0)
    if cap[1] and closed: f.append(tuple((len(rings)-1)*n+j for j in range(n)));m.append(mi(len(rings)-1,-1) if mi else 0)
    return mk(name,v,f,mats,grp,m,**k)
def box(name,c,s,m,grp,rot=None,bevel=.006,**k):
    x,y,z=[q/2 for q in s];v=[V((a*x,b*y,d*z)) for d in(-1,1) for b in(-1,1) for a in(-1,1)]
    if rot: v=[rot@p for p in v]
    v=[p+V(c) for p in v];return mk(name,v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m,grp,bevel=bevel,**k)
def cyl(name,a,b,r,m,grp,n=24,r2=None,bevel=0,**k):
    a,b=V(a),V(b);d=(b-a).normalized();q=d.to_track_quat('Z','Y');r2=r if r2 is None else r2
    return loft(name,[[a+q@V((math.cos(t*2*math.pi/n)*r,math.sin(t*2*math.pi/n)*r,0)) for t in range(n)],[b+q@V((math.cos(t*2*math.pi/n)*r2,math.sin(t*2*math.pi/n)*r2,0)) for t in range(n)]],m,grp,bevel=bevel,**k)
def tor(name,c,R,r,m,grp,rot,n=48,k=12,sq=1,flat=0):
    rings=[]
    for i in range(n):
        a=i/n*2*math.pi;rr=R*(1-flat*max(0,-math.sin(a))**6*.12)
        rings.append([V(c)+rot@V((math.cos(a)*(rr+r*math.cos(b)),math.sin(a)*(rr+r*math.cos(b)),r*sq*math.sin(b))) for b in [j/k*2*math.pi for j in range(k)]])
    v=[p for q in rings for p in q];f=[(i*k+j,i*k+(j+1)%k,((i+1)%n)*k+(j+1)%k,((i+1)%n)*k+j) for i in range(n) for j in range(k)];return mk(name,v,f,m,grp)
# ---------------------------------------------------------------- exterior
# side profile stations: y, half width at sill, half width at shoulder, z bottom, z shoulder, z top (bonnet / boot deck)
ST=[(2.22,.58,.66,.27,.60,.655),(2.17,.74,.79,.21,.665,.735),(1.98,.815,.86,.18,.725,.80),(1.62,.85,.89,.18,.775,.855),(1.20,.855,.892,.18,.80,.895),(.92,.86,.895,.18,.835,.93),(.4,.865,.895,.18,.855,.93),(-.3,.865,.895,.18,.87,.94),(-.95,.862,.895,.18,.885,.95),(-1.45,.85,.89,.19,.90,.965),(-1.85,.81,.865,.21,.90,.965),(-2.08,.74,.80,.25,.86,.935),(-2.16,.62,.68,.33,.76,.86)]
def ring(s):
    y,a,b,z0,z1,z2=s;m=(z0+z1)/2
    h=[(0,z0),(a*.8,z0),(a,z0+.06),(b*.985,m),(b,z1-.05),(b*.965,z1+.005),(b*.86,z2-.012),(b*.5,z2+.012),(0,z2+.02)]
    return [V((x,y,z)) for x,z in h]+[V((-x,y,z)) for x,z in h[-2:0:-1]]
body=loft('body',[ring(s) for s in ST],['paint','under'],'ext',mi=lambda i,j:1 if j in(0,15) else 0,sub=2)
cut=[]
for y in(1.31,-1.31):
    for s in(1,-1): cut.append(cyl('cut',(s*.60,y,.33),(s*1.1,y,.33),.375,'under','cut',n=40))
for o in cut:
    OUT.remove(o);b=body.modifiers.new('w','BOOLEAN');b.object=o;b.operation='DIFFERENCE';b.solver='EXACT'
    o.hide_render=True
# greenhouse: belt line up to the roof
def gh(z,yf,yr,w,r=.12):
    p=[(w*.80,yf),(w,yf-.20),(w*1.01,(yf+yr)/2+.25),(w*1.01,(yf+yr)/2-.25),(w,yr+.24),(w*.78,yr)]
    return [V((x,y,z)) for x,y in p]+[V((-x,y,z)) for x,y in p[::-1]]
G=[gh(.90,1.06,-1.62,.80),gh(1.12,.70,-1.30,.745),gh(1.30,.40,-1.02,.685),gh(1.425,.12,-.92,.655),gh(1.462,-.08,-.74,.47)]
def gm(i,j):
    return 0
roof=loft('roof',[gh(1.375,.245,-1.06,.685)]+G[3:],['paint'],'ext',cap=(False,True),sub=2)
def quadglass(name,pts,m,grp,off=0,nx=8,ny=5,bow=0):
    a,b,c,d=[V(p) for p in pts];v=[];f=[];n=((b-a).cross(d-a)).normalized()
    for j in range(ny+1):
        for i in range(nx+1):
            u,t=i/nx,j/ny;p=(a.lerp(b,u)).lerp(d.lerp(c,u),t)+n*(off+bow*(1-(2*u-1)**2));v.append(p)
    for j in range(ny):
        for i in range(nx): q=j*(nx+1)+i;f.append((q,q+1,q+nx+2,q+nx+1))
    o=mk(name,v,f,m,grp);u=o.data.uv_layers.new(name='UVMap')
    for p in o.data.polygons:
        for l in p.loop_indices: k=o.data.loops[l].vertex_index;u.data[l].uv=((k%(nx+1))/nx,1-(k//(nx+1))/ny)
    return o
WS=[(-.70,1.03,.925),(.70,1.03,.925),(.605,.20,1.40),(-.605,.20,1.40)]
quadglass('windscreen',WS,'wind','ws',nx=14,ny=8,bow=.05)
quadglass('ext_ws',WS,'glass','ext',off=.004,nx=14,ny=8,bow=.05)
RW=[(.64,-1.70,.955),(-.64,-1.70,.955),(-.55,-.98,1.40),(.55,-.98,1.40)]
quadglass('ext_rw',RW,'glass','ext',nx=10,ny=6,bow=.04)
def pillar(name,a,b,w,t,m,grp): # box strut between two points
    a,b=V(a),V(b);d=b-a;q=d.to_track_quat('Z','X');rot=q.to_matrix();c=(a+b)/2;return box(name,c,(w,t,d.length),m,grp,rot=rot,bevel=.012)
for s in(1,-1):
    side=[(s*.845,.98,.925),(s*.845,-1.36,.945),(s*.655,-.96,1.405),(s*.655,.16,1.405)]
    mid=.02
    def sl(y,z): # point on the side glass plane
        t=(z-.925)/(1.405-.925);return V((s*(.845+(.655-.845)*t),y,z))
    fr=[sl(.80,.935),sl(-.12,.935),sl(-.12,1.385),sl(.21,1.385)];rr=[sl(-.20,.935),sl(-1.24,.945),sl(-.93,1.385),sl(-.20,1.385)]
    for nm,q in(('f',fr),('r',rr)):
        q=q if s<0 else [q[1],q[0],q[3],q[2]]
        quadglass(f'ext_sg{nm}{s}',q,'glass','ext',nx=5,ny=5,bow=.012);quadglass(f'side_{nm}{s}',q,'side','sg',off=-.004,nx=5,ny=5,bow=.012)
    pillar(f'pa{s}',(s*.785,1.03,.90),(s*.638,.175,1.415),.050,.070,'paint','ext');pillar(f'pb{s}',sl(-.16,.90),sl(-.16,1.41),.05,.10,'trim','ext');pillar(f'pc{s}',(s*.80,-1.56,.92),(s*.632,-.98,1.412),.045,.15,'paint','ext')
    pillar(f'rail{s}',(s*.658,.20,1.405),(s*.654,-1.0,1.405),.06,.055,'paint','ext');pillar(f'wt{s}',(s*.672,.13,1.392),(s*.668,-.92,1.392),.02,.02,'trim','ext');box(f'belt{s}',(s*.855,-.2,.925),(.022,2.36,.022),'chrome','ext',bevel=.004)
    box(f'sill{s}',(s*.852,0,.225),(.06,2.0,.10),'trim','ext',bevel=.02)
    for yy in(.86,-.14,-1.16): box(f'gap{s}{yy}',(s*.8935,yy,.60),(.006,.008,.56),'under','ext',bevel=0)
    for yy in(.02,-1.02): box(f'hand{s}{yy}',(s*.908,yy,.79),(.022,.19,.026),'chrome','ext',bevel=.009)
    # door mirror: painted shell, glass faces the driver
    c=V((s*.985,.70,1.005));mk(f'mshell{s}',[c+V((s*x,y,z)) for x,y,z in[(-.09,0,-.06),(.10,0,-.045),(.095,0,.07),(-.08,0,.065),(-.06,.11,-.03),(.06,.10,-.02),(.055,.10,.04),(-.05,.11,.04)]],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'paint','ext',bevel=.022,seg=3)
    box(f'marm{s}',(s*.875,.72,.955),(.12,.05,.035),'trim','ext',bevel=.01)
    g=quadglass('mirror_'+('R' if s>0 else 'L'),[c+V((s*x,-.004,z)) for x,z in([(-.078,-.048),(.088,-.035),(.083,.058),(-.068,.053)] if s>0 else [(.088,-.035),(-.078,-.048),(-.068,.053),(.083,.058)])],'mirror','mir',nx=6,ny=4)
box('grille',(0,2.205,.335),(.98,.05,.10),'trim','ext',bevel=.02);[box(f'fog{s}',(s*.60,2.165,.36),(.16,.05,.05),'trim','ext',bevel=.015,rot=Matrix.Rotation(-s*.35,3,'Z')) for s in(1,-1)];box('spoil',(0,-2.0,.968),(1.15,.10,.018),'paint','ext',bevel=.008);[box(f'fin{s}',(s*.0,-.55,1.478),(.03,.12,.03),'trim','ext',bevel=.012) for s in(1,)]
box('lipf',(0,2.07,.225),(1.16,.14,.05),'trim','ext',bevel=.02);box('lipr',(0,-2.05,.30),(1.0,.10,.06),'trim','ext',bevel=.03)
box('platef',(0,2.238,.44),(.50,.012,.11),'plate','pl',bevel=.004);box('plater',(0,-2.185,.66),(.50,.012,.11),'plate','pl',bevel=.004)
box('bootline',(0,-2.10,.915),(1.30,.006,.006),'under','ext',bevel=0)
# wheel (one, instanced four times)
def wheel():
    c=(0,0,0);R=Matrix.Rotation(math.pi/2,3,'Y');prof=[(.222,-.10),(.29,-.105),(.318,-.09),(.325,-.05),(.325,.05),(.318,.09),(.29,.105),(.222,.10)]
    loft('w_tyre',[[V((x,math.cos(a)*r,math.sin(a)*r)) for a in [t/40*2*math.pi for t in range(40)]] for r,x in prof],'tyre','wheel',cap=(False,False));loft('w_rim',[[V((x,math.cos(a)*r,math.sin(a)*r)) for a in [t/40*2*math.pi for t in range(40)]] for r,x in[(.225,.10),(.205,.098),(.195,.07),(.19,-.08)]],'rim','wheel',cap=(False,False))
    for i in range(5):
        a=i/5*2*math.pi
        for e in(-.17,.17):
            p=V((.062,math.cos(a+e*.45)*.05,math.sin(a+e*.45)*.05));q=V((.082,math.cos(a+e)*.205,math.sin(a+e)*.205));pillar('w_sp',p,q,.018,.03,'rim','wheel')
    cyl('w_hub',(.03,0,0),(.084,0,0),.05,'rim','wheel',n=20,bevel=.008);cyl('w_disc',(-.02,0,0),(.0,0,0),.16,'chrome','wheel',n=28);cyl('w_back',(-.09,0,0),(-.08,0,0),.2,'under','wheel',n=24)
wheel()
# ---------------------------------------------------------------- cabin (driver on the right, x=+.36)
DX=.36
def sweep(name,prof,x0,x1,m,n=22,shape=None,mi=None,**k):
    rings=[]
    for i in range(n+1):
        x=x0+(x1-x0)*i/n;dy,dz=shape(x) if shape else (0,0);rings.append([V((x,y+dy*wy,z+dz*wz)) for y,z,wy,wz in prof])
    return loft(name,rings,m,'int',mi=mi,cap=(True,True),**k)
hood=lambda x:(-.015-.05*max(0,1-abs(x)/.72)*0,.082*math.exp(-((x-DX)/.20)**4))
sweep('dashtop',[(1.02,.905,0,0),(.86,.925,0,.35),(.68,.918,0,1),(.585,.893,1,1),(.572,.868,1,.8),(.62,.852,1,.2),(.70,.80,0,0),(1.02,.78,0,0)],-.73,.73,'dash',n=36,shape=hood)
sweep('dashmid',[(.66,.862,0,0),(.60,.838,0,0),(.588,.79,0,0),(.60,.745,0,0),(.70,.72,0,0),(.9,.75,0,0),(.9,.85,0,0)],-.72,.72,'dash2',n=8,bevel=.006)
sweep('dashlow',[(.63,.75,0,0),(.64,.70,0,0),(.70,.50,0,0),(.80,.38,0,0),(1.0,.38,0,0),(1.0,.75,0,0)],-.70,.70,'dash',n=6,bevel=.008)
box('strip',(-.27,.590,.798),(.80,.012,.010),'silver','int',bevel=.003)
quadglass('cluster',[(DX-.155,.545,.838),(DX+.155,.545,.838),(DX+.155,.562,.950),(DX-.155,.562,.950)],'cluster','cl',nx=1,ny=1)
box('clusterbox',(DX,.588,.893),(.36,.055,.132),'black','int',rot=Matrix.Rotation(math.radians(-9),3,'X'),bevel=.01)
tilt=Matrix.Rotation(math.radians(-10),3,'X')
box('screenbox',(-.02,.585,.895),(.262,.020,.158),'black','int',rot=tilt,bevel=.008)
quadglass('screen',[(-.02-.120,.5865,.829),(-.02+.120,.5865,.829),(-.02+.120,.5612,.9665),(-.02-.120,.5612,.9665)],'screen','cl',nx=1,ny=1)
for x in(-.60,-.13,.09,.62): # vents
    box(f'vent{x}',(x,.592,.835),(.13,.02,.045),'black','int',bevel=.008)
    for k in range(3): box(f'vf{x}{k}',(x,.582,.822+k*.013),(.115,.012,.0035),'trim','int',bevel=0)
for x in(-.11,-.02,.07): cyl(f'knob{x}',(x,.592,.765),(x,.566,.763),.021,'silver','int',n=24,bevel=.003)
for x in(-.075,.035): box(f'btn{x}',(x,.583,.765),(.04,.012,.018),'black','int',bevel=.003)
# console and selector
sweep('console',[(.62,.62,0,0),(.45,.55,0,0),(.05,.52,0,0),(-.35,.60,0,0),(-.37,.30,0,0),(.62,.30,0,0)],-.115,.115,'dash',n=4,bevel=.018)
box('shiftplate',(0,.28,.548),(.10,.17,.012),'silver','int',rot=Matrix.Rotation(math.radians(10),3,'X'),bevel=.004)
cyl('shaft',(.0,.27,.54),(.0,.255,.63),.010,'silver','lev');box('lever',(0,.25,.645),(.045,.062,.058),'leather','lev',bevel=.018,seg=3)
box('armrest',(0,-.18,.615),(.20,.32,.06),'soft','int',bevel=.022,seg=3)
# steering wheel is its own object, hub at the origin so it can spin
tl=Matrix.Rotation(math.radians(90-25),3,'X')
tor('sw_rim',(0,0,0),.176,.0155,'leather','sw',Matrix.Identity(3),n=56,k=12,flat=1)
loft('sw_hub',[[V((math.cos(a)*r*1.0*(1.08 if abs(math.cos(a))>.5 else 1),math.sin(a)*r*.86,z)) for a in [t/32*2*math.pi for t in range(32)]] for r,z in[(.048,-.05),(.058,-.012),(.052,.012),(.024,.02)]],'dash','sw')
for a,w in((0,.046),(180,.046),(270,.040)):
    r=math.radians(a);d=V((math.cos(r),math.sin(r),0));n=V((-d.y,d.x,0));v=[]
    for t,ww,z in((.055,w*.62,0),(.115,w*.5,-.006),(.172,w*.42,0)):
        for e,zz in((-1,-.009),(1,-.009),(1,.009),(-1,.009)): v.append(d*t+n*ww*e*.8+V((0,0,z+zz)))
    f=[(3,2,1,0),(8,9,10,11)]+[(i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j) for i in range(2) for j in range(4)];mk(f'sw_s{a}',v,f,'dash','sw',bevel=.005)
    if a!=270: box(f'sw_b{a}',d*.098+V((0,0,.008)),(.046,.034,.008),'silver','sw',bevel=.004)
cyl('column',(DX,.70,.80),(DX,.535,.834),.045,'black','int',n=20,bevel=.01)
for s,nm in((-1,'stalkL'),(1,'stalkR')): cyl(nm,(DX+s*.04,.545,.806),(DX+s*.165,.525,.800),.0085,'black','int',n=12,r2=.011,bevel=.003)
# doors, sills, pillars, roof lining
for s in(1,-1):
    sweep_=[(.80,.925),(.74,.915),(.725,.86),(.715,.70),(.70,.62),(.72,.36),(.80,.34)]
    loft(f'door{s}',[[V((s*x,y,z+(.0 if z<.85 else .004))) for x,z in sweep_] for y in(.93,.55,.1,-.16,-.9,-1.3)],['soft','dash'],'int',mi=lambda i,j:1 if j in(0,1) else 0,bevel=.01)
    box(f'arm{s}',(s*.685,.10,.665),(.085,.52,.05),'dash','int',bevel=.018,seg=3);box(f'dh{s}',(s*.708,.34,.785),(.016,.12,.024),'silver','int',bevel=.006);box(f'win{s}',(s*.683,.22,.694),(.04,.10,.008),'black','int',bevel=.003)
    pillar(f'ia{s}',(s*.752,.985,.90),(s*.618,.185,1.398),.036,.06,'liner','int');pillar(f'ib{s}',(s*.79,-.16,.88),(s*.628,-.16,1.40),.035,.10,'liner','int');pillar(f'ic{s}',(s*.75,-1.48,.90),(s*.592,-.96,1.395),.04,.13,'liner','int');pillar(f'ir{s}',(s*.628,.22,1.392),(s*.622,-1.0,1.392),.055,.05,'liner','int')
    box(f'visor{s}',(s*.30,.135,1.392),(.40,.15,.014),'liner','int',rot=Matrix.Rotation(math.radians(-10),3,'X'),bevel=.006)
quadglass('lining',[(.65,.22,1.402),(-.65,.22,1.402),(-.62,-1.02,1.402),(.62,-1.02,1.402)],'liner','int',nx=4,ny=6,bow=.035)
box('header',(0,.205,1.402),(1.14,.05,.03),'liner','int',bevel=.01);box('frit',(0,1.0,.922),(1.36,.05,.006),'black','int',bevel=0);box('floor',(0,-.2,.30),(1.44,2.4,.04),'under','int',bevel=0);box('cowl',(0,1.10,.905),(1.42,.14,.03),'trim','ext',bevel=.01)
box('fw',(0,.95,.6),(1.42,.03,.6),'under','int',bevel=0);box('bulk',(0,-1.32,.62),(1.4,.05,.62),'dash','int',bevel=.02);box('parcel',(0,-1.45,.93),(1.2,.35,.02),'dash','int',bevel=0)
# cabin mirror
c=V((0,.335,1.318));aim=Matrix.Rotation(math.radians(0),3,'Z');mk('cmshell',[c+V((x,y,z)) for x,y,z in[(-.122,0,-.028),(.122,0,-.028),(.112,0,.034),(-.112,0,.034),(-.10,.03,-.016),(.10,.03,-.016),(.09,.03,.024),(-.09,.03,.024)]],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'black','int',bevel=.008);quadglass('mirror_C',[c+V((-.114,-.003,-.023)),c+V((.114,-.003,-.023)),c+V((.105,-.003,.029)),c+V((-.105,-.003,.029))],'mirror','mir',nx=6,ny=3);cyl('cmarm',(0,.352,1.33),(0,.40,1.33),.008,'black','int',n=10)
# seats
def seat(x,y,w,rear=False):
    b=[(.44,.02),(.46,.10),(.40,.14),(.05,.12),(-.02,.06),(0,0)];loft(f'cush{x}{y}',[[V((x+u*w*(1 if 0<abs(yz[1]) else .98),y+yz[0],.36+yz[1]*(1.12 if abs(u)>.4 else 1))) for yz in b] for u in(-.5,-.42,-.25,0,.25,.42,.5)],'soft','int',bevel=.02,seg=3)
    t=math.radians(16);bk=[(0,0),(.10,.0),(.115,.3),(.085,.56),(.02,.60),(-.02,.56),(-.03,.2)];loft(f'back{x}{y}',[[V((x+u*w*(1-.12*max(0,p[1]-.3)),y+.03-p[1]*math.sin(t)+(p[0]+(.03 if abs(u)>.4 and p[0]>.05 else 0)),.42+p[1]*math.cos(t))) for p in bk] for u in(-.5,-.42,-.25,0,.25,.42,.5)],'soft','int',bevel=.02,seg=3)
    box(f'head{x}{y}',(x,y-.165,1.12),(.26,.09,.16),'soft','int',bevel=.035,seg=3)
def egg(name,c,r,m,n=14):
    R=[];C=V(c)
    for i in range(1,n): t=i/n*math.pi;R.append([C+V((math.sin(t)*math.cos(a)*r[0],math.sin(t)*math.sin(a)*r[1],-math.cos(t)*r[2])) for a in [j/18*2*math.pi for j in range(18)]])
    loft(name,R,m,'drv')
egg('dh',(DX,-.40,1.17),(.078,.098,.118),'skin');egg('dhair',(DX,-.42,1.20),(.084,.098,.105),'hair');cyl('dn',(DX,-.42,.98),(DX,-.41,1.09),.05,'skin','drv',n=14);egg('dt',(DX,-.42,.79),(.205,.125,.27),'shirt')
for s in(1,-1):
    cyl(f'da{s}',(DX+s*.20,-.40,.94),(DX+s*.25,-.12,.74),.052,'shirt','drv',n=12);cyl(f'db{s}',(DX+s*.25,-.12,.74),(DX+s*.15,.40,.84),.036,'skin','drv',n=12);egg(f'dc{s}',(DX+s*.15,.44,.85),(.04,.05,.04),'skin',8)
seat(DX,-.44,.50);seat(-DX,-.44,.50);seat(DX,-1.18,.56);seat(-DX,-1.18,.56)
# wipers, pivot at the origin of each blade
for nm in('wiperR','wiperL'):
    pillar(nm+'a',(0,0,0),(0,.30,0),.016,.010,'trim',nm);pillar(nm+'b',(-.0,.10,-.006),(0,.60,-.006),.010,.014,'black',nm)
# ---------------------------------------------------------------- finish: apply modifiers, join by group+material, bake soft shading
dg=bpy.context.evaluated_depsgraph_get();new=[]
for o in OUT:
    e=o.evaluated_get(dg);me=bpy.data.meshes.new_from_object(e,depsgraph=dg);n=bpy.data.objects.new(o.name,me);n['grp']=o['grp'];n['src']=o.name;new.append(n)
for o in list(bpy.data.objects):
    if o not in new: bpy.data.objects.remove(o)
for o in new: bpy.context.collection.objects.link(o)
bpy.context.view_layer.update()
from mathutils.bvhtree import BVHTree
def bvh(gs):
    vs,ps=[],[]
    for o in new:
        if o['grp'] in gs: b=len(vs);vs+=[v.co.copy() for v in o.data.vertices];ps+=[[b+i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(vs,ps)
trees={'int':bvh({'int','cl'}),'ext':bvh({'ext','pl'})}
import random;random.seed(2);dirs=[]
for i in range(40):
    z=(i+.5)/40;a=i*2.39996;r=math.sqrt(1-z*z);dirs.append(V((r*math.cos(a),r*math.sin(a),z)))
for o in new:
    me=o.data;g=o['grp'];t=trees['int'] if g in('int','cl') else trees['ext'] if g in('ext','pl') else None;ca=me.color_attributes.new('Color','FLOAT_COLOR','POINT');nm=me.vertex_normals
    for i,v in enumerate(me.vertices):
        a=1
        if t:
            n=V(nm[i].vector);q=n.to_track_quat('Z','Y');h=0;D=.42 if g=='int' else .5
            for d in dirs:
                w=q@d;hit=t.ray_cast(v.co+n*.004+w*.002,w,D)
                if hit[0]: h+=1-hit[3]/D
                elif g=='ext' and w.z<0 and v.co.z+w.z*D<0: h+=.6
            a=max(.12,1-h/len(dirs)*1.35)
        ca.data[i].color=(a,a,a,1)
groups={}
for o in new:
    mn=o.data.materials[0].name if len(o.data.materials) else 'x';key=o['grp'] if o['grp'] in('ext','int','drv','wheel','sw','lev','wiperR','wiperL','ws','sg','pl') else o['src']
    groups.setdefault(key,[]).append(o)
for k,L in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]
    if len(L)>1: bpy.ops.object.join()
    L[0].name=k;L[0].data.name=k
    bpy.ops.object.select_all(action='DESELECT');L[0].select_set(True);bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
tri=0
for o in bpy.data.objects:
    if o.type=='MESH': o.data.calc_loop_triangles();n=len(o.data.loop_triangles);tri+=n;print('PART',o.name,n)
print('TOTAL',tri)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',export_apply=True,export_vertex_color='ACTIVE',export_yup=True,export_extras=False)
