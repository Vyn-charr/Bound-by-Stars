'use strict';
const {randomBytes,timingSafeEqual,createHash}=require('node:crypto');
const form=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Bound by Stars</title>
<style>*{box-sizing:border-box}body{margin:0;color:#eef7ff;background:radial-gradient(ellipse at 28% 15%,#173353,#030912 75%);font:16px/1.55 system-ui;display:grid;min-height:100vh;place-items:center}form{width:min(90vw,405px);padding:32px;background:#081525;border:1px solid #345572;border-radius:16px}header{color:#92ccff;font-size:12px;letter-spacing:3px}h1{font-size:26px;font-weight:550}label{color:#b8cbe1;font-size:14px}input,button{display:block;width:100%;padding:13px;margin:8px 0 18px;border-radius:7px;font:inherit}input{background:#040c16;color:white;border:1px solid #416084}button{margin-bottom:0;cursor:pointer;border:0;color:#001429;background:#92d5ff;font-weight:600}p{color:#ffb491}</style>
<form action="/join" method="post"><header>BOUND BY STARS</header><h1>Join a private flight</h1><label>Game password<input required name="password" autocomplete="current-password" type="password" autofocus></label>NOTICE<button>Join flight</button></form></html>`;
module.exports=function access(){
 const origin=new URL(process.env.RENDER_EXTERNAL_URL||process.env.GAME_ORIGIN).origin;
 if(!origin.startsWith('https://'))throw Error('HTTPS origin required');
 const digest=s=>createHash('sha256').update(s).digest();
 if(!process.env.GAME_PASSWORD?.trim())throw Error('Set GAME_PASSWORD in Render Environment');
 const expected=digest(process.env.GAME_PASSWORD);
 const ticket='__Host-bbs='+randomBytes(32).toString('hex');
 const allowed=req=>(req.headers.cookie||'').split(/;\s*/).includes(ticket);
 let windowStart=Date.now(),misses=0;
 return {origin,allowed,handle(req,res){
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/join'&&req.method==='POST'){
   if(req.headers.origin!==origin){res.writeHead(403);res.end();return true}
   let body='';
   req.setEncoding('utf8');
   req.on('data',chunk=>{if(body.length<=4096)body+=chunk});
   req.on('end',()=>{
    const show=(status,msg)=>{res.writeHead(status,{'Content-Type':'text/html; charset=utf-8'});res.end(form.replace('NOTICE','<p role="alert">'+msg+'</p>'))};
    if(Date.now()-windowStart>60000){windowStart=Date.now();misses=0}
    if(misses>=50)return show(429,'Too many attempts. Try again in one minute.');
    if(body.length>4096||!timingSafeEqual(digest(new URLSearchParams(body).get('password')||''),expected)){
     misses++;return show(401,'Incorrect game password.')
    }
    res.writeHead(303,{'Set-Cookie':ticket+'; Path=/; HttpOnly; Secure; SameSite=Lax',Location:'/'});res.end()
   });
   return true
  }
  if(allowed(req))return false;
  if(req.method==='GET'&&(req.url==='/'||req.url==='/index.html')){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(form.replace('NOTICE',''))
  }else{res.writeHead(403);res.end()}
  return true
 }}
}
