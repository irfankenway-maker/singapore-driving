# Other road users: one mesh each, everything the shader needs in the vertex colour and uv.
# colour r = soft shading, g = material id / 16 ; uv = wheel axle (y, z) or body part for people. Forward is +y here, -z in game.
import bpy,math,sys
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
PAINT,GLASS,TRIM,TYRE,RIM,HEAD,TAIL,IND,PLATE,ALT,SKIN,HAIR,SHIRT,LEGS,SHOE=range(15)
class M:
    def __init__(s): s.v=[];s.f=[];s.m=[];s.u=[];s.sm=[]
    def add(s,v,f,m,u=(0,0),sm=True):
        b=len(s.v);s.v+=[V(p) for p in v];s.u+=[u]*len(v)
        for k,q in enumerate(f): s.f.append([b+i for i in q]);s.m.append(m[k] if isinstance(m,list) else m);s.sm.append(sm)
    def box(s,c,d,m,u=(0,0),tap=1):
        x,y,z=c;a,b,h=[q/2 for q in d];v=[(x+i*a*(tap if k>0 else 1),y+j*b*(tap if k>0 else 1),z+k*h) for k in(-1,1) for j in(-1,1) for i in(-1,1)]
        s.add(v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],m,u,False)
    def cyl(s,a,b,r,m,u=(0,0),n=14,r2=None,cap=True):
        a,b=V(a),V(b);q=(b-a).to_track_quat('Z','Y');r2=r if r2 is None else r2;R=lambda c,r:[c+q@V((math.cos(t/n*6.28318)*r,math.sin(t/n*6.28318)*r,0)) for t in range(n)]
        s.add(R(a,r)+R(b,r2),[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,u)
        if cap: s.add(R(a,r)+R(b,r2),[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],m,u,False)
    def egg(s,c,r,m,u=(0,0),n=8,k=10):
        v=[(c[0]+math.sin(i/n*math.pi)*math.cos(j/k*6.28318)*r[0],c[1]+math.sin(i/n*math.pi)*math.sin(j/k*6.28318)*r[1],c[2]-math.cos(i/n*math.pi)*r[2]) for i in range(n+1) for j in range(k)]
        s.add(v,[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n) for j in range(k)],m,u)
    def wheel(s,x,y,r,w):
        for sg in(1,-1):
            a=(y,r);s.cyl((sg*(x-w),y,r),(sg*x,y,r),r,TYRE,a,18);s.cyl((sg*(x-.01),y,r),(sg*(x+.012),y,r),r*.66,RIM,a,18)
            for i in range(5):
                t=i/5*6.28318;s.box((sg*(x+.014),y+math.cos(t)*r*.4,r+math.sin(t)*r*.4),(.006,r*.2,r*.2),TRIM,a)
            s.cyl((sg*(x-w*.9),y,r+.02),(sg*(x-.045),y,r+.02),r*1.17,TRIM,(0,0),18)
    def done(s,name):
        me=bpy.data.meshes.new(name);me.from_pydata([tuple(p) for p in s.v],[],s.f);o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
        ca=me.color_attributes.new('Color','FLOAT_COLOR','CORNER');uv=me.uv_layers.new(name='UVMap');H=max(p.z for p in s.v)
        for p,m,sm in zip(me.polygons,s.m,s.sm):
            p.use_smooth=sm
            for l in p.loop_indices:
                i=me.loops[l].vertex_index;z=s.v[i].z;ao=min(1,.35+z*1.1) if m in(PAINT,ALT,TRIM,PLATE) else 1
                ca.data[l].color=(ao,m/16,0,1);uv.data[l].uv=s.u[i]
        bpy.context.view_layer.objects.active=o;o.select_set(True);print(name,len(me.polygons),'faces');return o
# a car shell: stations y, half width, bottom, belt, roof height, roof half width; k = what the piece behind this station is
def shell(m,ST,base=PAINT):
    v=[];n=14
    for y,w,b,belt,top,rw,_ in ST:
        h=[(0,b),(w*.88,b),(w,b+.13),(w*1.0,(b+belt)/2+.05),(w*.965,belt),(rw,top-.055),(rw*.8,top),(0,top+.018)]
        v+=[(x,y,z) for x,z in h]+[(-x,y,z) for x,z in h[-2:0:-1]]
    f=[];mi=[]
    for i in range(len(ST)-1):
        k=ST[i][6]
        for j in range(n):
            f.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j));side=j in(4,9);topf=j in(5,6,7,8)
            mi.append(TRIM if j in(0,13) else GLASS if (k=='cab' and side) or (k=='ws' and (topf or side)) else base)
    f+=[tuple(range(n-1,-1,-1)),tuple(range((len(ST)-1)*n,len(ST)*n))];mi+=[base,base];m.add(v,f,mi)
