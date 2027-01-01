// The hangout: who is here, what they do, chat, emotes, shared notes, drawings, songs, villas and events.
import * as W from './world.js';
import { makePerson, pose, LOOKS, EMOTES, choices, ready, READY, CAST, readyCast } from './people.js';
import { radio, canSend } from './song.js';
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,a,b,z)=>Number.isFinite(v)?clamp(v,a,b):z;
const PAPER=['#ffe08a','#ffb9a3','#bfe6d8','#f9c6d8','#fff'],INK=['#2b1f3d','#d8402a','#e39a00','#2f8f86','#cf3f73','#fffaf2'],EVD=['Sunset yoga','Open mic','Game night','Picnic'];
const ASK=['What is a small thing that made this year better?','Who here would survive longest without a phone?','What was your first impression of the person on your left?','Which song have you played too many times lately?','Tell us about your worst haircut.','What do you want to be braver about?','Sing one line of anything. Type it if you must.','What is the best meal you have had with someone here?','What is a hill you will happily die on?','Send a compliment to the last person who joined.','What did you believe for far too long as a kid?','Where should we all go together next?','What is your most useless talent?','Do ten seconds of dancing. We are watching.','What is one thing you are leaving behind this year?','Which friend here gives the best advice, and what was it?','What is the last photo in your gallery? Describe it.','If this terrace had one rule, what would it be?','What is a secret snack combination you love?','What moment with this group would you replay?'];

const me={n:'',l:LOOKS.map(()=>0),x:1.5,z:4.3,y:0,r:0,sit:0,seat:null,chai:0,em:null,emT:0,say:'',sayT:0,mv:false,path:[]};
let where='',villas=[],moving=false,lit=true,joined=false,uid=null,room=null,db=null,myPeer=null,mine=false,arrive=null,notes=[],strokes=[],station=0,muted=false,scene=null,cw=1,ch=1,bot={a:.6,from:.6,to:.6,t0:-9e9};
const others=new Map(),seen=new Map(),stage=$('stage'),cv=$('world');
const store={get(){try{return JSON.parse(localStorage.getItem('hangout-look2')||localStorage.getItem('hangout-look'))}catch{return null}},set(){try{localStorage.setItem('hangout-look2',JSON.stringify({n:me.n,l:me.l}))}catch{}}};
const opt=(i,b)=>choices(i,b),goodLook=l=>{const b=l?.[0]===1?1:0;return LOOKS.map((a,i)=>i?(Number.isInteger(l?.[i])&&l[i]>=0&&l[i]<opt(i,b).length?l[i]:0):b).concat(Number.isInteger(l?.[9])&&l[9]>0&&l[9]<=CAST.length?l[9]:[])},anyLook=b=>{b??=Math.random()<.5?1:0;return LOOKS.map((a,i)=>i?Math.floor(Math.random()*opt(i,b).length):b)};
const text=(v,n)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):'';
const wall=document.createElement('canvas');wall.width=640;wall.height=400;

/* bodies and labels */
function body(p){if(p.g&&p.in!==scene){scene.add(p.g);p.in=scene}const k=p.l.join();if(p.k!==k){if(p.g){p.g.removeFromParent();p.g.userData.off=1}p.g=makePerson(p.l);p.k=k;scene.add(p.g);p.in=scene;p.g.position.set(p.x,p.y||0,p.z);p.g.rotation.y=p.r}
  if(!p.tag){p.tag=document.createElement('div');p.tag.className='tag';p.bub=document.createElement('div');p.bub.className='bub';p.nm=document.createElement('span');p.tag.append(p.bub,p.nm);$('tags').append(p.tag)}}
function gone(p){p.g?.removeFromParent();p.tag?.remove()}
const roster=()=>[me,...others.values()],here=o=>(o.w||'')===where;
function draw(p,t,dt){body(p);const s=p.sit>1?W.seats()[p.sit-2]||null:null,ty=s?0:W.height(p.x,p.z);p.y+=(ty-p.y)*Math.min(1,dt*10);const now=Date.now();if(p.em&&now>p.emT)p.em=null;
  let d=p.r-p.g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));p.g.rotation.y+=d*Math.min(1,dt*10);p.g.position.set(p.x,p.y,p.z);
  const k0=where?.88:1;p.g.scale.setScalar(k0);pose(p.g,{mv:p.mv,sit:p.sit===1?'cross':s?s.kind:0,em:p.em,chai:p.chai,talk:now<p.sayT},t*1000,dt,s?s.y/k0:0);
  const top=p.y+(p.sit?(s?s.y:0)+1.06*k0:1.86*k0),q=(p!==me||joined)&&W.screen(p.x,top,p.z,cw,ch),on=q&&!ov&&q[2]<34;p.tag.style.display=on?'':'none';
  if(on){p.tag.style.transform=`translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%)`;p.tag.style.zIndex=900-(q[2]*20|0);p.nm.textContent=p===me?p.n+' (you)':p.n;const sh=now<p.sayT;if(p.bub.hidden===sh)p.bub.hidden=!sh;if(sh&&p.bub.textContent!==p.say)p.bub.textContent=p.say}}

/* moving */
let ov=false;const held=new Set();let sentAt=0,was=false;
function step(dt){if(ov&&(held.has('l')||held.has('r')||held.has('u')||held.has('d')))village(false);let vx=0,vz=0;if(held.has('l'))vx--;if(held.has('r'))vx++;if(held.has('u'))vz--;if(held.has('d'))vz++;
  let dx=0,dz=0,go=0;const far=me.path.reduce((a,q,i)=>a+Math.hypot(q.x-(i?me.path[i-1]:me).x,q.z-(i?me.path[i-1]:me).z),0),sp=(where?2.6:held.has('run')||far>11?6.4:3.1)*dt;
  if(vx||vz){arrive=null;me.path=[];const a=W.camYaw(),c=Math.cos(a),s=Math.sin(a);dx=vx*c+vz*s;dz=-vx*s+vz*c;go=sp}
  else if(me.path.length){const q=me.path[0];dx=q.x-me.x;dz=q.z-me.z;const l=Math.hypot(dx,dz);if(l<=sp+.02){me.x=q.x;me.z=q.z;me.path.shift();me.stuck=0;if(!me.path.length&&arrive){const f=arrive;arrive=null;f()}}else go=Math.min(sp,l)}
  me.mv=go>0;if(go){up();const l=Math.hypot(dx,dz),ox=me.x,oz=me.z;me.r=Math.atan2(dx,dz);me.x+=dx/l*go;me.z+=dz/l*go;W.fix(me);if(me.path.length){me.stuck=Math.hypot(me.x-ox,me.z-oz)<go*.25?(me.stuck||0)+1:0;if(me.stuck>14){me.stuck=0;me.path.shift();if(!me.path.length&&arrive){const f=arrive;arrive=null;if(Math.hypot(dx,dz)<1.6)f()}}}}
  const now=Date.now();if((me.mv&&now-sentAt>90)||(was&&!me.mv)){sentAt=now;pos()}was=me.mv}
