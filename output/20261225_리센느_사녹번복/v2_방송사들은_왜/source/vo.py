from supertonic import TTS
import soundfile as sf, numpy as np
from faster_whisper import WhisperModel
t=TTS(); V=t.get_voice_style('F1'); m=WhisperModel('small',compute_type='int8',cpu_threads=2)
L=["방송사들은 왜, 리센느를 이용하지?",
"연말에만 네 번, 지상파 삼사가 다 불렀습니다.",
"이유는 화제성. 원이 유튜브에서 거제야호가 터졌고, 음원도 역주행했죠.",
"그런데 가요대제전 사녹은, 방송국 사정으로 팬 오백 명이 이백 명으로 줄었습니다.",
"삼백 명은 하루아침에 취소 통보. 숙소 환불도 안 된다는 팬도 있었습니다.",
"소속사가 다시 의논해서, 하루 만에 오백 명은 복구됐습니다.",
"화제성은 필요하고, 팬은 뒷전이었을까요?",
"여러분 생각은 어떠세요?"]
for i,x in enumerate(L):
    w,_=t.synthesize(x,voice_style=V,lang='ko',speed=1.2,total_steps=16);w=w.squeeze();k=np.where(abs(w)>.01)[0];w=w[max(0,k[0]-800):k[-1]+2500]
    sf.write(f'vo{i}.wav',w,t.sample_rate)
    a=np.interp(np.arange(int(len(w)*16000/t.sample_rate))/16000,np.arange(len(w))/t.sample_rate,w).astype('float32')
    print('>>',i,round(len(w)/t.sample_rate,2),' '.join(f'{q.word.strip()}@{q.start:.1f}' for s in m.transcribe(a,language='ko',word_timestamps=True,initial_prompt='리센느 원이 가요대제전 사녹 거제야호 이야기.')[0] for q in s.words))