def lights(m,yf,yr,w,zf,zr,bar=True):
    for s in(1,-1):
        m.box((s*w*.72,yf,zf),(w*.42,.10,.11),HEAD);m.box((s*w*.95,yf-.10,zf-.005),(w*.12,.16,.07),IND,(s,0));m.box((s*w*.74,yr,zr),(w*.42,.08,.13),TAIL);m.box((s*w*.93,yr+.05,zr-.005),(w*.14,.14,.07),IND,(s,0))
    m.box((0,yf+.015,zf-.02),(w*.92,.05,.09),TRIM);m.box((0,yf+.03,zf-.25),(w*1.3,.05,.12),TRIM);m.box((0,yf+.065,zf-.19),(.5,.012,.11),PLATE);m.box((0,yr-.045,zr-.06),(.5,.012,.11),PLATE)
def mir(m,w,y,z):
    for s in(1,-1): m.box((s*(w+.10),y,z),(.19,.10,.13),PAINT)
# A car: many stations along the body, wheel arches cut into the sides, flush lamps, pillars, bumpers and door lines.
# nose/belt/boot heights, ws0-ws1 windscreen foot and head, rw0-rw1 rear window head and foot (all y, forward is +)
def car(name,L,W,H,belt,ws0,ws1,rw0,rw1,wb,r,nose=.70,boot=None,tail=.30,clad=False,rack=False,sign=False,gc=.19):
    m=M();h=W/2;f=L/2;b=-f;rf=h*.735;boot=boot or belt+.04;ya,yb=wb/2+.04,-wb/2+.04;mid=(ws1+rw0)/2+.02;ar=r+.055
    cl=lambda x,a=0,c=1:max(a,min(c,x));sm=lambda a,c,x:(lambda t:t*t*(3-2*t))(cl((x-a)/(c-a)))
    Y={f,f-.03,f-.09,f-.18,f-.30,f-.46,b,b+.03,b+.09,b+.17,b+.28,b+.42,ws0,ws1,ws1-.05,rw0,rw0+.05,rw1,mid+.045,mid-.045,(ws0+ws1)/2,(rw0+rw1)/2,(ws1+mid)/2,(rw0+mid)/2}
    for c in(ya,yb):
        for k in range(-5,6): Y.add(c+ar*math.sin(k/5*math.pi/2))
        Y|={c+ar+.012,c-ar-.012}
    Y=sorted(Y,reverse=True);Y=[y for k,y in enumerate(Y) if k==0 or Y[k-1]-y>.006 or y in(ws0,ws1,rw0,rw1,b)]
    def width(y):
        t=cl((y-(f-.62))/.62);u=cl(((b+.50)-y)/.50);return h*(1-.30*t**2.6-.20*u**2.8)*(1-.012*sm(.9,0,abs(y-0)))
    def deck(y): # height of the bonnet, belt or boot
        if y>=ws0: return nose+(belt-nose)*sm(f-.02,ws0,y)**.75-(.10*cl((y-(f-.16))/.16)**2)
        if y<=rw1: return boot-(.07*cl(((b+.12)-y)/.12)**2)
        return belt+(boot-belt)*sm(mid,rw1,y)
    def top(y):
        if y>=ws0 or y<=rw1: return None
        if y>ws1: t=(ws0-y)/(ws0-ws1);return deck(y)+(H-deck(y))*(t+.10*math.sin(t*math.pi))
        if y<rw0: t=(y-rw1)/(rw0-rw1);return deck(y)+(H-.03-deck(y))*(t+.13*math.sin(t*math.pi))
        t=(y-rw0)/(ws1-rw0);return H-.03*(1-t)+.028*math.sin(t*math.pi)
    v=[];n=30;K=16;info=[]
    for y in Y:
        w=width(y);d=deck(y);T=top(y);bo=gc+.10*cl((y-(f-.5))/.5)**2+.12*cl(((b+.55)-y)/.55)**1.6
        lo=bo+.05;ew=0
        for c in(ya,yb):
            q=ar*ar-(y-c)**2
            if q>0: lo=max(lo,r+math.sqrt(q));ew=max(ew,math.sqrt(q)/ar)
        s1=d-.19 if y>f-.5 or y<b+.45 else d-.17;s2=d-.065;z3=lo+(s1-lo)*.10;z4=lo+(s1-lo)*.5
        fl=1+.012*ew
        h_=[(0,bo),(w*.72,bo),(w*.955,lo if ew else bo+.012),(w*.985*fl,lo+.012 if ew else lo),(w*fl,z3+.02),(w*1.0,z4),(w*1.004,s1),(w*.985,s2),(w*.955,d)]
        if T is None or T-d<.03:
            for x,z in((.90,.018),(.80,.034),(.62,.046),(.40,.053),(.20,.056),(.08,.057),(0,.057)): h_.append((w*x,d+z*(1 if T is None else .9)))
        else:
            R=min(rf,w*.93);t=(T-d);g=lambda k:(w*.945+(R-w*.945)*k)
            h_+=[(w*.945,d+.022),(g(.5),d+t*.5),(g(.93),T-.075 if t>.2 else d+t*.75),(R*.955,T-.03 if t>.1 else d+t*.9),(R*.82,T-.004),(R*.42,T+.014),(0,T+.019)]
        assert len(h_)==K;v+=[(x,y,z) for x,z in h_]+[(-x,y,z) for x,z in h_[-2:0:-1]];info.append((y,ew,T is not None))
    F=[];MI=[]
    for i in range(len(Y)-1):
        y=(Y[i]+Y[i+1])/2;ew=min(info[i][1],info[i+1][1])>0 or max(info[i][1],info[i+1][1])>.3
        for j in range(n):
            a=j if j<K-1 else n-1-j # same on both sides
            F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j));k=PAINT
            if a<=1: k=TRIM
            elif a<=3 and (clad or not ew and y<f-.2 and y>b+.2 and a==2): k=TRIM
            if a==6 and y>f-.44: k=HEAD
            if a==6 and y<b+tail: k=TAIL
            if ws0>y>rw1:
                cab=ws1-.05>y>rw0+.05;pil=abs(y-mid)<.05
                if a==8: k=TRIM
                if a in(9,10): k=TRIM if pil or not cab and not(ws1+.55*(ws0-ws1)>y>ws1-.05 and a==9) and not(rw0+.05>y>rw0-.35*(rw0-rw1) and a==9) else GLASS
                if a in(9,10) and k==TRIM and not pil: k=PAINT
                if a>=12 and (y>ws1 or y<rw0): k=GLASS
            MI.append(k)
    m.add(v,F,MI)
    # flat ends
    for e,sg in((0,1),(len(Y)-1,-1)):
        ring=[v[e*n+q] for q in range(n)];m.add(ring,[tuple(range(n-1,-1,-1)) if sg>0 else tuple(range(n))],PAINT)
    w0,w1=width(f),width(b);nz=deck(f)
    # front: grille, lower intake, plate; back: plate recess, bumper, lamp strip, boot line
    m.box((0,f+.004,nz-.125),(w0*1.42,.03,.10),TRIM);m.box((0,f+.012,nz-.125),(w0*1.36,.03,.010),RIM);m.box((0,f+.006,gc+.20),(w0*1.55,.035,.12),TRIM);m.box((0,f+.022,nz-.265),(.50,.012,.11),PLATE)
    for s in(1,-1):
        m.box((s*w0*.86,f-.0,nz-.125),(w0*.30,.028,.085),HEAD);m.box((s*w0*.80,f+.012,gc+.21),(.13,.03,.055),RIM);m.box((s*width(f-.16)*.985,f-.17,nz-.235),(.03,.17,.030),IND,(s,0))
        m.box((s*w1*.80,b+.0,deck(b)-.125),(w1*.40,.030,.105),TAIL);m.box((s*w1*.80,b-.004,deck(b)-.198),(w1*.36,.028,.030),IND,(s,0))
        # doors: dark gaps, handles, mirror on a stalk
        x=h*1.001
        for q,z0,z1 in((ws0-.24,gc+.13,belt-.07),(mid,gc+.13,belt-.02),(rw0+.02 if rw0-yb>.1 else yb+ar+.05,gc+.42,belt-.03)): m.box((s*x,q,(z0+z1)/2),(.010,.010,z1-z0),TRIM)
        for q in(mid+.17,(rw0+mid)/2-.22): m.box((s*(x+.010),q,belt-.115),(.022,.16,.024),RIM if not clad else PAINT)
        m.box((s*(h+.035),ws0-.46,belt+.045),(.10,.05,.03),TRIM);m.egg((s*(h+.115),ws0-.47,belt+.095),(.095,.062,.066),PAINT,n=6,k=8)
        m.box((s*(h+.115),ws0-.523,belt+.095),(.14,.014,.085),GLASS)
        if rack: m.box((s*rf*.86,(ws1+rw0)/2,H+.045),(.035,(ws1-rw0)*.92,.03),TRIM)
        # seats and head rests behind the glass line, black wheel wells
        for c in(ya,yb): m.cyl((s*(h-.30),c,r+.01),(s*(h-.045),c,r+.01),ar*.985,TRIM,(0,0),18)
    m.box((0,b-.006,deck(b)-.125),(w1*.84,.020,.030),TAIL if tail<.25 else TRIM);m.box((0,b-.012,deck(b)-.215),(.50,.012,.11),PLATE);m.box((0,b-.004,gc+.24),(w1*1.7,.04,.13),TRIM);m.box((0,b-.0,deck(b)-.29),(w1*1.75,.012,.010),TRIM)
    m.box((0,rw0-.02,H+.01),(.05,.16,.05),TRIM,tap=.5)
    if sign: m.box((0,(ws1+rw0)/2+.1,H+.085),(.62,.16,.15),HEAD if False else PLATE,tap=.86)
    m.wheel(h-.012,ya,r,.2);m.wheel(h-.012,yb,r,.2);return m.done(name)
