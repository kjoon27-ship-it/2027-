import json,os,subprocess,sys,math
import numpy as np, soundfile as sf
from PIL import Image,ImageDraw,ImageFont,ImageFilter
FPS=30;W,H=1080,1920
INK=(17,19,28);Y=(255,225,77);R=(255,90,75);WH=(255,255,255);G=(150,154,168)
F=lambda s:ImageFont.truetype('NotoSansKR-ExtraBold.ttf',s)
T=[(10,'베이비몬스터','춤 + SUGAR HONEY ICE TEA',449866,'EfV8FMt0-nw',2),(9,'리센느','LOVE ATTACK + With',476655,'Y_QL6dGJqK8',1),(8,'A2O LITE','NEON',542134,'SBKhom6RAUo',2),(7,'보아','Better + Crazier',556784,'AxO1lQKAT0o',1),(6,'엔믹스','긴 소원 + Heavy Serenade',575351,'R3PKAgGlPKE',1),(5,'아이브','Girls Girls Girls + Looks Can Kill',821717,'jdzkWrOFe-E',1),(4,'엔하이픈','I Want You + Bloody Paradise',845181,'hdiLtIiofcY',1),(3,'하츠투하츠','RUDE!',1104288,'7dLswLELF1Q',1),(2,'리센느','Perfect Man · 원곡 신화',1718489,'AC5Rc-SK18g',1),(1,'하츠투하츠','으르렁 · 원곡 EXO',2298732,'4zV5sVNJVfw',1)]
d=json.load(open('d.json'))
seg=[max(2.2,d[0]+.35)]+[max(2.1,x+.4) for x in d[1:6]]+[max(2.6,x+.45) for x in d[6:9]]+[d[9]+.7,d[10]+.4+d[11]+.9]
S=np.concatenate([[0],np.cumsum(seg)]);TT=float(S[-1]);N=int(TT*FPS)
VY,VH=560,608
CLIP=os.environ.get('CLIPS')   # 폴더에 <영상ID>/%04d.jpg 가 있으면 실제 영상 사용
base={x[4]:Image.open(f'{CLIP}/{x[4]}/0030.jpg' if CLIP else f'th/{x[4]}.jpg').convert('RGB') for x in T}
def frame(vid,t):
    if CLIP:   # 원본은 2초(60프레임)만 재생하고, 이후는 마지막 장면을 멈춘 채 천천히 확대
        i=int(t*FPS);im=Image.open(f'{CLIP}/{vid}/{1+min(59,i):04d}.jpg').convert('RGB');z=1+.03*max(0,t-2)
        if t>2: im=Image.blend(im,Image.new('RGB',im.size,INK),min(.35,(t-2)*1.2))
        return im,z
    return base[vid],1+.03*t
def put(im,vid,t):
    s,z=frame(vid,t);w,h=s.width/z,s.height/z;x,y=(s.width-w)/2,(s.height-h)/2
    im.paste(s.resize((W,VH),Image.BILINEAR,box=(x,y,x+w,y+h)),(0,VY))
def txt(D,xy,s,f,c,a='la'): D.text(xy,s,font=F(f),fill=c,anchor=a)
def fit(s,f,m):
    while F(f).getlength(s)>m:f-=2
    return f
ez=lambda x:1-(1-min(1,max(0,x)))**3
def head(D,cur):
    txt(D,(60,200),'케이팝 언더독',34,Y);txt(D,(1020,200),'12.25 23:03 집계',30,G,'ra')
    txt(D,(60,250),'SBS 가요대전 무대',56,WH);txt(D,(60,322),'조회수 TOP 10',96,WH)
    for r in range(1,11):
        x=60+(r-1)*97;on=r==cur;done=r>cur;res=r in(2,9)
        c=(R if res else Y) if on else ((120,50,48) if res and done else (62,66,82) if done else (32,35,47))
        D.rounded_rectangle((x,476,x+87,530),12,fill=c);txt(D,(x+43,503),str(r),30,INK if on else (WH if done else (84,88,104)),'mm')
def foot(D):
    txt(D,(60,1585),'영상: SBS Entertainment 공식 유튜브 (소리 제거, 약 2초)',28,G)
    txt(D,(60,1505),'SBS 공식 유튜브 2개 채널의 같은 무대 영상 합산',28,G);txt(D,(60,1545),'2일차(12/25) 무대는 공개 당일 수치',28,G)
