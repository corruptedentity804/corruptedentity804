// 804 Hotel (Lights Out): the flashlight game on the Game tab. One check-in = one stay of 5 nights, and it ends when 804 gets you.
// The first check-in each day is free, after that it costs points (window.gameIn in index.html asks the private script).
(()=>{
const box=document.getElementById('gbox');if(!box||box.firstChild)return;
const st=document.createElement('style');st.textContent=`
#gstage{position:relative;border:3px solid #1c2f63;border-radius:12px;overflow:hidden;background:#02040c;aspect-ratio:16/9;max-height:74vh;margin:auto;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#gstage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:none;outline-offset:-3px}
#ghud{position:absolute;inset:0 0 auto;display:flex;justify-content:space-between;padding:12px 16px;font:400 22px Anton,Impact,sans-serif;pointer-events:none;text-shadow:0 0 4px #000,0 2px 3px #000}
#gmsg{position:absolute;left:0;right:0;bottom:16px;text-align:center;font-weight:700;pointer-events:none;text-shadow:0 0 4px #000,0 1px 3px #000}
#gover{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;text-align:center;gap:12px;padding:18px;background:#02040cb8}#gover[hidden]{display:none}
#gover h3{font-size:clamp(34px,6vw,68px)}#gover p{max-width:34ch;font-weight:700}#gover .q{color:#5dff9b}#gover .row{justify-content:center}
#gbar{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;justify-content:space-between;margin-top:14px;font-weight:700}#gbar .btn{font-size:18px;padding:8px 18px}
#gbig{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:2147483000;pointer-events:none;background:#010409}#gbig[hidden]{display:none}
@media(max-width:700px){#gstage{aspect-ratio:4/5;max-height:none}#ghud{font-size:19px;padding:10px 12px}}`;
document.head.append(st);
const mk=(t,id,x)=>{const e=document.createElement(t);if(id)e.id=id;if(x)e.textContent=x;return e};
const stage=mk('div','gstage'),cv=mk('canvas'),hud=mk('div','ghud'),hn=mk('span'),hf=mk('span'),ht=mk('span'),msg=mk('div','gmsg'),over=mk('div','gover'),bar=mk('div','gbar'),best=mk('span'),snd=mk('button');
cv.tabIndex=0;cv.setAttribute('aria-label','804 Hotel game. Move the flashlight with your mouse, finger or arrow keys.');over.setAttribute('role','status');
hud.append(hn,ht,hf);stage.append(cv,hud,msg,over);snd.type='button';snd.className='btn alt';bar.append(best,snd);box.append(stage,bar);
const big=mk('canvas','gbig'),bc=big.getContext('2d');big.hidden=true;big.setAttribute('aria-hidden','true');document.body.append(big);
const c=cv.getContext('2d'),dk=mk('canvas'),d=dk.getContext('2d'),room=mk('canvas');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,R=Math.random,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const im=s=>{const i=new Image();i.src=s;return i},who=im('img/804.webp'),yell=im('img/804-out.webp');
let W=0,H=0,q=1,save={best:0,at:1,mute:0};try{Object.assign(save,JSON.parse(localStorage.getItem('ce804-game'))||{})}catch(e){}save.best=Math.min(5,save.best);save.at=Math.min(5,save.at);
// run: seconds played since night 1, or null when this isn't a run for points. due: a finished time that still has to be turned into points
if(typeof save.run!=='number')save.run=null;if(save.stay===undefined)save.stay=save.run!==null&&save.at>1?1:0;const FEE=10;const clock=t=>(t/60|0)+':'+String(t%60|0).padStart(2,'0'),exact=t=>clock(t)+'.'+(t*10%10|0),prize=t=>t<75?50:t<120?25:15;
const keep=()=>{try{localStorage.setItem('ce804-game',JSON.stringify(save))}catch(e){}};
const S={mode:'idle',night:1,t:0,lx:.5,ly:.5,tx:.5,ty:.5,fx:[],g:{on:false,d:0,lane:0,ex:.5,wait:3},dim:1,dimT:9,brk:14,beat:0,lit:false,dt:0,say:0,keys:{}};

// ---------- sound: all made here, nothing to download ----------
let A=null,out,drone,hiss;
function audio(){if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();out=A.createGain();out.gain.value=save.mute?0:.8;const k=A.createDynamicsCompressor();out.connect(k);k.connect(A.destination);
 drone=A.createGain();drone.gain.value=0;const lp=A.createBiquadFilter();lp.type='lowpass';lp.frequency.value=190;lp.connect(drone);drone.connect(out);
 [46,46.7,69.2].forEach((f,i)=>{const o=A.createOscillator();o.type=i===2?'sine':'sawtooth';o.frequency.value=f;const g=A.createGain();g.gain.value=[.3,.3,.22][i];o.connect(g);g.connect(lp);o.start()});
 const n=A.createBufferSource(),b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=R()*2-1;n.buffer=b;n.loop=true;audio.noise=b;const bp=A.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2300;bp.Q.value=.8;hiss=A.createGain();hiss.gain.value=0;n.connect(bp);bp.connect(hiss);hiss.connect(out);n.start()}
function tone(f,f2,len,vol,type='sine',at=0){if(!A)return;const t=A.currentTime+at,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.02)}
function burst(len,vol,f){if(!A)return;const t=A.currentTime,n=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();n.buffer=audio.noise;b.type='lowpass';b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(200,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);n.connect(b);b.connect(g);g.connect(out);n.start(t);n.stop(t+len)}
const level=(g,v,s=.15)=>{if(A&&g)g.gain.setTargetAtTime(v,A.currentTime,s)};
const sfx={fix(){tone(330,660,.16,.2,'triangle');tone(660,662,.5,.13,'sine',.1)},broke(){burst(.3,.3,3000);tone(300,70,.35,.2,'triangle')},beat(v){tone(62,38,.2,v);tone(55,34,.22,v*.7,'sine',.17)},gone(){tone(420,90,.5,.09,'triangle')},
 slam(){burst(.8,.7,2600);[140,185,220].forEach(f=>tone(f*2.4,f*.4,1,.14,'sawtooth'));tone(95,24,1.3,.75)},got(){burst(1,.6,3400);[180,233,277].forEach(f=>tone(f*2.2,f*.5,1.1,.13,'sawtooth'));tone(75,28,1.2,.6)},win(){[220,277,330,440].forEach((f,i)=>tone(f,f,.9,.12,'triangle',i*.13))}};
const quiet=()=>{level(drone,0);level(hiss,0,.05)};
const label=()=>{snd.textContent=save.mute?'Sound is off':'Sound is on';snd.setAttribute('aria-pressed',!save.mute);best.textContent=save.fast?'Your fastest stay: '+exact(save.fast)+(save.out?'. You escaped Room 804!':''):save.best?save.best>4?'You survived all 5 nights':'Your best: night '+save.best+' of 5':'Your best: no nights yet'};
snd.onclick=()=>{save.mute=save.mute?0:1;if(out)out.gain.value=save.mute?0:.8;keep();label()};

// ---------- the hallway (drawn once per size) ----------
const SLOTS=[[.07,.33],[.075,.68],[.265,.36],[.27,.58],[.93,.33],[.925,.68],[.735,.36],[.73,.58],[.42,.34],[.58,.34]];
const LANES=[[.5,.485,.13],[.175,.5,.34],[.825,.5,.34]];
function paint(){room.width=W*q;room.height=H*q;const x=room.getContext('2d');x.setTransform(q,0,0,q,0,0);
 const L=.36*W,Q=.64*W,T=.26*H,B=.6*H,poly=(p,f)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=f;x.fill()};
 const gr=(a,b,e,f,s)=>{const g=x.createLinearGradient(a,b,e,f);s.forEach((v,i)=>g.addColorStop(i/(s.length-1),v));return g};
 poly([[0,0],[W,0],[Q,T],[L,T]],gr(0,0,0,T,['#3b4a74','#1a2546']));poly([[0,H],[W,H],[Q,B],[L,B]],gr(0,H,0,B,['#5a4a55','#231f33']));
 poly([[0,0],[L,T],[L,B],[0,H]],gr(0,0,L,0,['#6078b0','#283763']));poly([[W,0],[Q,T],[Q,B],[W,H]],gr(W,0,Q,0,['#6078b0','#283763']));poly([[L,T],[Q,T],[Q,B],[L,B]],gr(0,T,0,B,['#33457a','#27355f']));
 poly([[W*.24,H],[W*.76,H],[W*.555,B],[W*.445,B]],gr(0,H,0,B,['#8e1530','#3c0d22']));poly([[W*.27,H],[W*.285,H],[W*.454,B],[W*.45,B]],'#c9d6f5aa');poly([[W*.73,H],[W*.715,H],[W*.546,B],[W*.55,B]],'#c9d6f5aa');
 x.lineWidth=1.5;x.strokeStyle='#0b1024aa';const line=(a,b,e,f)=>{x.beginPath();x.moveTo(a,b);x.lineTo(e,f);x.stroke()};
 for(let i=0;i<=12;i++)line(W*(i/12),H,lerp(L,Q,i/12),B);for(let i=0;i<8;i++){const k=Math.pow(i/8,1.9),y=lerp(B,H,k);line(lerp(L,0,k),y,lerp(Q,W,k),y)}
 // wall panels and the dark stripe along both walls
 for(let i=1;i<7;i++){const k=1-Math.pow(1-i/7,1.7),X=lerp(0,L,k),t=lerp(0,T,k),b=lerp(H,B,k);line(X,t,X,b);line(W-X,t,W-X,b)}
 x.globalAlpha=.55;[0,1].forEach(s=>{const f=v=>s?W-v:v;poly([[f(0),H*.86],[f(L),lerp(T,B,.86)],[f(L),B],[f(0),H]],'#141c3a')});x.globalAlpha=1;
 // doors: one at the end, one on each side. 804 comes out of all three
 const dw=.055*W;poly([[W/2-dw-5,B],[W/2-dw-5,T+(B-T)*.2-5],[W/2+dw+5,T+(B-T)*.2-5],[W/2+dw+5,B]],'#5a6fa8');poly([[W/2-dw,B],[W/2-dw,T+(B-T)*.2],[W/2+dw,T+(B-T)*.2],[W/2+dw,B]],'#020308');
 [0,1].forEach(s=>{const f=v=>s?W-v:v,top=v=>lerp(0,T,v/L)+(lerp(H,B,v/L)-lerp(0,T,v/L))*.27,bot=v=>lerp(H,B,v/L),a=.12*W,b=.225*W;poly([[f(a-7),bot(a-7)],[f(a-7),top(a-7)-7],[f(b+5),top(b+5)-5],[f(b+5),bot(b+5)]],'#7288bd');poly([[f(a),bot(a)],[f(a),top(a)],[f(b),top(b)],[f(b),bot(b)]],'#020308')});
 // hotel sign and room numbers
 x.textAlign='center';x.textBaseline='middle';const sw=Math.min(W*.13,H*.2);x.fillStyle='#0a0f22';x.fillRect(W/2-sw/2,H*.268,sw,H*.042);x.fillStyle='#ff4a68';x.font='400 '+Math.min(H*.032,sw*.23)+'px Anton,Impact,sans-serif';x.fillText('804 HOTEL',W/2,H*.29);
 [[.172,'802'],[.828,'803']].forEach(([a,n],i)=>{x.save();x.translate(W*a,H*.3);x.transform(1,i?-.22:.22,0,1,0,0);x.fillStyle='#dbe6ff';x.fillRect(-W*.021,-H*.022,W*.042,H*.044);x.fillStyle='#0a0f22';x.font='400 '+Math.min(H*.034,W*.024)+'px Anton,Impact,sans-serif';x.fillText(n,0,0);x.restore()});x.textBaseline='alphabetic';
 // scratched into the walls
 x.save();x.translate(W*.325,H*.47);x.transform(1,.28,0,1,0,0);x.font='400 '+H*.055+'px Anton,Impact,sans-serif';x.textAlign='center';x.fillStyle='#0d8f49';x.fillText('804',0,0);x.restore();
 x.save();x.translate(W*.677,H*.47);x.transform(1,-.28,0,1,0,0);x.strokeStyle='#0b1024';x.lineWidth=3;x.lineCap='round';for(let i=0;i<4;i++){x.beginPath();x.moveTo(-W*.016+i*W*.009,-H*.05);x.lineTo(-W*.022+i*W*.009,H*.04);x.stroke()}x.restore();
 // hanging lamp, stains and dust
 x.strokeStyle='#0b1024';x.lineWidth=3;line(W/2,H*.1,W/2,H*.18);poly([[W/2-W*.03,H*.21],[W/2-W*.014,H*.18],[W/2+W*.014,H*.18],[W/2+W*.03,H*.21]],'#8fa4d6');
 let s=804;const rnd=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<46;i++){const X=rnd()*W,Y=rnd()*H,r=(.01+rnd()*.05)*W,g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'#04081a55');g.addColorStop(1,'#04081a00');x.fillStyle=g;x.fillRect(X-r,Y-r,r*2,r*2)}
 for(let i=0;i<W*H/160;i++){x.fillStyle=rnd()<.5?'#ffffff0c':'#0000001c';x.fillRect(rnd()*W,rnd()*H,1.6,1.6)}}
