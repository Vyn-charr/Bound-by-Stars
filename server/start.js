'use strict';
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const Flight=require('../client/rules');
const game=require('./world')(),sessions=new Map(),root=path.resolve(__dirname,'../client');
const gate=process.argv.includes("--render")?require("./access")():null;
const port=Number(process.env.PORT||8181),host=gate||(process.env.RAILWAY_ENVIRONMENT_ID||process.argv.includes('--lan'))?'0.0.0.0':'127.0.0.1';
const externalOrigin=gate?.origin||(process.env.GAME_ORIGIN?new URL(process.env.GAME_ORIGIN).origin:process.env.RAILWAY_PUBLIC_DOMAIN?'https://'+process.env.RAILWAY_PUBLIC_DOMAIN:null);
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.webp':'image/webp'};
function serve(req,res){
 const send=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(v))};
 try{
  let file=req.url.split('?')[0];
  if(file==='/health'&&['GET','HEAD'].includes(req.method))return send({game:'Bound by Stars',online:true,version:'0.0.2'});
  if(gate&&gate.handle(req,res))return;
  if(req.method==='GET'){
   if(file==='/')file='/index.html';
   if(!/^\/(assets\/)?[a-zA-Z0-9_-]+\.[a-z]+$/.test(file))return send({},404);
   const type=mime[path.extname(file)],src=path.join(root,file);
   if(!type||!fs.existsSync(src))return send({},404);
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
   fs.createReadStream(src).on('error',()=>res.destroy()).pipe(res);return
  }
  send({},405)
 }catch{if(!res.headersSent)send({},400)}
}
const server=http.createServer(serve).listen(port,host,()=>{
 console.log('Bound by Stars 0.0.2');
 if(process.env.RAILWAY_ENVIRONMENT_ID){console.log('Listening on port '+port);return}
 if(gate){console.log('Online at '+externalOrigin);return}
 const url='http://127.0.0.1:'+server.address().port+'/';
 console.log('HOST ONLY (this PC): '+url+'  |  Ctrl+C to stop');
 if(host==='0.0.0.0'){
  console.log('Share only the JOIN address for your shared network. No password. Trusted networks only.');
  let count=0;
  let adapters={};
  try{adapters=require('node:os').networkInterfaces()}catch{console.log('Cannot list network adapters. Server is still running.')}
  for(const [name,group] of Object.entries(adapters)){
   for(const a of group)if(a.family==='IPv4'&&!a.internal){
    console.log('JOIN ['+name+']: http://'+a.address+':'+server.address().port+'/');
    count++
   }
  }
  if(!count)console.log('No JOIN address detected. Use ipconfig to find your shared adapter IPv4. Join via http://<IPv4>:'+server.address().port+'/');
 }
 if(process.platform==='win32'&&process.argv.includes('--open')){
  require('node:child_process').spawn('explorer.exe',[url],{stdio:'ignore'}).on('error',()=>console.log('Open the HOST ONLY link in your browser.'));
 }
});
server.on('error',err=>{
 console.error(err.code==='EADDRINUSE'?'Port '+port+' is busy. Close the previous server and restart.':err.message);
 process.exit(1)
});
const {WebSocketServer,WebSocket}=require('./vendor/ws');
const channel=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false});
server.on('upgrade',upgrade);
function upgrade(req,socket,head){
 if((gate&&!gate.allowed(req))||req.url!=='/sync'||req.headers.origin!==(externalOrigin||'http://'+req.headers.host)||channel.clients.size>=32){
  socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return
 }
 channel.handleUpgrade(req,socket,head,ws=>channel.emit('connection',ws))
}
const portSeed=crypto.randomInt(65536);
let tick=0,last=performance.now(),carry=0;
channel.on('connection',ws=>{
 let session,key,windowStart=performance.now(),count=0;
 const timer=setTimeout(()=>{if(!session)ws.terminate()},5000);
 ws.on('error',()=>ws.terminate());
 ws.on('close',()=>{
  clearTimeout(timer);
  if(session?.socket===ws){game.revoke(session.p);session.socket=null;session.last=performance.now();game.input(session.p,{motion:[0,0,0]})}
 });
 ws.on('pong',()=>{if(session?.socket===ws)session.last=performance.now()});
 ws.on('message',(raw,binary)=>{
  const now=performance.now();
  if(now-windowStart>=1000){windowStart=now;count=0}
  if(binary||++count>100)return ws.close(1008);
  let input;
  try{input=JSON.parse(raw)}catch{return ws.close(1007)}
  if(!Number.isSafeInteger(input?.seq)||input.seq<1)return ws.close(1008);
  if(!session){
   key=input.key;
   if(key){
    session=sessions.get(key);
    if(!session)return ws.close(4001,'Session expired');
    if(session.socket)session.socket.terminate()
   }else{
    if(sessions.size>=16)return ws.close(4002,'Sector full');
    key=crypto.randomBytes(32).toString('hex');
    session={p:game.join(input.name),seq:0};sessions.set(key,session)
   }
   session.socket=ws;session.last=now;session.keyPending=true
  }
  if(session.socket!==ws||input.seq<=session.seq)return;
  session.compact=input.compact===true;session.seq=input.seq;session.inputTick=tick;session.last=now;
  game.input(session.p,input)
 })
});
setInterval(()=>{
 const now=performance.now();carry+=Math.min(.25,(now-last)/1000);last=now;
 if(carry<.025)return;
 const prev=tick;
 while(carry>=.025){game.step(.025);carry-=.025;tick++}
 for(const [key,s] of sessions){
  const ws=s.socket;
  if(!ws){if(now-s.last>20000){game.leave(s.p);sessions.delete(key)}continue}
  if(ws.readyState!==WebSocket.OPEN)continue;
  if(now-s.last>10000||ws.bufferedAmount>524288){ws.terminate();continue}
  if((prev>>7)!==(tick>>7))ws.ping();
  if(!s.keyPending&&((tick>>1)===(prev>>1)||ws.bufferedAmount>8192))continue;
  const frame=game.snapshot(s.p);
  frame.fleet.allies=frame.fleet.allies.map(({build,...pose})=>pose);
  if(s.compact){frame.units=frame.enemies.map(Flight.pack);delete frame.enemies}
  ws.send(JSON.stringify({key:s.keyPending?key:undefined,ack:s.seq,tick,portSeed,age:(tick-s.inputTick)*.025,...frame}));
  s.keyPending=false
 }
},6);
