'use strict';
const failures=[];
// Only yaw changes. Momentum stays on the course at engine cutoff.
function failureAngle(q,u){
 return q.turn*u*(1.55-.55*u)
}
function downShip(e,own=false,seed){
 const ship=own?data.ship:e.ship;
 const cargo=e.role==="Freighter",id=cargo?cargoId:ship!=null?playerHull(ship):4+e.k;
 const v=Flight.drift(e);
 const key=seed??v.spinSeed;
 const turn=(key<.5?-1:1)*(12+8*(key*2%1))*Math.PI/180*clamp(Math.sqrt(125/shipLengths[id]),.68,1);
 const initial=e.visual??e.a??0;
 const q={...v,ship,k:e.k,own,age:0,disabled:true,visual:initial,initial,cargo,
  lift:e.lift||0,tilt:e.tilt||0,turn,length:shipLengths[id]};
 if(cargo)q.a=initial;
 if(cargo)q.guns=(e.guns??[-114,0,114].map(offset=>({offset}))).map(gun=>({offset:gun.offset,a:gun.a??initial,relative:(gun.a??initial)-initial,kick:0}));
 failures.push(q);
 return q
}
function stepFailures(dt){
 for(let i=failures.length-1;i>=0;i--){
  const q=failures[i],step=Math.min(dt,Flight.burnTime-q.age);
  q.age+=step;q.x+=q.vx*step;q.y+=q.vy*step;
  q.visual=q.initial+failureAngle(q,q.age/Flight.burnTime);
  if(q.cargo){q.a=q.visual;for(const gun of q.guns)gun.a=q.visual+gun.relative}
  if(q.own){p.x=q.x;p.y=q.y}
  if(q.age>=Flight.burnTime-1e-8){
   failures.splice(i,1);
   if(q.own||visibleBase(q.x,q.y,420))detonate(q,q.own)
  }
 }
}
function drawFailures(){
 for(const q of failures){
  if(!q.own&&!visibleBase(q.x,q.y,Math.max(q.length,220)))continue;
  const a=q.age,u=a/Flight.burnTime,l=q.length,co=Math.cos(projectedAngle(q.visual)+q.tilt),si=Math.sin(projectedAngle(q.visual)+q.tilt);
  const speed=Math.hypot(q.vx,q.vy),dx=speed>4?-q.vx/speed:-co,dy=speed>4?-q.vy/speed:-si;
  fireCloud??=plasmaTexture();
  g.save();burnTrail(q);
  if(q.cargo)paintFreighter(q);else drawShip(q,q.ship!=null,true);
  g.globalCompositeOperation='lighter';
  for(let i=0;i<3;i++){
   const f=a-i*.54;if(f<0)break;
   const heat=Math.min(1,f*7),side=i===1?.085:-.04,along=[-.23,.09,-.06][i];
   const x=q.x+l*(co*along-si*side),y=q.y+q.lift+.695*l*(si*along+co*side);
   const size=heat*(.068+.043*u)*l;
   glow(x,y,size*2.3,'#ff5912a0');
   for(let j=0;j<6;j++){
    const h=(f*2.55+j/6)%1,v=Math.sin(j*12+i+f*16)*size*.46*h,r=size*(.74+.42*h);
    g.save();g.translate(x+dx*h*size*1.85-dy*v,y+dy*h*size*1.85+dx*v);
    g.rotate(j*2.4+f*(j%2?3:-3));g.globalAlpha=heat*(1-h)**1.7*.76;
    g.drawImage(fireCloud,-r,-r,2*r,2*r);g.restore()
   }
   for(let j=0;j<5;j++){
    const h=(f*1.9+j*.2)%1,angle=Math.atan2(dy,dx)+Math.sin(17*j+i)*.92;
    const vx=Math.cos(angle)*size,vy=Math.sin(angle)*size;
    g.globalAlpha=(1-h)*heat;
    stroke(x+vx*h*4,y+vy*h*4,x+vx*h*4.5,y+vy*h*4.5,'#ffad50',1.3)
   }
   g.globalAlpha=1
  }
  g.restore()
 }
}