function up(){if(me.sit>1){const s=W.seats()[me.sit-2];if(s.kind==='bench'){me.x+=Math.sin(s.yaw)*(1.2+(s.y>.6?1:0));me.z+=Math.cos(s.yaw)*(1.2+(s.y>.6?1:0))}}me.sit=0}
const r2=v=>Math.round(v*100)/100,pos=()=>put({v:4,w:where,p:[r2(me.x),r2(me.z)],r:r2(me.r),sit:me.sit});
function walk(to,f){if(!joined)return;village(false);up();const q=W.fix({x:to.x,z:to.z});me.path=W.route(me,q);me.stuck=0;arrive=f||null}
const face=k=>{const g=W.go(k);if(g?.look)me.r=Math.atan2(g.look[0]-me.x,g.look[1]-me.z);pos()};
function place(k){const g=W.go(k);if(!g)return;walk(g,()=>{face(k);if(k.startsWith('villa:'))travel(k.slice(6));else USE[k]()})}
function seat(i){const s=W.seats()[i];if([...others.values()].some(o=>here(o)&&o.sit===i+2))return tell('That seat is taken.');walk({x:s.x+(s.kind==='bench'?Math.sin(s.yaw)*1.2:0),z:s.z+(s.kind==='bench'?Math.cos(s.yaw)*1.2:0)},()=>{me.x=s.x;me.z=s.z;me.r=s.yaw;me.sit=i+2;pos()})}
function sitNear(){const i=W.seats().map((s,i)=>[Math.hypot(s.x-me.x,s.z-me.z)+(!where&&i>5?3:0),i]).filter(a=>![...others.values()].some(o=>here(o)&&o.sit===a[1]+2)).sort((a,b)=>a[0]-b[0])[0];if(i)seat(i[1])}
const open=id=>()=>{held.clear();if(!$(id).open)$(id).showModal()};
const USE={door(){travel('')},neon(){if(joined&&where)send('lit',{on:!lit})},clock(){tell('It is '+clockText()+' in India.')},chai(){me.chai=me.chai?0:1;put({chai:me.chai});sfx.clink();tell(me.chai?'You poured a chai.':'You put the cup back.')},notes:open('dnotes'),board(){open('dboard')();paintPad()},radio:open('dradio'),keys:open('dkeys'),events:open('devents'),
  fire(){send('fw',{x:r2(rnd(-.8,.8)),c:Math.floor(rnd(0,6))})},spin(){if(Date.now()-bot.t0<3400)return;const all=[{id:myPeer||'me',p:me},...[...others].map(([id,p])=>({id,p}))],w=all[Math.floor(Math.random()*all.length)];send('spin',{w:w.id,q:Math.floor(Math.random()*ASK.length),a:r2(Math.atan2(w.p.x-.45,w.p.z-2.35))})}};
const PETS={robot:['Hello, new friend!','Beep. Good vibes detected.','The fire is warm. I am told.'],cat:['Mrrp.','The cat allows it.'],dog:['Woof!','Best community.','The dog leans in for more.']};
function pet(k){const o=W.hot().find(h=>h.userData.k===k),q=o&&W.screen(o.position.x,o.position.y+.7,o.position.z,cw,ch);tell(PETS[k][Math.floor(Math.random()*PETS[k].length)]);if(q)for(let i=0;i<4;i++)float('\u2665',q[0]+rnd(-24,24),q[1]+rnd(-10,20));sfx.pop()}
function float(ch2,x,y){if($('tags').childElementCount>140)return;const e=document.createElement('i');e.textContent=ch2;e.style.left=x+'px';e.style.top=y+'px';e.style.animationDelay=rnd(0,.4)+'s';$('tags').append(e);setTimeout(()=>e.remove(),2400)}

/* events travel as presence, so every signed-in guest can send them */
let raf=0,out={},evId=Date.now();
function put(o){Object.assign(out,o);if(!raf)raf=setTimeout(()=>{raf=0;const o2=out;out={};if(room&&joined)room.presence(o2).catch(()=>{})},25)}
function send(k,v){put({[k]:{...v,i:++evId}});act(k,v,me)}
function act(k,v,p){const now=Date.now(),hd=()=>W.screen(p.x,p.y+1.9,p.z,cw,ch);
  if(k==='say'){const s=text(v.t,140);if(!s)return;p.say=s;p.sayT=now+4500+s.length*60;line(p.n,s);if(p!==me)sfx.pop()}
  if(p!==me&&!here(p)&&k!=='rad'&&k!=='fw')return;
  if(k==='em'&&EMOTES[v.k]){p.em=v.k;p.emT=now+EMOTES[v.k][1]*1000;if(v.k==='clap'||v.k==='cheer')sfx.clap(v.k==='cheer');if(['love','sleep','cry','laugh'].includes(v.k)){const q=hd();if(q)for(let i=0;i<(v.k==='love'?7:3);i++)float({love:'\u2665',sleep:'z',cry:'\u2022',laugh:'ha'}[v.k],q[0]+rnd(-34,34),q[1]+rnd(-10,40))}}
  if(k==='fw'){if(where)return;W.firework(num(v.x,-1,1,0),Math.floor(num(v.c,0,5,0)),sfx.boom);sfx.whistle()}
  if(k==='lit'){if(here(p)||p===me){lit=!!v.on;W.neonOn(lit);sfx.click()}return}
  if(k==='note'){const n=Math.floor(num(v.k,0,7,0));sfx.key(n);const q=hd();if(q)float('\u266a',q[0]+rnd(-20,20),q[1])}
  if(k==='rad'){const had=song;tune(Math.floor(num(v.s,0,3,0)));if(!station&&had)endSong();tell(p.n+(station?' put on '+ST[station]:' switched the speaker off')+'.')}
  if(k==='lnk'){const u=okLink(v.u);if(u){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener';a.textContent=text(v.t,60)||u.replace(/^https:\/\/(www\.)?/,'').slice(0,40);line(p.n+' shared a song',a);shared=[{u,t:a.textContent,n:p.n},...shared.filter(x=>x.u!==u)].slice(0,6);showLinks()}}
  if(k==='spin'){const a=num(v.a,-4,4,0),q=ASK[Math.floor(num(v.q,0,ASK.length-1,0))];bot={a:bot.a,from:bot.a%TAU,to:a+TAU*(calm?0:4),t0:now};const w=v.w===myPeer||(p===me&&v.w==='me')?me:others.get(v.w)||p;setTimeout(()=>{banner(w===me?'It landed on you':'It landed on '+w.n,q,14000);line('',(w===me?'You':w.n)+' got: '+q)},calm?100:3300)}}
function line(n,s){const g=$('log'),e=document.createElement('p');if(n){const b=document.createElement('b');b.textContent=n+' ';e.append(b)}e.append(s);const low=g.scrollHeight-g.scrollTop-g.clientHeight<30;g.append(e);while(g.children.length>420)g.firstChild.remove();if(low)g.scrollTop=1e6}
const tell=s=>line('',s);
/* chat stays: each message is saved, the last 200 come back when you return, and very old ones are cleared out */
let warned=false,sentN=0;async function keep(x){if(!db)return;try{await db.collection('chat').add({n:me.n,x,by:uid,t:Date.now()});}catch{if(!warned){warned=true;tell('That message wasn\u2019t saved. Check your connection and try again.')}}}
async function prune(){try{const a=(await db.collection('chat').orderBy('t','desc').limit(600).get()).docs;for(const d of a.slice(400))await db.doc('chat/'+d.id).delete()}catch{}}
async function history(){try{const a=(await db.collection('chat').orderBy('t','desc').limit(200).get()).docs.map(d=>d.data()).filter(v=>v&&typeof v.x==='string').reverse();if(!a.length)return;const g=$('log'),f=document.createDocumentFragment();let day='';for(const v of a){const t=new Date(num(v.t,0,9e15,0)),dd=t.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'});if(dd!==day){day=dd;const h=document.createElement('p');h.className='day';h.textContent=dd;f.append(h)}const e=document.createElement('p'),b=document.createElement('b');b.textContent=(text(v.n,18)||'Someone')+' ';e.append(b,text(v.x,140));e.title=t.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'});f.append(e)}const n=document.createElement('p');n.className='day';n.textContent='Now';f.append(n);g.prepend(f);g.scrollTop=1e6}catch(e){console.warn(e)}}let bT;
function banner(h,s,ms){const b=$('banner');b.textContent='';const x=document.createElement('b');x.textContent=h;b.append(x,s||'');b.hidden=false;clearTimeout(bT);bT=setTimeout(()=>b.hidden=true,ms)}
function count(){const n=others.size+(joined?1:0);$('who').textContent=!room?(joined?'Just you for now':'Opening the gate'):n<=1?(joined?'Just you here. Share the link':n?'1 friend here':'Nobody here yet'):n+' here'}

