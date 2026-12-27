"""Original instrumental music for the car radio, made only from maths: no samples, no recordings. python tools/music.py OUTDIR name [name..]"""
import sys,wave,numpy as np
SR=44100;TAU=2*np.pi
def hz(m):return 440*2**((m-69)/12)
class Track:
    def __init__(s,bpm,bars,seed,tail=7):
        s.bpm=bpm;s.b=60/bpm;s.bars=bars;s.n=int((bars*4*s.b+tail)*SR);s.bus={};s.r=np.random.default_rng(seed)
    def B(s,k):
        if k not in s.bus:s.bus[k]=np.zeros((2,s.n),np.float32)
        return s.bus[k]
    def add(s,bus,t,x,g=1,pan=0):
        i=int(t*SR)
        if i<0 or i>=s.n:return
        m=min(len(x),s.n-i);a=(pan+1)*np.pi/4;o=s.B(bus);o[0,i:i+m]+=x[:m]*(g*np.cos(a)*1.414);o[1,i:i+m]+=x[:m]*(g*np.sin(a)*1.414)
def T(d):return np.arange(int(d*SR))/SR
def env(t,a,d,s,hold,r):
    e=np.where(t<a,t/max(a,1e-4),s+(1-s)*np.exp(-(t-a)/max(d,1e-4)));return e*np.where(t<hold,1,np.exp(-(t-hold)/r))*np.clip((t[-1]-t)/.02,0,1)
def ep(f,d,v,r):  # electric piano: soft two-operator tone with a bell on top
    t=T(d+1.6);i=(1.1*v+.25)*np.exp(-t*2.6)+.12;w=TAU*f*t
    x=np.sin(w+i*np.sin(w*1.0005))+.16*v*np.sin(w*14.02+.2)*np.exp(-t*16)+.22*np.sin(w*2+.6*np.sin(w))*np.exp(-t*3);return x*env(t,.004,1.5,.22,d,.35)*v
def saw(f,t,cut,ph=0):
    x=np.zeros_like(t);k=1
    while k*f<min(9000,cut*5) and k<60:x+=np.sin(TAU*k*f*t+ph*k)/k/np.sqrt(1+(k*f/cut)**4);k+=1
    return x*.6
def pad(f,d,v,cut,r,a=1.2,rel=1.5):
    t=T(d+rel*3);x=sum(saw(f*2**(c/1200),t,cut*(1+.0*c),r.uniform(0,6)) for c in(-7,0,6))/3;return x*env(t,a,9,.8,d,rel)*v
def sub(f,d,v):t=T(d+.25);return (np.sin(TAU*f*t)+.28*np.sin(TAU*2*f*t)*np.exp(-t*4)+.1*np.sin(TAU*3*f*t)*np.exp(-t*7))*env(t,.008,1.2,.6,d,.07)*v
def pluck(f,d,v,cut):
    t=T(d+.9);a=saw(f,t,cut*2.4);b=saw(f,t,cut*.6);e=np.exp(-t*9);return (a*e+b*(1-e))*env(t,.003,.4,.12,d,.22)*v
def lead(f,d,v,cut=1500):t=T(d+.5);vib=np.cumsum(1+.0045*np.sin(TAU*5.1*t)*np.clip((t-.25)*3,0,1))/SR;return (saw(f,vib,cut)+.6*saw(f*1.004,vib,cut))*.6*env(t,.03,1.2,.7,d,.16)*v
def bell(f,v):t=T(5);return (np.sin(TAU*f*t+.9*np.exp(-t*2.2)*np.sin(TAU*f*2.76*t))*np.exp(-t*1.15)+.3*np.sin(TAU*f*2*t)*np.exp(-t*2.4))*np.clip(t/.006,0,1)*v*np.clip((5-t)*3,0,1)
def filt(x,lo=0,hi=1e9,order=2):
    n=x.shape[-1];F=np.fft.rfftfreq(n,1/SR);h=1/np.sqrt(1+(F/hi)**(2*order))
    if lo:h=h*(F/lo)**order/np.sqrt(1+(F/lo)**(2*order))
    return np.fft.irfft(np.fft.rfft(x)*h,n).astype(np.float32)