car('sedan',4.60,1.80,1.45,.93,1.02,.30,-.98,-1.66,2.70,.325,boot=1.0)
car('hatch',4.02,1.74,1.50,.95,1.10,.42,-1.38,-1.80,2.55,.315,boot=1.02,tail=.24)
car('mpv',4.66,1.80,1.70,1.02,1.42,.62,-1.92,-2.16,2.80,.335,nose=.78,boot=1.10,tail=.20)
car('suv',4.50,1.84,1.67,1.06,1.02,.36,-1.62,-2.04,2.66,.365,nose=.88,boot=1.14,tail=.26,clad=True,rack=True,gc=.24)
# Tall vehicles: a rounded box with wheel arches cut in, a glass band, and a windscreen that may slope down to a nose
def tall(m,f,b,W,H,gc,belt,wt,ax,win,ws=None,cor=.30,skirt=False,back=True):
    h=W/2;Y={f,f-.05,f-.14,f-cor,b+.03,b+.12}
    for y,r in ax:
        ra=r*1.17
        for i in range(9): Y.add(y+math.cos(i/8*math.pi)*ra)
        Y|={y+ra+.02,y-ra-.02}
    for p,q in win: Y|={p,q}
    if ws: Y|={ws[0],ws[1],(ws[0]+ws[1])/2}
    y0=f
    while y0>b: Y.add(y0);y0-=.7
    Y=sorted((y for y in Y if b<=y<=f),reverse=True);Y=[y for i,y in enumerate(Y) if i==0 or Y[i-1]-y>.004];Y[-1]=b
    def top(y):
        if not ws: return H-(.05 if y>f-.04 else 0)
        if y<=ws[1]: return H-(.05 if y<b+.02 else 0)
        if y<=ws[0]: return H+(ws[2]-H)*((y-ws[1])/(ws[0]-ws[1]))
        return ws[2]-(y-ws[0])*.22
    def wid(y): t=max(0,min(1,(f-y)/cor));e=max(0,min(1,(y-b)/.12));return h*(.90+.10*math.sin(t*1.5708))*(.965+.035*math.sin(e*1.5708))
    v=[];n=16
    for y in Y:
        w,T=wid(y),top(y);lo=gc
        for c,r in ax:
            d=abs(y-c);ra=r*1.17
            if d<ra: lo=max(lo,r+math.sqrt(ra*ra-d*d))
        B=min(belt,T-.16);U=max(B+.03,min(wt,T-.10));md=max(lo+.04,min(B-.03,gc+.30))
        half=[(0,gc+.12),(w-.07,max(gc,lo)),(w,max(gc+.06,lo+.02)),(w,md),(w*.997,B),(w*(.975 if ws else .985),U),(w*(.93 if ws else .955),T-.035),(w*.80,T),(0,T+.02)]
        v+=[(x,y,z) for x,z in half]+[(-x,y,z) for x,z in half[-2:0:-1]]
    F=[];MI=[]
    for i in range(len(Y)-1):
        y=(Y[i]+Y[i+1])/2
        for j in range(n):
            F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j));k=min(j,n-1-j);mt=PAINT
            if k==0: mt=TRIM
            if skirt and k==2: mt=ALT
            if k==4 and any(q<=y<=p for p,q in win): mt=GLASS
            if ws and ws[1]<y<ws[0]:
                if k in(6,7): mt=GLASS
            MI.append(mt)
    m.add(v,F,MI)
    m.add(v[:n],[tuple(range(n-1,-1,-1))],PAINT)
    if back: m.add(v[-n:],[tuple(range(n))],PAINT)
    return wid
