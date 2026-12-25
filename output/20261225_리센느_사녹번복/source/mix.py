import numpy as np, soundfile as sf
from faster_whisper import WhisperModel
S=[.1,3.1,4.5,11.1,14.1,18.3,24.1,27.5]; sr=44100;T=31;n=sr*T
vo=np.zeros(n)
for i,s in enumerate(S):
    w,r=sf.read(f'vo{i}.wav'); w=np.interp(np.arange(int(len(w)*sr/r))/sr,np.arange(len(w))/r,w)
    k=int(s*sr); vo[k:k+len(w)]+=w*.75/abs(w).max()
sf.write('vo.wav',vo,sr)
t=np.arange(n)/sr; rng=np.random.default_rng(3); m=np.zeros(n)
def add(x,at,g=1):
    k=int(at*sr); e=min(n,k+len(x)); m[k:e]+=x[:e-k]*g
def tt(d):return np.arange(int(d*sr))/sr
b=60/112
u=tt(.28);kick=np.sin(2*np.pi*(48*u+70*(1-np.exp(-u*28))/28))*np.exp(-u*13)
u2=tt(.05);hat=np.diff(rng.standard_normal(len(u2)+1))*np.exp(-u2*90)
u3=tt(.18);clap=rng.standard_normal(len(u3))*np.exp(-u3*24)
ch=[[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,67]]
f=lambda p:440*2**((p-69)/12)
for q in range(int(T/b)+1):
    at=q*b; dr=not(9.0<at<11.0)
    if at>29.9: break
    c=ch[(q//4)%4]
    if dr:
        add(kick,at,.8)
        if q%2: add(clap,at,.12)
        add(hat,at+b/2,.12)
    u=tt(b*.9); add(np.sin(2*np.pi*f(c[0]-24)*u)*np.exp(-u*3),at,.35)
    for j in range(2):
        u=tt(.4); p=c[(q*2+j)%4]+12; add((np.sin(2*np.pi*f(p)*u)+.3*np.sin(4*np.pi*f(p)*u))*np.exp(-u*9),at+j*b/2,.16)
bed=m.copy(); m=np.zeros(n)
def down(at):
    u=tt(.9); add(np.sin(2*np.pi*(500*u-230*u*u))*np.exp(-u*2.5),at,.22)
def up(at):
    u=tt(.7); add(np.sin(2*np.pi*(320*u+420*u*u))*np.sin(np.pi*u/.7),at,.2); 
    for k,p in enumerate([72,76,79,84]): u=tt(.6); add(np.sin(2*np.pi*f(p)*u)*np.exp(-u*6),at+.45+k*.05,.12)
wm=WhisperModel('small',compute_type='int8')
W=[w for s in wm.transcribe(np.interp(np.arange(16000*T)/16000,t,vo).astype('float32'),language='ko',word_timestamps=True)[0] for w in s.words]
print(' '.join(f'{w.word.strip()}@{w.start:.1f}' for w in W))
import sys; CUT,UP=map(float,sys.argv[1:3])
down(.45);up(1.75);down(CUT);up(UP);up(16.2);add(kick,20.0,.5);add(kick,24,.6)
env=np.convolve(abs(vo),np.ones(4410)/4410,'same'); duck=1-.6*np.clip(env/.06,0,1)
o=vo+bed*.3*duck+m*.8; o[-int(.5*sr):]*=np.linspace(1,0,int(.5*sr)); o/=max(1,abs(o).max()/.95)
sf.write('mix.wav',o,sr)