def kick(v,p=48,k=1):t=T(.42);return np.sin(TAU*(p*t+ (p*2.1/34)*(1-np.exp(-t*34))))*np.exp(-t*(9 if k else 14))*np.clip(t/.002,0,1)*np.clip((.42-t)*20,0,1)*v
def noise(r,d):return r.standard_normal(int(d*SR)).astype(np.float32)
def snare(r,v,soft):t=T(.28);x=filt(noise(r,.28),900 if soft else 1500,5200 if soft else 9000)*np.exp(-t*(17 if soft else 14))*.8+np.sin(TAU*185*t)*np.exp(-t*28)*.5;return x*np.clip(t/.0015,0,1)*np.clip((.28-t)*20,0,1)*v
def hat(r,v,op=0):d=.3 if op else .07;t=T(d);return filt(noise(r,d),7000,12000)*np.exp(-t*(11 if op else 60))*np.clip(t/.001,0,1)*np.clip((d-t)*60,0,1)*v
def reverb(x,sec,r,hi=5200,pre=.018):
    m=int(sec*1.6*SR);t=np.arange(m)/SR;n=x.shape[1]+m;N=2**int(np.ceil(np.log2(n)));o=[]
    for c in(0,1):
        h=r.standard_normal(m)*np.exp(-t*6.9/sec);h[:int(pre*SR)]=0;h=filt(h,180,hi,1);h/=np.sqrt((h**2).sum());o.append(np.fft.irfft(np.fft.rfft(x[c],N)*np.fft.rfft(h,N),N)[:x.shape[1]])
    return np.array(o,np.float32)
def delay(x,d,fb=.42,n=5):
    o=np.zeros_like(x);k=int(d*SR);y=x
    for i in range(1,n):
        y=filt(y[::-1]*fb,200,3200,1)
        if k*i<x.shape[1]:o[:,k*i:]+=y[:,:x.shape[1]-k*i]
    return o
