'use strict';
let fleetView={allies:[]};
const localFleet=homeFleet({base,gates:chartGates,gate:chartGates[0][0],spawn,safe:sanctuary});
function fleetEvent(e){
 if(e.kind==='delivery'){
  data.cash+=e.amount;data.deliveries=(data.deliveries||0)+1;save();
  broadcast('Freighter delivered · +'+e.amount+' cr');return true
 }
 if(e.kind==='departure'){broadcast('Escort the Freighter to the Orbital Foundry');return true}
 if(e.kind==='allyKill'){if(dist(p,e)<1800)downShip(e);return true}
 if(e.kind!=='friendly')return false;
 if(dist(p,e)>2600)return true;
 const victim=en.find(v=>v.id===e.to)||{x:e.ex,y:e.ey};
 const duration=.17+dist(e,victim)*.00031;
 if(e.mount!=null){
  const h=fleetView.allies.find(q=>q.role==='Freighter');
  if(h){
   cargoYaw=projectedAngle(h.a);
   const pos=mountPoint(e.mount),a=projectedAngle(e.a);
   e={...e,x:h.x+pos.x+38*Math.cos(a),y:h.y+pos.y+26*Math.sin(a)-6}
  }
 }
 const white=e.ammo===3;
 fx.push({ports:[-4,4].map(s=>({x:e.x-s*Math.sin(e.a),y:e.y+s*Math.cos(e.a)})),
  victim,ex:e.ex,ey:e.ey,life:duration,duration,white,color:batteries[white?3:0].color});
 return true
}
function advanceTransit(dt){
 localFleet.step(dt,[],[],()=>{},()=>{},()=>{},true)
}
function advanceFleet(dt){
 const old=new Map(fleetView.allies.map(s=>[s.id,[s.x,s.y]]));
 if(z)advanceTransit(dt);else localFleet.step(dt,en,[p],fleetEvent,(e,quiet)=>{
  if(!quiet&&dist(e,p)<1900)downShip(e);
  if(target===e)clearLock();
  detachShip(e);en.splice(en.indexOf(e),1);
  if(!e.raid)reinforcements.push({wait:rand(5,10),boss:false})
 },()=>fleetEvent({kind:'delivery',amount:350}));
 fleetView=localFleet.snapshot(p,z);
 for(const s of fleetView.allies)if(dist(s,p)<Math.hypot(cw,ch)+520)flightFX(s,s.role==="Freighter"?cargoId:playerHull(s.ship),dt,...(old.get(s.id)||[s.x,s.y]))
}
// 64 orthographic views with independent turret sprites.
function cargoTexture(path,w,h){
 const tile=document.createElement('canvas');tile.width=w;tile.height=h;
 const q=tile.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(bitmap(path),0,0,w,h);return tile
}

const cargoArt=bitmap('assets/freighter.webp');
const cargoGuns=cargoTexture('assets/freighter-guns.png',1536,1152);
let cargoYaw=projectedAngle(Math.atan2(chartGates[0][0].y-base.y,chartGates[0][0].x-base.x));
function cargoPoint(x,y,z){
 return {x:x*Math.cos(cargoYaw)-y*Math.sin(cargoYaw),
  y:.695*(x*Math.sin(cargoYaw)+y*Math.cos(cargoYaw))-z*Math.sqrt(1-.695**2)}
}
function mountPoint(offset){
 return cargoPoint(offset,0,39)
}
function paintFreighter(s){
 cargoYaw=projectedAngle(s.a);
 if(!s.disabled&&!s.landing)trail(s,true,true);
 g.save();g.translate(s.x,s.y);
 if(!s.disabled&&!s.landing)drawEngines(s,cargoId,cargoYaw,true);
 atlasHull(g,cargoYaw,cargoLength,cargoArt);
 for(const gun of s.guns){
  const pos=mountPoint(gun.offset),a=projectedAngle(gun.a);
  const frame=Math.round(-a*24/Math.PI),i=(frame+48)%48;
  g.save();g.translate(pos.x,pos.y);
  g.scale(1,.695);g.rotate(a+frame*Math.PI/24);g.scale(1,1/.695);
  g.drawImage(cargoGuns,i%8*192,Math.floor(i/8)*192,192,192,-48,-48,96,96);
  g.restore();
  if(gun.kick>.08)glow(pos.x+38*Math.cos(a),pos.y+26*Math.sin(a)-6,10,batteries[0].color)
 }
 g.restore()
}
function dockPose(u){
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const h=smooth(u/.88);
 return {drop:70*h,size:1-.27*h,alpha:1-smooth((u-.32)/.49)}
}
function dockWarp(s,u,l){
 const h=Math.sin(Math.PI*u)**2;
 g.save();g.translate(s.x,s.y);g.scale(1,.695);g.rotate(projectedAngle(s.a));
 g.globalCompositeOperation='lighter';
 g.globalAlpha=.66*h;
 g.drawImage(arrivalHaze,-.86*l,-.54*l,1.72*l,1.08*l);
 const x=(.52-1.15*u)*l;
 g.translate(x,0);
 g.globalAlpha=.85*h;
 g.drawImage(arrivalHaze,-.19*l,-.62*l,.38*l,1.24*l);
 const beam=g.createLinearGradient(0,-.42*l,0,.42*l);
 for(const [f,c] of [[0,'#268eff00'],[.33,'#46bcffa8'],[.5,'#dcffff'],[.67,'#46bcffa8'],[1,'#268eff00']])beam.addColorStop(f,c);
 g.fillStyle=beam;g.fillRect(-1.1,-.42*l,2.2,.84*l);
 for(let j=0;j<14;j++){
  const f=(j*.618+u*1.4)%1,y=.35*l*Math.sin(j*17);
  g.globalAlpha=h*.54*Math.sin(Math.PI*f);
  stroke(l*f*.33,y,l*(f*.33+.045),y,'#90eaff',1.1)
 }
 g.restore()
}
function paintFleet(){
 for(const s of fleetView.allies){
  if(!visibleBase(s.x,s.y,s.role==='Freighter'?910:180))continue;
  const freighter=s.role==='Freighter';
  if(freighter)cargoYaw=projectedAngle(s.a);
  if(s.fade<1){
   if(freighter){
    for(const side of [-52,52]){
     const q=cargoPoint(-224,side,4);
     transitionLight(s.x+q.x,s.y+q.y,s.a,s.fade,118)
    }
   }else{
    const a=s.visual??s.a;
    transitionLight(s.x-45*Math.cos(a),s.y-45*Math.sin(a),a,s.fade,82)
   }
  }
  g.save();
  const u=s.landing||0;
  g.globalAlpha=s.fade*s.fade*(3-2*s.fade);
  if(u){
   const {size,drop,alpha}=dockPose(u);g.globalAlpha*=alpha;
   g.translate(s.x,s.y+drop);g.scale(size,size);
   g.translate(-s.x,-s.y);
  }
  if(freighter)paintFreighter(s);else{
   if(!u)trail(s,true,true);

   drawShip(s,true,true)
  }
  contactMarker(s,freighter?236:shipLengths[playerHull(s.ship)]*.56);
  if(u){dockWarp(s,u,freighter?cargoLength:shipLengths[playerHull(s.ship)]);g.restore();continue}
  g.translate(s.x,s.y+(freighter?204:69));g.scale(1/flightZoom,1/flightZoom);
  g.shadowColor='#000';g.shadowBlur=2;label(0,0,'◆ '+s.role,'#62b6ff');g.restore()
 }
}
