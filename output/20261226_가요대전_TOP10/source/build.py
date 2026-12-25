"""사용법: python build.py <클립폴더> <출력.mp4>
클립폴더에 <영상ID>.mp4 10개(각 2초 이상)를 둔다. 앞 2초만 쓰고 소리는 버린다. 필요: ffmpeg, pillow, numpy, soundfile"""
import sys,os,subprocess,tempfile
here=os.path.dirname(os.path.abspath(__file__));src,out=map(os.path.abspath,sys.argv[1:3]);os.chdir(here)
IDS='EfV8FMt0-nw Y_QL6dGJqK8 SBKhom6RAUo AxO1lQKAT0o R3PKAgGlPKE jdzkWrOFe-E hdiLtIiofcY 7dLswLELF1Q AC5Rc-SK18g 4zV5sVNJVfw'.split()
miss=[i for i in IDS if not os.path.exists(f'{src}/{i}.mp4')]
if miss: sys.exit('클립 없음: '+', '.join(miss))
tmp=tempfile.mkdtemp();ff=['ffmpeg','-y','-loglevel','error']
for i in IDS:
    os.makedirs(f'{tmp}/{i}');subprocess.run(ff+['-i',f'{src}/{i}.mp4','-an','-vf','fps=30,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720','-frames:v','60','-q:v','2',f'{tmp}/{i}/%04d.jpg'],check=True)
    n=len(os.listdir(f'{tmp}/{i}'))
    if n<60: sys.exit(f'{i}: {n}프레임뿐입니다. 2초 이상 필요합니다.')
env=dict(os.environ,CLIPS=tmp,OUT=tmp);py=sys.executable
N=int(subprocess.run([py,'render.py','info'],env=env,capture_output=True,text=True,check=True).stdout.split()[1]);q=N//3+1
subprocess.run([py,'render.py','audio'],env=env,check=True)
ps=[subprocess.Popen([py,'render.py',f'{tmp}/p{k}.mp4',str(k*q),str((k+1)*q)],env=env) for k in range(3)]
if any(p.wait() for p in ps): sys.exit('렌더 실패')
open(f'{tmp}/l.txt','w').write(''.join(f"file 'p{k}.mp4'\n" for k in range(3)))
subprocess.run(ff+['-f','concat','-safe','0','-i',f'{tmp}/l.txt','-i',f'{tmp}/mix.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],check=True)
subprocess.run(ff+['-ss','1','-i',out,'-frames:v','1','-q:v','2',os.path.splitext(out)[0]+'_cover.jpg'],check=True)
print('완성',out,N,'프레임')