def draw(i):
    t=i/FPS;k=min(len(seg)-1,int(np.searchsorted(S,t,'right')-1));u=t-S[k]
    im=Image.new('RGB',(W,H),INK);D=ImageDraw.Draw(im)
    if k==0:
        for n in range(4):
            v=T[[9,6,5,7][n]][4];s=base[v].resize((540,304)).filter(ImageFilter.GaussianBlur(9));im.paste(Image.blend(s,Image.new('RGB',s.size,INK),.35),((n%2)*540,VY+140+(n//2)*304))
        D=ImageDraw.Draw(im);txt(D,(60,200),'케이팝 언더독',34,Y);txt(D,(1020,200),'12.25 23:03 집계',30,G,'ra')
        txt(D,(60,262),'가요대전 조회수',104,WH);o=int(30*(1-ez(u/.35)))
        txt(D,(60,384+o),'2위가 중소돌?',150,Y);txt(D,(540,VY+140+304),'?',380,WH,'mm')
        txt(D,(60,1365),'SBS 가요대전 무대 TOP 10',60,WH);foot(D);return im
    r,team,song,v,vid,day=T[k-1];put(im,vid,u);D=ImageDraw.Draw(im);head(D,r)
    c=R if r in(2,9) else Y if r==1 else WH
    q=ez(u/.3);txt(D,(60-int(80*(1-q)),1150),f'{r}위',138,c)
    n=int(v*ez(u/.8));txt(D,(1020,1172),f'{n:,}',88,c,'ra');txt(D,(1020,1300),'조회수 합산',28,G,'ra')
    D.rounded_rectangle((60,1366,60+int(960*v/2298732*ez(u/.8)),1380),7,fill=c)
    if day==2:
        D.rounded_rectangle((60,VY+VH-74,322,VY+VH-18),14,fill=INK);txt(D,(191,VY+VH-46),'2일차 무대',36,Y,'mm')
    if r==1 and u>d[10]+.4: 
        txt(D,(60,1392),'여러분의 1위는 어떤 무대?',62,Y)
    else:
        txt(D,(60,1392),team,62,WH);tw=F(62).getlength(team);f=fit(song,38,930-tw);txt(D,(84+tw,1465),song,f,(205,208,220),'ls')
    if not CLIP:
        D.rounded_rectangle((330,VY+18,750,VY+70),12,fill=INK);txt(D,(540,VY+44),'시안 · 실제 영상으로 교체',30,WH,'mm')
    foot(D);return im
def audio(path):
    sr=44100;n=int(TT*sr);vo=np.zeros(n);at=[S[j]+.12 for j in range(11)]+[S[10]+d[10]+.5]
    for j,a in enumerate(at):
        w,r=sf.read(f'vo{j}.wav');w=np.interp(np.arange(int(len(w)*sr/r))/sr,np.arange(len(w))/r,w);b=int(a*sr);e=min(n,b+len(w));vo[b:e]+=w[:e-b]*.8/abs(w).max()
    rng=np.random.default_rng(3);m=np.zeros(n);tt=lambda x:np.arange(int(x*sr))/sr
    def add(x,a,g):
        b=int(a*sr);e=min(n,b+len(x))
        if e>b:m[b:e]+=x[:e-b]*g
    b=60/124;ch=[[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,67]];f=lambda p:440*2**((p-69)/12)
    u=tt(.28);K=np.sin(2*np.pi*(48*u+70*(1-np.exp(-u*28))/28))*np.exp(-u*13);u=tt(.05);hat=rng.standard_normal(len(u))*np.exp(-u*90)
    for q in range(int(TT/b)+1):
        a=q*b;c=ch[(q//4)%4];add(K,a,.8);add(hat,a+b/2,.1);u=tt(b*.9);add(np.sin(2*np.pi*f(c[0]-24)*u)*np.exp(-u*3),a,.35)
        for j in range(2):
            u=tt(.4);p=c[(q*2+j)%4]+12;add(np.sin(2*np.pi*f(p)*u)*np.exp(-u*9),a+j*b/2,.16)
    env=np.convolve(abs(vo),np.ones(4410)/4410,'same');o=vo+m*.3*(1-.6*np.clip(env/.06,0,1))
    for s in S[1:-1]:
        u=tt(.3);z=rng.standard_normal(len(u))*np.sin(np.pi*u/.3)**2;b0=int((s-.1)*sr);o[b0:b0+len(z)]+=z*.05
    o[-sr//2:]*=np.linspace(1,0,sr//2);o/=max(1,abs(o).max()/.95);sf.write(path,o,sr)
if __name__=='__main__':
    m=sys.argv[1]
    if m=='info':print(round(TT,2),N,[round(x,2) for x in S])
    elif m=='still':
        ts=[1.2]+[S[j]+1.5 for j in(1,2,5,8,9,10)]+[TT-.8];o=Image.new('RGB',(4*430,2*764))
        for j,t in enumerate(ts):o.paste(draw(int(t*FPS)).resize((430,764)),(j%4*430,j//4*764))
        o.save('still.jpg',quality=92)
    elif m=='audio':audio(os.path.join(os.environ.get('OUT','.'),'mix.wav'))
    else:
        a,b=int(sys.argv[2]),int(sys.argv[3]);p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',m],stdin=subprocess.PIPE)
        for i in range(a,min(b,N)):p.stdin.write(draw(i).tobytes())
        p.stdin.close();p.wait()