function size(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return false;const k=Math.min(devicePixelRatio||1,1.75);if(w===W&&h===H&&k===q)return true;W=w;H=h;q=k;cv.width=dk.width=W*q;cv.height=dk.height=H*q;paint();return true}

// ---------- the game ----------
const phone=()=>W<H,rad=()=>phone()?W*.25:H*.235;
// night 5 is the last one, so it jumps to a much harder level
const hard=n=>n>5?8:n>4?7:n;
const total=n=>Math.min(9,3+n),hold=n=>1.1+n*.08,creep=n=>n>7?1/2.3:1/Math.max(2.6,7.4-n*.75);
function spot(){const g=S.g,L=LANES[g.lane],e=Math.pow(g.d,1.75),h=lerp(L[2],1.35,e)*H,x=lerp(L[0],g.ex,e)*W,y=lerp(L[1],.5,e)*H;return{x,y,h,w:h*.75}}
// Room 804 is night 6: a bonus after a stay under 1:15. No check-in, no time and no points
const roomOpen=()=>(save.fast||1e9)<75||(who804().fast||1e9)<75,roomIn=()=>{if(!busy)begin(6)};
function begin(n,fresh){n=Math.min(6,n);audio();lob=null;S.esc=0;if(n<6){if(fresh||save.run===null)save.run=0;save.at=n;save.stay=1}keep();S.mode='play';S.night=n;S.t=0;S.say=0;S.dim=1;S.dimT=6+R()*5;S.brk=11;S.broke=0;S.lit=false;S.keys={};Object.assign(S.g,{on:false,d:0,wait:1.8});
 const p=SLOTS.map((s,i)=>i).sort(()=>R()-.5).slice(0,n>5?10:total(hard(n)));S.fx=p.map(i=>({x:SLOTS[i][0],y:SLOTS[i][1],v:0,ok:false,ph:R()*6}));over.hidden=true;level(drone,.5,.8);
 note(n===1?'Hold the light on a broken fuse to fix it':n===3?'Your flashlight is getting old':n===4?'Fixed fuses can break again now':n===6?'He hides his eyes in here. Listen.':n===5?'The last night. He is angry.':'Night '+n+'. He is faster.');hudUp();cv.focus({preventScroll:true});const r=stage.getBoundingClientRect();if(r.top<100||r.bottom>innerHeight)scrollBy({top:r.top-Math.max(108,(innerHeight-r.height)/2),behavior:'instant'});go()}
