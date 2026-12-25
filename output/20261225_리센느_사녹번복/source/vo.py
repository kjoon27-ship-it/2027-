from supertonic import TTS
import soundfile as sf, numpy as np, sys
t=TTS(); V=t.get_voice_style(sys.argv[1]); sp=float(sys.argv[2])
L=["팬 삼백 명 취소했다가, 하루 만에 원상 복구?",
"리센느의 가요대제전 사전녹화.",
"이십삼일, 방송국 사정으로 단독이 합동으로 바뀌면서, 당첨자 오백 명이 이백 명으로 줄었습니다.",
"그런데 이십사일, 다시 오백 명 전원 복구.",
"소속사가 방송국과 다시 의논해, 단독 녹화를 확정한 겁니다.",
"체크 시간도 처음대로 돌아갔고, 교통편이나 숙박 때문에 못 와도, 불이익은 없습니다.",
"결국 십이월 이십구일 사녹은, 단독으로 갑니다.",
"이번 대응, 여러분은 어떻게 보세요?"]
for i,x in enumerate(L):
    w,d=t.synthesize(x,voice_style=V,lang='ko',speed=sp,total_steps=16)
    w=w.squeeze(); k=np.where(abs(w)>.01)[0]; w=w[max(0,k[0]-800):k[-1]+3000]
    sf.write(f'vo{i}.wav',w,t.sample_rate); print(i,round(len(w)/t.sample_rate,2))
