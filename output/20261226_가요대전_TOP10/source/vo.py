from supertonic import TTS
import soundfile as sf, numpy as np, json,sys
t=TTS();V=t.get_voice_style('F1')
L=["가요대전 조회수 이위가, 중소돌이라고?","십위는, 베이비몬스터입니다.","구위는, 리센느의 러브 어택.","팔위는, 에이투오 라이트입니다.","칠위는, 보아의 무대입니다.","육위는, 엔믹스의 무대입니다.","오위는 아이브, 팔십이만 회.","사위는 엔하이픈, 팔십사만 회.","삼위는 하츠투하츠의 루드, 백십만 회.","그리고 이위, 리센느. 신화의 퍼펙트 맨으로 백칠십일만 회.","일위는 하츠투하츠의 으르렁, 이백이십구만 회.","여러분의 일위는 어떤 무대였나요?"]
d=[]
for i,x in enumerate(L):
    for sp in (1.15,1.05,1.0):
        w,du=t.synthesize(x,voice_style=V,lang='ko',speed=sp,total_steps=12);w=w.squeeze();raw=len(w)/t.sample_rate
        k=np.where(abs(w)>.01)[0];w2=w[max(0,k[0]-800):k[-1]+2500];n=len(w2)/t.sample_rate
        if n>len(x.replace(' ',''))*.095: break
    sf.write(f'vo{i}.wav',w2,t.sample_rate);d.append(round(n,2));print(i,sp,round(raw,2),round(n,2))
json.dump(d,open('d.json','w'));print(sum(d))
