"""Looks for clicks, silence gaps and clipping in finished tracks, since nobody can listen here."""
import sys,subprocess,numpy as np
for f in sys.argv[1:]:
    a=np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',f,'-f','s16le','-ac','1','-ar','44100','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
    d=np.abs(np.diff(a,2));n=len(d)//2205*2205;w=d[:n].reshape(-1,2205);pk=w.max(1);med=np.median(w,1)+2e-4;k=(pk/med>60)&(pk>.12);R=np.sqrt((a[:len(a)//22050*22050].reshape(-1,22050)**2).mean(1));q=R[4:-14]
    F=np.abs(np.fft.rfft(a[len(a)//3:len(a)//3+2**20]))**2;fr=np.fft.rfftfreq(2**20,1/44100);b=[F[(fr>=l)&(fr<h)].sum() for l,h in((20,120),(120,500),(500,2000),(2000,6000),(6000,16000))];b=np.array(b)/sum(b)*100
    print(f.split('/')[-1],'clicks',int(k.sum()),'clipped',int((np.abs(a)>.99).sum()),'gaps',int((q<.0015).sum()),'start/end %.4f %.4f'%(abs(a[:20]).max(),abs(a[-200:]).max()),'bands',b.round(1).tolist())
