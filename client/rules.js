'use strict';
// Coordinates follow the orthographic station render, one preview pixel = 10 m.
const yardScale=.85;
const yardNav=(()=>{
 // Trace the opaque sections separately so empty notches remain flyable.
 const corner=[
  [[48,188],[78,181],[136,187],[155,213],[127,256],[77,241]],
  [[123,201],[216,201],[216,229],[123,229]],
  [[114,251],[135,240],[165,289],[149,307]]];
 const south=[
  [[254,445],[270,436],[298,479],[282,494]],
  [[278,481],[297,469],[320,524],[320,567],[299,561]]];
 const reflect=a=>a.map(poly=>poly.map(([x,y])=>[640-x,y]).reverse());
 const hulls=[...corner,...reflect(corner),...south,...reflect(south),
 [[246,296],[273,259],[310,228],[330,228],[367,259],[394,296],[387,330],[351,361],[327,366],[313,366],[289,361],[253,330]]];
 const nodes=[],walls=hulls.map(p=>{
  const raw=p.map(([x,y])=>[14400+(x-320)*10*yardScale,9600+(y-320)*10*yardScale]);
  // Offset the rendered hull by a ship clearance, including its convex corners.
  const normals=raw.map(([x,y],i)=>{
   const [a,b]=raw[(i+1)%p.length],d=Math.hypot(a-x,b-y);
   return [(b-y)/d,(x-a)/d]
  });
  const verts=raw.map(([x,y],i)=>{
   const [u,v]=normals[i],[a,b]=normals[(i+p.length-1)%p.length],k=24/(1+a*u+b*v);
   return [x+(a+u)*k,y+(b+v)*k]
  });
  const edges=verts.map(([x,y],i)=>{
   const [a,b]=verts[(i+1)%p.length],l=Math.hypot(a-x,b-y);
   return {x,y,u:(b-y)/l,v:(x-a)/l}
  });
  edges.forEach(({x,y,u,v},i)=>{
   const prev=edges[(i+p.length-1)%p.length],k=22/(1+prev.u*u+prev.v*v);
   nodes.push([x+k*(prev.u+u),y+k*(prev.v+v)])
  });
  return edges
 });
 // A recovery point must clear the whole union, including overlapping towers.
 const faces=walls.flat(),buffer=8;
 const outside=(x,y,pad)=>walls.every(poly=>poly.some(e=>(x-e.x)*e.u+(y-e.y)*e.v>=pad-1e-6));
 function corners(pad){
  const points=[];
  for(const a of faces)for(const b of faces){
   const det=a.u*b.v-a.v*b.u;if(det<1e-7)continue;
   const A=a.x*a.u+a.y*a.v+pad,B=b.x*b.u+b.y*b.v+pad;
   const x=(A*b.v-B*a.v)/det,y=(B*a.u-A*b.u)/det;
   if(outside(x,y,pad))points.push({x,y})
  }
  return points
 }
 const safeCorners=corners(buffer),escapeCorners=corners(.1);
 function push(p,pad=.1,from=null){
  if(Math.abs(p.x-14400)>3100||Math.abs(p.y-9600)>3100||outside(p.x,p.y,from?pad:0))return p;
  // A click on solid plating should stop on the facing side.
  if(from&&outside(from.x,from.y,pad)){
   const dx=p.x-from.x,dy=p.y-from.y;
   const gap=limit(from.x,from.y,dx,dy,1,pad+1e-7);
   return {x:from.x+dx*gap,y:from.y+dy*gap}
  }
  let X,Y,best=Infinity;
  function consider(x,y){
   const d=(x-p.x)**2+(y-p.y)**2;
   if(d<best&&outside(x,y,pad)){best=d;X=x;Y=y}
  }
  for(const e of faces){
   const d=pad-(p.x-e.x)*e.u-(p.y-e.y)*e.v;
   consider(p.x+d*e.u,p.y+d*e.v)
  }
  for(const q of pad===buffer?safeCorners:escapeCorners)consider(q.x,q.y);
  p.x=X;p.y=Y;return p
 }
 // Route selection and movement must agree even for rays grazing a vertex.
 function clear(x,y,X,Y){
  if(x===X&&y===Y)return outside(x,y,0);
  return limit(x,y,X-x,Y-y,1)===1
 }
 const spots=nodes.filter(([x,y])=>clear(x,y,x,y));
 const graph=spots.map(([x,y])=>spots.flatMap(([a,b],i)=>clear(x,y,a,b)?[[i,Math.hypot(x-a,y-b)]]:[]));
 const cache=new Map();
 function via(x,y,X,Y){
  const key=X+','+Y;
  let cost=cache.get(key);
  if(!cost){
   cost=spots.map(([a,b])=>clear(a,b,X,Y)?Math.hypot(X-a,Y-b):Infinity);
   const seen=new Set();
   while(true){
    let v=-1,min=Infinity;
    cost.forEach((n,i)=>{if(n<min&&!seen.has(i)){v=i;min=n}});
    if(v<0)break;
    seen.add(v);
    for(const [i,d] of graph[v])cost[i]=Math.min(cost[i],min+d)
   }
   if(cache.size>64)cache.clear();cache.set(key,cost)
  }
  let point=[X,Y],best=Infinity;
  spots.forEach(([a,b],i)=>{
   const d=Math.hypot(x-a,y-b);
   if(d>.01&&d+cost[i]<best&&clear(x,y,a,b)){point=[a,b];best=d+cost[i]}
  });
  return point
 }
 // Forward ray clipped against convex walls. Never brake for a wall behind the ship.
 function limit(x,y,dx,dy,travel,pad=0){
  if(!travel||(!dx&&!dy)||Math.max(x,x+dx*travel)<11500||Math.min(x,x+dx*travel)>17300||Math.max(y,y+dy*travel)<8000||Math.min(y,y+dy*travel)>12400)return travel;
  let gap=travel;
  outer:for(const poly of walls){
   let lo=0,hi=gap;
   for(const e of poly){
    const a=(x-e.x)*e.u+(y-e.y)*e.v-pad+1e-7,b=dx*e.u+dy*e.v;
    if(Math.abs(b)<1e-9){if(a>=-1e-6)continue outer;continue}
    if(b<0)lo=Math.max(lo,-a/b);else hi=Math.min(hi,-a/b);
    if(lo>=hi)continue outer
   }
   gap=lo
  }
  return gap
 }
 // Find the closest permitted displacement in 2D. A projection on one
 // boundary or the intersection of two is sufficient, regardless of wall order.
 function slide(X,Y,contacts){
  let best=Infinity,result;
  function candidate(x,y){
   const cost=(X-x)**2+(Y-y)**2;
   if(cost>=best||contacts.some(c=>x*c.u+y*c.v<c.min-1e-8))return;
   best=cost;result=[x,y]
  }
  candidate(X,Y);
  if(best===0)return result;
  for(let i=0;i<contacts.length;i++){
   const a=contacts[i],delta=a.min-a.u*X-a.v*Y;
   candidate(X+delta*a.u,Y+delta*a.v);
   for(let j=0;j<i;j++){
    const b=contacts[j],det=a.u*b.v-a.v*b.u;
    if(Math.abs(det)>1e-8)candidate((a.min*b.v-b.min*a.v)/det,(a.u*b.min-b.u*a.min)/det)
   }
  }
  return result
 }
 function glide(x,y,X,Y,dt,auto,remaining){
  if(Math.abs(x-14400)>3100||Math.abs(y-9600)>3100)return [X,Y];
  const speed=Math.hypot(X,Y);
  if(auto&&speed){
   // The route has already cleared the segment. Don't brake for a wall
   // beyond a turning point or for a tangent on a different face.
   const k=limit(x,y,X,Y,1);
   if(k===1){
    // Ease into a close stop without slowing to zero before reaching it.
    if(remaining<165){
     const gap=limit(x,y,X/speed,Y/speed,165);
     if(gap<165){
      const scale=Math.min(1,dt*8*Math.max(remaining,gap,buffer)/speed);
      return [X*scale,Y*scale]
     }
    }
    return [X,Y]
   }
  }
  const contacts=[];
  for(const poly of walls){
   let gap=-Infinity,face;
   for(const e of poly){
    const d=(x-e.x)*e.u+(y-e.y)*e.v;
    if(d>gap){gap=d;face=e}
    if(gap>165)break
   }
   if(gap>165||gap<-.0001)continue;
   // At a convex tip either separating face is valid. Let the pilot
   // leave on the open side even when the other normal opposes thrust.
   if(gap<=buffer&&speed){
    const exit=poly.find(e=>(x-e.x)*e.u+(y-e.y)*e.v>=0&&X*e.u+Y*e.v>=Math.min(buffer,speed*.5));
    if(exit){contacts.push({u:exit.u,v:exit.v,min:0});continue}
   }
   const distance=gap-buffer;
   const min=distance<0?-distance*(1-Math.exp(-5*dt)):-Math.min(distance,dt*8*distance);
   contacts.push({u:face.u,v:face.v,min})
  }
  if(contacts.length){
   // If buffers overlap, give up the soft margin before blocking free motion.
   [X,Y]=slide(X,Y,contacts)??slide(X,Y,contacts.map(c=>({...c,min:Math.min(0,c.min)})))??[0,0]
  }
  const k=limit(x,y,X,Y,1);
  return [X*k,Y*k]
 }
 return {clear,push,via,glide,walls,buffer}
})();
const Flight = {
 burnTime:2,
 drift(e){
  return {x:e.x,y:e.y,a:e.a,k:e.k,ship:e.ship,role:e.role,spinSeed:e.spinSeed??Math.random(),vx:e.velocity?.x??e.vx??0,vy:e.velocity?.y??e.vy??0}
 },
 foundry(){return {x:14400,y:9600,w:6400*yardScale,h:6400*yardScale,radius:3250*yardScale,scale:yardScale}},
 walls:yardNav.walls,
 move(z,x,y,dx,dy,drive,ship,dt,speed,d,auto=false){
  const trial={on:drive.on,energy:drive.energy},r=this.step(trial,ship,dt,speed,d);
  const [X,Y]=z===0?yardNav.glide(x,y,dx*r,dy*r,dt,auto,d):[dx*r,dy*r];
  const length=Math.hypot(X,Y);
  this.step(drive,ship,dt,speed,Math.min(r,length));
  return [X,Y,length]
 },
 inWorks(p){const h=this.foundry();return Math.hypot(p.x-h.x,p.y-h.y)<=h.radius},
 exterior(z,x,y,from=null){return z===0?yardNav.push({x,y},yardNav.buffer,from):{x,y}},
 course(z,x,y,goal,motion){
  if(z===0&&goal&&!yardNav.clear(x,y,...goal))goal=yardNav.via(x,y,...goal);
  return this.direction(x,y,goal,motion)
 },
 constrain(z,p){if(z===0)yardNav.push(p)},
 drillField(W,H){
  const range=Array.from({length:12},(_,id)=>{
   const grade=id%4,i=Math.floor(id/4);
   return {id,i,grade,rank:'DCBA'[grade],x:W-4020+(grade-1.5)*325+Math.sin(id*4)*41,
    y:H-2120+(i-1)*398+Math.cos(id*5)*30,r:68+7*Math.sin(id*7),units:[8,16,32,62][grade],cool:0,
    variant:i*4+[2,0,3,1][(grade+i)%4],phase:id*17.35,rate:96/(32+id*1.27)}
  })
  const hub=this.foundry(W,H);
  return range.concat([[0,1065],[1336,-666],[-1336,-666]].map(([dx,dy],i)=>({
   ...range[4*i+3],id:12+i,clamped:true,x:hub.x+dx*yardScale,y:hub.y+dy*yardScale,r:79,variant:4*i+3,phase:25*i+3,rate:96/(42+4*i)
  })))
 },
 approach(v){return {x:v.x,y:v.y+v.r+108}},
 newDrill(v,key){return {v,key,route:this.approach(v),age:0,x:0,y:0,depth:0,heat:0,active:false}},
 drillLayer(b){
  const count=4+b.v.grade, index=Math.min(count-1,Math.floor(b.depth*count));
  // Ease through each division without changing the final core tolerance.
  const phase=Math.min(1,Math.max(0,(b.depth*count-index-.1)/.9));
  const removed=index+(index<count-1?phase*phase*(3-2*phase):0);
  return {count,index,radius:100-removed*13}
 },
 drillDuration(v){return 4*(4+v.grade)},
 drillSpin(age,duration=28){
  // Integrate a linear spin-up, then hold speed even during a prolonged slip.
  const t=Math.min(age,duration);
  return Math.PI*2*(.09*t+.18*t*t/duration+.45*(age-t))
 },
 drillTarget(v,age){
  const a=age*(.50+v.grade*.06)+v.id*2.4,w=Math.min(1,age*.31)*(60+v.grade*6);
  const x=w*(.78*Math.sin(a)+.3*Math.cos(a*2.3)),y=w*(.8*Math.cos(a*1.34)+.27*Math.sin(2*a));
  const k=90/Math.max(90,Math.hypot(x,y));
  return {x:x*k,y:y*k}
 },
 drillStep(b,dt){
  b.age+=dt;
  const v=b.v,u=this.drillTarget(v,b.age),r=Math.hypot(b.x-u.x,b.y-u.y)/this.drillLayer(b).radius;
  if(r<=1){b.depth+=dt/this.drillDuration(v);if(b.depth>1-1e-10)b.depth=1}
  b.heat=Math.min(1,Math.max(0,b.heat+dt*(r<=1?0:Math.min(.85,.34+(r-1)*.32))));
  return b.depth>=1||b.heat>=1
 },
 drillYield(b,interrupted=false){
  const broken=interrupted||b.heat>=1,core=!broken&&b.depth>=1&&b.v.grade===3?1:0;
  return {i:b.v.i,amount:broken?0:Math.floor(b.depth*b.v.units),broken,core,key:b.key}
 },
 fleet:[[75000,60000,255,6],[177500,145000,212,12],[107500,0,300,8],[137500,0,480,10],[178000,150000,210,15]],
 unlimitedOre:true,
 bonus(i){return this.unlimitedOre?(i===0?1.2:1.25):1},
 speed(base,travel,factor=this.bonus(0)){const percent=Math.round(factor*100);return Math.round(base*percent*(travel?51:40)/4000)},
 // Side projection of the three port runways. Client departures and
 // authoritative docking both use these screen-plane anchors.
 lanes:[[-77.7,22.43,910.78,322.29],[-199.71,78.87,651.22,337],[-321.72,135.31,340.31,336.14]],
 inPort(x,y,margin=0){
  const axis=Math.max(-815,Math.min(-205,x));
  if(Math.hypot(x-axis,y-(69+.303*(axis+257)))<238+margin)return true;
  return this.lanes.some(([a,b,u,v])=>{
   const dx=u-a,dy=v-b,q=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
   return Math.hypot(x-a-q*dx,y-b-q*dy)<=103+margin
  })
 },
 // Hull, shield and inclusive damage bounds for one complete volley.
 hostileSpeeds:[294,382,235,199],
 hostileStats:[
  [3250,3200,2000,4000],
  [11000,12000,8000,8000],
  [27000,42000,10000,10000],
  [155000,185000,20000,20000]
 ],
 volleyDamage(e){return e.low+Math.floor(Math.random()*(1+e.high-e.low))},
 applyDamage(ship,damage){
  const absorbed=Math.min(ship.sh,damage*.5);
  ship.sh-=absorbed;ship.hp-=damage-absorbed
 },
 range:1150, enemyRange:1035, empRadius:1150, empDuration:2, empCooldown:10, lockLimit:3000,
 stun(e){
  e.stun=this.empDuration;e.locked=e.alert=e.pursuing=e.contact=false;
  e.aimTime=e.cutUntil=e.arcTime=e.vx=e.vy=0;e.focus=null
 },
 frozen(e,dt){
  if(!(e.stun>0))return false;
  e.stun=Math.max(0,e.stun-dt);if(e.stun<1e-8)e.stun=0;
  return true
 },
 pack(e){
  return [e.id,Math.round(e.x*10),Math.round(e.y*10),e.hp,e.sh,e.k,Math.round(e.a*1000),e.max,e.maxShield,
    e.number||0,(e.locked?1:0)|(e.alert?2:0)|(e.dummy?4:0),Math.round((e.cd||0)*100),Math.round((e.stun||0)*100),e.escort?e.slot:-1]
 },
 unpack([id,x,y,hp,sh,k,a,max,maxShield,number,f,cd,stun,slot=-1]){
  return {id,escort:slot>=0,slot,x:x/10,y:y/10,hp,sh,k,a:a/1000,max,maxShield,number,locked:!!(f&1),alert:!!(f&2),dummy:!!(f&4),cd:cd/100,stun:stun/100}
 }, lock:480, recharge:7,
 direction(x,y,goal,motion){
  if(!goal)return motion;
  const dx=goal[0]-x,dy=goal[1]-y,d=Math.hypot(dx,dy);
  return d<.001?[0,0,0]:[dx/d,dy/d,d]
 },
 dual(ship,travel){return (ship===4||ship===6)&&!travel},
 capacity(ship){return ship===4||ship===6?5:3},
 // Energy is fractional. Only time actually spent moving under thrust costs charge.
 step(state,ship,dt,speed,distance){
  const cap=this.capacity(ship), on=state.on, charge=state.energy*cap;
  const burn=on?Math.min(dt,charge,distance/(speed*2)):0;
  const length=Math.min(distance,speed*(dt+burn));
  const idle=Math.max(0,dt-(length/speed-burn));
  if(on&&charge-burn<1e-8)state.on=false;
  const recovery=!on?dt:state.on?idle:dt-burn;
  state.energy=Math.min(1,Math.max(0,charge-burn)/cap+recovery/this.recharge);
  return length
 }
};
if(typeof module!=='undefined')module.exports=Flight;
