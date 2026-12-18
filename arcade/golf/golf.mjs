import {courses,newBall,hit,step,classify,clamp,limit} from './motor.mjs'
import {players} from './jugadores.mjs'
const $=id=>document.getElementById(id), canvas=$('field'),g=canvas.getContext('2d'),q=new URLSearchParams(location.hash.slice(1))
const tiers={consuelo:['Consuelo',5000],cobre:['Cobre',25000],plata:['Plata',100000],oro:['Oro',250000],perfecto:['Perfecto',500000]}
let selected=null, index=0, ball, rows=[], drag=null, mode='select', particles=[], sound=false, audio, musicTimer, time=0,acc=0,last=0,noticeTimer,emotionTimer
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function safePhoto(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['tmpfiles.org','tmp0.cc'].includes(u.hostname)?u.href:null}catch{return null}}
const dynamic=Boolean(q.get('wafle'))
const remote=safePhoto(q.get('retrato'))
const demo=players[0]||{name:'Wafle',photo:null}
selected=dynamic?{name:q.get('wafle').slice(0,64),photo:remote,slot:0,count:3,happy:q.get('happy')==='1',sad:q.get('sad')==='1'}:{...demo,count:players.length}
const player=(q.get('jugador')||'Jugador de prueba').slice(0,64)
if(remote){const pre=new Image();pre.referrerPolicy='no-referrer';pre.src=remote;pre.onerror=()=>{selected.photo=null;portrait($('startPic'),selected);portrait($('playerPic'),selected)}}
function portrait(node,p,emotion='base'){
 node.replaceChildren();node.style.backgroundImage=''
 if(p?.photo){const slot=dynamic?(emotion==='happy'&&p.happy?1:emotion==='sad'&&p.sad?2:0):(p.slot||0);const count=p.count||1;node.style.backgroundImage='url('+JSON.stringify(p.photo)+')';node.style.backgroundSize=count*100+'% 100%';node.style.backgroundPosition=(count===1?0:slot/(count-1)*100)+'% 0';node.setAttribute('aria-label',p.name)}
 else{node.textContent=emotion==='happy'?'✦':emotion==='sad'?'☂':'⛳'}
}
portrait($('startPic'),selected);$('startName').textContent=selected.name;$('startPlayer').textContent=player
function emotion(kind,txt,ms=1600){clearTimeout(emotionTimer);const e=$('emotion');e.hidden=true;e.className=kind;portrait($('emotionPic'),selected,kind);$('emotionText').textContent=txt;void e.offsetWidth;e.hidden=false;emotionTimer=setTimeout(()=>{e.hidden=true},ms)}
function tone(f,d=.13,vol=.045,type='triangle'){if(!sound||!audio)return;const t=audio.currentTime,o=audio.createOscillator(),a=audio.createGain();o.type=type;o.frequency.value=f;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(audio.destination);o.start(t);o.stop(t+d)}
let tune=0;const melody=[523,659,784,659,587,698,880,698,523,659,784,1047,880,784,659,587]
$('sound').onclick=async()=>{sound=!sound;$('sound').textContent=sound?'♫ ON':'♫ OFF';$('sound').setAttribute('aria-pressed',String(sound));if(sound){try{audio??=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();tone(melody[tune++%melody.length],.35,.027);musicTimer=setInterval(()=>{if(!document.hidden)tone(melody[tune++%melody.length],.37,.025)},420)}catch{sound=false;$('sound').textContent='♫ OFF'}}else clearInterval(musicTimer)}
function showNotice(s){clearTimeout(noticeTimer);$('notice').hidden=false;$('notice').firstElementChild.textContent=s;noticeTimer=setTimeout(()=>{$('notice').hidden=true},2000)}
function hud(){const c=courses[index];$('hole').textContent=(index+1)+'/9';$('strokes').textContent=ball.strokes+' / '+c.par+' / '+limit(c);$('points').textContent=classify(rows).points;$('courseName').textContent=c.name}
function enter(){const c=courses[index];ball=newBall(c);drag=null;particles=[];clearTimeout(emotionTimer);$('emotion').hidden=true;$('next').hidden=true;$('notice').hidden=true;hud();mode='play';$('help').textContent='Desliza hacia atrás desde cualquier punto y suelta.'}
$('start').onclick=()=>{if(!selected)return;index=0;rows=[];portrait($('playerPic'),selected);$('playerName').textContent=selected.name;$('select').hidden=true;$('finish').hidden=true;$('game').hidden=false;enter();tone(659)}
function complete(done){const c=courses[index];rows.push({par:c.par,strokes:ball.strokes,done});mode='hole';drag=null;hud();$('next').hidden=false;$('next').textContent=index===8?'Ver resultados':'Siguiente hoyo';$('help').textContent=done?'¡Hoyo completado!':'Límite de '+limit(c)+' golpes. Continúa al siguiente hoyo.';showNotice(done?(ball.strokes===1?'¡Hoyo en uno!':ball.strokes<c.par?'¡Birdie!':ball.strokes===c.par?'¡Par!':'¡Dentro!'):'Sin completar');emotion(done?'happy':'sad',done?'¡Bien hecho!':'¡Ánimo!',2200);if(done){for(let i=0;i<42;i++)particles.push({x:ball.x,y:ball.y,vx:(Math.random()-.5)*4,vy:-Math.random()*4,life:55+Math.random()*20});tone(784,.2);setTimeout(()=>tone(1047,.24),130)}}
$('next').onclick=()=>{if(mode!=='hole')return;if(index<8){index++;enter()}else end()}
function end(){mode='end';$('game').hidden=true;$('finish').hidden=false;const r=classify(rows),[label,reward]=tiers[r.tier];$('rank').textContent='Clasificación '+label;$('summary').textContent=player+' · '+selected.name+' · Par del recorrido '+courses.reduce((s,c)=>s+c.par,0);$('endPoints').textContent=r.points;$('endStroke').textContent=r.strokes;$('endHoles').textContent=r.holes+'/9';const tbody=$('results').tBodies[0];tbody.replaceChildren();rows.forEach((row,i)=>{const tr=tbody.insertRow();for(const text of [i+1,row.par,row.strokes,row.done?'✓':'—'])tr.insertCell().textContent=text});$('reward').textContent='Premio simulado: '+reward.toLocaleString('es-PE')+' AlexaCoins · Sin saldo real';const valid=/^TEST-[A-HJ-NP-Z2-9]{5}(?:-[A-HJ-NP-Z2-9]{5}){2}$/;const candidate=q.get('codigo_'+r.tier)||'';const expires=Number(q.get('vence'));const code=valid.test(candidate)&&expires>Date.now()?candidate:'DEMO-'+r.tier.toUpperCase()+'-'+r.points;$('code').textContent=code;$('copy').textContent='Copiar código de prueba';$('copy').onclick=async()=>{const command=valid.test(code)?(q.get('prefijo')||'#')+'prueba golf canjear '+code:code;try{await navigator.clipboard.writeText(command);$('copy').textContent='¡Copiado!'}catch{const el=document.createElement('textarea');el.value=command;el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();const ok=document.execCommand('copy');el.remove();$('copy').textContent=ok?'¡Copiado!':'Selecciona el código manualmente'}}}
$('again').onclick=()=>{$('finish').hidden=true;$('select').hidden=false;mode='select'}
function pos(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*520/r.height]}
canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||ball.moving||drag)return;const [x,y]=pos(e);canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x,y,sx:x,sy:y};e.preventDefault()})
canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;[drag.x,drag.y]=pos(e);e.preventDefault()})
function clearDrag(e,fire){if(drag?.id!==e.pointerId)return;const p=pos(e),dx=drag.sx-p[0],dy=drag.sy-p[1];drag=null;$('meter').firstElementChild.style.width='0%';if(fire&&hit(ball,dx,dy)){tone(196,.12,.065,'square');hud();$('help').textContent='La pelota está en movimiento…'}}
canvas.addEventListener('pointerup',e=>clearDrag(e,true));canvas.addEventListener('pointercancel',e=>clearDrag(e,false));canvas.addEventListener('lostpointercapture',()=>{drag=null;$('meter').firstElementChild.style.width='0%'})
function oval(x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
function round(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function tree(x,y){oval(x+7,y+10,23,13,'#315d4590');rect(x-4,y-3,8,23,'#76533d');rect(x-3,y+2,2,16,'#b58455');circle(x,y-4,19,'#204d3c');circle(x-8,y-7,14,'#286747');circle(x+8,y-9,13,'#397c4f');circle(x-3,y-15,13,'#4e9458');circle(x-7,y-18,6,'#75b96c');circle(x+10,y-15,4,'#86c477');for(let i=0;i<6;i++)rect(x-10+(i*7)%19,y-12+(i*9)%16,2,2,'#a0cd78')}
function flower(x,y,i){rect(x,y,1,4,'#366e47');const c=['#fff2c2','#f2a0b0','#c5a9ea'][i%3];rect(x-2,y-2,5,3,c);rect(x-1,y-3,3,5,c);rect(x,y-1,1,1,'#e4b555')}
function render(){const c=courses[index];rect(0,0,360,520,'#1f413b');round(5,5,350,510,9,'#514e3c');round(9,9,342,502,7,'#d4b07b');round(13,13,334,494,5,'#355f43');rect(15,15,330,490,'#73a86a');
 for(let y=15;y<505;y+=28)rect(15,y,330,14,'#7fba77')
 // Small, deterministic flower and grass details. Decorations do not alter physics.
 for(let i=0;i<225;i++){const x=20+(i*71+index*39)%320,y=20+(i*113+index*17)%480;if(i%11===0)flower(x,y,i);else{rect(x,y,1,3,'#559358');if(i%3===0)rect(x+2,y-1,2,2,'#9ac77a')}}
 for(let i=0;i<20;i++){const y=22+i*25;round(7,y,5,18,2,'#b69462');round(348,y,5,18,2,'#b69462')}
 for(const [x,y,w,h] of c.sand){round(x-3,y-3,w+6,h+6,4,'#a69663');rect(x,y,w,h,'#e1c184');rect(x,y,w,3,'#f1d7a1');rect(x,y+h-3,w,3,'#c59d61');for(let i=0;i<32;i++){const xx=x+3+(i*37)%Math.max(1,w-6),yy=y+3+(i*19)%Math.max(1,h-6);rect(xx,yy,2,1,i%2?'#c4a268':'#f5dfa8')}}
 for(const [x,y,w,h] of c.water){rect(x-2,y-2,w+4,h+4,'#446a55');rect(x,y,w,h,'#31748c');rect(x+2,y+2,w-4,h-4,'#4d9eb2');rect(x+4,y+4,w-8,3,'#a2dcd3');rect(x+3,y+h-7,w-6,4,'#285d7e');for(let i=0;i<12;i++){let xx=x+5+(i*37+Math.floor(time/150))%Math.max(1,w-18),yy=y+6+i*(h-12)/12;rect(xx,yy,9+(i%4),1,'#9bddd6');rect(xx+2,yy+2,3,1,'#71bdc2')}}
 if(index===5){for(let y=230;y<308;y+=12){rect(146,y,68,11,'#bd9466');rect(146,y,68,2,'#e6c48c');rect(146,y+10,68,1,'#7e573d')}for(let y=230;y<306;y+=22){rect(146,y,2,4,'#714c36');rect(212,y,2,4,'#714c36')}}
 for(const [x,y,w,h] of c.walls){round(x+2,y+4,w,h,3,'#3e584c');rect(x,y,w,h,'#8b847b');rect(x,y,w,3,'#d7c9a9');rect(x,y+h-3,w,3,'#565d57');for(let i=0;i<w;i+=20){rect(x+i,y+3,2,h-5,'#6c665e');rect(x+i+4,y+5,Math.min(12,w-i-4),2,'#aaa394')}}
 for(const t of c.trees)tree(...t)
 const [cx,cy]=c.cup;oval(cx,cy,32,28,'#5e985e');oval(cx,cy,29,25,'#97c980');oval(cx,cy,22,19,'#a9d593');circle(cx,cy,9,'#263f37');circle(cx+1,cy+1,6,'#102a29');rect(cx-1,cy-29,3,29,'#e8e2b6');g.fillStyle='#f5a77c';g.beginPath();g.moveTo(cx+2,cy-29);g.lineTo(cx+24,cy-21+Math.sin(time/170)*3);g.lineTo(cx+2,cy-14);g.fill()
 const [tx,ty]=c.tee;rect(tx-16,ty+9,32,3,'#b8d68b');rect(tx-21,ty+7,4,8,'#fff0d0');rect(tx+17,ty+7,4,8,'#fff0d0')
 if(drag&&mode==='play'){let dx=drag.sx-drag.x,dy=drag.sy-drag.y,d=Math.hypot(dx,dy),power=clamp(d/100,0,1);$('meter').firstElementChild.style.width=power*100+'%';if(d>1){dx/=d;dy/=d;const preview={...ball,origin:[...ball.origin]};if(hit(preview,dx*power*100,dy*power*100))for(let k=0;k<80&&preview.moving;k++){step(preview,c);if(k%7===0)circle(preview.x,preview.y,2,'#fff3b3')};g.strokeStyle='#fce3aa';g.lineWidth=2;g.beginPath();g.moveTo(ball.x,ball.y);g.lineTo(ball.x-dx*power*70,ball.y-dy*power*70);g.stroke()}}
 if(ball.result!=='hole'){circle(ball.x+2,ball.y+3,6,'#3b7151');circle(ball.x,ball.y,5,'#fff7df');rect(Math.floor(ball.x)-2,Math.floor(ball.y)-3,2,2,'#fff');rect(Math.floor(ball.x)+1,Math.floor(ball.y)+1,2,2,'#bab9a3')}
 // Original tiny golfer marker follows the chosen player's ball; portrait is in HUD.
 if(!ball.moving&&mode==='play'){const x=clamp(ball.x-15,25,335),y=clamp(ball.y+13,30,492);rect(x-5,y+5,11,3,'#3d8053');rect(x-4,y-7,9,7,'#ebc3a2');rect(x-5,y-11,11,5,'#4e719e');rect(x-4,y,9,7,'#f5c985');rect(x-4,y+7,3,4,'#283f59');rect(x+2,y+7,3,4,'#283f59');rect(x+6,y-1,2,12,'#d9b67f')}
 for(const p of particles){rect(p.x,p.y,3,3,p.life%2>1?'#ffeaa2':'#f9a6b9')}
}
function frame(t){time=t;const delta=Math.min(80,t-last||0);last=t;if(mode==='play'||mode==='hole'){acc+=delta;while(acc>=1000/120){acc-=1000/120;if(mode==='play'&&ball.moving){const ev=step(ball,courses[index]);if(ev==='hole'||ev==='limit')complete(ev==='hole');else if(ev==='water'){hud();tone(140,.25);showNotice('Agua · +1 golpe');emotion('sad','¡Cuidado con el agua!');$('help').textContent='Apunta de nuevo.'}else if(ev==='stop')$('help').textContent='Arrastra y suelta para el siguiente golpe.'}for(const p of particles){p.x+=p.vx*.5;p.y+=p.vy*.5;p.vy+=.045;p.life-=.5}particles=particles.filter(p=>p.life>0)}render()}else acc=0;requestAnimationFrame(frame)}
requestAnimationFrame(frame)