def master(s,mix,name,out,fi=.03,fo=5):
    x=filt(mix,28,15500);n=x.shape[1];x*=.16/np.sqrt((x**2).mean());pk=np.abs(x).max()
    x=np.tanh(x*1.25)/1.25;e=np.ones(n,np.float32);a=int(fi*SR);b=int(fo*SR);e[:a]=np.linspace(0,1,a);e[-b:]=np.cos(np.linspace(0,np.pi/2,b))**1.5;x=x*e;x*=min(1,.84/np.abs(x).max())
    with wave.open(f'{out}/{name}.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x.T*32767+s.r.uniform(-.5,.5,x.T.shape)).astype('<i2').tobytes())
    print(name,f'{n/SR:.0f}s peak before {pk:.2f}')
Q={'maj7':(0,4,7,11,14),'min7':(0,3,7,10,14),'min9':(0,3,7,10,14),'7':(0,4,7,10,14),'sus':(0,5,7,10,14),'maj':(0,4,7,12,16),'min':(0,3,7,12,15),'add9':(0,4,7,14,16)}
def voice(root,q,lo,prev):
    pc=[(root+i)%12 for i in Q[q]];best=None
    for base in range(lo,lo+12):
        v=[];m=base
        for _ in range(4):
            while m%12 not in pc or (m%12 in[u%12 for u in v] and len(v)<len(set(pc))):m+=1
            v.append(m);m+=2
        c=sum(abs(a-b) for a,b in zip(v,prev)) if prev else abs(v[0]-lo-4);
        if best is None or c<best[0]:best=(c,v)
    return best[1]
def motif(r,n=2):  # rhythm and shape that comes back, so a tune is remembered
    R=[[(0,1.5),(1.5,.5),(2,1.5)],[(0,.75),(.75,.75),(1.5,1),(3,.75)],[(.5,.5),(1,1),(2.5,1.2)],[(0,2),(2.5,.5),(3,1)]];return [(R[r.integers(4)],r.integers(-2,3,4)) for _ in range(n)]
def tune(s,bars,chords,scale,lo,play,seed,density=1):
    r=np.random.default_rng(seed);M=motif(r,3);sc=[m for m in range(lo,lo+22) if (m-scale[0])%12 in scale[1]];p=len(sc)//2
    for b in bars:
        if r.random()>density:continue
        rh,sh=M[(b%4)%3 if b%4<3 else 0];root,q=chords[b%len(chords)][:2];ct=[(root+i)%12 for i in Q[q]]
        for i,(at,d) in enumerate(rh):
            p=int(np.clip(p+sh[i%4],1,len(sc)-2))
            if i==0 or d>=1:p=min(range(len(sc)),key=lambda k:(abs(k-p)+(0 if sc[k]%12 in ct else 3)))
            play(b*4+at,d,sc[p],.75+.25*(i==0))
MIN=(0,2,3,5,7,8,10);MAJ=(0,2,4,5,7,9,11);PMIN=(0,3,5,7,10);PMAJ=(0,2,4,7,9)
def lofi(name,out,bpm,key,scale,ch,seed,kit):
    s=Track(bpm,40,seed);r=s.r;b=s.b;sw=.085*b;at=lambda x:x*b+(sw*2 if int(round(x*4))%2 and abs(x*4-round(x*4))<.01 else 0)+(sw*1.3 if abs((x%1)-.5)<.01 else 0)
    pv=None
    for bar in range(40):
        root,q=ch[bar%len(ch)];pv=voice(root,q,52,pv);full=4<=bar<36 and not 18<=bar<20
        for hit,d,v in((0,1.7,.62),(2.5 if bar%2 else 1.75,1.1,.42)):
            for i,m in enumerate(pv):s.add('keys',at(bar*4+hit)+i*r.uniform(.004,.016),ep(hz(m),d*b,v*r.uniform(.85,1.05),r),.2,(i-1.5)*.22)
        rt=root%12+36;rt-=12 if rt>43 else 0
        if bar>=2:
            for h,d,o in((0,1.4,0),(1.75,.5,0),(2.5,1.1,7 if bar%4==1 else 0)):s.add('bass',at(bar*4+h),sub(hz(rt+o),d*b,.8),.34)
        if full:
            for h in((0,2.5) if bar%2 else (0,1.75,2.5)):s.add('drum',at(bar*4+h),kick(r.uniform(.85,1),50),.62);s.add('duck',at(bar*4+h),np.exp(-T(.3)*11),1)
            for h in(1,3):s.add('drum',at(bar*4+h)+.012,snare(r,r.uniform(.8,1),1),.36 if kit else .3,.08)
            for h in np.arange(0,4,.5):s.add('drum',at(bar*4+h)+r.uniform(0,.008),hat(r,r.uniform(.45,.9)*(1 if h%1 else .7)),.13,.28)
            if bar%8==7:s.add('drum',at(bar*4+3.5),hat(r,.7,1),.12,.28)
    tb=[x for x in range(8,38) if not 18<=x<20 and x%8<6];tune(s,tb,ch,(key,scale),67,lambda t,d,m,v:s.add('lead',at(t),ep(hz(m),d*b*.9,.5*v,r) if kit else pluck(hz(m),d*b*.7,.7*v,900),.17,.18),seed+5)
    K=filt(s.B('keys'),90,2700,1);tr=1+.16*np.sin(TAU*.9*b**0*np.arange(s.n)/SR);K[0]*=tr;K[1]*=2-tr;du=1-.32*np.clip(s.B('duck')[0],0,1);L=filt(s.B('lead'),180,3300,1);L=L+.5*delay(L,b*.75)
    cr=np.zeros(s.n,np.float32);ix=r.integers(0,s.n,int(s.n/SR*7));cr[ix]=r.standard_normal(len(ix))*r.random(len(ix))**3;cr=filt(cr,900,6500,1)*.5+filt(noise(r,s.n/SR+1)[:s.n],400,3200,1)*.0032
    dry=(K*1.25+L*1.35)*du+s.B('bass')*.5*(.6+.4*du);wet=reverb(K*.6+L*1.1+s.B('drum')*.12,1.7,r)
    mix=dry+wet*.3+filt(s.B('drum'),42,9500,1)*.8+cr
    n=s.n;w=np.arange(n)+22*np.sin(TAU*.55*np.arange(n)/SR)+7*np.sin(TAU*4.3*np.arange(n)/SR);mix=np.array([np.interp(w,np.arange(n),c) for c in mix],np.float32);master(s,mix,name,out)
def synth(name,out,bpm,key,scale,ch,seed,arp):
    s=Track(bpm,48,seed);r=s.r;b=s.b;pv=None
    for bar in range(48):
        root,q=ch[(bar//2)%len(ch)] if arp==2 else ch[bar%len(ch)];pv=voice(root,q,55,pv) if bar%(2 if arp==2 else 1)==0 or pv is None else pv
        lift=.5+.5*np.sin(np.pi*min(1,bar/40));drum=8<=bar<44 and not 24<=bar<28
        for i,m in enumerate(pv):s.add('pad',bar*4*b,pad(hz(m),4*b,.5,700+900*lift,r,.25,.45),.12,(i-1.5)*.4)
        rt=root%12+36;rt-=12 if rt>42 else 0
        if bar>=4:
            for e in range(8):s.add('bass',(bar*4+e*.5)*b,pluck(hz(rt+(12 if e%4==3 else 0)),.4*b,.8*(1 if e%2==0 else .75),420+260*lift)+0,.34)
        if bar>=2:
            ar=pv+[pv[1]+12];pat=[0,2,1,3,2,4,3,1,0,2,4,3,2,1,3,2] if arp!=1 else [0,1,2,3,4,3,2,1]*2
            for e in range(16):s.add('arp',(bar*4+e*.25)*b,pluck(hz(ar[pat[e]]+12),.16*b,.5*(1.1 if e%4==0 else .75),900+1600*lift),.12,.5*np.sin(e*.8))
        if drum:
            for h in(0,1,2,3) if arp!=2 else (0,2):s.add('drum',(bar*4+h)*b,kick(1,46),.6);s.add('duck',(bar*4+h)*b,np.exp(-T(.34)*9),1)
            for h in(1,3):s.add('snr',(bar*4+h)*b,snare(r,1,0),.24)
            for h in np.arange(0,4,.5):s.add('drum',(bar*4+h)*b,hat(r,.8 if h%1 else .45,h==3.5 and bar%4==3),.1,.2)
    tb=[x for x in range(12,46) if x%16<12 and not 24<=x<26];tune(s,tb,[ch[(i//2)%len(ch)] for i in range(2*len(ch))] if arp==2 else ch,(key,scale),66,lambda t,d,m,v:s.add('lead',t*b,lead(hz(m),d*b*.95,.7*v),.15,-.1),seed+9)
    du=1-.5*np.clip(s.B('duck')[0],0,1);A=s.B('arp');A=A+.55*delay(A,b*.75);L=s.B('lead');L=L+.45*delay(L,b*1.5,.4,4)
    wet=reverb(s.B('pad')*.5*du+L*.9+A*.5+s.B('snr')*1.1,2.6,r);master(s,(s.B('pad')+A*.9)*du+L*1.15+s.B('bass')*.55*(.45+.55*du)+filt(s.B('drum'),40,15000,1)*.68+s.B('snr')*.85+wet*.34,name,out)
def ambient(name,out,key,scale,ch,seed,kind):
    s=Track(60,40,seed,10);r=s.r;pv=None;n=len(ch)
    for i in range(160//10):
        root,q=ch[i%n];pv=voice(root,q,50,pv);t0=i*10
        for j,m in enumerate(pv):s.add('pad',t0+j*.4,pad(hz(m),10.5,.5,520+260*np.sin(i*.7)+120*j,r,3.6,2.6),.15,(j-1.5)*.5)
        s.add('bass',t0+.2,pad(hz(root%12+36),9.5,.6,190,r,2.5,2),.2)
        sc=[m for m in range(66,92) if (m-key)%12 in scale];t=t0+r.uniform(1,2.4)
        while t<t0+9.5:
            m=int(r.choice([z for z in sc if (z-root)%12 in Q[q] or r.random()<.25]));
            if kind==0:s.add('bell',t,bell(hz(m),r.uniform(.3,.8)),.12,r.uniform(-.7,.7))
            elif kind==1:s.add('bell',t,ep(hz(m-12),2.5,r.uniform(.3,.6),r),.17,r.uniform(-.5,.5))
            else:s.add('bell',t,bell(hz(m-12),r.uniform(.3,.6)),.12,r.uniform(-.6,.6))
            t+=r.choice([1.25,1.25,2.5,2.5,3.75,.625])
    w=filt(noise(r,s.n/SR+1)[:s.n],220,800,1)*(.5+.5*np.sin(TAU*np.arange(s.n)/SR/17))*.02;D=s.B('bell');D=D+.6*delay(D,.937,.5,6);wet=reverb(s.B('pad')*.6+D,5.5,r,4200,.03);master(s,s.B('pad')*.8+s.B('bass')+D*.7+wet*.75+np.array([w,np.roll(w,9000)]),name,out,2.5,9)
S={ # chords are (root pitch class, kind)
'lofi1':lambda o:lofi('lofi1',o,76,2,PMAJ,[(7,'maj7'),(6,'min7'),(11,'min7'),(9,'sus')],11,1),
'lofi2':lambda o:lofi('lofi2',o,82,9,PMIN,[(5,'maj7'),(4,'min7'),(2,'min9'),(9,'min7'),(5,'maj7'),(7,'7'),(0,'maj7'),(4,'min7')],23,0),
'lofi3':lambda o:lofi('lofi3',o,70,0,PMIN,[(8,'maj7'),(7,'min7'),(0,'min9'),(10,'sus')],37,1),
'synth1':lambda o:synth('synth1',o,96,9,PMIN,[(9,'min'),(5,'maj'),(0,'maj'),(7,'maj')],41,0),
'synth2':lambda o:synth('synth2',o,104,4,PMIN,[(0,'maj7'),(2,'add9'),(4,'min'),(11,'min7')],53,1),
'synth3':lambda o:synth('synth3',o,88,6,PMIN,[(2,'maj7'),(9,'add9'),(6,'min7'),(4,'add9')],67,2),
'calm1':lambda o:ambient('calm1',o,2,PMAJ,[(2,'maj7'),(7,'maj7'),(11,'min7'),(9,'sus')],71,0),
'calm2':lambda o:ambient('calm2',o,9,PMIN,[(5,'maj7'),(0,'add9'),(9,'min9'),(4,'min7')],83,1),
'calm3':lambda o:ambient('calm3',o,7,PMAJ,[(0,'maj7'),(7,'add9'),(4,'min7'),(2,'sus')],97,2)}
if __name__=='__main__':
    for n in sys.argv[2:]:S[n](sys.argv[1])