const note=t=>{msg.textContent=t;S.say=4};
const hudUp=()=>{hn.textContent=S.night>5?'Room 804':'Night '+S.night+' / 5';ht.textContent=save.run===null?'':clock(save.run);hf.textContent='Fuses '+S.fx.filter(f=>f.ok).length+' / '+S.fx.length};
function screen(h,lines,btns){over.replaceChildren(mk('h3','',h));lines.forEach(([t,k])=>{const p=mk('p','',t);if(k)p.className=k;over.append(p)});const r=mk('div');r.className='row';btns.forEach(([t,f],i)=>{const b=mk('button','',t);b.type='button';b.className=i?'btn alt':'btn';b.onclick=f;r.append(b)});over.append(r);over.hidden=false;msg.textContent=''}
const HINT=['turn around.','i was behind you.','you looked away.','the light does not help.','i counted your steps.','again.'];
function caught(){S.mode='dead';save.stay=0;save.run=null;save.at=1;keep();msg.textContent='';S.dt=0;sfx.got();quiet()}
function cleared(){S.mode='clear';S.dt=0;S.g.on=false;quiet();sfx.win();save.best=Math.min(5,Math.max(save.best,S.night));save.at=S.night>4?1:S.night+1;S.won=0;if(S.night===5){save.stay=0;if(save.run!==null){S.won=save.run;save.due=Math.min(save.due||1e9,save.run);save.fast=Math.min(save.fast||1e9,save.run)}save.run=null}keep();label()}
// the front desk: every new stay starts here. gameState and gameIn come from index.html
let lob=null;const today=()=>new Date().toDateString(),who804=()=>window.gameState?window.gameState():{};
function desk(h,lines,first,say){lob=s=>desk(h,lines,first,s);const w=who804(),out=!w.in&&save.guest===today(),f=first&&first(w);
 screen(h,[...lines,...(say?[[say]]:[])],[...(f?[f]:[]),[out?'Log in to check in again':w.in&&w.used===undefined?'Check in':w.in&&w.used?'Check in for '+FEE+' points':'Check in for free',e=>checkIn(e.currentTarget)],...(roomOpen()&&!(f&&f[1]===roomIn)?[['Open Room 804',roomIn]]:[])])}
