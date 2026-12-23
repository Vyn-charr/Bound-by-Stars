'use strict';
const radarSheets=new Map(),mapW=368,mapH=206;
function sectorRocks(z){if(z<=1)return [];return Array.from({length:240},(_,i)=>({x:noise(i,z,33)*W,y:noise(i,z,34)*H,size:2+11*noise(i,z,35),a:7*noise(i,z,36)}))}
function sectorSheet(sectorId=z){
 const hit=radarSheets.get(sectorId);if(hit)return hit;
 const sky=sectorId===1?centauriSky():sectorSkies[sectorId],sheet=document.createElement("canvas");
 sheet.width=mapW*2;sheet.height=mapH*2;
 const r=sheet.getContext('2d'),sx=mapW/W,sy=mapH/H;
 r.scale(2,2);r.imageSmoothingQuality='high';
 r.fillStyle='#08111f';r.fillRect(0,0,mapW,mapH);
 const images=[sky,navArt[8],...orbits[sectorId].map(o=>bodies[o[0]])];
 if(sectorId===0)images.push(ashharrWorld,ashMoon,nebulaMist,forgeArt,...navArt);
 for(const im of images)if(im.complete===false)im.addEventListener('load',()=>{
  radarSheets.delete(sectorId);
  if(dlg.open&&mode==='map'){
   const tile=dlg.querySelector('[data-sky="'+sectorId+'"]');
   if(tile)paintSectorTile(tile)
  }
 },{once:true});
 if(sky.width||sectorId===1){
  const k=Math.max(mapW/sky.width,mapH/sky.height);
  const w=sky.width*k,h=sky.height*k;
  r.drawImage(sky,(mapW-w)/2,(mapH-h)/2,w,h)
 }
 function globe(im,x,y,radius){
  if(!im.naturalWidth)return;
  r.save();r.translate(x,y);r.beginPath();r.arc(0,0,radius,0,Math.PI*2);r.clip();
  r.drawImage(im,-radius,-radius,2*radius,2*radius);
  const shade=r.createLinearGradient(-radius,-radius,radius,radius);
  shade.addColorStop(0,'#01101c08');shade.addColorStop(1,'#030a22a6');
  r.fillStyle=shade;r.fillRect(-radius,-radius,2*radius,2*radius);
  r.strokeStyle='#a0d6ff80';r.lineWidth=2;r.stroke();r.restore()
 }
 if(sectorId===1){globe(ashharrWorld,82,148,25);globe(ashMoon,122,128,6)}
 if(!sectorId){
  paintMist(r,0,0,mapW,mapH);
  globe(ashharrWorld,14,212,124);globe(ashMoon,302,44,18)
 }
 for(const [i,x,y,size,d] of orbits[sectorId])globe(bodies[i],x*sx,y*sy,Math.max(18,size*sx/(2*d)));
 r.fillStyle='#02091749';r.fillRect(0,0,mapW,mapH);

 r.shadowColor='#020917';r.shadowBlur=4;
 if(sectorId===0)districtRadar(r,sx,sy);
 for(const gate of chartGates[sectorId]){
  const x=gate.x*sx,y=gate.y*sy,locked=unavailable(gate.to);
  if(navArt[8].naturalWidth)r.drawImage(navArt[8],x-6,y-3,12,6);
  r.strokeStyle=locked?'#ffc280':'#9adfff';r.lineWidth=2;
  r.beginPath();r.arc(x,y,5,0,2*Math.PI);r.stroke();
  r.fillStyle=locked?'#ffd197':'white';r.font='600 14px "Segoe UI",sans-serif';
  r.textAlign=x>mapW/2?'right':'left';
  const tx=x+(x>mapW/2?-10:10),ty=!sectorId?y+25:y+5;
  r.lineWidth=3;r.strokeStyle='#020b16cc';r.strokeText(ids[gate.to],tx,ty);r.fillText(ids[gate.to],tx,ty)
 }
 radarSheets.set(sectorId,sheet);return sheet
}
function drawMinimap(){
 $('dmz').classList.toggle('inside',!!data.pilot&&!data.death&&!!sanctuary(p));
 const sx=mapW/W,sy=mapH/H;
 r.save();r.imageSmoothingQuality="high";r.setTransform(2,0,0,2,0,0);r.drawImage(sectorSheet(),0,0,mapW,mapH);
 r.fillStyle='#ffd575';for(const v of drops)r.fillRect(v.x*sx-1.5,v.y*sy-1.5,3,3);
 r.strokeStyle='#e2fff6de';r.lineWidth=1.45;r.strokeRect(cam.x*sx,cam.y*sy,cw*sx,ch*sy);
 eventFeed(sx,sy);
 r.fillStyle=outside(p)?'#ff9859':'#64ffdb';r.strokeStyle='#041725';r.lineWidth=1.5;
 r.beginPath();r.arc(clamp(p.x*sx,4,mapW-4),clamp(p.y*sy,4,mapH-4),3.7,0,Math.PI*2);r.fill();r.stroke();r.restore()
}
