const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const [mode,a,b,CUT,UP]=process.argv.slice(2);
const caps=[[0,2.95,'팬 300명 취소했다가, 하루 만에 원상 복구?'],[3.1,4.5,'리센느의 가요대제전 사전녹화'],[4.5,7.9,'23일, 방송국 사정으로 단독이 합동으로 바뀌면서'],[7.9,11,'당첨자 500명이 200명으로 줄었습니다'],[11.1,14,'그런데 24일, 다시 500명 전원 복구'],[14.1,16.1,'소속사가 방송국과 다시 의논해'],[16.1,18.1,'단독 녹화를 확정한 겁니다'],[18.3,20.2,'체크 시간도 처음대로 돌아갔고'],[20.2,22.5,'교통편이나 숙박 때문에 못 와도'],[22.5,24,'불이익은 없습니다'],[24.1,27.2,'결국 12월 29일 사녹은 단독으로 갑니다'],[27.5,28.9,'이번 대응, 여러분은 어떻게 보세요?']];
fs.writeFileSync(`s_${a}.html`,fs.readFileSync('s.html','utf8').replace('CAPS',JSON.stringify(caps)).replace(/\bCUT\b/g,CUT).replace(/\bUP\b/g,UP));
const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+`/s_${a}.html`);const L=await p.evaluate(()=>init());if(a==0||mode=='still')console.log(L);
fs.mkdirSync('fr',{recursive:true});
const ts=mode=='still'?a.split(',').map(Number):Array.from({length:b-a},(_,i)=>(+a+i)/30);
for(const [i,t] of ts.entries()){await p.evaluate(t=>draw(t),t);await p.screenshot({path:mode=='still'?`st_${String(i).padStart(2,'0')}.jpg`:`fr/${String(+a+i).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}
await br.close()})()