/* sound: made in the page, timed off the clock so everyone hears the same beat */
let ac,out1,noise;
function audio(){if(ac){ac.resume();return}try{try{ac=new AudioContext({sampleRate:48000})}catch{ac=new AudioContext()}out1=ac.createGain();out1.gain.value=muted?0:.55;const cp=ac.createDynamicsCompressor();out1.connect(cp).connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}catch{ac=null}}
function tone(f,t,l,v,type='triangle',f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+l);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g).connect(out1);o.start(t);o.stop(t+l+.05)}
function hiss(t,l,v,fr,ty='lowpass'){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;f.type=ty;f.frequency.value=fr;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+l);s.connect(f).connect(g).connect(out1);s.start(t);s.stop(t+l)}
const PEN=[261.6,293.7,329.6,392,440,523.3,587.3,659.3],N=()=>ac?ac.currentTime:0;
const sfx={whistle(){tone(500,N(),.7,.03,'sine',1500)},boom(){hiss(N(),1,.35,420);hiss(N()+.12,.7,.05,4000,'highpass')},pop(){tone(620,N(),.09,.08,'sine',880)},clink(){tone(1900,N(),.2,.06,'sine');tone(2500,N()+.05,.2,.05,'sine')},key(n){tone(PEN[n],N(),1.1,.16);tone(PEN[n]*2.003,N(),.8,.05,'sawtooth')}};
sfx.clap=c=>{for(let i=0;i<(c?16:9);i++)hiss(N()+i*(c?.09:.17)+Math.random()*.05,.05,.10,1900+Math.random()*900,'bandpass')};sfx.click=()=>tone(1800,N(),.03,.06,'square');sfx.door=()=>{tone(190,N(),.12,.12,'triangle',120);hiss(N()+.05,.35,.05,900);tone(520,N()+.3,.05,.07,'square');};
sfx.step=(wood,v)=>{hiss(N(),wood?.07:.1,(wood?.09:.05)*v,wood?620:1500,'lowpass');if(wood)tone(105,N(),.07,.1*v,'sine',70)};
/* background sound: crackling fire, stream and crickets outside; birds, a clock and a hush of air inside. Louder as you get closer. */
const amb={};function loopN(ty,f,q){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;s.playbackRate.value=.9+Math.random()*.2;b.type=ty;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(out1);s.start();return g.gain}
function ambience(){if(!ac||amb.on)return;amb.on=1;amb.fire=loopN('lowpass',260,.6);amb.water=loopN('bandpass',760,.5);amb.wind=loopN('lowpass',170,.3);amb.air=loopN('lowpass',120,.3)}
let st=0,lastStep=0,sndT=0;function soundscape(t){if(!ac||ac.state!=='running')return;ambience();
  const sp=me.mv?Math.floor(t*9.5/Math.PI):-1;if(me.mv&&sp!==lastStep){lastStep=sp;sfx.step(!!where||W.height(me.x,me.z)>.05,1)}
  if(t-sndT<.12)return;sndT=t;const n=ac.currentTime,set=(g,v)=>g.setTargetAtTime(v,n,.4),dF=Math.hypot(me.x,me.z),near=(x,z,r)=>1/(1+(Math.hypot(me.x-x,me.z-z)/r)**2);
  if(where){set(amb.fire,0);set(amb.water,0);set(amb.wind,0);set(amb.air,.10);if(Math.floor(t)!==st){st=Math.floor(t);tone(st%2?2100:1800,n+.02,.022,.012+.05*near(2.7,-3,1.2),'square')}if(Math.random()<.012){const f=2300+Math.random()*1300;for(let i=0;i<3+Math.random()*4;i++)tone(f*(1+Math.random()*.12),n+i*.11,.08,.014,'sine',f*1.25)}return}
  const wt=Math.max(near(3,-10,3.2),near(9,-6.6,2.6),near(5,-8,3));set(amb.fire,.42*near(0,0,3.4));set(amb.water,.16*wt);set(amb.wind,.09+.05*Math.sin(t*.23));set(amb.air,0);
  if(Math.random()<.5*near(0,0,3.6))hiss(n+Math.random()*.1,.02+Math.random()*.03,.03+Math.random()*.16*near(0,0,3.4),2600+Math.random()*3500,'bandpass');
  const nt=1-W.clock.day;if(W.clock.day>.3&&Math.random()<.03){const f=2500+Math.random()*1900,k=Math.random()<.5?1.3:.8;for(let i=0;i<2+Math.random()*5;i++)tone(f*(1+Math.random()*.1),n+i*.12,.09,.011,'sine',f*k)}if(Math.random()<.055*nt){const f=4100+Math.random()*500;for(let i=0;i<4;i++)tone(f,n+i*.055,.035,.007,'sine')}}