SEG={'9':'abcdfg','1':'bc','3':'abcdg','0':'abcdef','2':'abdeg','6':'acdefg'}
def digits(m,t,x,y,z,h,mat,face=1,ax='y'):
    w=h*.5;k=h*.13
    for i,c in enumerate(t):
        o=(i-(len(t)-1)/2)*h*.78
        for q in SEG[c]:
            dx,dz,sw,sh=dict(a=(0,h/2,w,k),b=(w/2,h/4,k,h/2),c=(w/2,-h/4,k,h/2),d=(0,-h/2,w,k),e=(-w/2,-h/4,k,h/2),f=(-w/2,h/4,k,h/2),g=(0,0,w,k))[q]
            if ax=='y': m.box((x-face*(o+dx),y,z+dz),(sw,.012,sh),mat)
            else: m.box((x,y+face*(o+dx),z+dz),(.012,sw,sh),mat)
def well(m,h,ax):
    for y,r in ax:
        for s in(1,-1): m.cyl((s*(h-.52),y,r+.02),(s*(h-.045),y,r+.02),r*1.15,TRIM,(0,0),18)
def glassmirror(m,x,y,z,s,big=1):
    m.box((s*(x-.07),y+.02,z+.10*big),(.18,.04,.03),TRIM);m.box((s*(x+.02),y,z-.05),(.15,.09,.24*big),TRIM,tap=.9);m.box((s*(x+.02),y-.05,z-.05),(.12,.01,.20*big),GLASS)
