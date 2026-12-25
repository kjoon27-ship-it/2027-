const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const [mode,a,b]=process.argv.slice(2);
const caps=[[0,2.4,'방송사들은 왜 리센느를 이용하지?'],[2.6,5.8,'연말에만 네 번, 지상파 3사가 다 불렀습니다'],[5.9,7.1,'이유는 화제성'],[7.1,9.2,"원이 유튜브에서 '거제야호'가 터졌고"],[9.2,10.8,'음원도 역주행했죠'],[10.9,13.4,'그런데 가요대제전 사녹은 방송국 사정으로'],[13.4,16.3,'팬 500명이 200명으로 줄었습니다'],[16.4,18.6,'300명은 하루아침에 취소 통보'],[18.6,21.2,'숙소 환불도 안 된다는 팬도 있었습니다'],[21.3,22.6,'소속사가 다시 의논해서'],[22.6,25.1,'하루 만에 500명은 복구됐습니다'],[25.2,26.1,'화제성은 필요하고'],[26.1,27.8,'팬은 뒷전이었을까요?'],[27.9,29.3,'여러분 생각은 어떠세요?']];
const fn=`s_${a.slice(0,3)}.html`;fs.writeFileSync(fn,fs.readFileSync('s.html','utf8').replace('CAPS',JSON.stringify(caps)));
const br=await chromium.launch({args:['--allow-file-access-from-files']}),p=await br.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/'+fn);await p.evaluate(()=>init());fs.mkdirSync('fr',{recursive:true});
const ts=mode=='still'?a.split(',').map(Number):Array.from({length:b-a},(_,i)=>(+a+i)/30);
for(const [i,t] of ts.entries()){await p.evaluate(t=>draw(t),t);await p.screenshot({path:mode=='still'?`st_${String(i).padStart(2,'0')}.jpg`:`fr/${String(+a+i).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}
await br.close()})()