/* songs: a friend's own file, sent live to everyone here; or a link that opens in their music app */
let song=null,shared=[];const LINKS=/^https:\/\/([a-z0-9-]+\.)*(spotify\.com|spotify\.link|youtube\.com|youtu\.be|music\.apple\.com|jiosaavn\.com|gaana\.com|soundcloud\.com|wynk\.in|music\.amazon\.in|music\.amazon\.com)\/\S+$/i,okLink=u=>typeof u==='string'&&u.length<300&&LINKS.test(u.trim())?u.trim():'';
let sGain;const fm=radio({context:()=>{audio();return ac},output:()=>{if(!sGain){sGain=ac.createGain();sGain.gain.value=1;sGain.connect(out1)}return sGain},emit:d=>room?.emit('song',d).catch(e=>{if(e?.code==='not_permitted'&&song?.me){stopSong();$('re').textContent='The song couldn\u2019t be sent. Check your connection and try again.'}}),onEnd:taken=>{if(!taken)put({song:null});song=null;showSong()},onTrouble:()=>{song=null;showSong();tell('The song cut out.')}});
function showSong(){$('now').hidden=!song;if(song){$('nowt').textContent=song.t;$('nown').textContent=song.me?'You are playing this to everyone':'From '+song.n}if(scene)W.setRadio(station>0||!!song)}
function endSong(){if(fm.mine)put({song:null});fm.stop();song=null;showSong()}
function stopSong(){if(song||fm.id)endSong()}
function showLinks(){const g=$('links');g.textContent='';for(const x of shared){const a=document.createElement('a');a.href=x.u;a.target='_blank';a.rel='noopener';a.textContent=x.t+', from '+x.n;g.append(a)}}
$('sfile').onchange=async()=>{const f=$('sfile').files[0];$('sfile').value='';if(!f||!joined)return;$('re').textContent='';if(!canSend()){$('re').textContent='This browser can\u2019t send songs. Try Chrome or Edge, or a newer Safari.';return}if(f.size>6e7){$('re').textContent='That file is too big. Pick one under 60 MB.';return}
  audio();$('sbtn').textContent='Getting it ready';try{const id=Date.now(),t=text(f.name.replace(/\.[a-z0-9]+$/i,'').replace(/_/g,' '),60)||'A song';tune(0);await fm.play(f,id);song={id,t,n:me.n,me:true};put({song:{id,t}});showSong();tell('You are playing '+t+' to everyone here.')}catch(e){console.warn(e);$('re').textContent=e.message==='long'?'That one is over 15 minutes. Pick something shorter.':'That file couldn\u2019t be played. MP3, M4A, WAV and OGG usually work.'}$('sbtn').textContent='Choose a song'};
$('sbtn').onclick=()=>{audio();$('sfile').click()};$('sstop').onclick=()=>{const t=song?.me;stopSong();if(!t)send('rad',{s:0})};
$('lf').onsubmit=e=>{e.preventDefault();const u=okLink($('lurl').value);if(!u){$('re').textContent='Paste a link from Spotify, YouTube, Apple Music, JioSaavn, Gaana or SoundCloud.';return}$('re').textContent='';send('lnk',{u,t:text($('lname').value,60)});$('lurl').value=$('lname').value=''};
setInterval(()=>{if(song&&!song.me&&fm.quiet){const o=[...others.values()].some(o=>o.song?.id===song.id);if(!o){fm.stop();song=null;showSong()}}},3000);
const ST=['Off','Slow chai','Dance floor','Night rain'];let nextStep=0,rain=null;
var tune=function(s){station=s;nextStep=0;document.querySelectorAll('#stations button').forEach((b,i)=>b.setAttribute('aria-pressed',i===s))}
setInterval(()=>{if(!ac||ac.state!=='running')return;
  if(station===3&&!rain){rain=ac.createBufferSource();const f=ac.createBiquadFilter(),g=ac.createGain();rain.buffer=noise;rain.loop=true;f.type='bandpass';f.frequency.value=1400;f.Q.value=.4;g.gain.value=.11;rain.connect(f).connect(g).connect(out1);rain.start()}
  if(station!==3&&rain){rain.stop();rain=null}
  if(!station)return;const D=station===2?127:station===1?390:700,w=Date.now();let i=Math.max(nextStep,Math.ceil(w/D));
  for(;i*D<w+350;i++){const t=ac.currentTime+(i*D-w)/1000;
    if(station===1){const b=Math.floor(i/8)%4,r=[130.8,110,87.3,98][b],m=[4,7,2,5,3,6,1,4][(i*5+b)%8];if(i%8===0)for(const k of[1,1.5,2.5])tone(r*k,t,3,.05,'sine');if((i*7)%5<3)tone(PEN[m],t,1.2,.07);if(i%4===2)hiss(t,.09,.05,2500,'highpass');if(i%4===0)tone(80,t,.18,.22,'sine',45)}
    if(station===2){const b=Math.floor(i/16)%4,r=[65.4,77.8,58.3,49][b];if(i%4===0)tone(130,t,.2,.5,'sine',42);if(i%4===2)hiss(t,.05,.08,7000,'highpass');if(i%8===4)hiss(t,.14,.13,1800,'highpass');if([0,3,6,10,13].includes(i%16))tone(r,t,.16,.13,'sawtooth',r*.98);if([2,5,8,11,14].includes(i%16))tone(PEN[(i*3+b)%6]*1.19,t,.17,.045,'square')}
    if(station===3&&(i*13)%11<2)tone(PEN[(i*3)%8]/2,t,2.4,.05,'sine')}
  nextStep=i},110);
document.addEventListener('pointerdown',()=>{if(ac)ac.resume()});


/* the clock follows India for everyone: the light, the countdown and the new year */
const IST=()=>new Date(Date.now()+198e5),clockText=()=>new Date().toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'});let rang=false;
setInterval(()=>{const d=IST(),y=d.getUTCFullYear()+1,left=Date.UTC(y,0,1)-d,c=$('count'),q=clockText()+', '+(W.clock.name||'');if($('hour').textContent!==q)$('hour').textContent=q;
  if(left<864e5){const s=Math.ceil(left/1000),h=Math.floor(s/3600),p=v=>String(v).padStart(2,'0');c.hidden=false;const tx=(h?h+':':'')+p(Math.floor(s/60)%60)+':'+p(s%60);if(c.dataset.s!==tx){c.dataset.s=tx;c.textContent=tx;const e=document.createElement('small');e.textContent='to '+y;c.append(e)}rang=false}
  else if(d.getUTCMonth()===0&&d.getUTCDate()===1){c.hidden=true;const since=d-Date.UTC(d.getUTCFullYear(),0,1);if(since<9e4&&scene){if(where)return;if(!rang){rang=true;banner('Happy '+d.getUTCFullYear(),'Look up.',20000)}if(Math.random()<(calm?.1:.4))W.firework(rnd(-.9,.9),Math.floor(rnd(0,6)),Math.random()<.5?sfx.boom:0)}}
  else c.hidden=true},250);