def van():
    m=M();W=1.76;h=W/2;ax=[(1.52,.325),(-1.42,.325)];w=tall(m,2.38,-2.36,W,1.96,.24,1.08,1.66,ax,[(1.36,.52)],ws=(1.92,1.12,1.10),cor=.42);well(m,h,ax)
    f,b=2.38,-2.36;m.box((0,f+.004,.86),(1.0,.03,.10),TRIM);m.box((0,f+.012,.86),(.9,.03,.012),RIM);m.box((0,f+.0,.46),(1.52,.07,.30),TRIM);m.box((0,f+.04,.50),(.50,.012,.11),PLATE)
    for s in(1,-1):
        m.box((s*.64,f+.0,.86),(.27,.035,.17),HEAD);m.box((s*.815,f-.16,.86),(.04,.16,.13),IND,(s,0));m.box((s*.80,b-.006,1.16),(.12,.03,.36),TAIL);m.box((s*.80,b-.006,.93),(.12,.03,.09),IND,(s,0));m.box((s*.80,b-.006,.83),(.12,.03,.09),PLATE)
        for y,z0,z1 in((1.42,.62,1.10),(.44,.32,1.80),(-.86,.62,1.80)): m.box((s*h*1.001,y,(z0+z1)/2),(.010,.012,z1-z0),TRIM)
        m.box((s*h*1.004,-1.35,1.24),(.012,1.75,.035),TRIM);m.box((s*h*1.004,0,.40),(.022,2.2,.12),TRIM)
        for y in(.62,.28): m.box((s*(h+.012),y,1.0),(.025,.17,.03),TRIM)
        glassmirror(m,h+.10,1.42,1.26,s);m.box((s*.40,b-.012,1.44),(.62,.02,.42),GLASS);m.box((s*.06,b-.014,1.02),(.05,.03,.14),TRIM)
    m.box((0,b-.012,1.05),(.012,.02,1.50),TRIM);m.box((0,b-.03,.42),(1.66,.09,.20),TRIM);m.box((.34,b-.014,.78),(.46,.012,.11),PLATE);m.box((0,b+.01,1.86),(.34,.05,.04),TAIL)
    for x in(.36,): m.egg((x,.72,1.36),(.09,.1,.12),SKIN);m.egg((x,.70,1.02),(.2,.13,.27),SHIRT)
    for y,r in ax: m.wheel(h-.01,y,r,.2)
    return m.done('van')
