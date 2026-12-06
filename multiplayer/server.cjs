'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'), port=Number(process.env.PORT||8080), peers=new Map();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.bin':'application/octet-stream','.svg':'image/svg+xml'};
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));}
function sweep(){for(const [id,p] of peers)if(Date.now()-p.seen>12000)peers.delete(id);}
function view(id,p){return {id,appearance:p.appearance,name:p.name,x:p.x,y:p.y,z:p.z,angle:p.angle,moving:p.moving,attack:p.attack,skill:p.skill};}
function appearance(a){const out={sex:a?.sex==='Female'?'Female':'Male'};for(const k of ['Body','Arms','Legs','Feet','hair'])if(typeof a?.[k]==='string'&&/^[A-Za-z0-9_]{1,40}$/.test(a[k]))out[k]=a[k];for(const k of ['hairColor','eyeColor','BodyColor','ArmsColor','LegsColor','FeetColor','shouldersColor','hoodColor'])if(/^#[0-9a-f]{6}$/i.test(a?.[k]||''))out[k]=a[k];for(const k of ['shoulders','hood','beard'])out[k]=a?.[k]===true;return out;}
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const server=http.createServer(async(req,res)=>{
 try{
  if(!['localhost','127.0.0.1','[::1]'].includes((req.headers.host||'').replace(/:\d+$/,'')))return send(res,403,{error:'Host local requerido'});
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/api/')){
   if(req.method!=='POST'||(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host))return send(res,403,{error:'Solicitud no permitida'});
   let body='';for await(const chunk of req){body+=chunk;if(body.length>4096){return send(res,413,{error:'Petición demasiado grande'});}}
   let d;try{d=JSON.parse(body)}catch{return send(res,400,{error:'JSON inválido'});}
   sweep();
   if(url.pathname==='/api/join'){
    if(peers.size>=12)return send(res,503,{error:'Sala llena'});
    const token=crypto.randomBytes(24).toString('hex'),id=crypto.randomUUID();
    peers.set(token,{id,appearance:appearance(d.appearance),name:String(d.name||'Aventurero').replace(/[\x00-\x1f]/g,'').slice(0,24),x:12,y:0,z:13,angle:0,moving:false,attack:0,skill:-1,seen:Date.now()-100});
    return send(res,200,{token,id});
   }
   if(url.pathname!=='/api/state')return send(res,404,{error:'Ruta desconocida'});
   const p=peers.get(d.token);if(!p)return send(res,401,{error:'Sesión caducada'});
   if(!['x','y','z','angle','attack','skill'].every(k=>typeof d[k]==='number'&&Number.isFinite(d[k])))return send(res,400,{error:'Estado inválido'});
   const now=Date.now();if(now-p.seen<40)return send(res,429,{error:'Demasiadas actualizaciones'});
   const x=clamp(d.x,-78,150),z=clamp(d.z,-78,150),dist=Math.hypot(x-p.x,z-p.z),limit=5+Math.min(2,(now-p.seen)/1000)*5;
   if(dist>limit&&Math.hypot(x-12,z-13)>2)return send(res,400,{error:'Movimiento fuera de límite'});
   Object.assign(p,{x,y:clamp(d.y,-5,15),z,angle:clamp(d.angle,-7,7),moving:d.moving===true,attack:clamp(d.attack,0,1),skill:clamp(Math.trunc(d.skill),-1,3),seen:now});
   return send(res,200,{players:[...peers.values()].filter(q=>q!==p).map(q=>view(q.id,q))});
  }
  if(!['GET','HEAD'].includes(req.method))return send(res,405,{error:'Método no permitido'});
  const parts=decodeURIComponent(url.pathname).split('/').filter(Boolean);
  if(parts.some(s=>s.startsWith('.')||s.includes('\\'))||parts[0]==='multiplayer')return send(res,404,{error:'No encontrado'});
  const file=path.resolve(root,...(parts.length?parts:['index.html']));
  if(!file.startsWith(root+path.sep)||!types[path.extname(file).toLowerCase()])return send(res,404,{error:'No encontrado'});
  const stat=await fs.promises.stat(file).catch(()=>null);if(!stat?.isFile())return send(res,404,{error:'No encontrado'});
  res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()],'Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
 }catch(e){if(!res.headersSent)send(res,400,{error:'Solicitud inválida'});else res.end();}
});
server.listen(port,'127.0.0.1',()=>console.log('Crónicas de Mir local: http://localhost:'+port));
