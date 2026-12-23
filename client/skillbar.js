'use strict';
const actions={
 redAmmo:['Red','laser',()=>ammo(0)],whiteAmmo:['White ×4','laser',()=>ammo(3)],
 emp:['EMP · 1,150 m · 2 s stun · 10 s cooldown','emp',useEMP],configMode:['Configuration · C','abilities',requestMode],launchRocket:['Rocket','rocket',missile],blueSalvo:['Volley launcher · V','launchers',useLauncher],driveBoost:['Boost','boost',boost],dock:['Interact','use',interact],bay:['Hangar','hang',hangar]
};
const groups={lasers:['redAmmo','whiteAmmo'],missiles:['launchRocket'],launchers:['blueSalvo'],systems:['driveBoost','dock','bay'],abilities:['configMode','driveBoost','emp']};
let group='',offset=0;
const icons=Object.fromEntries(quickSlots.slice(0,6).map(b=>[b.id,b.querySelector('svg').outerHTML]));
bar.addEventListener('dblclick',e=>{
 const key=e.target.closest('button[data-action]')?.dataset.action;
 if(e.button!==0||data.death||transit||dlg.open||!['redAmmo','whiteAmmo'].includes(key))return;
 e.preventDefault();ammo(key==='whiteAmmo'?3:0);laser();syncTray()
});
function ammo(i){if(data.battery!==i){data.battery=i;save()}syncTray()}
function glyph(key){if(key==='emp')return '<svg viewBox="0 0 24 24" style="color:#80eaff"><path d="M6 5a9 9 0 0 0 0 14M18 5a9 9 0 0 1 0 14M13 3l-6 10h5l-1 8 6-11h-5z"/></svg>';if(key==='blueSalvo')return '<svg viewBox="0 0 30 30" style="color:#91dfff"><path d="M5 18V10l2-3 2 3v8zm8-3V6l2-3 2 3v9zm8 3V10l2-3 2 3v8zM7 20v1m8-4v3m8 0v1"/>'+Array.from({length:5},(_,i)=>'<circle data-tube="'+i+'" cx="'+(3+i*6)+'" cy="26" r="2" style="stroke:#82cfff;stroke-width:1;fill:#09132a"/>').join('')+'</svg>';if(key==='configMode')return '<svg viewBox="0 0 24 24"><path d="M3 8h17l-5-5m6 13H4l5 5"/></svg>';return icons[actions[key][1]==='laser'?'battery':actions[key][1]]}
function syncLauncher(b){
 const m=launcherState(),cd=m.cd>0?m.cd.toFixed(1):'';
 if(cd){if(b.dataset.cd!==cd)b.dataset.cd=cd}else if(b.hasAttribute('data-cd'))delete b.dataset.cd;
 const state=[m.count,m.second,Flight.dual(data.ship,travel()),m.stock,m.loading].join('/');
 if(b.dataset.tubes===state)return;
 b.dataset.tubes=state;
 const dual=Flight.dual(data.ship,travel());
 for(const dot of b.querySelectorAll('[data-tube]')){
  dot.style.fill=+dot.dataset.tube<m.count?'#78eaff':'#09132a';
  let extra=dot.parentNode.querySelector('[data-second="'+dot.dataset.tube+'"]');
  if(!dual){extra?.remove();continue}
  if(!extra){
   extra=dot.cloneNode();extra.dataset.second=dot.dataset.tube;delete extra.dataset.tube;
   extra.setAttribute('cy','20');dot.parentNode.append(extra)
  }
  extra.style.fill=+dot.dataset.tube<m.second?'#78eaff':'#09132a'
 }
 b.title='Volley launcher · V · '+launcherReadout()+' loaded · '+(unlimitedRocketSupply?'∞':m.stock)+' in reserve · '+(m.loading?'Loading':m.count?'Fire':'Load')+' · 1,150 m';
 b.setAttribute('aria-label',b.title)
}
function syncTray(){
 for(const b of document.querySelectorAll('[data-action="emp"]')){
  if(empCD>.001)b.dataset.cd=empCD.toFixed(1);else if(b.hasAttribute('data-cd'))delete b.dataset.cd
 }
 for(const b of document.querySelectorAll('#driveBoost,[data-action="driveBoost"]')){
 b.classList.toggle('on',drive.on);b.title='Boost · '+Math.round(drive.energy*100)+'% · '+(drive.on?'On':'Off');
 }
 const singleButton=$('launchRocket');if(singleButton)singleButton.title='Rocket · Ctrl · '+(unlimitedRocketSupply?'∞':data.missiles);
 const launcherButton=$('blueSalvo');if(launcherButton)syncLauncher(launcherButton);
 if(group==='abilities'&&+$('choices').dataset.hull!==data.ship)tray(group);
 const white=data.battery===3;
 for(const b of quickSlots){
  const key=b.dataset.action;
  if(key==='blueSalvo'){syncLauncher(b);continue}
  if(key==='configMode'||key==='emp')continue;
  b.classList.toggle('on',key==='driveBoost'?drive.on:key==='whiteAmmo'?white:key==='redAmmo'?!white:false);
  b.classList.toggle('active',key==='driveBoost'&&drive.on);
  const cd=key==='launchRocket'?rktcd:0;
  if(cd>0)b.dataset.cd=cd.toFixed(1);else if(b.hasAttribute('data-cd'))delete b.dataset.cd;
  if(key==='launchRocket')b.title='Rocket · Ctrl · '+(unlimitedRocketSupply?'∞':data.missiles)
 }
 $('redAmmo')?.classList.toggle('on',!white);$('whiteAmmo')?.classList.toggle('on',white);
}
function tray(k){
 group=k;$('tray').hidden=!k;document.body.classList.toggle('fold',!k);
 for(const id in groups)$(id).classList.toggle('on',id===group);
 if(!k)return;
 const list=k==='abilities'&&!cruiser()?['driveBoost','emp']:groups[k],limit=10;
 if(k==='abilities')$('choices').dataset.hull=data.ship;
 offset=Math.max(0,Math.min(offset,list.length-limit));
 $('prev').hidden=$('next').hidden=false;$('prev').disabled=!offset;$('next').disabled=offset+limit>=list.length;
 $('choices').replaceChildren();
 for(const key of list.slice(offset,offset+limit)){
  const [name,source,run]=actions[key],b=document.createElement('button');b.id=key;b.innerHTML=glyph(key);b.title=name;b.setAttribute('aria-label',name);
  b.dataset.action=key;b.onclick=()=>run();b.title=name+' · Drag to a numbered slot';
  $('choices').append(b)
 }
 while($('choices').children.length<10)$('choices').append(blank());
 $('tray').animate([{opacity:0,transform:'translateY(17px) scale(.93)'},{opacity:1,transform:'none'}],{duration:170,easing:'ease-out'});
 syncTray()
}
const groupNames={lasers:'Lasers',missiles:'Rockets',launchers:'Rocket Launchers',systems:'Systems',abilities:'Ship Abilities'};
for(const k in groups)$(k).onclick=()=>{offset=0;
 if(k===group){
 const a=$('tray').animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(22px) scale(.7)'}],{duration:175});
 a.onfinish=()=>{if(group===k)tray('')};
 }else tray(k);$('selection').textContent=groupNames[group]||'Sections'};