van()
def lorry():
    m=M();W=1.98;h=W/2;ax=[(2.15,.40)];tall(m,3.08,1.42,W,2.18,.44,1.18,1.92,ax,[(2.80,1.86)],ws=(3.02,2.74,1.16),cor=.26);well(m,h,ax);f=3.08
    m.box((0,f+.004,.98),(1.36,.03,.16),TRIM);m.box((0,f+.014,.98),(1.24,.03,.014),RIM);m.box((0,f+.0,.56),(1.90,.09,.26),TRIM);m.box((0,f+.05,.58),(.50,.012,.11),PLATE)
    B0,B1,bw,z0,z1=1.28,-3.06,2.10,.92,2.86;m.box((0,(B0+B1)/2,(z0+z1)/2),(bw,B0-B1,z1-z0),ALT)
    for s in(1,-1):
        m.box((s*.74,f+.002,.80),(.30,.04,.16),HEAD);m.box((s*.95,f-.10,.82),(.05,.16,.12),IND,(s,0));m.box((s*h*1.001,1.80,1.18),(.010,.012,1.3),TRIM);m.box((s*(h+.012),1.98,1.08),(.025,.16,.03),TRIM);glassmirror(m,h+.14,2.82,1.72,s,1.5)
        # box body: frame rails, panel joints, red and white safety tape, side guard, mud flap
        for z in(z0+.03,z1-.03): m.box((s*(bw/2+.004),(B0+B1)/2,z),(.03,B0-B1+.02,.07),RIM)
        for y in(B0-.02,B1+.02): m.box((s*(bw/2+.004),y,(z0+z1)/2),(.03,.06,z1-z0),RIM)
        for i in range(1,4): m.box((s*(bw/2+.002),B0+(B1-B0)*i/4,(z0+z1)/2),(.012,.014,z1-z0-.1),TRIM)
        for i in range(8): m.box((s*(bw/2+.012),B0-.35-i*.52,z0+.12),(.008,.24,.05),TAIL if i%2 else PLATE)
        for z in(.52,.72): m.box((s*(bw/2-.06),.42,z),(.03,1.5,.07),RIM)
        m.box((s*.82,-2.52,.42),(.40,.02,.50),TRIM);m.box((s*.84,B1-.02,.70),(.26,.05,.13),TAIL);m.box((s*.62,B1-.02,.70),(.12,.05,.13),IND,(s,0));m.box((s*.98,B1-.004,z1-.09),(.09,.03,.05),TAIL)
        m.box((s*.03,B1-.018,1.75),(.02,.02,1.7),TRIM);m.cyl((s*.36,B1-.03,1.02),(s*.36,B1-.03,2.78),.016,RIM,n=6);m.box((s*.36,B1-.04,1.35),(.05,.03,.20),TRIM);m.box((s*.45,(1.42+B1)/2,.74),(.09,4.4,.16),TRIM)
        for x in(.42,.78): m.box((s*x,B1-.012,z0+.12),(.26,.02,.05),TAIL if x<.5 else PLATE)
    m.box((0,B1-.03,.48),(1.90,.07,.12),RIM);m.box((0,B1-.03,.70),(.50,.02,.12),PLATE);m.box((0,1.33,1.5),(1.6,.16,1.1),TRIM);m.box((0,B0-.1,z1+.0),(bw*.98,.10,.03),RIM)
    m.egg((.42,2.15,1.58),(.1,.1,.12),SKIN);m.egg((.42,2.12,1.24),(.22,.14,.28),SHIRT);m.wheel(h-.01,2.15,.40,.24);m.wheel(h+.03,-1.85,.40,.46);return m.done('lorry')