/* controls */
const mk=(p,l,f,c)=>{const b=document.createElement('button');b.type='button';b.textContent=l;if(c)b.className=c;b.onclick=f;$(p).append(b);return b};
const emB=mk('acts','Emotes',()=>{const e=$('emo');e.hidden=!e.hidden;emB.setAttribute('aria-expanded',!e.hidden)},'gold');emB.setAttribute('aria-expanded',false);Object.entries(EMOTES).forEach(([k,[l]],i)=>{const b=mk('emo',l,()=>joined&&send('em',{k}));if(i<9)b.title='Press '+(i+1)});
mk('acts','Sit',()=>{if(!joined)return;if(me.sit){up();W.fix(me);pos()}else sitNear()});
const vb=mk('acts','My villa',()=>joined&&(where===(uid||'me')?travel(''):travel(uid||'me')),'gold'),ob=mk('acts','See all villas',()=>joined&&(where?showVillas(true):village(!ov)),'gold');
mk('acts','Fireworks',()=>joined&&USE.fire(),'hot').dataset.k='fire';
for(const[k,l]of[['notes','Notes'],['board','Drawing wall'],['spin','Spin the bottle'],['radio','Songs'],['keys','Harmonium'],['chai','Get chai'],['events','Events board']])mk('acts',l,()=>joined&&place(k),'hot').dataset.k=k;
const neonB=mk('acts','Neon sign',()=>USE.neon(),'hot');neonB.dataset.k='neon';
const chB=mk('acts','Chat history',()=>{const on=$('log').classList.toggle('big');chB.setAttribute('aria-expanded',on);chB.textContent=on?'Close chat':'Chat history';$('log').scrollTop=1e6});chB.setAttribute('aria-expanded',false);
mk('acts','Change look',()=>{village(false);join()});
ST.forEach((s,i)=>mk('stations',s,()=>{audio();if(!i||song)stopSong();send('rad',{s:i});if(db)db.doc('live/radio').set({s:i}).catch(()=>{})},'op'));
const tune0=tune;tune=s=>{tune0(s);if(s>0)endSong();if(scene)W.setRadio(s>0||!!song)};tune(0);
$('talk').onsubmit=e=>{e.preventDefault();const s=text($('say').value,140);if(s&&joined){send('say',{t:s});$('say').value='';keep(s)}};
$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);if(out1)out1.gain.value=muted?0:.55};
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
/* look around: drag to turn, wheel or pinch to zoom, tap to walk */
const pt=new Map();let moved=0,pinch=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)moved=0;pinch=0;document.activeElement?.blur()};
cv.onpointermove=e=>{const q=pt.get(e.pointerId);if(!q){const h=scene&&joined&&W.pick(e.offsetX,e.offsetY,cw,ch).k;cv.style.cursor=h?'pointer':'grab';return}const dx=e.clientX-q[0],dy=e.clientY-q[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
  if(pt.size===2){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;moved=99;return}
  moved+=Math.abs(dx)+Math.abs(dy);if(moved>7&&joined){W.view.yaw-=dx*.0058;W.view.pitch=clamp(W.view.pitch+dy*.0042,-.02,1.15)}};
const zoom=k=>{W.view.dist=ov?clamp(W.view.dist*k,34,125):clamp(W.view.dist*k,2.6,26)};
cv.onpointerup=cv.onpointercancel=e=>{const tap=pt.size===1&&moved<=7&&e.type==='pointerup';pt.delete(e.pointerId);pinch=0;if(!tap||!joined)return;const h=W.pick(e.offsetX,e.offsetY,cw,ch),k=h.k;
  if(k){if(k.startsWith('villa:')){if(ov)return travel(k.slice(6));return place(k)}if(ov&&k!=='fire'){village(false)}if(k==='neon')return USE.neon();if(PETS[k])return pet(k);if(k.startsWith('seat:'))return seat(+k.slice(5));const g=k.startsWith('go:')?k.slice(3):k;if(g==='sit')return sitNear();if(g==='view')return village(true);return g==='fire'?USE.fire():place(g)}
  if(h.g&&!h.sky)walk(h.g);else if(h.sky)send('fw',{x:r2(clamp(h.x,-1,1)),c:Math.floor(rnd(0,6))})};
cv.addEventListener('wheel',e=>{e.preventDefault();if(joined)zoom(Math.exp(clamp(e.deltaY,-120,120)*.0014))},{passive:false});
const KEY={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',KeyA:'l',KeyD:'r',KeyW:'u',KeyS:'d'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if($('dkeys').open&&/^[1-8]$/.test(e.key)&&!e.repeat)return hit(+e.key-1);if(joined&&/^[1-9]$/.test(e.key)&&!e.repeat&&!document.querySelector('dialog[open]')&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName))return send('em',{k:Object.keys(EMOTES)[+e.key-1]});if(e.key==='Shift')held.add('run');if(!joined||document.querySelector('dialog[open]')||/INPUT|TEXTAREA/.test(document.activeElement?.tagName))return;if(KEY[e.code]){held.add(KEY[e.code]);e.preventDefault()}else if(e.key==='q'||e.key==='e')W.view.yaw+=e.key==='q'?.35:-.35;else if(e.key==='Enter'&&document.activeElement?.tagName!=='BUTTON'){$('say').focus();e.preventDefault()}});
addEventListener('keyup',e=>{held.delete(KEY[e.code]);if(e.key==='Shift')held.delete('run')});addEventListener('blur',()=>held.clear());
function hit(n){audio();send('note',{k:n});const b=$('keys').children[n];b.classList.add('on');setTimeout(()=>b.classList.remove('on'),160)}
for(let i=0;i<8;i++){const b=mk('keys',i+1,e=>{if(e.detail===0)hit(i)});b.onpointerdown=()=>hit(i)}

/* joining: the character stands in the park while you dress them */
let pick=[],shown=-1;const NAMES=['Body','Skin','Hair','Hair colour','Top colour','Top','Bottoms','Face','Extra'];
function build(){const b=me.l[0];if(shown===b)return;shown=b;pick=[];const y=$('join').scrollTop;$('opts').textContent='';{const f=document.createElement('fieldset'),g=document.createElement('legend');g.textContent='New characters';f.append(g);CAST.forEach(([k,t],i)=>{const e=document.createElement('button'),m=new Image(84,84);e.type='button';e.className='who';m.src='./cast/'+k+'_face.webp?v=3';m.alt='';e.append(m,t);e.onclick=()=>{me.l=[...me.l.slice(0,9),i+1];look()};pick.push([e,9,i+1]);f.append(e)});$('opts').append(f)}{const f=document.createElement('fieldset'),g=document.createElement('legend');g.textContent='Outfit';f.append(g);READY[b].forEach(([t,l])=>{const e=document.createElement('button');e.type='button';e.className='op';e.textContent=t;e.onclick=()=>{me.l=[...l];look()};f.append(e)});$('opts').append(f)}NAMES.forEach((nm,i)=>{const f=document.createElement('fieldset'),g=document.createElement('legend');g.textContent=nm;f.append(g);if(i)$('opts').append(f);else $('opts').insertBefore(f,$('opts').children[1]||null);opt(i,b).forEach((v,j)=>{const e=document.createElement('button');e.type='button';if(v[0]==='#'){e.className='sw';e.style.background=v;e.setAttribute('aria-label',nm+' '+(j+1))}else{e.className=i?'op':'op big';e.textContent=v}e.onclick=()=>{me.l=me.l.slice(0,9);me.l[i]=j;look()};pick.push([e,i,j]);f.append(e)})});$('join').scrollTop=y}
function look(){build();pick.forEach(([b,i,j])=>b.setAttribute('aria-pressed',i===9?me.l[9]===j:!me.l[9]&&me.l[i]===j))}
$('dice').onclick=()=>{me.l=anyLook(me.l[0]);look()};
let dressing=false,back=null;
function join(){$('nick').value=me.n;$('enter').textContent=joined?'Done':'Walk in';look();held.clear();dressing=true;back=joined?{...W.view}:null;me.path=[];if(joined&&me.sit){up();W.fix(me);pos()}if(!joined)me.r=0;if(!$('join').open)$('join').show();$('ui').inert=true}
$('jf').onsubmit=e=>{e.preventDefault();const n=text($('nick').value,18);if(!n){$('nick').value='';$('nick').focus();return}me.n=n;audio();$('join').close();enter()};
function enter(){store.set();window.hang.look({n:me.n,l:me.l});dressing=false;$('emo').hidden=true;$('ui').inert=false;if(back)Object.assign(W.view,back,{sx:0,sy:0});else Object.assign(W.view,{yaw:where?-.62:0,pitch:where?.2:.215,dist:where?5.2:10.4,sx:0,sy:0});const first=!joined;if(first){joined=true;send('em',{k:'wave'})}announce();count();checkIn()}
function announce(){put({n:me.n,l:[...me.l],chai:me.chai});pos()}
function camera(t){const v=W.view;
  W.key.on=dressing?1:0;if(dressing){const wide=cw>820,h=$('join').getBoundingClientRect();v.tgt.set(me.x,(me.y||0)+(wide?1.22:1.3),me.z);v.yaw=me.r+Math.sin(t*.35)*.22;v.pitch=.02;v.dist=wide?(where?2.5:3.1):(where?2.7:3.5);v.sx=wide?h.width/2:0;v.sy=wide?0:h.height/2;return}
  if(ov){v.tgt.set(W.MID.x,0,W.MID.z);v.dist=clamp(v.dist,34,125);v.pitch=clamp(v.pitch,.18,1.3);if(me.g)me.g.visible=true;for(const e of pls.values()){const q=W.SLOTS[e.dataset.i],c=W.screen(q.x,7.4,q.z,cw,ch);e.style.display=c?'':'none';if(c)e.style.transform=`translate(${c[0].toFixed(1)}px,${c[1].toFixed(1)}px) translate(-50%,-100%)`}return}
  if(where){v.tgt.set(me.x*.86,(me.y||0)+1.22,me.z*.86);v.dist=clamp(v.dist,1.6,6.5);const cd=W.camDist();if(me.g)me.g.visible=cd>.85;return}if(me.g)me.g.visible=true;
  const near=clamp(1-Math.hypot(me.x,me.z)/9,0,1);v.tgt.set(me.x*(1-.62*near),(me.y||0)+1.42,me.z*(1-.72*near)-.9*near)}

/* villas: each person has one, numbered in the order they checked in */
const vno=id=>villas.findIndex(v=>v.id===id)+1,vname=id=>id===uid||id==='me'?'Your villa':(villas.find(v=>v.id===id)?.n||'Someone')+'\u2019s villa';
let villaReady,villaGot;const villaList=new Promise(r=>villaGot=r);
let asked=false;async function checkIn(quiet){if(asked&&!quiet)return;asked=true;await Promise.race([villaList,new Promise(r=>setTimeout(r,9000))]);W.warm();if(!uid||!db){if(!uid)return;}
  const mineV=villas.find(v=>v.id===uid);if(mineV){if(mineV.n!==me.n)db.doc('villas/'+uid).set({n:me.n,t:mineV.t}).catch(()=>{});return}
  const no=villas.length+1;$('kno').textContent=no;$('kn').textContent=me.n;$('kd').textContent=new Date().toLocaleDateString([],{day:'numeric',month:'long',year:'numeric'});if(!quiet&&!document.querySelector('dialog[open]'))$('dkey').showModal();
  if(db)db.doc('villas/'+uid).set({n:me.n,t:Date.now()}).catch(()=>{if(quiet)tell('Your villa couldn\u2019t be saved. Check your connection and try again.');$('ke').textContent='Your villa is open, but it couldn\u2019t be saved to the list. Check your connection and try again.'})}
$('kf').onsubmit=e=>{e.preventDefault();$('dkey').close();travel(uid||'me')};
async function travel(to){if(moving||to===where)return;moving=true;village(false);const from=where;if(to&&to===uid&&db&&!villas.some(v=>v.id===uid))checkIn(true);held.clear();me.path=[];arrive=null;const c=$('hop');document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('hopt').textContent=to?vname(to):'The park';$('hopn').textContent=to?(vno(to)?'Villa '+vno(to):''):'';$('hopl').textContent='';c.hidden=false;sfx.door();await new Promise(r=>setTimeout(r,420));
  try{scene=to?await W.toVilla(s=>$('hopl').textContent='Furnishing the room, '+s):W.toPark();where=to;me.sit=0;if(to){me.x=1.15;me.z=.45;me.r=-.5;W.fix(me)}else{const g=W.go('villa:'+from);me.x=g?g.x:1.2;me.z=g?g.z:4.4;me.r=g?Math.atan2(g.x-g.look[0],g.z-g.look[1]):Math.PI}me.y=0;Object.assign(W.view,to?{yaw:-.62,pitch:.14,dist:3.7,sx:0,sy:0}:{yaw:me.r===Math.PI?0:me.r,pitch:.215,dist:10.4,sx:0,sy:0});size();camera(0);W.snap();stage.classList.toggle('in',!!to);placeButtons();pos();ambience();tell(to?(to===uid||to==='me'?'Welcome home.':'You are in '+vname(to)+'.'):'You are in the park.');count()}
  catch(e){console.error(e);tell('The villa didn\u2019t load. Check your connection and try again.')}
  await new Promise(r=>setTimeout(r,250));c.hidden=true;moving=false}
const pls=new Map();function plates(){const keep=new Set();if(ov)villas.slice(0,W.SLOTS.length).forEach((v,i)=>{let e=pls.get(v.id);if(!e){e=document.createElement('div');e.className='plate';$('tags').append(e);pls.set(v.id,e)}const n=[...others.values()].filter(o=>o.w===v.id).length;e.textContent=(v.id===uid?'My villa':v.n)+(n?' ('+n+' home)':'');e.dataset.i=i;keep.add(v.id)});for(const[k,e]of pls)if(!keep.has(k)){e.remove();pls.delete(k)}}
let ovBack=null;function village(on){if(on===ov||(on&&where))return;ov=on;ob.textContent=on?'Back to the park':'See all villas';if(on){ovBack={...W.view};Object.assign(W.view,{yaw:0,pitch:.62,dist:cw<700?112:82,sx:0,sy:0});tell(villas.length?'Tap a villa to visit it.':'Villas appear here as friends check in.')}else if(ovBack)Object.assign(W.view,{yaw:ovBack.yaw,pitch:ovBack.pitch,dist:ovBack.dist});plates()}
function placeButtons(){ob.textContent=where?'Visit a villa':ov?'Back to the park':'See all villas';vb.textContent=where&&where===(uid||'me')?'Go to the park':'My villa';const p=!!where;document.querySelectorAll('#acts [data-k]').forEach(b=>{const k=b.dataset.k;b.hidden=p?!['notes','board','radio','neon'].includes(k):k==='neon'});document.querySelector('#acts [data-k=notes]').textContent=p?'Guest book':'Notes';document.querySelector('#acts [data-k=board]').textContent=p?'Drawing table':'Drawing wall';$('nt').textContent=p?'Guest book, '+vname(where).toLowerCase():'Notes on the line';showNotes()}
function showVillas(op){const g=$('vl');g.textContent='';if(where){const b=document.createElement('button');b.textContent='The park';b.onclick=()=>travel('');g.append(b)}villas.forEach((v,i)=>{const b=document.createElement('button'),n=[...others.values()].filter(o=>o.w===v.id).length+(where===v.id?1:0);b.textContent='Villa '+(i+1)+', '+(v.id===uid?'yours':v.n)+(n?' ('+n+' inside)':'');b.disabled=v.id===where;b.onclick=()=>travel(v.id);g.append(b)});if(!villas.length)g.textContent='No one has checked in yet.';if(op)$('dvillas').showModal()}

$('crb').onclick=()=>{$('dvillas').close();$('dcredit').showModal()};
/* live link */
const EV=['say','em','fw','note','rad','spin','lit','lnk'];
function peers(c){for(const p of c.left){const o=others.get(p.peer);if(o){tell(o.n+' headed home.');gone(o);others.delete(p.peer)}seen.delete(p.peer)}
  for(const p of c.peers){if(p.sameTab){myPeer=p.peer;continue}if(p.kind==='agent')continue;const s=p.presence||{},n=text(s.n,18);if(!n||s.v!==4)continue;
    let o=others.get(p.peer);const fresh=!o;if(fresh){if(others.size>=40)continue;const x=num(s.p?.[0],-70,76,1),z=num(s.p?.[1],-82,66,4);o={x,z,y:W.height(x,z),tx:x,tz:z,r:0,mv:false,sit:0,l:[0]};others.set(p.peer,o)}
    else if(o.src===s)continue;
    const pw=o.w;o.w=typeof s.w==='string'?s.w.slice(0,80):'';if(!fresh&&pw!==o.w){o.x=num(s.p?.[0],-70,76,0);o.z=num(s.p?.[1],-82,66,0);o.sit=0;tell(o.n+(o.w?' went into '+(o.w===uid?'your villa':o.w===s.id?'their villa':'a villa'):' came back to the park')+'.')}o.src=s;o.n=n;o.l=goodLook(s.l);o.tx=num(s.p?.[0],-70,76,o.tx);o.tz=num(s.p?.[1],-82,66,o.tz);o.tr=num(s.r,-9,9,0);o.nsit=Number.isInteger(s.sit)&&s.sit>=0&&s.sit<16?s.sit:0;o.chai=s.chai?1:0;{const g=s.song,was=o.song?.id;o.song=g&&Number.isFinite(g.id)?{id:g.id,t:text(g.t,60)||'A song'}:null;if(o.song&&o.song.id!==was&&(!song||o.song.id>song.id)){if(song?.me)endSong();if(station)tune(0);song={id:o.song.id,t:o.song.t,n};showSong();tell(n+' is playing '+o.song.t+'.')}else if(!o.song&&was&&song?.id===was){fm.stop();song=null;showSong()}}
    const k=seen.get(p.peer)||{};for(const e of EV){const v=s[e];if(v&&typeof v==='object'&&v.i!==k[e]){k[e]=v.i;if(!fresh)act(e,v,o)}}seen.set(p.peer,k);
    if(fresh)tell(o.n+' is here.')}count()}
function glide(o,dt){const dx=o.tx-o.x,dz=o.tz-o.z,d=Math.hypot(dx,dz);if(o.nsit){if(d<1.6){o.x=o.tx;o.z=o.tz;o.sit=o.nsit}else o.sit=0}else o.sit=0;o.mv=!o.sit&&d>.06;if(o.mv){const f=d>7?1:Math.min(1,dt*(6+d*2));o.x+=dx*f;o.z+=dz*f;if(d>.12)o.r=Math.atan2(dx,dz)}else o.r=o.tr??o.r}
const alone=()=>{room=null;others.forEach(gone);others.clear();$('who').textContent='Live link is off. Reload the page'};
let evs=[];function showEvents(){const a=evs.some(Boolean)?evs:EVD;W.setEvents(a);if(!$('devents').open)a.forEach((v,i)=>$('ev'+i).value=v)}
$('ef').onsubmit=async e=>{e.preventDefault();if(!db){$('ee').textContent='The board didn\u2019t load. Reload the page.';return}const a=[0,1,2,3].map(i=>text($('ev'+i).value,26));try{await db.doc('live/events').set({e:a});$('devents').close()}catch{$('ee').textContent=NO}};
async function link(){const cl=window.hang;if(!cl?.use)return alone();
  cl.use('room').then(r=>{if(!r)return alone();room=r;r.onPeers(peers,alone);r.on?.('song',m=>{if(!m.sameTab&&joined&&song&&m.data?.s===song.id)fm.hear(m.data)},()=>{});if(joined)announce();count()}).catch(alone);
  try{const u=await cl.use('user');if(u){uid=await u.id();if(scene&&villas.length)W.setVillas(villas,uid);mine=await u.canEdit()??false}}catch{}
  try{db=await cl.use('db')}catch{}
  if(!db)villaGot();if(!db){$('ne').textContent='Notes didn\u2019t load. Reload the page.';$('be').textContent='The wall didn\u2019t load. Reload the page.';return}
  history();
  db.collection('notes').orderBy('t','desc').limit(200).onSnapshot(s=>{notes=s.docs.map(d=>{const v=d.data();return{id:d.id,f:text(v.f,18)||'Someone',to:text(v.to,24),x:typeof v.x==='string'?v.x.slice(0,280):'',c:Math.floor(num(v.c,0,4,0)),by:v.by,vi:typeof v.vi==='string'?v.vi:''}});showNotes()},()=>{$('ne').textContent='Notes stopped updating. Reopen the page to reconnect.'});
  db.collection('strokes').orderBy('t','desc').limit(600).onSnapshot(s=>{strokes=s.docs.map(d=>({id:d.id,...d.data()})).reverse();paintWall()},()=>{$('be').textContent='The wall stopped updating. Reopen the page to reconnect.'});
  let first=true;db.doc('live/radio').onSnapshot(s=>{if(first&&s.exists&&!station)tune(Math.floor(num(s.data().s,0,3,0)));first=false},()=>{});
  db.collection('villas').orderBy('t').limit(200).onSnapshot(s=>{villas=s.docs.map(d=>{const v=d.data();return{id:d.id,n:text(v.n,18)||'Someone',t:num(v.t,0,9e15,0)}}).sort((a,b)=>a.t-b.t||(a.id<b.id?-1:1));if(!s.metadata?.fromCache)villaGot();if(scene)W.setVillas(villas,uid);if($('dvillas').open)showVillas();if(ov)plates()},()=>villaGot());
  db.doc('live/events').onSnapshot(s=>{const e=s.exists?s.data().e:null;evs=Array.isArray(e)?e.slice(0,4).map(v=>text(v,26)):[];showEvents()},()=>{})}
var NO='That didn\u2019t save. Check your connection and try again.';

/* notes */
function showNotes(){const all=notes,mine0=mine;if(scene)W.setNotes(all.filter(n=>!n.vi),PAPER);{const notes=all.filter(n=>(n.vi||'')===where);const g=$('list');g.textContent='';if(!notes.length){g.textContent='Nothing here yet. Write the first one.';return}
  for(const n of notes){const e=document.createElement('div');e.className='note';e.style.background=PAPER[n.c];const b=document.createElement('b');b.textContent=n.to?'For '+n.to:'For everyone';const f=document.createElement('div');f.textContent='from '+n.f;e.append(b,n.x,f);
    if(mine||(uid&&n.by===uid)){const d=document.createElement('button');d.textContent='Take down';d.onclick=()=>{if(d.dataset.y){db.doc('notes/'+n.id).delete().catch(()=>$('ne').textContent=NO)}else{d.dataset.y=1;d.textContent='Sure? Tap again'}};e.append(d)}g.append(e)}}}
$('nf').onsubmit=async e=>{e.preventDefault();const x=$('ntx').value.trim().slice(0,280);if(!x||!db)return;$('ne').textContent='';try{await db.collection('notes').add({x,vi:where,to:text($('nto').value,24),f:me.n,by:uid,c:Math.floor(Math.random()*5),t:Date.now()});$('ntx').value='';$('nto').value='';send('em',{k:'love'})}catch{$('ne').textContent=NO}};

/* wall */
let ink=0,cur=null;const pad=$('pad'),px=pad.getContext('2d');
function stroke(c,s,k){const p=s.p;if(!Array.isArray(p)||p.length<2)return;c.strokeStyle=c.fillStyle=INK[s.c]||INK[0];c.lineWidth=(s.c===5?34:7)*k;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(p[0]*k,p[1]*k);if(p.length===2)c.lineTo(p[0]*k+.1,p[1]*k);for(let i=2;i+1<p.length;i+=2)c.lineTo(p[i]*k,p[i+1]*k);c.stroke()}
function paintWall(){const c=wall.getContext('2d');c.clearRect(0,0,640,400);strokes.forEach(s=>stroke(c,s,1));W.setWall(wall);if($('dboard').open)paintPad()}
function paintPad(){px.clearRect(0,0,1280,800);strokes.forEach(s=>stroke(px,s,2));if(cur)stroke(px,cur,2)}
INK.forEach((c,i)=>{const b=mk('inks','',()=>{ink=i;[...$('inks').children].forEach((x,j)=>x.setAttribute('aria-pressed',i===j))},i===5?'op':'sw');if(i===5)b.textContent='Eraser';else{b.style.background=c;b.setAttribute('aria-label','Ink '+(i+1))}b.setAttribute('aria-pressed',!i)});
const at=e=>{const r=pad.getBoundingClientRect();return[Math.round(clamp((e.clientX-r.left)/r.width,0,1)*640),Math.round(clamp((e.clientY-r.top)/r.height,0,1)*400)]};
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);cur={c:ink,p:at(e)};paintPad()};
pad.onpointermove=e=>{if(!cur||cur.p.length>1600)return;const[x,y]=at(e),n=cur.p.length;if(Math.hypot(x-cur.p[n-2],y-cur.p[n-1])>3){cur.p.push(x,y);paintPad()}};
pad.onpointerup=pad.onpointercancel=async()=>{if(!cur)return;const s={...cur,by:uid,t:Date.now()};cur=null;if(!db){strokes.push(s);return paintWall()}$('be').textContent='';try{await db.collection('strokes').add(s)}catch{$('be').textContent=NO}paintPad()};
$('undo').onclick=()=>{const i=strokes.findLastIndex(s=>s.by===uid);if(i<0)return;if(db)db.doc('strokes/'+strokes[i].id).delete().catch(()=>$('be').textContent=NO);else{strokes.splice(i,1);paintWall()}};
$('wipe').onclick=async()=>{const b=$('wipe');if(!b.dataset.y){b.dataset.y=1;b.textContent='Wipe everyone\u2019s drawing? Tap again';setTimeout(()=>{delete b.dataset.y;b.textContent='Wipe the wall'},4000);return}delete b.dataset.y;b.textContent='Wipe the wall';if(!db){strokes=[];return paintWall()}try{await db.wipe()}catch{$('be').textContent=NO}};


