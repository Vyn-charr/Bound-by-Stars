'use strict';
const systemsList=['Engines','Shield','Lasers','Rockets'];
function factor(i){if(Flight.unlimitedOre)return Flight.bonus(i);const c=data.infusions?.[i];return c?1+Math.min(i===0?20:25,crystals[c.type][2])/100:1}
function travel(i=data.ship){return cruiser(i)&&!!data[i===6?'bastionTravel':'devTravel']}
function chargeRatio(){return !shMax()?clamp(data.heldShield??1,0,1):clamp(p.sh/shMax(),0,1)}
function requestMode(instant=false){
 if(data.death||dlg.open)return;
 if(!p.has("mode"))return msg('Configuration switch requires a cruiser');
 if(data.switchTime>0||data.switchCD>0)return;
 if(instant===true){applyCruiserMode();modeUI();return}
 data.switchTime=3;
 msg('Switching to '+(travel()?'Combat':'Travel')+' · 3 s');
 recordFlight();save();modeUI()
}
function switchTick(dt){
 if(data.switchCD>0)data.switchCD=Math.max(0,data.switchCD-dt-1e-12);
 if(!(data.switchTime>0)||!cruiser())return;
 data.switchTime-=dt;
 if(data.switchTime>1e-8)return;
 applyCruiserMode()
}
function applyCruiserMode(){if(net.enabled)net.action("mode");
 const charge=chargeRatio();
 data.switchTime=0;data.switchCD=10;data[data.ship===6?'bastionTravel':'devTravel']=!travel();
 data.heldShield=charge;p.sh=charge*shMax();launcherState();
 msg(travel()?'Travel · +27.5% speed · Shield offline · 5 lasers max':'Combat · Shield online · 15 lasers max');
 recordFlight();save()
}
function modeUI(){
 const active=travel(),wait=data.switchTime>0?data.switchTime:data.switchCD;
 for(const b of document.querySelectorAll('#configMode,.modeShortcut')){
  b.classList.toggle('on',active);
  const title=!cruiser()?'Cruisers only':(active?'Combat':'Travel')+' configuration · C instant · Click 3 s · 10 s cooldown';
  if(b.title!==title){b.title=title;b.setAttribute('aria-label',title)}
  if(wait>0&&cruiser())b.dataset.cd=(data.switchTime>0?'↻ ':'')+(Math.ceil(wait*10)/10).toFixed(1);
  else delete b.dataset.cd
 }
}
function driveSlots(i=data.ship){return data[i===6?'bastionDrives':'devDrives']??=Array(15).fill(1)}
function driveSpeed(i){return p.build.value(Entities.hulls[Entities.playerHull(i)],"speed")+(cruiser(i)?7*driveSlots(i).filter(Boolean).length:0)}
function drivePanel(){
 const box=$('drives');if(!box)return;
 const slots=driveSlots();
 function paint(){
  box.innerHTML=`<div class="fitTitle"><b>Generators</b><span>${cruise()} m/s · ${num(shMax())} SH</span></div>
  <div class="gunSlots">${slots.map((on,i)=>`<button data-drive="${i}" style="--metal:${on?'#76e8ff':'#a0f4be'}" title="Switch generator"><small>${i+1}</small>${on?'Engine':'Shield'}</button>`).join('')}</div>
  <div class="fitOps"><button data-preset="1">All engines</button><button data-preset="0">All shields</button></div>
  <small>Click a slot to switch · +7 m/s or +10,000 SH per generator</small>`;
  $('stats'+data.ship).textContent=num(shMax())+' shield · '+cruise()+' speed'
 }
 box.onclick=ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const ratio=chargeRatio();
  if(b.dataset.drive!==undefined){const i=+b.dataset.drive;slots[i]=1-slots[i]}
  else slots.fill(+b.dataset.preset);
  p.sh=ratio*shMax();recordFlight();save();paint()
 };paint()
}
function cruise(i=data.ship){return Flight.speed(driveSpeed(i),travel(i),factor(0))}
function drain(i,n){
 if(Flight.unlimitedOre)return;
 const c=data.infusions?.[i];if(!c||c.left===null)return;
 c.left-=n;if(c.left<=1e-8){data.infusions[i]=null;if(i===1)p.sh=Math.min(p.sh,shMax());save()}
}
function infuse(i,type,count){
 const old=data.infusions?.[i],ratio=chargeRatio();
 data.infusions??={};
 const left=old?.type===type?old.left:0;
 data.infusions[i]=count===0?null:{type,left:count===null||left===null?null:left+count*(i<2?60:1)};
 if(i===1)p.sh=ratio*shMax();
 recordFlight();save()
}
function upgradeLab(){
 if(data.death)return;
 if(Flight.unlimitedOre){
  const rows=systemsList.map((name,i)=>{
   const gem=crystals[i===0?3:5],disabled=i===1&&!shMax();
   return '<div class="socket"><div><b>'+name+'</b><small style="color:'+gem[1]+'">'+gem[0]+' +'+Math.round(100*(factor(i)-1))+'% · Unlimited'+(disabled?' · No active shield':'')+'</small></div></div>'
  }).join('');
  show('Mineral Lab',mineralMenu(1)+'<div id="lab"><div id="sockets">'+rows+'</div><div class="labHint">Maximum upgrades active. No cargo consumed.</div></div>','enrich');
  bindMineralMenu();
  return
 }
 show('Mineral Lab',mineralMenu(1)+`<div id="lab">
 <div class="fleetInfo"><canvas id="fitShip" width="240" height="240"></canvas><div><b>${models[data.ship]}</b><small>${cruiser()?'Cruiser · 5 s boost':(data.ship===3||data.ship===5)?'Top engines · 480 m/s':'Standard engines'}</small><div id="readout"></div></div></div>
 <div class="gems">${crystals.map(([name,color,bonus],i)=>`<button style="--ore:${color}" data-gem="${i}">${gemIcon(i)}${name}<b data-stock="${i}"></b><small>+${bonus}%</small></button>`).join('')}</div>
 <label>Units <input id="units" type="number" step="1" min="1" value="1"><input type="checkbox" id="endless"> Unlimited</label>
 <div id="sockets"></div>
 <div id="labNote" role="status"></div><div class="labHint">One unit lasts one minute or one attack. Engine bonus capped at 20%. Unlimited uses no cargo.</div></div>`,'enrich');
 bindMineralMenu();
 const img=shipArt(data.ship),canvas=$('fitShip');
 function paint(){if(img===devArt||img===ravenArt||img===bastionArt)return atlasPreview(canvas,img);const w=img.naturalWidth/8;canvas.getContext('2d').drawImage(img,6*w,0,w,w,0,0,240,240)}
 if(img.naturalWidth)paint();else img.addEventListener('load',paint,{once:true});
 let choice=3;
 function refresh(){
  $('readout').textContent=cruise()+' m/s  ·  Boost '+2*cruise()+' m/s';
  for(const node of $('lab').querySelectorAll('[data-gem]'))node.setAttribute('aria-pressed',String(+node.dataset.gem===choice));
  $('sockets').innerHTML=systemsList.map((label,i)=>{
   const c=data.infusions?.[i],gem=c&&crystals[c.type],n=c?.left;
   const val=[cruise()+' m/s',shMax()+' HP',num(laserFor(data.ship))+' ×1',num(rocketPower())+' damage'][i];
   const status=c?gem[0]+' +'+gem[2]+'% · '+(n===null?'∞':i<2?Math.floor(Math.ceil(n)/60)+'m '+Math.ceil(n)%60+'s':n+' left'):'Empty';
   return `<div class="socket"><div><b>${label} · ${val}</b><small style="color:${gem?gem[1]:'#87a2b9'}">${status}</small></div><button data-load="${i}">Load</button><button data-clear="${i}" aria-label="Clear ${label}" ${c?'':'disabled'}>×</button></div>`
  }).join('')
 }
 $('endless').onchange=()=>{$('units').disabled=$('endless').checked};
 $('lab').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  $('labNote').textContent='';
  const {gem,load,clear}=b.dataset;
  if(gem!==undefined)choice=+gem;
  if(clear!==undefined)infuse(+clear,choice,0);
  if(load!==undefined){
   const u=$('units');if(!$('endless').checked&&(!u.value||!u.reportValidity())){u.focus();return}
   if(!$('endless').checked){
    if(!Number.isSafeInteger(u.valueAsNumber)||u.valueAsNumber<1||hold()[choice]<u.valueAsNumber){$('labNote').textContent='Not enough '+crystals[choice][0]+' in cargo.';return}
    if(data.infusions?.[+load]?.type===choice&&data.infusions[+load].left===null){$('labNote').textContent='Already unlimited. Clear the slot first.';return}
    hold()[choice]-=u.valueAsNumber;updateHold()
   }
   infuse(+load,choice,$('endless').checked?null:u.valueAsNumber)
  }
  refresh()
 };refresh()
}
const num=value=>Math.ceil(value).toLocaleString('en-US');
const hullSpec=i=>Entities.hulls[Entities.playerHull(i)];
const hullFor=i=>hullSpec(i).hp+data.armor*10000;
const shieldFor=i=>travel(i)||!hullSpec(i).shield?0:Math.round((hullSpec(i).shield+data.armor*10000+(cruiser(i)?driveSlots(i).filter(v=>!v).length*10000:0))*factor(1));
function loadout(i){
 data.racks??={};
 const hull=Entities.hulls[Entities.playerHull(i)];
 const rack=data.racks[i]??=Array(p.build.value(hull,'lasers')).fill(4);
 p.build.racks.set(hull.id,rack);
 return rack
}
function laserFor(i,npc=true,roll=null){
 let total=0,used=0;
 for(const id of loadout(i)){
  if(!id)continue;
  if(travel(i)&&used++>=5)break;
  const gun=laserTypes[id],base=gun.damage+(npc?(gun.npc||0):0);
  // Only live volleys roll. Identical guns still get independent samples.
  total+=base*(roll ? 0.85+0.30*roll() : 1);
 }
 return Math.round(total*factor(2))
}
function refundGuns(pilot){
 const n=pilot.gun||0;
 if(n)pilot.cash+=100*n+35*n*(n-1);
 delete pilot.gun
}
for(const pilot of slots)if(pilot)refundGuns(pilot);
function fitting(){
 const rack=loadout(data.ship),box=$('fitting');let selected=0;
 function paint(){
  const damage=laserFor(data.ship),active=rack.map((id,j)=>id?j:-1).filter(j=>j>=0).slice(0,travel()?5:15);
  box.innerHTML=`<div class="fitTitle"><b>${models[data.ship]}</b><span>${active.length} / ${travel()?5:rack.length} lasers${travel()?" · Travel":""}</span></div>
  <div class="fitDmg"><span>Red ×1 <b>${num(damage)}</b></span><span>White ×4 <b>${num(4*damage)}</b></span><small>Average vs NPC · +${Math.round(100*(factor(2)-1))}% enrichment</small></div>
  <small>${travel()?"First 5 installed lasers active · Shield offline":"Each laser rolls independently"} · ±15% per shot</small>
  <div class="gunSlots">${rack.map((id,j)=>`<button class="${travel()&&id&&!active.includes(j)?'offline':''}" data-bay="${j}" aria-pressed="${selected===j}" style="--metal:${laserTypes[id].color}"><small>${String(j+1).padStart(2,'0')}</small>${laserTypes[id].name}</button>`).join('')}</div>
  <div class="fitTitle"><span>Slot ${selected+1} · Choose laser</span><small>∞ Free supply</small></div>
  <div class="gunShelf">${laserTypes.slice(1).map((w,j)=>`<button style="--metal:${w.color}" data-model="${j+1}" aria-pressed="${rack[selected]===j+1}"><b>${w.name}</b><small>${w.damage}${w.npc?' + 15 NPC':''}</small></button>`).join('')}</div>
  <div class="fitOps"><button data-fit="one">Remove</button><button data-fit="clear">Clear all</button><button data-fit="fill" ${rack[selected]?'':'disabled'}>Fill all · ${laserTypes[rack[selected]].name}</button></div>`;
  $('load'+data.ship).textContent=num(damage)
 }
 box.onclick=ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const {bay,model,fit}=b.dataset;
  if(bay!==undefined)selected=Number(bay);
  else{
   if(model!==undefined)rack[selected]=Number(model);
   if(fit==='one')rack[selected]=0;
   if(fit==='clear')rack.fill(0);
   if(fit==='fill')rack.fill(rack[selected]);
   if(!rack.some(Boolean))auto=false;
   recordFlight();save()
  }
  paint()
 };paint()
}

const rocketPower=()=>Math.round(3500*factor(3));
const hpMax=()=>hullFor(data.ship),shMax=()=>shieldFor(data.ship);
const hostileStats=Flight.hostileStats;
function heal(){p.hp=hpMax();p.sh=shMax()}heal();