lorry()
def bus():
    m=M();W=2.50;h=W/2;H=3.08;ax=[(3.15,.48),(-2.85,.48)];f,b=5.98,-5.98;tall(m,f,b,W,H,.30,1.12,2.56,ax,[(f,-5.05)],cor=.42,skirt=True);well(m,h,ax)
    # front: tall screen, number board, wipers, black lower mask, bumper
    m.box((0,f+.006,1.78),(2.16,.025,1.42),GLASS);m.box((0,f+.008,2.72),(2.02,.03,.34),TRIM);digits(m,'913',.62,f+.028,2.72,.20,HEAD);m.box((-.30,f+.026,2.72),(.96,.010,.035),HEAD);m.box((-.30,f+.026,2.80),(.72,.010,.035),HEAD)
    m.box((0,f+.004,.90),(2.10,.025,.26),TRIM);m.box((0,f+.0,.44),(2.24,.09,.20),TRIM);m.box((0,f+.055,.47),(.50,.012,.11),PLATE);m.box((0,f+.018,1.02),(.34,.012,.05),RIM)
    for s in(1,-1):
        m.box((s*.86,f+.012,.84),(.40,.04,.15),HEAD);m.box((s*.86,f+.012,.73),(.40,.035,.04),RIM);m.box((s*1.17,f-.12,.84),(.05,.20,.13),IND,(s,0));m.box((s*.42,f+.03,1.14),(.72,.02,.03),TRIM)
        # window joints, roof rail, side reflectors, big arm mirrors
        for y in(4.45,2.95,1.50,.02,-1.46,-2.94,-4.40): m.box((s*(h*.992),y,1.84),(.022,.05,1.44),TRIM)
        m.box((s*(h*.985),-.2,2.18),(.012,8.6,.018),TRIM)
        for y in(1.6,-.6,-4.4): m.box((s*(h+.004),y,.74),(.012,.12,.05),IND,(0,0))
        for y in(4.2,1.2,-4.2): m.box((s*h*1.001,y,.70),(.010,.012,.55),TRIM)
        m.cyl((s*1.05,f-.02,2.86),(s*1.40,f+.24,2.74),.022,TRIM,n=6);m.box((s*1.42,f+.24,2.48),(.20,.10,.46),TRIM,tap=.92);m.box((s*1.42,f+.185,2.48),(.16,.012,.40),GLASS)
        m.box((s*1.07,b-.012,1.02),(.15,.04,.46),TAIL);m.box((s*1.07,b-.012,.70),(.15,.04,.13),IND,(s,0));m.box((s*1.07,b-.012,1.34),(.15,.04,.10),PLATE);m.box((s*.95,b-.004,2.92),(.12,.03,.05),TAIL)
    # doors on the kerb side: two leaves, frame and grab rails
    for y in(5.02,.72):
        m.box((-(h+.002),y,1.42),(.020,1.30,2.06),TRIM)
        for q in(-.31,.31): m.box((-(h+.012),y+q,1.45),(.014,.54,1.84),GLASS)
    digits(m,'913',-(h+.004),3.72,2.74,.17,HEAD,-1,'x');digits(m,'913',.0,b-.020,2.74,.20,HEAD,-1)
    # back: window, engine grille, advert panel, bumper
    m.box((0,b-.004,2.74),(1.5,.02,.30),TRIM);m.box((0,b-.008,2.05),(1.86,.025,.88),GLASS);m.box((0,b-.008,1.02),(1.50,.025,.46),TRIM)
    for i in range(5): m.box((0,b-.022,.86+i*.08),(1.42,.012,.018),RIM)
    m.box((0,b-.012,1.44),(1.0,.02,.16),ALT);m.box((0,b-.03,.42),(2.34,.09,.18),TRIM);m.box((0,b-.024,.68),(.50,.012,.11),PLATE)
    m.box((0,-3.4,3.16),(1.8,2.6,.16),ALT,tap=.95);m.box((0,1.2,3.13),(1.6,2.2,.10),ALT,tap=.95)
    m.egg((.6,5.15,1.72),(.1,.1,.12),SKIN);m.egg((.6,5.10,1.36),(.22,.14,.3),SHIRT)
    for i,y in enumerate((3.3,2.2,-.9,-2.0,-3.4,-4.3)):
        for s in(1,-1):
            m.box((s*.78,y,1.22),(.86,.10,.62),LEGS)
            if (i*2+(s>0))%3: m.egg((s*(.62+.3*(i%2)),y+.24,1.70),(.09,.1,.12),SKIN);m.egg((s*(.62+.3*(i%2)),y+.22,1.38),(.2,.13,.25),SHIRT)
    m.wheel(h-.012,3.15,.48,.28);m.wheel(h-.012,-2.85,.48,.5);return m.done('bus')
