
'use strict';
const $=s=>document.getElementById(s),c=$('sky'),g=c.getContext('2d'),r=$('radar').getContext('2d'),dlg=$('dlg');
const assets={"ships": ["assets/art-01.webp", "assets/art-02.webp", "assets/art-03.webp", art04, art05, art06, art07, art08, "assets/art-09.webp"], "worlds": ["assets/art-10.webp", "assets/art-11.webp", "assets/art-12.webp", "assets/art-13.webp"], "skies": ["assets/art-14.webp", "assets/art-15.webp"], "portraits": ["assets/art-16.webp", "assets/art-17.webp", "assets/art-18.webp", "assets/art-19.webp", "assets/art-20.webp", "assets/art-21.webp", "assets/art-22.webp", "assets/art-23.webp"], "cloud": "assets/art-24.webp"};
const femaleLook=assets.portraits.length;
assets.portraits.push('assets/art-32.webp');
const newMaleLook=assets.portraits.push("assets/art-33.webp")-1;
assets.portraits=assets.portraits.map(src=>flightImages.get(src).src);
const vessels=assets.ships.map(bitmap),bodies=assets.worlds.map(bitmap),skies=assets.skies.map(bitmap),cloudSkin=bitmap(assets.cloud);
// Devourer uses render index 8. Indices 4–7 remain the four hostile hulls.
const devArt=bitmap('assets/art-34.webp');
const ravenArt=bitmap('assets/art-35.webp');
const bastionArt=bitmap('assets/art-36.webp');
const playerHull=Entities.playerHull;
const shipArt=i=>i===6?bastionArt:i===5?ravenArt:i===4?devArt:vessels[i];
const hullBuffers=new Map();
function atlasHull(ctx,angle,length,art,point=null){
 if(!art.naturalWidth)return;
 const step=Math.PI/32,phase=angle/step,base=Math.floor(phase),u=phase-base;
 const w=art.naturalWidth/8,span=w+32;
 if(!hullBuffers.has(span)){const c=document.createElement('canvas');c.width=c.height=span;hullBuffers.set(span,c)}
 const devMix=hullBuffers.get(span),a=devMix.getContext('2d');
 a.resetTransform();a.clearRect(0,0,span,span);a.globalCompositeOperation='lighter';
 for(let n=0;n<2;n++){
  const weight=n?u:1-u;
  if(weight<.00001)continue;
  const frame=(base+n+64)&63;
  a.globalAlpha=weight;
  a.setTransform(1,0,0,1,span/2,span/2);
  a.scale(1,.695);a.rotate((u-n)*step);a.scale(1,1/.695);
  a.drawImage(art,frame%8*w,(frame>>3)*w,w,w,-w/2,-w/2,w,w)
 }
 const extent=length*1.125*span/w;
 if(point){
  const x=Math.floor((point.x/extent+.5)*span),y=Math.floor((point.y/extent+.5)*span);
  return x>=0&&y>=0&&x<span&&y<span&&a.getImageData(x,y,1,1).data[3]>45
 }
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 ctx.drawImage(devMix,-extent/2,-extent/2,extent,extent);ctx.restore()
}
function atlasPreview(c,art){
 const ctx=c.getContext('2d');ctx.save();ctx.translate(c.width/2,c.height/2);
 atlasHull(ctx,-.84,c.width*.86,art);ctx.restore()
}
const hostileNames=['Raider','Interceptor','Gunship','Flagship'];

let particles=[],rings=[],deathAge=0,shake=0,flash=0;
function sprite(im,x,y,w,h,angle=0){if(!im.complete||!im.naturalWidth)return;g.save();g.translate(x,y);g.rotate(angle);g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