window.gameLobby=()=>{if(lob&&!busy&&!over.hidden)lob()};
async function checkIn(b){if(busy)return;audio();const w=who804();
 if(!w.in){if(save.guest===today()){window.gameIn?.();return}save.guest=today();begin(1,true);return}
 busy=true;b.textContent='Checking in...';if(!save.pend)save.pend=Date.now();keep();let t='';
 try{const v=await window.gameIn(save.pend,w.used===true);if(v&&!v.err)save.pend=0;else t=v&&v.err==='fee'?'You used your free check-in today. Another one costs '+FEE+' points.':v&&v.err==='poor'?'You need '+FEE+' points to check in again today. Your next free check-in is tomorrow.':'That didn\'t work. Try again in a minute.'}catch(e){t='That didn\'t send. Check your internet and try again.'}
 busy=false;keep();if(!t){begin(1,true);if(!cv.offsetParent)pause()}else if(lob)lob(t)}
function won(say){desk('You survived',[[S.won?'All 5 nights in '+exact(S.won):'All 5 nights. The lights are back on.'],[say||(S.won&&S.won<75?'804: you were fast. room 804 is open now.':'804: you fixed the lights. i liked the dark.'),'q']],save.due?w=>[w.in&&w.played?'Save my time':'Get my '+prize(save.due)+' points',claim]:null)}
let busy=false;async function claim(){if(busy||!window.gamePts)return;busy=true;const b=over.querySelector('.btn');b.textContent='Saving...';let t='';try{const v=await window.gamePts(save.due);if(v&&v.got){t='+'+v.got+' points! Spend them in 804\'s shop.';save.due=0}else if(v&&v.err==='played'){t='Your best time is saved! You already got your points today.';save.due=0}else if(v&&v.err==='bad'){t='That run didn\'t count.';save.due=0}else t=v&&v.err==='login'?'Log in, then tap the button again.':'That didn\'t work. Try again in a minute.'}catch(e){t='That didn\'t send. Check your internet and try again.'}busy=false;keep();won(t)}
function home(){S.mode='idle';hn.textContent=hf.textContent=ht.textContent='';if(save.due){S.won=save.due;won('This win isn\'t saved yet.');return}if(save.stay){screen('Welcome back',[['Your room is still yours. 804 kept it warm.']],[['Go to night '+save.at,()=>begin(save.at)]]);return}desk('804 Hotel',[['5 nights. No power. One guest who never checks out.'],['Has creepy sounds and a jump scare.','q']])}
function pause(){if(S.mode!=='play')return;keep();S.mode='pause';quiet();screen('Paused',[['He waits too.','q']],[['Keep playing',()=>{audio();S.mode='play';over.hidden=true;level(drone,.5,.8);cv.focus({preventScroll:true});go()}]])}
function step(dt){S.t+=dt;const n=hard(S.night),g=S.g;
 if(S.mode==='play'){
  if(save.run!==null){const w=save.run|0;save.run+=dt;if((save.run|0)!==w){ht.textContent=clock(save.run);keep()}}
  const K=S.keys,v=.75*dt;S.tx=cl(S.tx+((K.ArrowRight?1:0)-(K.ArrowLeft?1:0))*v*H/W*1.3);S.ty=cl(S.ty+((K.ArrowDown?1:0)-(K.ArrowUp?1:0))*v*1.2);
  const f=1-Math.exp(-dt*16);S.lx+=(S.tx-S.lx)*f;S.ly+=(S.ty-S.ly)*f;const X=S.lx*W,Y=S.ly*H,r=rad();
  S.dimT-=dt;if(n>=3&&S.dimT<0)S.dimT=9+R()*6;const low=n>=3&&S.dimT<1.1;S.dim+=((low?.3:1)-S.dim)*(1-Math.exp(-dt*9));
  // 804
  S.lit=false;if(!g.on){g.wait-=dt;if(g.wait<=0){g.on=true;g.d=.04;let l;do l=R()*3|0;while(l===g.lane&&R()<.8);g.lane=l;g.ex=.5+(R()-.5)*.24}}
  else{const p=spot();if(Math.hypot(X-p.x,Y-(p.y-p.h*.02))<r*.62+p.w*.17&&S.dim>.55){S.lit=true;g.d-=dt*Math.max(.75,1.25-n*.06);if(g.d<=0){g.on=false;g.d=0;g.wait=(1.4+R()*2.4)/(1+n*.13);sfx.gone()}}else g.d+=dt*creep(n);if(g.d>=1){caught();return}}
  level(hiss,S.lit?.075:0,.05);
  S.beat-=dt;if(g.on&&S.beat<=0){S.beat=lerp(1.5,.42,g.d);sfx.beat(.1+g.d*.5)}
  // fuses
  let near=null,nd=r*.6;S.fx.forEach(o=>{if(!o.ok){const e=Math.hypot(X-o.x*W,Y-o.y*H);if(e<nd){nd=e;near=o}}});
  S.fx.forEach(o=>{if(o.ok)return;if(o===near&&S.dim>.55){o.v+=dt/hold(n);if(o.v>=1){o.ok=true;o.v=1;sfx.fix();hudUp()}}else o.v=Math.max(0,o.v-dt*.12)});
  if(S.fx.every(o=>o.ok)){cleared();return}
  if(n>=4&&S.broke<(n>7?5:Math.min(3,n-3))){S.brk-=dt;if(S.brk<0){S.brk=n>7?7+R()*4:10+R()*5;const k=S.fx.filter(o=>o.ok);if(k.length){const o=k[R()*k.length|0];o.ok=false;o.v=0;S.broke++;sfx.broke();note('He broke a fuse!');hudUp()}}}
  if(S.say>0&&(S.say-=dt)<=0)msg.textContent='';
 }else if(S.mode==='dead'){const was=S.dt;S.dt+=dt;if(!calm&&was<.5&&S.dt>=.5)sfx.slam();if(was<1.7&&S.dt>=1.7&&S.night>5)desk(S.esc?'You escaped Room 804':'Room 804 got you',S.esc?[['Every fuse is fixed, and you got out.'],['804: you were supposed to stay.','q']]:[[S.fx.filter(f=>f.ok).length+' of '+S.fx.length+' fuses fixed'],['804: '+HINT[R()*HINT.length|0],'q']],()=>['Try Room 804 again',roomIn]);else if(was<1.7&&S.dt>=1.7)desk('804 got you',[['Your stay is over. Night '+S.night+', '+S.fx.filter(f=>f.ok).length+' of '+S.fx.length+' fuses fixed'],['804: '+HINT[R()*HINT.length|0],'q']])}
 else if(S.mode==='clear'){const was=S.dt;S.dt+=dt;if(was<1.8&&S.dt>=1.8){const k=S.night;if(k===5){won();return}if(k>5){S.mode='dead';S.dt=0;S.esc=1;save.out=1;keep();label();sfx.got();return}screen('Night '+k+' done',[['The lights are on. For now.'],[k===2?'804: your flashlight is getting old.':k===3?'804: i can break things too.':'804: again.','q']],[['Start night '+(k+1),()=>begin(k+1)]])}}}