bus()
def moto():
    m=M()
    for y in(.66,-.66):
        a=(y,.30);m.cyl((-.055,y,.30),(.055,y,.30),.30,TYRE,a,18);m.cyl((-.06,y,.30),(.06,y,.30),.20,RIM,a,14)
        for i in range(5): t=i/5*6.28318;m.box((0,y+math.cos(t)*.13,.3+math.sin(t)*.13),(.126,.05,.05),TRIM,a)
    m.egg((0,.10,.72),(.15,.32,.15),PAINT);m.box((0,-.42,.78),(.22,.62,.09),TRIM);m.box((0,0,.42),(.24,.42,.26),TRIM);m.cyl((0,.66,.3),(0,.42,.98),.028,RIM,n=8);m.cyl((-.32,.40,1.0),(.32,.40,1.0),.016,TRIM,n=8);m.egg((0,.56,.86),(.1,.07,.09),HEAD);m.box((0,-.78,.76),(.14,.06,.07),TAIL);m.box((0,-.82,.58),(.2,.012,.13),PLATE);m.box((0,-.62,.98),(.36,.34,.30),TRIM)
    for s in(1,-1): m.box((s*.16,-.78,.74),(.05,.05,.05),IND,(s,0));m.cyl((s*.1,-.22,.86),(s*.17,.16,.62),.07,LEGS,n=8);m.cyl((s*.17,.16,.62),(s*.15,-.02,.30),.05,LEGS,n=8);m.box((s*.15,.04,.26),(.09,.24,.07),SHOE);m.cyl((s*.18,-.18,1.33),(s*.24,.12,1.12),.05,SHIRT,n=8);m.cyl((s*.24,.12,1.12),(s*.28,.40,1.02),.04,SKIN,n=8)
    m.egg((0,-.24,1.12),(.2,.14,.33),SHIRT);m.egg((0,-.16,1.56),(.13,.15,.15),PAINT);m.egg((0,-.10,1.55),(.105,.11,.075),GLASS);return m.done('moto')
moto()
# person: uv.x = part (0 body, 1/-1 arm, 2/-2 leg, 3/-3 lower leg), swing is done in the shader
def person():
    m=M();m.egg((0,0,1.18),(.19,.115,.33),SHIRT,n=10,k=12);m.egg((0,0,.93),(.165,.115,.14),LEGS,n=8,k=12);m.cyl((0,0,1.42),(0,.01,1.54),.05,SKIN,n=8);m.egg((0,.015,1.62),(.082,.098,.118),SKIN,n=10,k=12);m.egg((0,-.012,1.66),(.090,.100,.102),HAIR,n=8,k=12);m.box((.0,.112,1.60),(.022,.025,.035),SKIN)
    for s in(1,-1):
        m.egg((s*.20,0,1.37),(.065,.065,.075),SHIRT,(s,0));m.cyl((s*.205,0,1.38),(s*.225,0,1.16),.052,SHIRT,(s,0),8,.046);m.cyl((s*.225,0,1.17),(s*.235,.03,.88),.038,SKIN,(s,0),8,.030);m.egg((s*.238,.04,.83),(.032,.042,.06),SKIN,(s,0),5,8)
        m.cyl((s*.085,0,.94),(s*.09,0,.50),.082,LEGS,(s*2,0),10,.060);m.cyl((s*.09,0,.52),(s*.09,-.01,.09),.058,LEGS,(s*3,0),10,.042);m.box((s*.09,.05,.045),(.085,.25,.08),SHOE,(s*3,0))
    return m.done('person')
person()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True)
