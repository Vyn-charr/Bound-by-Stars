function test010(){
let passed=0;
function check(x,title){if(!x)throw Error(title);passed++}
function tick(n){for(let i=0;i<n;i++)updateFlight(.025)}
function result(m){document.title=m;let el=document.createElement('pre');el.style.cssText='position:fixed;top:0;left:0;background:black;color:lime;font-size:18px;z-index:999999';el.textContent=m;document.body.append(el)}
try{
{
 const f=homeFleet({base,gate:chartGates[0][0],gates:chartGates,safe:()=>false,scheduleRandom:()=>.5});
 let launches=0;const step=()=>f.step(.25,[],[],ev=>{if(ev.kind==="departure")launches++},()=>{},()=>{},true);
 for(let i=0;i<72;i++)step();
 check(launches===1,"initial freighter");
 for(let i=0;i<Math.round((f.length/f.cruise+f.descent/2)*4)-1;i++)step();
 const saved=fleetView,oldPos={x:p.x,y:p.y};
 fleetView=f.snapshot(p);const cargo=fleetView.allies[0];
 check(cargo.landing>.3&&cargo.landing<.7&&cargo.fade===1,"freighter lift");
 Object.assign(p,{x:cargo.x-480,y:cargo.y});draw();fleetView=saved;Object.assign(p,oldPos);
 for(let i=0;i<1000&&f.snapshot(p,0).allies.length;i++)step();
 for(let i=0;i<1439;i++)step();
 check(launches===1,"wait after delivery");step();check(launches===2,"second freighter");
}
if(!data.pilot){$('callsign').value='Echo';$('registry').requestSubmit()}
{
 sector(0);const saved=fleetView;
 check(cargoArt.naturalWidth===4096&&cargoArt.naturalHeight===4096,'64 freighter views');
 for(const [role,ship] of [['Freighter',null],['Raven',5],['Panthera',3]]){
  const obj={role,ship,x:p.x+245,y:p.y,a:-Math.PI/2,fade:1,guns:[],wake:[]};
  fleetView={allies:[obj]};draw();
  check(enemyAt(obj)===obj,'click '+role);
  const box=document.getElementById('sky').getBoundingClientRect();
  aim.cursor={clientX:box.left+(obj.x-cam.x+shakeX)*box.width/cw,clientY:box.top+(obj.y-cam.y+shakeY)*box.height/ch};
  aim.held='Tab';scanAim(true);stopAim();check(target===obj,'Tab '+role);
  const n=shots.length;startFire();missile();check(!canAttack(obj)&&!auto&&shots.length===n,'friendly safety');
  obj.x=p.x+3000;check(!validLock(obj),'drop ally');clearLock()
 }
 fleetView=saved;aim.cursor=null
}

{
 {const old={x:p.x,y:p.y};Object.assign(p,foundry);draw();check(forgeArt.naturalWidth===4096&&visibleDocks.includes(foundry),"foundry visible");
 for(const rock of seam.filter(r=>r.clamped)){Object.assign(p,Flight.approach(rock));beginBore(rock);drillTick(.025);check(bore.active&&rock.grade===3,"foundry drill");const before=coreHold()[rock.i],ore=data.ore;
 for(let n=0;n<1125&&bore;n++){const u=Flight.drillTarget(rock,bore.age+.025);bore.x=u.x;bore.y=u.y;drillTick(.025)}
 check(!bore&&data.ore===ore+62&&coreHold()[rock.i]===before+1,'core payout');
 check(JSON.parse(localStorage.getItem(rosterKey)).slots[activeSlot].cores[rock.i]===before+1,'core saved');
 rock.cool=0;beginBore(rock);drillTick(.025);bore.heat=1;bore.depth=.98;endBore(false);
 check(data.ore===ore+62&&coreHold()[rock.i]===before+1,'fracture')}
 Object.assign(p,old)}
 const oldPos={x:p.x,y:p.y}; const v=seam[0];Object.assign(p,Flight.approach(v));beginBore(v);drillTick(.025);
 check(bore?.active&&!drillUI.hidden,'drill open');draw();check($('oreClass').getBoundingClientRect().top>=0,'drill title visible');check($('endBore').getBoundingClientRect().bottom<=innerHeight,'drill button visible');
 for(let i=0;i<645&&bore;i++){
 const u=Flight.drillTarget(v,bore.age+.025);
 bore.x=u.x;bore.y=u.y;drillTick(.025)
 }
 check(!bore&&v.cool>t&&drillUI.hidden,'spent and closed');draw();
 check(seam.every(r=>bitmap('assets/ore-bare-'+r.variant+'.webp').naturalWidth===1728),'bare sprites');
 const original=drillBeam;let seen=false;net.enabled=true;net.others=[{...Flight.approach(seam[2]),drill:2}];
 try{drillBeam=(ship,v)=>{seen=v===seam[2];original(ship,v)};paintDrillField();check(seen,"remote beam")}finally{drillBeam=original;net.enabled=false;net.others=[]}
 Object.assign(p,oldPos);
}
visibleDocks.length=0;visibleDocks.push({x:0,y:0,w:1000,h:700});
const levels=Array.from({length:701},(_,i)=>dockContrast({x:300+i,y:0}));
check(levels[0]===1&&levels[700]===0&&levels.slice(1).every((v,i)=>v<=levels[i]&&levels[i]-v<.004),'contrast');
visibleDocks.length=0;
check(!net.enabled,'offline');
for(let i=0;i<6;i++){
 sector(i);check(en.filter(x=>!x.dummy).length===48,'count '+i);
 check(en.filter(x=>x.k===3).length===Number(i===3||i===4),'boss '+i)
}
sector(0);Object.assign(p,start);heal();
const probe=en.find(e=>!e.dummy);
Object.assign(probe,{x:p.x+2999,y:p.y});check(validLock(probe),'2999');
target=probe;auto=true;probe.x=p.x+3000;check(!validLock(probe),'3000');tick(1);check(!target&&!auto,'drop');
toggleBox('radio',true);drawMinimap();check($('signal').textContent==='Listening…','idle');
$('soundTest').onclick();check(clips.length===3&&audible,'sound');pulseSound(p,3);$('soundTest').onclick();

check(convoy.next>=720&&convoy.next<=1320,'delay');
$('devButton').click();$('devKey').value='123';$('devForm').requestSubmit();check(!developer.active,'refused');
$('devKey').value='111';$('devForm').requestSubmit();check(developer.active,'auth');dlg.close();
dispatchEvent(new KeyboardEvent('keydown',{code:'F8'}));tick(50);
check(en.filter(e=>e.escort).length===7,'F8');
drawMinimap();check($('signal').textContent==='New event nearby','distant');
toggleBox('radio',false);broadcast('Muted');check(!$('msg').textContent.includes('Muted'),'muted');
toggleBox('radio',true);Object.assign(p,{x:1300,y:1400});drawMinimap();check($('orders').textContent.includes('0/6'),'near');
const [boss,...guards]=convoy.members;
check(boss.max===77500&&boss.maxShield===92500&&boss.low===10000&&boss.high===10000,'half');
check(guards.every(o=>o.k===1)&&guards.length===6,'guards');
choose(boss,false);tick(150);
check(!auto&&en.every(e=>!e.locked&&!e.pursuing),'2-1 lock alone is peaceful');clearLock();check(en.every(e=>!e.alert)&&p.hp===hpMax(),'peace');
const [a,c]=en.filter(e=>!e.dummy&&!e.escort);
Object.assign(a,{x:p.x+4599,y:p.y});Object.assign(c,{x:p.x+4601,y:p.y});
hit(guards[0],1);wingOrders(.01,false);
check(a.alert&&!c.alert&&convoy.members.every(e=>e.alert),'witness');
tick(5);check(p.hp<hpMax(),'fire');
const hp=boss.hp;
Object.assign(p,{x:boss.x+6800,y:boss.y});tick(1);check(boss.alert&&boss.pursuing,'track');
Object.assign(p,{x:boss.x+7000,y:boss.y});tick(1);check(!boss.alert&&!boss.provoked,'release');
Object.assign(p,{x:boss.x+100,y:boss.y});hit(boss,10);Object.assign(p,start);tick(1);check(!boss.alert,'safe');
hit(guards[0],999999);check(convoy.members.length===6&&!reinforcements.length,'no refill');
drawMinimap();check($('orders').textContent.includes('1/6'),'progress');
sector(1);drawMinimap();check($('signal').textContent==='Listening…','map');sector(0);check(en.filter(e=>e.escort).length===6,'return');
for(const e of [...convoy.members])hit(e,999999);
check(!convoy.members.length&&convoy.next>t+719,'reset');
convoy.next=t;tick(50);check(convoy.members.length===7,'scheduled');
convoy.depart=t;tick(2);check(!convoy.members.length,'expiry');
startConvoy();tick(50);Object.assign(p,{x:1350,y:1350});Object.assign(p,{x:gates[0].x-410,y:gates[0].y+70});sector(1,0);check(sectorSkies[1].naturalWidth===1672,'centauri');drawMinimap();draw();
for(const [w,h] of [[1920,1080],[1024,768],[3440,1440],[720,1280]]){
 const view=(x,y)=>centauriBodies(x,y,w,h,centauriFrame(w,h,x,y,16/9));
 const middle=view(W/2,H/2),corner=view(800,H-800);
 check(middle.mx>middle.px+middle.r&&middle.gap>10,'moon to right and sun clear');
 check(corner.gap<-10&&corner.r===middle.r,'eclipse and constant radius');
 for(const x of [-4200,W+4200])for(const y of [-4200,H+4200]){
  const [a,b,u,v]=centauriFrame(w,h,x,y,3840/2160);
  check(a<=.001&&b<=.001&&u+a>=w-.001&&v+b>=h-.001,'sky bounds')
 }
}
const radar=$('radar'),rect=radar.getBoundingClientRect();
function point(){radar.dispatchEvent(new PointerEvent('pointerdown',{button:0,clientX:rect.left+.5*rect.width,clientY:rect.top+.5*rect.height}))}
point();check(Math.abs(p.x-W*.5)<200&&Math.abs(p.y-H*.5)<200&&!dest,'move');
$('devButton').click();$('devCount').value='4';$('devPlace').click();point();check(en.filter(o=>o.testShip).length===4,'test group');
$('devButton').click();$('devClear').click();check(en.length===48,'cleanup');
desiredZoom=.001;tick(55);draw();check(flightZoom<.002,'deep zoom');
$('devButton').click();$('devLock').click();check(!developer.active&&flightZoom===minFlightZoom,'lock');
point();check(!!dest,'normal waypoint');dest=null;draw();
check(!rocks.length&&!deposits().length&&sectorRocks(2).length===240,'clear sector');
Object.assign(p,{x:800,y:H-800});draw();
check(sectorSheet(1).width>0,'radar');setTimeout(()=>result('PASS '+passed),480)
}catch(e){result('FAIL '+e.message+' '+e.stack.slice(0,180))}
}
