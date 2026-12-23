'use strict';
function bitmap(src){return flightImages.get(src)}
// Orthographic 39° azimuth, 22° elevation. Projected heights and
// occlusion padding are baked alongside the side-view textures.
const visibleDocks=[];
const scenery=[{"w": 2080, "h": 1047.558, "layers": [["side-0-1", -981.047, -59.709, 1949.244, 549.477, -1.2], ["side-0-2", -963.663, -294.767, 1943.953, 770.93, 0], ["side-0-3", -938.721, -291.744, 1077.791, 492.035, 1.4], ["side-0-4", -888.081, -489.012, 921.337, 513.198, 2.9]]}, {"w": 1360, "h": 728.258, "layers": [["side-1-1", -632.473, -142.581, 1264.946, 486.237, -1.2], ["side-1-2", -644.903, -306.366, 1289.806, 559.355, 0], ["side-1-3", -425.548, -283.699, 936.645, 363.398, 1.4], ["side-1-4", -402.882, -342.925, 891.312, 344.387, 2.9]]}, {"w": 1140, "h": 802.903, "layers": [["side-2-1", -541.194, 128.097, 814.548, 248.839, -1.2], ["side-2-2", -524.032, -295.419, 979.419, 643.548, 0], ["side-2-3", -468.871, -119.516, 1010.065, 372.032, 1.4], ["side-2-4", -374.484, -376.323, 875.226, 497.677, 2.9]]}, {"w": 704, "h": 544, "layers": [["side-3-1", -335.333, 69.333, 670.667, 188.667, -1.2], ["side-3-2", -337.333, -202, 675.333, 440, 0], ["side-3-3", -337.333, -177.333, 674.667, 330, 1.4], ["side-3-4", -249.333, -258, 511.333, 280, 2.9]]}, {"w": 866, "h": 539.61, "layers": [["side-4-1", -132.032, 39.364, 194.358, 218.14, -1.2], ["side-4-2", -414.138, -257.504, 828.277, 439.561, 0], ["side-4-3", -149.254, -141.873, 299.328, 186.977, 1.4], ["side-4-4", -113.991, -243.563, 227.981, 185.337, 2.9]]}, {"w": 608, "h": 491.121, "layers": [["side-5-1", -226.273, 121.773, 451.394, 112.273, -1.2], ["side-5-2", -230.303, -123.5, 460.606, 344.879, 0], ["side-5-3", -216.485, -97.591, 432.97, 242.97, 1.4], ["side-5-4", -96.727, -233.47, 263.121, 233.182, 2.9]]}, {"w": 626, "h": 505.661, "layers": [["side-6-1", -265.576, 107.001, 529.373, 133.973, -1.2], ["side-6-2", -270.911, -192.365, 541.822, 417.333, 0], ["side-6-3", -269.133, -136.641, 538.265, 286.324, 1.4], ["side-6-4", -221.708, -240.974, 443.417, 268.54, 2.9]]}, {"w": 86, "h": 69.482, "layers": [["side-7-1", -18.039, -32.014, 36.078, 64.028, 0]]}];
const navArt=Array.from({length:9}).map((_,i)=>bitmap('assets/nav-'+i+'.webp'));
for(const sheet of scenery){
 for(const layer of sheet.layers)layer[0]=bitmap('assets/'+layer[0]+'.webp')
}
// Keep decoded, display-sized port layers resident. Move them independently.
function preparePort(){
 for(const layer of scenery[0].layers){
  const [im,,,w,h]=layer;
  const c=document.createElement('canvas');
  c.width=Math.min(im.naturalWidth,Math.ceil(w*1.5));c.height=Math.min(im.naturalHeight,Math.ceil(h*1.5));
  const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(im,0,0,c.width,c.height);layer.push(c)
 }
}
function paintLayers(id,x,y){
 const sheet=scenery[id],vx=Math.tanh((x-p.x)/850),vy=Math.tanh((y-p.y)/720);
 if(id<7)visibleDocks.push({x,y,w:sheet.w,h:sheet.h});
 if(sheet.layers.some(a=>!a[0].naturalWidth)){
  const preview=navArt[id];
  if(preview.naturalWidth)g.drawImage(preview,-sheet.w/2,-sheet.h/2,sheet.w,sheet.h);
  return
 }
 g.imageSmoothingQuality='low';
 for(const [im,u,v,w,h,shift,ready] of sheet.layers){
  g.drawImage(ready||im,u+vx*shift,v+vy*shift*.72,w,h)
 }
 // Existing dock lights only. Coordinates are in the plane of each deck.
 if(id===0||id===2){
  g.save();g.globalCompositeOperation='lighter';
  if(id===0){
   for(const [a,b,u,v] of Flight.lanes){
    const dx=u-a,dy=v-b,len=Math.hypot(dx,dy);
    // Project the last three pairs of physical lamps (.53 + 2.05n)
    // along the same centerline as the flight path, starting at model x=1.
    const unit=59.65,last=Math.floor((len/unit-.98)/2.05);
    for(let j=0;j<3;j++){
     const f=((last-j)*2.05-.47)*unit/len;
     const pulse=Math.max(0,Math.cos(t*3+j*1.15))**5;
     for(const side of [-1,1])glow(a+dx*f+side*32.26,b+dy*f-side*14.92-9.4,9+pulse*8,'#439efb66')
    }
   }
  }else{
   for(const [a,b] of [[-214,84],[10,152]])glow(a,b,76+3*Math.sin(t*1.2),'#186fff36')
  }
  g.restore()
 }
}
function structure(id,anchor,drift,caption){
 const x=p.x+(anchor.x-p.x)*dockDepth,y=p.y+(anchor.y-p.y)*dockDepth;
 const sheet=scenery[id];
 if(!visibleBase(x,y,Math.max(sheet.w,sheet.h)*.6))return;
 g.save();g.translate(x,y);stationMotion(id,drift);
 paintLayers(id,x,y);
 g.restore();
 if(caption)label(x,y+sheet.h*.5+24,caption,'#b6d7f6')
}
function station(){
 const x=p.x+(base.x+portShift-p.x)*dockDepth,y=p.y+(base.y-p.y)*dockDepth;
 if(!visibleBase(x,y,scenery[0].w/2+80))return;
 g.save();g.translate(x,y);stationMotion(0,8);paintLayers(0,x,y);
 g.restore();label(x-348,y+scenery[0].h/2+26,'ASHHARR  •  ORBITAL PORT','#d5ecff');
}
function observation(){structure(1,watchPost,10)}
function battleStation(){structure(2,academy,9,atAcademy(p)?'BASTION   /   [H] HANGAR   ·   [E] DOCK':'BASTION   /   BATTLE STATION')}
function satelliteView(b,i){structure(3+i,b,12,b.name.toUpperCase())}