function eyes(p,a){const k=p.h/1100,X=v=>p.x+(v-413)*k,Y=v=>p.y+(v-410)*k;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;
 [[333,400],[492,400]].forEach(([ex,ey])=>{const r=130*k+3,g=c.createRadialGradient(X(ex),Y(ey),0,X(ex),Y(ey),r);g.addColorStop(0,'#2bff7a88');g.addColorStop(1,'#2bff7a00');c.fillStyle=g;c.fillRect(X(ex)-r,Y(ey)-r,r*2,r*2)});
 c.globalCompositeOperation='source-over';c.fillStyle='#3dff80';[[280,368,386,379,374,424,291,429],[440,380,545,369,534,430,451,424]].forEach(e=>{c.beginPath();for(let i=0;i<8;i+=2)c.lineTo(X(e[i]),Y(e[i+1]));c.fill()});c.restore()}
function hole(x,y,r,a){const g=d.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(.45,`rgba(0,0,0,${a*.86})`);g.addColorStop(.8,`rgba(0,0,0,${a*.25})`);g.addColorStop(1,'rgba(0,0,0,0)');d.fillStyle=g;d.fillRect(x-r,y-r,r*2,r*2)}
const LC={lice:'70,190,255',lred:'255,50,80',lgreen:'50,255,120'};
// the jump scare covers the whole screen: he rushes in, stops, then his face hits the glass
function scare(){const w=innerWidth,h=innerHeight,k=Math.min(devicePixelRatio||1,1.5),t=S.dt,out3=v=>1-Math.pow(1-cl(v),3);if(big.width!==(w*k|0)||big.height!==(h*k|0)){big.width=w*k;big.height=h*k}big.hidden=false;bc.setTransform(k,0,0,k,0,0);
 const z=(lerp(.35,1.35,out3(t/.2))+lerp(0,S.esc?3.2:2.2,out3((t-.5)/.16))+t*.12)*Math.min(w,h),j=t<.5?6*(1-t):26*Math.max(0,1.35-t),x=w/2+Math.sin(t*71)*j,y=h*.5+Math.cos(t*57)*j;
 bc.fillStyle='#010409';bc.fillRect(0,0,w,h);const g=bc.createRadialGradient(x,y,0,x,y,Math.max(w,h)*.75);g.addColorStop(0,'#0c6a35');g.addColorStop(1,'#0c6a3500');bc.fillStyle=g;bc.fillRect(0,0,w,h);if(yell.naturalWidth)bc.drawImage(yell,x-z*.375,y-z*.407,z*.75,z)}
