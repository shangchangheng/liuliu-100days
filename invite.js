'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const live=$('#notice'),map=$('#map'),zoom=$('#zoomed'),photo=$('#photo'),shortcuts=$('#shortcuts');
let active=null,priorFocus,noticeTimer;
function toast(str){clearTimeout(noticeTimer);live.textContent=str;live.hidden=false;noticeTimer=setTimeout(()=>live.hidden=true,2600)}
function openOverlay(box){
 priorFocus=document.activeElement;
 active=box;box.hidden=false;
 document.body.style.overflow='hidden';box.querySelector('button').focus({preventScroll:true})
}
function closeOverlay(){
 if(!active)return;
 active.hidden=true;active=null;document.body.style.overflow='';
 if(priorFocus)priorFocus.focus({preventScroll:true});
}
all('[data-nav]').forEach(b=>b.onclick=()=>openOverlay(map));
all('.overlay').forEach(s=>s.onclick=e=>{if(e.target===s||e.target.closest('.close'))closeOverlay()});
all('.map-link').forEach(a=>a.addEventListener('click',closeOverlay));
const address='昆福大酒店（苏尚家园店） 江苏省苏州市昆山市迎宾东路869号3层';
async function copy(){
 let ok=false;
 try{await navigator.clipboard.writeText(address);ok=true}catch{
  const t=document.createElement('textarea');t.value=address;t.readOnly=true;t.style='position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(t);t.focus();t.select();t.setSelectionRange(0,t.value.length);
  try{ok=document.execCommand('copy')}catch{}t.remove()
 }
 if(ok)toast('酒店地址已复制');else{if(!active)openOverlay(map);toast('请长按上方地址复制')}
}
all('[data-copy]').forEach(b=>b.onclick=copy);
const buttons=all('[data-pic]'),hero=$('.heroPhoto'),large=hero.querySelector('img');
const hotels=buttons.map(b=>({src:b.querySelector('img').src,label:b.textContent.trim()}));
let list=hotels,idx=0,hotelIndex=0;
function choose(i){
 hotelIndex=(i+hotels.length)%hotels.length;
 const p=hotels[hotelIndex];large.src=p.src;large.alt=p.label;
 hero.setAttribute('aria-label','放大查看'+p.label);
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===hotelIndex?'true':'false'))
}
function show(i){
 idx=(i+list.length)%list.length;
 photo.src=list[idx].src;photo.alt=list[idx].label;
 $('.caption').textContent=photo.alt+(list.length>1?'　'+(idx+1)+' / '+list.length:'');
 $('.pager').hidden=list.length<2;
 if(list===hotels)choose(idx)
}
function view(arr,i){list=arr;show(i);openOverlay(zoom)}
const portrait=[{src:$('.portrait img').src,label:'六六 · 尚乐悠'}];
all('.portrait').forEach(b=>b.onclick=()=>view(portrait,0));
buttons.forEach((b,i)=>b.onclick=()=>choose(i));hero.onclick=()=>view(hotels,hotelIndex);
all('[data-step]').forEach(b=>b.onclick=()=>show(idx+Number(b.dataset.step)));
function swipe(el,fn){
 let x,y;el.addEventListener('touchstart',e=>{if(e.touches.length===1){x=e.touches[0].clientX;y=e.touches[0].clientY}else{x=null}},{passive:true});
 el.addEventListener('touchend',e=>{if(x==null)return;const a=e.changedTouches[0],dx=a.clientX-x,dy=a.clientY-y;
 if(Math.abs(dx)>45&&Math.abs(dx)>1.4*Math.abs(dy))fn(dx<0?1:-1);x=null},{passive:true})
}
swipe(zoom,d=>show(idx+d));swipe(hero,d=>choose(hotelIndex+d));
document.addEventListener('keydown',e=>{
 if(!active)return;
 if(e.key==='Escape')closeOverlay();
 if(active===zoom&&e.key==='ArrowRight')show(idx+1);
 if(active===zoom&&e.key==='ArrowLeft')show(idx-1);
 if(e.key==='Tab'&&active){
 const a=Array.from(active.querySelectorAll('button,a')).filter(b=>b.getClientRects().length),first=a[0],last=a[a.length-1];
 if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}
 if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}
 }
});
function bars(){shortcuts.hidden=$('#home').getBoundingClientRect().bottom>window.innerHeight*.45}
window.addEventListener('scroll',bars,{passive:true});window.addEventListener('resize',bars);bars();
const music=$('#sound');
let context,timer,audioOut,playing=false,next=0,step=0;
const song=[76,79,81,83,81,79,76,null,74,76,79,81,79,76,72,null,72,76,77,81,79,76,74,null,71,74,76,79,76,74,72,null];
const harmony=[[48,55,64],[45,52,60],[41,48,57],[43,50,59],[41,48,60],[40,47,55],[43,50,59],[48,55,60]];
function tone(midi,at,amp,life){
 const f=440*Math.pow(2,(midi-69)/12);
 for(const [mul,loud] of [[1,1],[2,.13],[3.01,.045]]){
 const osc=context.createOscillator(),g=context.createGain();osc.frequency.value=f*mul;
 g.gain.setValueAtTime(.00001,at);g.gain.exponentialRampToValueAtTime(amp*loud,at+.029);
 g.gain.exponentialRampToValueAtTime(.00001,at+life);
 osc.connect(g);g.connect(audioOut);osc.start(at);osc.stop(at+life+.01)
 }
}
function schedule(){while(next<context.currentTime+.7){
 const s=step%32;if(song[s])tone(song[s],next,.067,2.3);
 const chord=harmony[Math.floor(s/4)];if(s%4<3)tone(chord[s%4],next,.034,2.7);
 step++;next+=.52
}}
function stopMusic(){
 playing=false;clearInterval(timer);music.setAttribute('aria-pressed','false');music.setAttribute('aria-label','播放音乐');
 if(audioOut){audioOut.gain.setTargetAtTime(0,context.currentTime,.045);audioOut=null}
}
music.onclick=async()=>{
 if(playing){stopMusic();return}
 try{
 context=context||new (window.AudioContext||window.webkitAudioContext)();await context.resume();
 audioOut=context.createGain();audioOut.connect(context.destination);playing=true;step=0;next=context.currentTime+.04;
 schedule();timer=setInterval(schedule,240);music.setAttribute('aria-pressed','true');music.setAttribute('aria-label','暂停音乐')
 }catch{stopMusic();toast('当前浏览器暂时无法播放音乐')}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stopMusic()});
window.addEventListener('pagehide',()=>{stopMusic();closeOverlay()});