// Ambient departures live in the port's coordinate system. They are never
// inserted into the combat, player, navigation or collision lists.
const departingShips=[];
const portTraffic=new Map(),localSchedule=Math.floor(Math.random()*65536);
function departures(){
 departingShips.length=0;
 const clock=net.enabled&&net.portClock!=null?net.portClock+(performance.now()-net.portStamp)/1000:t;
 const epoch=Math.floor(clock/12),seed=net.portSeed??localSchedule;
 const ox=p.x+(base.x+portShift-p.x)*dockDepth,oy=p.y+(base.y-p.y)*dockDepth;
 for(const key of portTraffic.keys())if(key<epoch-1||key>epoch)portTraffic.delete(key);
 for(let k=epoch-1;k<=epoch;k++){
  if(k<0)continue;
  const age=clock-12*k-.8-noise(k+seed,12,155)*4;
  if(age<0||age>14)continue;
  const ship=[3,6,5][Math.floor(noise(k+seed,5,347)*3)];
  const [x0,y0,x1,y1]=Flight.lanes[Math.floor(noise(k+seed,7,321)*3)];
  const length=Math.hypot(x1-x0,y1-y0),run=ship===6?5.3:4.15;
  const along=Math.min(1,age/run),out=Math.max(0,age-run),speed=1.84*length/run;
  const d=length*(.16*along+.84*along*along)+speed*out;
  const turn=(noise(k+seed,3,245)-.5)*1.6,curve=turn*speed*(out-1.8*(1-Math.exp(-out/1.8)));
  const x=x0+(x1-x0)*d/length,y=y0+(y1-y0)*d/length+curve-10*along;
  if(!visibleBase(ox+x,oy+y,480)&&target!==portTraffic.get(k)?.contact)continue;
  let e=portTraffic.get(k);
  const heading=Math.atan2((y1-y0)/length+turn*(1-Math.exp(-out/1.8)),(x1-x0)/length);
  if(!e||age-e.age>.18||age<e.age){
   e={ship,x,y,visual:heading,wake:[],age,contact:e?.contact||{}};portTraffic.set(k,e)
  }
  const lastX=e.x,lastY=e.y,dt=age-e.age;
  Object.assign(e,{x,y,a:heading,age,moving:true});
  flightFX(e,playerHull(ship),dt,lastX,lastY);
  g.save();g.translate(ox,oy);stationMotion(0,8);
  g.globalAlpha=clamp(Math.min(age/1.3,(14-age)/1.9),0,1);
  const size=.67*(.52+.23*along+.085*Math.min(out,1));
  const model=g.getTransform(),pt=model.transformPoint({x,y}),scale=flightZoom*Math.min(devicePixelRatio||1,2);
  const turnAngle=Math.atan2(model.b,model.a);
  const contact=Object.assign(e.contact,{ship,role:models[ship],portScale:size,fade:g.globalAlpha,
   x:cam.x-shakeX+pt.x/scale,y:cam.y-shakeY+pt.y/scale,visual:e.visual+turnAngle,tilt:e.tilt,lift:e.lift});
  departingShips.push(contact);
  g.translate(x,y);g.scale(size,size);g.translate(-x,-y);
  trail(e,true,true);drawShip(e,true,true);g.restore();contactMarker(contact,size*shipLengths[playerHull(ship)]*.6)
 }
}
const rockMix=document.createElement('canvas');
rockMix.width=rockMix.height=144;
const rockCtx=rockMix.getContext('2d');
function rotatingRock(v,spent){
 const art=bitmap('assets/ore-'+(spent?'bare-':'spin-')+v.variant+'.webp');
 if(!art?.naturalWidth)return;
 const now=net.enabled&&net.portStamp?net.portClock+(performance.now()-net.portStamp)/1000:t;
 const step=(v.phase+now*v.rate)%96,frame=Math.floor(step),blend=step-frame;
 rockCtx.clearRect(0,0,144,144);rockCtx.globalCompositeOperation='lighter';
 for(let j=0;j<2;j++){
  const n=(frame+j)%96;
  rockCtx.globalAlpha=j?blend:1-blend;
  rockCtx.drawImage(art,n%12*144,Math.floor(n/12)*144,144,144,0,0,144,144)
 }
 const size=v.r*1.12;
 g.save();g.rotate((v.id%2?1:-1)*step*Math.PI/48);
 g.drawImage(rockMix,-size,-size,size*2,size*2);g.restore()
}