const size=()=>{const r=stage.getBoundingClientRect();cw=r.width;ch=r.height;if(cw>2&&ch>2)W.resize(cw,ch)};
/* start */
let last=0;
function frame(ms){requestAnimationFrame(frame);const dt=Math.min(.1,(ms-last)/1000||.016),t=ms/1000;last=ms;if(document.hidden||cw<2)return;if(joined&&!dressing)step(dt);for(const o of others.values()){if(!here(o)){if(o.g?.parent)o.g.removeFromParent();o.in=null;if(o.tag)o.tag.style.display='none';continue}glide(o,dt);draw(o,t,dt)}draw(me,t,dt);
  const k=clamp((Date.now()-bot.t0)/3200,0,1);bot.a=bot.from+(bot.to-bot.from)*(1-Math.pow(1-k,3));W.setBottle(bot.a);camera(t);W.render(dt,t,calm);soundscape(t)}
window.hang?.hot?.snapshot?.(()=>({v:4,w:where,j:joined,n:me.n,l:me.l,x:me.x,z:me.z,c:me.chai,say:$('say').value,ntx:$('ntx').value,nto:$('nto').value}));
async function start(d){const s=store.get(),ok=l=>Array.isArray(l)&&(l.length===LOOKS.length||l.length===LOOKS.length+1);me.n=text(d?.n||s?.n,18);me.l=ok(d?.l)?goodLook(d.l):ok(s?.l)?goodLook(s.l):[...(q=>q[Math.floor(Math.random()*q.length)][1])(READY[Math.random()<.5?0:1])];$('say').value=d?.say||'';$('ntx').value=d?.ntx||'';$('nto').value=d?.nto||'';
  try{await Promise.race([Promise.all(['40px Pacifico','40px "Patrick Hand"','800 40px Nunito'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))])}catch{}
  try{[scene]=await Promise.all([W.init(cv,s=>$('load').textContent=s),me.l[9]?readyCast(me.l[9]-1):ready(me.l[0])]);for(const b of[me.l[0],1-me.l[0]])ready(b).catch(()=>{});CAST.forEach((c,i)=>readyCast(i).catch(()=>{}))}catch(e){console.error(e);$('load').textContent=/\d{3}$|fetch/i.test(e?.message||'')?'The park didn\u2019t finish loading. Check your connection and reload the page.':'This browser can\u2019t show 3D. Try Chrome or Safari, up to date, with graphics acceleration on.';return}
  const ro=new ResizeObserver(size);ro.observe(stage);size();showNotes();showEvents();paintWall();placeButtons();W.setVillas(villas,uid);
  if((d?.v===3||d?.v===4)&&d.j&&me.n&&(ok(d.l)||ok(s?.l))){joined=true;me.chai=d.c?1:0;me.x=num(d.x,-70,76,1);me.z=num(d.z,-82,66,4);W.fix(me);joined=true;enter();if(d.w)travel(d.w)}else join();
  camera(0);W.snap();requestAnimationFrame(frame);$('cover').classList.add('off');setTimeout(()=>$('cover').remove(),900);link()}
if(window.hang?.hot?.ready)window.hang.hot.ready(start);else start(window.hang?.hot?.data);