$('prev').onclick=()=>{offset--;tray(group)};$('next').onclick=()=>{offset++;tray(group)};
window.addEventListener('resize',()=>tray(group));
function bindSlot(b,key){
 const act=Object.hasOwn(actions,key)?actions[key]:null;
 delete b.dataset.tubes;b.dataset.action=act?key:'';
 b.classList.toggle('modeShortcut',key==='configMode');
 b.classList.remove('active','on');delete b.dataset.cd;
 b.innerHTML=act?glyph(key):'';
 b.title=act?act[0]+' · Right-click to clear':'Drag a skill here';
 b.setAttribute('aria-label',b.dataset.key+' · '+b.title);
 b.onclick=e=>{if(act&&!data.death&&!transit)act[2]()};
 b.oncontextmenu=e=>{e.preventDefault();bindSlot(b,'');saveBar()};
}
function saveBar(){
 try{localStorage.setItem('ash.quick.v4',JSON.stringify(quickSlots.map(b=>b.dataset.action)))}catch{}
 syncTray()
}
const defaultBar=['redAmmo','whiteAmmo','launchRocket','driveBoost','blueSalvo','emp','','','',''];
let initialBar;
try{initialBar=JSON.parse(localStorage.getItem('ash.quick.v4'));
 if(!initialBar){
  initialBar=JSON.parse(localStorage.getItem('ash.quick.v3'));
  if(Array.isArray(initialBar)&&initialBar.length===10){
   const free=initialBar.indexOf('');
   if(initialBar[5]&&free>=0)initialBar[free]=initialBar[5];
   initialBar[5]='emp'
  }
 }}catch{}