function draw(){if(!calm&&S.mode==='dead'&&S.dt<1.7&&cv.offsetParent)scare();else big.hidden=true;if(!size())return;const g=S.g,t=S.t,X=S.lx*W,Y=S.ly*H,r=rad()*1.45,u=Math.min(W,H*1.2)/100;c.setTransform(q,0,0,q,0,0);d.setTransform(q,0,0,q,0,0);
 const on=S.mode==='clear'?cl((S.dt-.25)*1.6):0,p=g.on?spot():null;c.globalAlpha=1;c.drawImage(room,0,0,W,H);if(S.night>5&&S.mode!=='idle'){c.fillStyle='#00ff6a26';c.fillRect(0,0,W,H)}const lc=LC[who804().light],lt=lc||'190,220,255';
 S.fx.forEach(o=>{const x=o.x*W,y=o.y*H,w=5.2*u,h=7*u;c.fillStyle='#0a0f22';c.fillRect(x-w/2-2,y-h/2-2,w+4,h+4);c.fillStyle=o.ok?'#9fc4ff':'#7c8cb8';c.fillRect(x-w/2,y-h/2,w,h);c.fillStyle=o.ok?'#e9f4ff':'#1a2140';c.fillRect(x-w*.3,y-h*.32,w*.6,h*.34);c.fillStyle=o.ok?'#1fa2ff':'#be1432';c.beginPath();c.arc(x,y+h*.26,u*.75,0,7);c.fill()});
 const body=(b)=>who.naturalWidth&&c.drawImage(who,b.x-b.w/2,b.y-b.h*.373,b.w,b.h);if(p)body(p);if(S.mode==='clear'&&S.dt<2.6){const b={x:W/2,y:H*.485,h:H*.2,w:H*.15};c.globalAlpha=cl((2.6-S.dt)*2);body(b);c.globalAlpha=1}
 // darkness with holes where there is light
 d.globalCompositeOperation='source-over';d.clearRect(0,0,W,H);d.fillStyle=`rgba(1,3,11,${lerp(.978,.3,on)})`;d.fillRect(0,0,W,H);d.globalCompositeOperation='destination-out';
 if(S.mode!=='idle'&&S.mode!=='dead')hole(X,Y,r,.97*S.dim);if(S.mode==='idle')hole(W*(.5+.27*Math.sin(t*.5)),H*(.47+.1*Math.sin(t*.83)),r,.75);
 S.fx.forEach(o=>o.ok&&hole(o.x*W,o.y*H,9*u,.62));c.drawImage(dk,0,0,W,H);
 if(S.mode==='play'||S.mode==='pause'){const l=c.createRadialGradient(X,Y,0,X,Y,r*.8);l.addColorStop(0,`rgba(${lt},${(lc?.36:.24)*S.dim})`);l.addColorStop(1,`rgba(${lt},0)`);c.fillStyle=l;c.fillRect(X-r,Y-r,r*2,r*2);
  c.fillStyle=lc?`rgb(${lc})`:'#dbeaff';for(let i=0;i<14;i++){const a=i*2.4+t*.13*(1+i%3),k=r*.62*((i*37%100)/100),x=X+Math.cos(a)*k,y=Y+Math.sin(a*1.3)*k;c.globalAlpha=.28*S.dim*(1-k/(r*.7));c.fillRect(x,y,1.8,1.8)}c.globalAlpha=1}
 S.fx.forEach(o=>{const x=o.x*W,y=o.y*H;if(!o.ok&&S.mode==='play'){const s=Math.sin(t*1.7+o.ph);if(s>.55){c.globalAlpha=(s-.55)*1.5;c.fillStyle='#ff5470';c.beginPath();c.arc(x,y+1.8*u,u*.55,0,7);c.fill();c.globalAlpha=1}}
  if(!o.ok&&o.v>0){c.lineWidth=u*.9;c.strokeStyle='#ffffff40';c.beginPath();c.arc(x,y,6.4*u,0,7);c.stroke();c.strokeStyle='#4fb8ff';c.beginPath();c.arc(x,y,6.4*u,-1.571,-1.571+6.283*o.v);c.stroke()}});
 if(p&&S.mode!=='dead'){const bl=Math.sin(t*1.1+g.lane*2)>.985?0:1;eyes(p,cl((g.d-.03)*5)*bl*(S.lit?1:S.night>5?cl(Math.sin(t*2+g.lane*2)*3+.5)*.9:.9));if(g.d>.55){const v=c.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,Math.max(W,H)*.68);v.addColorStop(0,'#0000');v.addColorStop(1,`rgba(14,150,70,${(g.d-.55)*.75})`);c.fillStyle=v;c.fillRect(0,0,W,H)}}
 if(S.mode==='dead'){c.fillStyle='#010409';c.fillRect(0,0,W,H);const e=calm?1:1-Math.pow(1-cl(S.dt/.32),3),k=lerp(.7,2.15,e)*Math.min(H,W*1.25)*(1+S.dt*.05),j=calm?0:10*Math.max(0,1-S.dt),x=W/2+Math.sin(S.dt*71)*j,y=H*.5+Math.cos(S.dt*57)*j;c.globalAlpha=calm?cl(S.dt*3):1;const gl=c.createRadialGradient(x,y,0,x,y,k*.5);gl.addColorStop(0,'#0c6a35');gl.addColorStop(1,'#0c6a3500');c.fillStyle=gl;c.fillRect(0,0,W,H);if(yell.naturalWidth)c.drawImage(yell,x-k*.375,y-k*.42,k*.75,k);c.globalAlpha=1}}
let raf=0,last=0;function tick(now){raf=0;if(!cv.offsetParent){big.hidden=true;pause();quiet();return}const dt=Math.min(.05,(now-last)/1e3);last=now;step(dt);draw();if(S.mode!=='pause')go()}
function go(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
const aim=e=>{const b=cv.getBoundingClientRect(),up=e.pointerType==='mouse'?0:52;S.tx=cl((e.clientX-b.left)/b.width);S.ty=cl((e.clientY-up-b.top)/b.height)};
cv.addEventListener('pointerdown',e=>{aim(e);try{cv.setPointerCapture(e.pointerId)}catch(x){}});cv.addEventListener('pointermove',aim);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('keydown',e=>{if(/^Arrow/.test(e.key)&&S.mode==='play'){S.keys[e.key]=1;e.preventDefault()}});cv.addEventListener('keyup',e=>{S.keys[e.key]=0});cv.addEventListener('blur',()=>{S.keys={}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('hashchange',()=>{if(location.hash==='#game')go();else pause()});addEventListener('resize',()=>go());
cv._g={S,step,draw,spot,begin,save};label();home();go();document.fonts?.load('20px Anton').then(()=>{if(W)paint()}).catch(()=>{});
})();