if(!Array.isArray(initialBar)||initialBar.length!==10){
 initialBar=defaultBar.slice();
 try{
  const old=JSON.parse(localStorage.getItem('ash.quick.v2'));
  if(Array.isArray(old))for(const key of old){
   if(Object.hasOwn(actions,key)&&!initialBar.includes(key)&&!['dock','bay'].includes(key)){
    const index=initialBar.indexOf('');if(index>=0)initialBar[index]=key
   }
  }
 }catch{}
}
quickSlots.forEach((b,i)=>bindSlot(b,initialBar[i]));
let skillDrag=null;
function underPointer(el,e){
 const r=el.getBoundingClientRect();
 return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
}
function moveSkill(e){
 const d=skillDrag;if(!d||e.pointerId!==d.id)return;
 if(!d.ghost){
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<4)return;
  d.ghost=document.createElement('div');d.ghost.className='skillGhost';d.ghost.innerHTML=glyph(d.key);
  d.ghost.style.color=getComputedStyle(d.src.querySelector('svg')||d.src).color;
  document.body.append(d.ghost);d.src.classList.add('dragging')
 }
 d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';
 d.over?.classList.remove('dropSlot');
 d.over=quickSlots.find(b=>underPointer(b,e));d.over?.classList.add('dropSlot');
 d.clear=quickSlots.includes(d.src)&&!underPointer(bar,e)&&!d.over;
 d.ghost.classList.toggle('clearSkill',d.clear)
}
function finishSkillDrag(commit){
 const d=skillDrag;if(!d)return;skillDrag=null;
 d.ghost?.remove();d.over?.classList.remove('dropSlot');d.src.classList.remove('dragging');
 if(!d.ghost)return;
 const suppress=e=>{if(e.detail){e.preventDefault();e.stopImmediatePropagation()}};
 bar.addEventListener('click',suppress,true);
 setTimeout(()=>bar.removeEventListener('click',suppress,true),0);
 if(!commit)return;
 if(d.clear){bindSlot(d.src,'');saveBar();return}
 if(!d.over||d.over===d.src)return;
 if(quickSlots.includes(d.src))bindSlot(d.src,d.over.dataset.action);
 bindSlot(d.over,d.key);saveBar()
}
bar.addEventListener('dragstart',e=>e.preventDefault());
bar.addEventListener('pointerdown',e=>{
 const src=e.target.closest('button[data-action]');
 if(!src?.dataset.action||e.button!==0||!e.isPrimary||skillDrag)return;
 skillDrag={src,key:src.dataset.action,x:e.clientX,y:e.clientY,id:e.pointerId};
 if(e.isTrusted)src.setPointerCapture(e.pointerId)
});
window.addEventListener('pointermove',moveSkill,true);
window.addEventListener('pointerup',e=>{
 if(skillDrag?.id!==e.pointerId)return;
 moveSkill(e);finishSkillDrag(true)
},true);
for(const event of ['pointercancel','lostpointercapture'])window.addEventListener(event,e=>{
 if(skillDrag?.id===e.pointerId&&(!skillDrag.src.hasPointerCapture(e.pointerId)||event==='pointercancel'))finishSkillDrag(false)
},true);
window.addEventListener('blur',()=>finishSkillDrag(false));
$('lasers').click();layout();if(data.pilot){restorePilot();save()}else creator();

