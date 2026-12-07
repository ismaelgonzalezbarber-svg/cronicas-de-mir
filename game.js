
(function(){
 const loadOne=url=>new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=url;s.async=true;
  s.onload=()=>resolve(url);s.onerror=()=>{s.remove();reject(new Error('Fallo al cargar '+url));};
  document.head.appendChild(s);
 });
 async function loadFallback(a,b){try{return await loadOne(a)}catch(e){return await loadOne(b)}}
 async function boot(){
  try{
   await loadFallback('https://cdn.jsdelivr.net/npm/three@0.146.0/build/three.min.js','https://unpkg.com/three@0.146.0/build/three.min.js');
   if(!window.THREE)throw new Error('Three.js no disponible');
   await loadFallback('https://cdn.jsdelivr.net/npm/three@0.146.0/examples/js/loaders/GLTFLoader.js','https://unpkg.com/three@0.146.0/examples/js/loaders/GLTFLoader.js');
   if(!window.THREE.GLTFLoader)throw new Error('GLTFLoader no disponible');
   try{await loadFallback('https://cdn.jsdelivr.net/npm/three@0.146.0/examples/js/utils/SkeletonUtils.js','https://unpkg.com/three@0.146.0/examples/js/utils/SkeletonUtils.js');}catch(e){console.warn('SkeletonUtils no disponible; se intentará clonar el modelo de forma básica',e);}
   if(!THREE.SRGBColorSpace)THREE.SRGBColorSpace=THREE.sRGBEncoding;
   runGame();
  }catch(err){
   const label=document.getElementById('loadText');
   if(label)label.textContent='No se pudieron cargar los componentes 3D. Comprueba Internet y vuelve a abrir el archivo. '+err.message;
   console.error(err);
  }
 }
 function runGame(){

'use strict';
window.enterLandscape=async function(){
 const note=document.getElementById('rotateNote');
 try{
  if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
 }catch(e){}
 try{
  if(screen.orientation&&screen.orientation.lock) await screen.orientation.lock('landscape');
 }catch(e){
  note.textContent='El navegador no permite bloquear la orientación. Gira el móvil manualmente.';
 }
 updateOrientationGate();
};
function updateOrientationGate(){
 const portrait=innerHeight>innerWidth;
 document.getElementById('rotateGate').style.display=portrait?'flex':'none';
}
window.addEventListener('resize',updateOrientationGate);
window.addEventListener('orientationchange',()=>setTimeout(updateOrientationGate,150));
updateOrientationGate();
try {
const load=document.getElementById('loadText');
window.addEventListener('error',e=>{
 const panel=document.getElementById('loading');
 if(panel&&panel.style.display!=='none') load.textContent='Error al iniciar el mundo 3D: '+(e.message||'fallo gráfico')+'. Comprueba WebGL y vuelve a cargar.';
});
window.addEventListener('unhandledrejection',()=>{
 const panel=document.getElementById('loading');
 if(panel&&panel.style.display!=='none') load.textContent='No se pudo iniciar el juego. Revisa la conexión y vuelve a cargar.';
});
if(!window.THREE){load.textContent='No se pudo cargar el motor 3D. Comprueba la conexión y vuelve a abrir el archivo.';return;}
const THREE=window.THREE,canvas=document.getElementById('game');
const mobileQuality=matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const renderer=new THREE.WebGLRenderer({canvas,antialias:!mobileQuality,alpha:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobileQuality?1.15:1.5));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=!mobileQuality;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bb7c0);scene.fog=new THREE.Fog(0x9bb7c0,65,195);
const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,220);
const hemi=new THREE.HemisphereLight(0xe0e9ef,0x62704c,1.02);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe8ca,1.65);sun.position.set(-25,38,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=5;sun.shadow.bias=-0.00015;sun.shadow.normalBias=.025;sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;scene.add(sun);scene.add(sun.target);
// Keep the same soft shadow coverage around the hero throughout the world.
let shadowScan173=0;const shadowMaterials173=new WeakSet();
function updateWorldShadows173(dt){if(mobileQuality)return;const step=110/2048,x=Math.round(player.position.x/step)*step,z=Math.round(player.position.z/step)*step;sun.target.position.set(x,0,z);sun.position.set(x-25,38,z+18);shadowScan173-=dt;if(shadowScan173>0)return;shadowScan173=.8;scene.traverse(o=>{if(!o.isMesh||!o.castShadow)return;for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(!m||shadowMaterials173.has(m))continue;shadowMaterials173.add(m);if((m.transparent||m.alphaMap)&& (m.map||m.alphaMap)&&m.opacity>=.95&&m.alphaTest<.4){m.alphaTest=.45;m.needsUpdate=true;}}});}

function makeSurfaceTexture(base,seed=1,scale=1){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 x.fillStyle=base;x.fillRect(0,0,256,256);
 let n=seed>>>0;const rand=()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296};
 for(let i=0;i<5200;i++){const v=rand(),a=.025+rand()*.16;x.fillStyle=v>.5?`rgba(255,255,255,${a})`:`rgba(0,0,0,${a})`;const s=.5+rand()*2.5;x.fillRect(rand()*256,rand()*256,s,s);}
 for(let i=0;i<95;i++){x.strokeStyle=`rgba(0,0,0,${.025+rand()*.07})`;x.lineWidth=.5+rand()*1.5;x.beginPath();const px=rand()*256,py=rand()*256;x.moveTo(px,py);x.lineTo(px+(rand()-.5)*35,py+(rand()-.5)*35);x.stroke();}
 const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(scale,scale);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
}
const mat=(color,rough=.85,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const grassTex=makeSurfaceTexture('#526f3c',11,18),dirtTex=makeSurfaceTexture('#806044',22,8),stoneTex=makeSurfaceTexture('#77746c',33,3),woodTex=makeSurfaceTexture('#563a2b',44,2),roofTex=makeSurfaceTexture('#713f32',55,3),leafTex=makeSurfaceTexture('#24543a',66,2);
const textured=(color,tex,rough=.9,metal=0)=>new THREE.MeshStandardMaterial({color,map:tex,roughness:rough,metalness:metal});
const mats={grass:[textured(0xffffff,grassTex),textured(0xffffff,grassTex),textured(0xffffff,grassTex),textured(0xffffff,grassTex)],dirt:textured(0xffffff,dirtTex),stone:textured(0xffffff,stoneTex),wood:textured(0xffffff,woodTex),roof:textured(0xffffff,roofTex),leaf:[textured(0xffffff,leafTex),textured(0xffffff,leafTex),textured(0xffffff,leafTex)],skin:mat(0xc58d65),dark:mat(0x202633),gold:mat(0xc3a05b,.45,.45),steel:mat(0xb8c3c7,.3,.7)};
function lakeEdge(a){return 9+1.0*Math.sin(a*3)+.5*Math.cos(a*5)+.3*Math.sin(a*7);}
function lakeDistance(x,z){const dx=x+38,dz=z+12;return Math.hypot(dx,dz)-lakeEdge(Math.atan2(dz,dx));}
function landHeight(x,z){const d=lakeDistance(x,z);const r=Math.hypot(x,z);if(x>=-53&&x<=25&&z>=-38&&z<=24)return -2.8*THREE.MathUtils.smoothstep(-d,0,3);const edge=THREE.MathUtils.smoothstep(r,53,92);const a=Math.atan2(z,x);const ridge=18+10*Math.sin(a*5+.7)+5*Math.cos(a*9);const base=-2.8*THREE.MathUtils.smoothstep(-d,0,3)+edge*Math.max(3,ridge+3*Math.sin(x*.17)*Math.cos(z*.13))*THREE.MathUtils.smoothstep(d,5,18);const valley=THREE.MathUtils.smoothstep(x,32,55)*(1-THREE.MathUtils.smoothstep(x,145,170))*(1-THREE.MathUtils.smoothstep(Math.abs(z+14),28,48));const bossFlat=THREE.MathUtils.smoothstep(x,85,105)*(1-THREE.MathUtils.smoothstep(Math.abs(z+14),85,125));const bearFlat=THREE.MathUtils.smoothstep(z,10,42)*(1-THREE.MathUtils.smoothstep(z,145,170))*(1-THREE.MathUtils.smoothstep(Math.abs(x-42),23,36));return base*(1-Math.max(valley,bossFlat,bearFlat));}
function surfaceY(x,z){return Math.max(0,landHeight(x,z));}
// Refine only the grid axes crossing the lake, keeping existing terrain samples elsewhere.
function shoreAxis165(center){const a=[];for(let i=0;i<260;i++){const x=-190+i*380/260;const n=Math.abs(x-center)<15?8:1;for(let j=0;j<n;j++)a.push(x+j*380/260/n);}a.push(190);return a;}
const shoreX165=shoreAxis165(-38),shoreZ165=shoreAxis165(-12);
const groundGeo165=new THREE.PlaneGeometry(380,380,shoreX165.length-1,shoreZ165.length-1);
for(let i=0;i<groundGeo165.attributes.position.count;i++){const x=shoreX165[i%shoreX165.length],z=shoreZ165[Math.floor(i/shoreX165.length)];groundGeo165.attributes.position.setXY(i,x,-z);groundGeo165.attributes.uv.setXY(i,(x+190)/380,(190-z)/380);}
const ground=new THREE.Mesh(groundGeo165,mats.grass[0]);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const gp=ground.geometry.attributes.position;for(let i=0;i<gp.count;i++){const x=gp.getX(i),z=-gp.getY(i);gp.setZ(i,landHeight(x,z));}gp.needsUpdate=true;ground.geometry.computeVertexNormals();const terrainColors=[];for(let i=0;i<gp.count;i++){const x=gp.getX(i),z=-gp.getY(i),v=.79+.11*Math.sin(x*.13+Math.cos(z*.17))+.08*Math.sin(z*.29+x*.21);const c=new THREE.Color().setRGB(v,v*.98,v*.86);if(Math.abs(lakeDistance(x,z))<1.6)c.lerp(new THREE.Color(0x9b8664),.55);terrainColors.push(c.r,c.g,c.b);}ground.geometry.setAttribute('color',new THREE.Float32BufferAttribute(terrainColors,3));ground.material=ground.material.clone();ground.material.vertexColors=true;
// Shared procedural grass detail and relief, no external assets.
const detail=document.createElement('canvas');detail.width=detail.height=512;const dc=detail.getContext('2d');let seed67=987654;function rand67(){seed67=(Math.imul(seed67,1664525)+1013904223)>>>0;return seed67/4294967296;}
dc.fillStyle='#496d32';dc.fillRect(0,0,512,512);for(let i=0;i<32000;i++){const x=rand67()*512,y=rand67()*512;dc.strokeStyle=['#365326','#71934a','#587d38','#8a9b50','#304c27'][i%5];dc.lineWidth=.5+rand67()*1.5;dc.beginPath();dc.moveTo(x,y);dc.lineTo(x+(rand67()-.5)*5,y-2-rand67()*7);dc.stroke();}const grass67=new THREE.CanvasTexture(detail);grass67.wrapS=grass67.wrapT=THREE.RepeatWrapping;grass67.repeat.set(65,65);grass67.encoding=THREE.sRGBEncoding;grass67.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());ground.material.map=grass67;
const rock67=makeSurfaceTexture('#918b80',765,1);rock67.repeat.set(1,1);
// Neutral stone, with irregular strata and fine cracks.
const rc68=rock67.image.getContext('2d');for(let i=0;i<110;i++){let x=rand67()*256,y=rand67()*256;rc68.strokeStyle=i%3?'rgba(40,34,30,.19)':'rgba(220,210,190,.25)';rc68.lineWidth=.6+rand67()*2;rc68.beginPath();rc68.moveTo(x,y);for(let j=0;j<4;j++){x+=8+rand67()*19;y+=(rand67()-.5)*12;rc68.lineTo(x,y);}rc68.stroke();}rock67.needsUpdate=true;
function rockMask68(x,z){
 const h=landHeight(x,z),r=Math.hypot(x,z),a=Math.atan2(z,x);
 const dx=(landHeight(x+.6,z)-landHeight(x-.6,z))/1.2,dz=(landHeight(x,z+.6)-landHeight(x,z-.6))/1.2;
 const slope=Math.hypot(dx,dz),zone=Math.sin(a*3+.8)*.62+Math.cos(a*5-.4)*.38;
 const patch=.17*Math.sin(x*.31+Math.sin(z*.19)*2)+.12*Math.cos(z*.39+x*.15)+.07*Math.sin(x*.73-z*.61);
 const rocky=THREE.MathUtils.smoothstep(zone,-.15,.62),mount=THREE.MathUtils.smoothstep(r,53,76)*THREE.MathUtils.smoothstep(h,1.5,7);
 const base=.14+rocky*.99+slope*.32+h*.009+patch;
 return mount*THREE.MathUtils.smoothstep(base,.32,.82)*THREE.MathUtils.smoothstep(lakeDistance(x,z),3,10);
}
const rm68=[];for(let i=0;i<gp.count;i++)rm68.push(rockMask68(gp.getX(i),-gp.getY(i)));ground.geometry.setAttribute('rockMask68',new THREE.Float32BufferAttribute(rm68,1));
ground.material.onBeforeCompile=shader=>{shader.uniforms.rock67={value:rock67};shader.vertexShader='attribute float rockMask68; varying float vRock68; varying vec3 terrain67;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n terrain67=position; vRock68=rockMask68;');shader.fragmentShader='uniform sampler2D rock67; varying float vRock68; varying vec3 terrain67;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
vec3 stone68=texture2D(rock67,vec2(terrain67.x*.18,terrain67.y*.18+terrain67.z*.10)).rgb;stone68=pow(stone68,vec3(2.2));float blend68=smoothstep(.13,.82,vRock68);
float moss69=sin(terrain67.x*1.7+sin(terrain67.y*1.1)*2.0)*cos(terrain67.y*1.3+terrain67.z*.7);
float mossFine69=sin(terrain67.x*8.1+terrain67.y*5.7)*.15;
float mossMask69=smoothstep(.58,.88,moss69+mossFine69)*blend68;
vec3 mossColor69=diffuseColor.rgb*vec3(.85,.96,.72);
stone68=mix(stone68,mossColor69,mossMask69*.86);
diffuseColor.rgb=mix(diffuseColor.rgb,stone68,blend68);`);};
// Decorative outcrops on the outer slopes, away from village and lake.
const rg68=new THREE.IcosahedronGeometry(1,1);const rp68=rg68.attributes.position;for(let i=0;i<rp68.count;i++){const x=rp68.getX(i),y=rp68.getY(i),z=rp68.getZ(i);const k=1+.13*Math.sin(x*13+y*9+z*17);rp68.setXYZ(i,x*k,y*k,z*k);}rg68.computeVertexNormals();const rb68=new THREE.InstancedMesh(rg68,new THREE.MeshStandardMaterial({color:0xffffff,map:rock67,roughness:1,flatShading:true}),mobileQuality?38:85);const ro68=new THREE.Object3D();let rn68=0;for(let j=0;j<1800&&rn68<rb68.count;j++){const a=rand67()*Math.PI*2,r=72+rand67()*44,x=Math.cos(a)*r,z=Math.sin(a)*r;if(lakeDistance(x,z)<8||rockMask68(x,z)<.42)continue;const size=.7+rand67()*2.2;ro68.position.set(x,landHeight(x,z)+size*.15,z);ro68.rotation.set(rand67()*.5,rand67()*6.28,rand67()*.5);ro68.scale.set(size*(1+rand67()*.6),size*.75,size);ro68.updateMatrix();rb68.setMatrixAt(rn68++,ro68.matrix);}rb68.count=rn68;scene.add(rb68);
// Small instanced meadow tufts, kept away from village and water.
// LXXXI: remove provisional cone vegetation until decorative assets are installed.

// Grass variation patches and a winding earth path.
for(let i=0;i<0;i++){const x=(Math.sin(i*91.7)*.5+.5)*150-75,z=(Math.cos(i*37.2)*.5+.5)*150-75;if(Math.hypot(x+34,z+28)<13.5)continue;const patch=new THREE.Mesh(new THREE.CircleGeometry(THREE.MathUtils.randFloat(1.2,2.5),18),mats.grass[i%4]);patch.rotation.x=-Math.PI/2;patch.position.set(x,.008,z);patch.receiveShadow=true;scene.add(patch);}
const bearRoad178=[[28,-14,42,2],[42,2,42,76]];
const villageRoads98=[[-23,-24,0,-24],[-23,-4,0,-4],[-23,-24,-23,-4],[0,-24,0,-4],[0,-14,78,-14],...bearRoad178];
const pathCurve={getPoints(n){return villageRoads98.flatMap(([x,z,u,v])=>Array.from({length:Math.max(2,Math.ceil(Math.hypot(u-x,v-z)*2))},(_,i)=>new THREE.Vector3(x+(u-x)*i/(Math.max(2,Math.ceil(Math.hypot(u-x,v-z)*2))-1),.045,z+(v-z)*i/(Math.max(2,Math.ceil(Math.hypot(u-x,v-z)*2))-1))));}};
// PBR road surfaces, with continuous world-space UVs and soft outer edges.
function roadMaterial111(folder,stem,fallback,tint,normalStrength){
 const material=new THREE.MeshStandardMaterial({color:tint,map:fallback,roughness:1,metalness:0,side:THREE.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const loader=new THREE.TextureLoader();
 const loadMap=(suffix,field,srgb)=>loader.load('textures/'+folder+'/'+(folder==='arena'?'Ground102_2K-JPG_'+({diff:'Color',nor_gl:'NormalGL',rough:'Roughness'}[suffix])+'.jpg':stem+'_'+suffix+'_2k.jpg'),tex=>{
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=Math.min(mobileQuality?4:8,renderer.capabilities.getMaxAnisotropy());
  if(srgb){tex.encoding=THREE.sRGBEncoding;material.color.setHex(0xffffff);}
  material[field]=tex;material.needsUpdate=true;
 },undefined,()=>console.warn('Road texture unavailable:',folder,suffix));
 loadMap('diff','map',true);loadMap('nor_gl','normalMap',false);loadMap('rough','roughnessMap',false);
 material.normalScale.set(normalStrength,normalStrength);
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float roadEdge111; varying float vRoadEdge111;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoadEdge111=roadEdge111;');
  shader.fragmentShader='varying float vRoadEdge111;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a *= smoothstep(0.0,1.0,vRoadEdge111);\n#include <alphatest_fragment>');
 };
 return material;
}
const dirtRoad111=roadMaterial111('arena','Ground102',dirtTex,0xc9b28e,.42);
const stoneRoad111=roadMaterial111('piedra','grassy_cobblestone',stoneTex,0xffffff,.85);
const roadSegments111=[...villageRoads98.slice(0,4).map(r=>[...r,true]),[0,-14,24,-14,true],[24,-14,78,-14,false]];
function roadDistance111(x,z,r){
 const [a,b,c,d]=r,dx=c-a,dz=d-b,t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
 return Math.hypot(x-a-t*dx,z-b-t*dz);
}
// Village paving uses the original cobblestone texture; two organic grass islands remain.
function villageInside164(x,z){return x>=-53&&x<=24&&z>=-38&&z<=24;}
function villageStone164(x,z){
 if(!villageInside164(x,z))return 0;
 const noise=.22*Math.sin(x*2.1+z*.8)*Math.cos(z*1.7)+.12*Math.sin(x*4.7-z*3.2);
 const treeRadius=Math.hypot((x+11.5)/8,(z+14)/7);
 const treeMask=THREE.MathUtils.smoothstep(treeRadius+noise*.18,.88,1.12);
 const lakeMask=THREE.MathUtils.smoothstep(lakeDistance(x,z)+noise,3.25,4.85);
 const edge=Math.min(x+53,24-x,z+38,24-z);const gate=THREE.MathUtils.smoothstep(x,22,24)*(1-THREE.MathUtils.smoothstep(Math.abs(z+14),1.4,2.3));const perimeter=THREE.MathUtils.smoothstep(edge+noise*Math.min(1,Math.max(0,edge)*3),0,1.45-.95*gate);return Math.min(treeMask,lakeMask,perimeter);
}
{
 const w=77,h=62,cx=-14.5,cz=-7;
 const geo=new THREE.PlaneGeometry(w,h,Math.ceil(w*4),Math.ceil(h*4));
 const p=geo.attributes.position,uv=geo.attributes.uv,edges=[];
 for(let j=0;j<p.count;j++){
  const x=cx+p.getX(j),z=cz-p.getY(j);
  p.setZ(j,landHeight(x,z));uv.setXY(j,x/2.8,-z/2.8);
  edges.push(villageStone164(x,z));
 }
 geo.setAttribute('roadEdge111',new THREE.Float32BufferAttribute(edges,1));geo.computeVertexNormals();
 const pavement=new THREE.Mesh(geo,stoneRoad111);pavement.rotation.x=-Math.PI/2;pavement.position.set(cx,.045,cz);pavement.receiveShadow=true;pavement.renderOrder=3;scene.add(pavement);
}
for(const [x,z,u,v,stone] of roadSegments111){
 if(stone)continue;
 const len=Math.hypot(u-x,v-z),horizontal=z===v,half=2.05;
 const minX=Math.min(x,u)-(x===24?.55:horizontal?(x===24||u===24?0:half):half),maxX=Math.max(x,u)+(horizontal?(x===24||u===24?0:half):half);
 const minZ=Math.min(z,v)-half,maxZ=Math.max(z,v)+half;
 const w=maxX-minX,h=maxZ-minZ,cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
 const geo=new THREE.PlaneGeometry(w,h,Math.ceil(w*4),Math.ceil(h*4));
 const p=geo.attributes.position,uv=geo.attributes.uv,edges=[];
 for(let j=0;j<p.count;j++){
  const wx=cx+p.getX(j),wz=cz-p.getY(j);
  p.setZ(j,landHeight(wx,wz));
  uv.setXY(j,wx/2.8,-wz/2.8);
  const dist=Math.min(...roadSegments111.map(r=>roadDistance111(wx,wz,r)));
  const noise=.24*Math.sin(wx*3.1+wz*2.7)*Math.sin(wx*1.7-wz*4.1);
  const fade=stone?1:1-THREE.MathUtils.smoothstep(wx+noise*8,60,78);edges.push(THREE.MathUtils.clamp((half-dist+noise)/1.05,0,1)*fade*THREE.MathUtils.smoothstep(wx,23.45,24.25));
 }
 geo.setAttribute('roadEdge111',new THREE.Float32BufferAttribute(edges,1));geo.computeVertexNormals();
 const road=new THREE.Mesh(geo,stone?stoneRoad111:dirtRoad111);road.rotation.x=-Math.PI/2;road.position.set(cx,.045,cz);road.receiveShadow=true;road.renderOrder=-5;scene.add(road);
}
// Right-hand trail to bear clearing, continuous soft-edged world-space texture.
{
 const geo=new THREE.PlaneGeometry(22,94,88,376),p=geo.attributes.position,uv=geo.attributes.uv,edges=[];
 for(let i=0;i<p.count;i++){const x=36+p.getX(i),z=30-p.getY(i);p.setZ(i,landHeight(x,z));uv.setXY(i,x/2.8,-z/2.8);const dist=Math.min(...bearRoad178.map(r=>roadDistance111(x,z,r)));const n=.10*Math.sin(x*3.1+z*2.7)*Math.sin(x*1.7-z*4.1);edges.push(THREE.MathUtils.clamp((2.05-dist+n)/.85,0,1)*(1-THREE.MathUtils.smoothstep(z+n*8,60,76))*THREE.MathUtils.smoothstep(x,24.25,26));}
 geo.setAttribute('roadEdge111',new THREE.Float32BufferAttribute(edges,1));geo.computeVertexNormals();const road=new THREE.Mesh(geo,dirtRoad111);road.rotation.x=-Math.PI/2;road.position.set(36,.045,30);road.receiveShadow=true;road.renderOrder=-5;scene.add(road);
}
// Lake and shore.
const worldColliders=[]; // Registro de obstáculos antes de crear el escenario
const lakeUniforms={time:{value:0},eye:{value:new THREE.Vector3()}};
const lake=new THREE.Mesh(new THREE.ShapeGeometry((()=>{const sh=new THREE.Shape();for(let i=0;i<=256;i++){const a=i/256*Math.PI*2,r=lakeEdge(-a);const x=Math.cos(a)*r,y=Math.sin(a)*r;i?sh.lineTo(x,y):sh.moveTo(x,y);}return sh;})()),new THREE.ShaderMaterial({uniforms:lakeUniforms,transparent:true,depthWrite:false,vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,fragmentShader:`varying vec3 wp;uniform float time;uniform vec3 eye;void main(){vec2 p=wp.xz;float a=sin(p.x*1.7+p.y*.9+time*1.1)*.65+sin(p.y*3.3-p.x*2.1-time*.7)*.35;float b=sin(p.y*2.4-p.x*.8-time*.9)*.6+sin(p.x*4.1+p.y*2.8+time*.6)*.4;vec3 n=normalize(vec3(.10*a,1.,.10*b));vec3 v=normalize(eye-wp);float f=pow(1.-max(dot(n,v),0.),3.);float shine=pow(max(dot(reflect(-normalize(vec3(.5,1.,.3)),n),v),0.),65.);float r=length(p-vec2(-38.,-12.));vec3 c=mix(vec3(.035,.26,.29),vec3(.36,.65,.71),f);c=mix(c,vec3(.20,.49,.42),smoothstep(6.5,9.,r)*.65);c+=.012*(a+b)+shine*.35;float ang=atan(p.y+12.,p.x+38.);float edge=9.+sin(ang*3.)+.5*cos(ang*5.)+.3*sin(ang*7.);float depth=edge-r;gl_FragColor=vec4(c,mix(.68,.94,f)*smoothstep(0.,.65,depth));}`}));lake.rotation.x=-Math.PI/2;lake.position.set(-38,.012,-12);scene.add(lake);
// The high resolution shoreline follows the natural radial outline, with translucent shallows.
lake.material.side=THREE.DoubleSide;
let millMixer=null;let swimming=false;
let millWaterFX=null;
function setupMillWaterFX(wheel){
 const bounds=new THREE.Box3().setFromObject(wheel),c=bounds.getCenter(new THREE.Vector3()),sz=bounds.getSize(new THREE.Vector3());
 const axisX=sz.x<sz.z, radius=Math.max(.4,sz.y*.43),count=mobileQuality?90:180;
 const positions=new Float32Array(count*3),drops=[];
 for(let i=0;i<count;i++)drops.push({age:Math.random(),life:.55+Math.random()*.7,angle:Math.random()*Math.PI,offset:(Math.random()-.5)*Math.min(sz.x,sz.z)*.8});
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const ctx=canvas.getContext('2d');const grad=ctx.createRadialGradient(16,16,0,16,16,16);grad.addColorStop(0,'rgba(225,250,255,1)');grad.addColorStop(.4,'rgba(170,225,240,.75)');grad.addColorStop(1,'rgba(170,225,240,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,32,32);
 const points=new THREE.Points(geo,new THREE.PointsMaterial({color:0xbce9ef,map:new THREE.CanvasTexture(canvas),size:.13,transparent:true,opacity:.8,depthWrite:false}));points.frustumCulled=false;scene.add(points);
 const rings=[];for(let i=0;i<5;i++){const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1,32),new THREE.MeshBasicMaterial({color:0xb5e7ed,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;scene.add(ring);rings.push(ring);}
 millWaterFX={c,axisX,radius,drops,positions,geo,rings};
}
function updateMillWaterFX(dt){
 if(!millWaterFX)return;const {c,axisX,radius,drops,positions,geo,rings}=millWaterFX;
 for(let i=0;i<drops.length;i++){const d=drops[i];d.age+=dt;if(d.age>d.life){d.age=0;d.angle=Math.random()*Math.PI*.85;d.life=.55+Math.random()*.7;}const t=d.age,h=Math.cos(d.angle)*radius*.85+t*.25,y=c.y+Math.sin(d.angle)*radius*.8-4.9*t*t;positions[i*3]=c.x+(axisX?d.offset:h);positions[i*3+1]=Math.max(.07,y);positions[i*3+2]=c.z+(axisX?h:d.offset);}
 geo.attributes.position.needsUpdate=true;
 for(let i=0;i<rings.length;i++){const t=(lakeUniforms.time.value*.8+i/rings.length)%1,ring=rings[i];ring.position.set(c.x+(axisX?0:-radius*.3),.065,c.z+(axisX?radius*.3:0));ring.scale.setScalar(.15+t*1.1);ring.material.opacity=(1-t)*.25;}
}

// Orilla irregular integrada en los colores del terreno.

function box(w,h,d,material,x,y,z,parent=scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function sphere(r,material,x,y,z,parent=scene){const m=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
const treeTrunkGeo=new THREE.CylinderGeometry(.13,.38,3.8,8),treeLeafGeo=new THREE.IcosahedronGeometry(1,2),treeBranchGeo=new THREE.CylinderGeometry(.045,.13,1.8,6);
const treePalette=[0x23472b,0x365a2d,0x496b32,0x587b39].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1,flatShading:true}));
const forestSites=[];
function tree(x,z,s=1){
 worldColliders.push({type:'circle',x,z,r:.45*s});const g=new THREE.Group();g.position.set(x,surfaceY(x,z),z);g.scale.setScalar(s);scene.add(g);forestSites.push({x,z,s,g});
 const trunk=new THREE.Mesh(treeTrunkGeo,mats.wood);trunk.position.y=1.9;trunk.castShadow=true;g.add(trunk);
 for(let k=0;k<3;k++){const a=k*2.4+x;const b=new THREE.Mesh(treeBranchGeo,mats.wood);b.position.set(Math.cos(a)*.4,2.8,Math.sin(a)*.4);b.rotation.z=Math.cos(a)*.55;b.rotation.x=Math.sin(a)*.55;g.add(b);}
 for(let i=0;i<6;i++){const a=i*2.4+x;const leaf=new THREE.Mesh(treeLeafGeo,treePalette[i%4]);leaf.position.set(Math.cos(a)*.85,3.8+(i%3)*.55,Math.sin(a)*.85);leaf.scale.set(1.25+(i%2)*.3,1.15,1.35);leaf.castShadow=true;g.add(leaf);}
}
function house(x,z,s=1){
 worldColliders.push({type:'rect',x,z,hx:3.85*s,hz:3.35*s});
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const plaster=new THREE.MeshStandardMaterial({color:0xb6a184,roughness:1});
 box(7*s,4*s,6*s,plaster,0,2*s,0,g);
 // Exposed timber framing and stone foundation.
 for(const xx of [-3.25,3.25])box(.28*s,4.2*s,.28*s,mats.wood,xx,2*s,3.08*s,g);
 for(const yy of [.35,3.75])box(6.8*s,.24*s,.25*s,mats.wood,0,yy,3.08*s,g);
 box(7.1*s,.55*s,6.1*s,mats.stone,0,.25*s,0,g);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(5.7*s,2.55*s,4),mats.roof);roof.rotation.y=Math.PI/4;roof.position.y=5.15*s;roof.castShadow=true;g.add(roof);
 // Roof ribs imitate overlapping handmade tiles.
 for(let side=-1;side<=1;side+=2){for(let j=-2;j<=2;j++){const rib=box(.12*s,1.9*s,.16*s,mats.wood,j*.72*s,5.25*s,side*1.65*s,g);rib.rotation.x=side*.58;}}
 box(1.35*s,2.35*s,.18*s,mat(0x33231b),0,1.2*s,3.12*s,g);
 box(1.5*s,.2*s,.22*s,mats.gold,0,2.48*s,3.18*s,g);
 for(let side of [-1,1]){const window=box(.82*s,1.05*s,.12*s,mat(0x273b42),side*2.15*s,2.15*s,3.13*s,g);box(.12*s,1.15*s,.15*s,mats.wood,side*2.15*s,2.15*s,3.2*s,g);}
}
// Traditional house removed; no collider created.
// LXXVIII: one orange landmark and twelve spaced pink trees outside the walls.
tree(-11.5,-14,4.64);
for(const [x,z,k] of [[-65,-34,1.25],[-64,-12,1.4],[-65,13,1.3],[-62,40,1.45],[-38,49,1.3],[-14,52,1.4],[10,51,1.25],[33,55,1.35],[-38,-59,1.3],[-13,-58,1.4],[13,-59,1.25],[38,-57,1.35]])tree(x,z,k);

// Magic-wolf clearing: perimeter trees leave packs, guards and central approach unobstructed.
for(const [x,z,s] of [[69,-34,.95],[78,-35,1.15],[90,-37,1.02],[102,-34,1.18],[115,-36,1.05],[129,-35,1.2],[143,-35,1.12],[155,-29,1.15],[160,-17,1.3],[157,-4,1.08],[146,7,1.2],[132,9,1.02],[119,8,1.12],[105,8,1.05],[92,10,1.2],[80,8,1.05],[68,5,.95]])tree(x,z,s);
for(const [x,z,k] of [[24,69,1.1],[23,81,1.15],[22,95,1.05],[23,109,1.2],[23,123,1.1],[25,139,1.2],[34,153,1.1],[50,153,1.2],[61,139,1.1],[62,124,1.15],[63,109,1.05],[62,96,1.2],[61,82,1.1],[60,69,1.05]])tree(x,z,k);
// Open village: no perimeter meshes or invisible wall colliders.
const villageWalls71=[[-53,-38,24,-38],[-53,-38,-53,24],[-53,24,24,24],[24,-38,24,-18],[24,-10,24,24]];
// Wooden fence and original open gate, extracted from the uploaded GLB.
parseEmbeddedGLB('models/fence_and_gate_wood.glb',g=>{
 let mesh=null;g.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o;});
 if(!mesh||!mesh.geometry.index)return;
 // The authored mesh uses X for thickness, Y for length and Z for height.
 // Separate the timber pieces by welded connectivity, retaining original UVs.
 const geo=mesh.geometry,p=geo.attributes.position,uv=geo.attributes.uv,idx=geo.index;
 const parent=Array.from({length:p.count},(_,i)=>i),keys=new Map();
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 function join(a,b){parent[root(a)]=root(b);}
 for(let j=0;j<p.count;j++){
  const key=[p.getX(j),p.getY(j),p.getZ(j)].map(v=>v.toFixed(5)).join(',');
  if(keys.has(key))join(j,keys.get(key));else keys.set(key,j);
 }
 for(let j=0;j<idx.count;j+=3){join(idx.getX(j),idx.getX(j+1));join(idx.getX(j),idx.getX(j+2));}
 const components=new Map();
 for(let j=0;j<p.count;j++){const r=root(j);if(!components.has(r))components.set(r,[]);components.get(r).push(j);}
 // Gate posts and crossbeam occupy Y=5.68..11.44 and rise above the low fence.
 const gateRoots=new Set(),fenceRoots=new Set();
 for(const [r,ids] of components){
  const lo=Math.min(...ids.map(j=>p.getY(j))),hi=Math.max(...ids.map(j=>p.getY(j))),top=Math.max(...ids.map(j=>p.getZ(j)));
  if(top>4)gateRoots.add(r);
  else if(lo>=.19&&hi<=2.18&&top<1.6)fenceRoots.add(r);
  else if(lo<.02&&hi<.23)fenceRoots.add(r);
 }
 // Use the first complete low fence bay (two posts and two rails).
 if(gateRoots.size!==5||fenceRoots.size<4){console.warn('Fence mesh layout changed');return;}
 function section(roots,origin){
  const pp=[],tt=[];
  for(let j=0;j<idx.count;j+=3){
   if(!roots.has(root(idx.getX(j))))continue;
   // Swap axes (negative thickness keeps triangle winding).
   for(let k=0;k<3;k++){
    const a=idx.getX(j+k);pp.push(p.getY(a)-origin,p.getZ(a),-p.getX(a)+.116);
    tt.push(uv.getX(a),uv.getY(a));
   }
  }
  const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(tt,2));b.computeVertexNormals();return b;
 }
 const gateGeo=section(gateRoots,8.5524),fenceGeo=section(fenceRoots,1.0873);
 const material=mesh.material;
 const gateScale=8/5.20, fenceHeight=1.65, sy=fenceHeight/1.54;
 // Preserve original gate proportions while matching the existing eight-unit opening.
 const gate=new THREE.Mesh(gateGeo,material);gate.scale.set(gateScale,4.6/6.039687633514404,gateScale);
 gate.rotation.y=-Math.PI/2;gate.position.set(24,surfaceY(24,-14),-14);
 gate.castShadow=!mobileQuality;gate.receiveShadow=true;scene.add(gate);
 // Repeat authentic fence bays along the previous perimeter; no gate in the repeated pieces.
 for(const [x,z,u,v] of villageWalls71){
  const length=Math.hypot(u-x,v-z),horizontal=z===v,n=Math.ceil(length/3.0),step=length/n;
  for(let j=0;j<n;j++){
   const t=(j+.5)/n,cx=x+(u-x)*t,cz=z+(v-z)*t;
   const f=new THREE.Mesh(fenceGeo,material);f.scale.set(step/2.1746,sy,sy);
   f.rotation.y=-Math.atan2(v-z,u-x);f.position.set(cx,surfaceY(cx,cz)-.03,cz);
   f.castShadow=!mobileQuality;f.receiveShadow=true;scene.add(f);
  }
  const thick=.28,cx=(x+u)/2,cz=(z+v)/2;
  worldColliders.push({type:'rect',x:cx,z:cz,hx:horizontal?length/2:thick/2,hz:horizontal?thick/2:length/2});
 }
 // Gate posts are solid, but the center stays open.
 for(const z of [-17.85,-10.15])worldColliders.push({type:'rect',x:24,z,hx:.35,hz:.35});
},err=>console.warn('Valla de madera:',err));

// Village boundary marker beside the existing road.
const signCanvas=document.createElement('canvas');signCanvas.width=512;signCanvas.height=256;const signCtx=signCanvas.getContext('2d');signCtx.fillStyle='#503821';signCtx.fillRect(0,0,512,256);signCtx.strokeStyle='#c9a76b';signCtx.lineWidth=12;signCtx.strokeRect(12,12,488,232);signCtx.fillStyle='#fff0cc';signCtx.textAlign='center';signCtx.font='bold 38px sans-serif';signCtx.fillText('ALDEA ORIENTAL',256,88);signCtx.font='30px sans-serif';signCtx.fillText('← Aldea segura',256,140);signCtx.fillText('Tierras salvajes →',256,195);const signTex=new THREE.CanvasTexture(signCanvas);
signTex.encoding=THREE.sRGBEncoding;
const signMat=new THREE.MeshBasicMaterial({map:signTex,side:THREE.FrontSide});
const sign=new THREE.Group();sign.position.set(28.5,surfaceY(28.5,-19.5),-19.5);scene.add(sign);
const signFront=new THREE.Mesh(new THREE.PlaneGeometry(3.8,1.9),signMat);signFront.position.set(0,2.6,.035);sign.add(signFront);
const backCanvas=document.createElement('canvas');backCanvas.width=512;backCanvas.height=256;const bc=backCanvas.getContext('2d');bc.fillStyle='#503821';bc.fillRect(0,0,512,256);bc.strokeStyle='#c9a76b';bc.lineWidth=12;bc.strokeRect(12,12,488,232);bc.fillStyle='#fff0cc';bc.textAlign='center';bc.font='bold 38px sans-serif';bc.fillText('ALDEA ORIENTAL',256,88);bc.font='30px sans-serif';bc.fillText('Aldea segura →',256,140);bc.fillText('← Tierras salvajes',256,195);
const backTex=new THREE.CanvasTexture(backCanvas);backTex.encoding=THREE.sRGBEncoding;
const signBack=new THREE.Mesh(new THREE.PlaneGeometry(3.8,1.9),new THREE.MeshBasicMaterial({map:backTex,side:THREE.FrontSide}));signBack.rotation.y=Math.PI;signBack.position.set(0,2.6,-.035);sign.add(signBack);
box(.18,2.5,.18,mats.wood,-1.4,1.25,0,sign);box(.18,2.5,.18,mats.wood,1.4,1.25,0,sign);
// Open arena: no stone gate or gate colliders in front of the alpha.
// Procedural stylized but proportioned fantasy characters, built from 3D meshes.
function humanoid(tunic=0x31516a,kind='hero'){
 const g=new THREE.Group(),parts={legs:[],arms:[],sword:null,torso:null};
 const isBoss=kind==='boss',bodyMat=mat(tunic,.72,.12),skin=mat(0xb98261),hair=mat(isBoss?0x21172c:(kind==='hero'?0x211c20:0x4c382b)),gold=mat(0xb58a45,.42,.55),steel=mat(0x9eabb5,.3,.78),dark=mat(0x202633),leather=mat(0x493326);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(isBoss?.59:.43,isBoss?1.18:.95,6,12),bodyMat);torso.position.y=1.85;torso.castShadow=true;g.add(torso);parts.torso=torso;
 // Layered cuirass, shoulder plates and waist guard.
 const chest=new THREE.Mesh(new THREE.SphereGeometry(isBoss?.62:.49,16,12),steel);chest.scale.set(1,.8,.55);chest.position.set(0,2.02,.08);g.add(chest);
 const sash=box(.18,1.08,.08,gold,-.23,1.9,.39,g);sash.rotation.z=-.22;
 box(1.0,.16,.62,leather,0,1.39,0,g);
 for(let side of [-1,1]){
  const hip=new THREE.Mesh(new THREE.BoxGeometry(.38,.5,.16),bodyMat);hip.position.set(side*.24,1.12,.28);hip.rotation.z=side*-.12;g.add(hip);
  const legPivot=new THREE.Group();legPivot.position.set(side*.24,.98,0);g.add(legPivot);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(isBoss?.2:.15,isBoss?.82:.72,5,9),dark);leg.position.y=-.36;leg.castShadow=true;legPivot.add(leg);
  const boot=new THREE.Mesh(new THREE.BoxGeometry(.38,.28,.58),leather);boot.position.set(0,-.78,.11);legPivot.add(boot);
  const knee=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),steel);knee.position.set(0,-.16,.12);legPivot.add(knee);parts.legs.push(legPivot);
  const armPivot=new THREE.Group();armPivot.position.set(side*(isBoss?.72:.58),2.28,0);g.add(armPivot);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(isBoss?.19:.13,.68,5,9),skin);arm.position.y=-.3;arm.rotation.z=side*.14;arm.castShadow=true;armPivot.add(arm);
  const shoulder=new THREE.Mesh(new THREE.SphereGeometry(isBoss?.38:.27,12,10),steel);shoulder.position.set(0,.05,0);shoulder.scale.set(1,.75,1);armPivot.add(shoulder);
  const bracer=new THREE.Mesh(new THREE.CylinderGeometry(.16,.19,.38,8),gold);bracer.position.set(0,-.52,.02);armPivot.add(bracer);parts.arms.push(armPivot);
 }
 if(isBoss){
  const mantle=new THREE.Mesh(new THREE.ConeGeometry(1.05,2.0,8,1,true),mat(0x321d46,.95));mantle.position.set(0,1.7,-.35);mantle.rotation.x=Math.PI;g.add(mantle);
  for(let side of [-1,1]){const spike=new THREE.Mesh(new THREE.ConeGeometry(.12,.72,6),gold);spike.position.set(side*.48,2.4,.42);spike.rotation.z=side*-.3;g.add(spike);}
 }
 const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(isBoss?.22:.13,1),gold);emblem.position.set(0,2.12,.55);g.add(emblem);
 const head=sphere(isBoss?.48:.34,skin,0,2.88,0,g);
 const helm=new THREE.Mesh(new THREE.SphereGeometry(isBoss?.52:.39,16,10,0,Math.PI*2,0,Math.PI*.62),isBoss?gold:hair);helm.position.set(0,3.04,-.015);g.add(helm);
 if(isBoss){for(let side of [-1,1]){const horn=new THREE.Mesh(new THREE.ConeGeometry(.18,.95,7),gold);horn.position.set(side*.38,3.48,-.02);horn.rotation.z=side*-.42;g.add(horn);}const crest=new THREE.Mesh(new THREE.ConeGeometry(.22,.75,8),steel);crest.position.set(0,3.82,-.05);g.add(crest);}
 else {const plume=new THREE.Mesh(new THREE.ConeGeometry(.13,.5,7),gold);plume.position.set(0,3.35,-.03);g.add(plume);}
 const sword=new THREE.Group();sword.position.set(0,-.55,.02);parts.arms[1].add(sword);
 const blade=new THREE.Mesh(new THREE.BoxGeometry(isBoss?.19:.12,isBoss?1.05:.78,.09),steel);blade.position.y=.5;sword.add(blade);
 const guard=new THREE.Mesh(new THREE.BoxGeometry(.55,.1,.17),gold);guard.position.y=.12;sword.add(guard);
 const grip=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.3,8),leather);grip.position.y=-.08;sword.add(grip);
 parts.sword=sword;g.userData.animParts=parts;g.userData.animTime=0;g.userData.attackAnim=0;
 return g;
}
const player=humanoid(0x315b78,'hero');player.position.set(12,0,13);scene.add(player);
let modularHero119=null,creatorOpen119=true;

const npc=new THREE.Group();npc.position.set(-5.6,0,-29);npc.rotation.y=Math.PI;scene.add(npc);
const smithFallback=humanoid(0xb58a43,'npc');npc.add(smithFallback);smithFallback.scale.setScalar(.7);
function placeForgeModel(encoded,parent,x,y,z,height,angle=0,done){
 try{new THREE.GLTFLoader().load(encoded,g=>{
 const model=g.scene; const wrapper=new THREE.Group();wrapper.add(model);wrapper.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(wrapper),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 if(!Number.isFinite(size.y)||size.y<=0)throw new Error('Dimensiones inválidas');
 const f=height/((parent===npc||height>=0.45)?size.y:Math.max(size.x,size.y,size.z)); const pivot=new THREE.Group();pivot.add(wrapper);wrapper.scale.setScalar(f);wrapper.position.set(-center.x*f,-bounds.min.y*f,-center.z*f);
 pivot.position.set(x,y,z);pivot.rotation.y=angle;parent.add(pivot);model.traverse(o=>{if(o.isMesh){o.visible=true;o.castShadow=true;o.receiveShadow=true;}});if(done)done(pivot);
 },undefined,err=>console.warn('Modelo herrería:',err));}catch(err){console.warn(err);}
}
placeForgeModel('models/model-01.glb',npc,0,0,0,1.85,0,()=>npc.remove(smithFallback));
const forgeArea=new THREE.Group();forgeArea.position.set(-4.5,0,-30.1);forgeArea.scale.setScalar(.7);scene.add(forgeArea);
placeForgeModel('models/model-02.glb',forgeArea,-1.6,0,0,0.65);
placeForgeModel('models/model-03.glb',forgeArea,-1.6,0.65,0,0.45);
placeForgeModel('models/model-04.glb',forgeArea,1.8,0,-1,2.3);
placeForgeModel('models/model-05.glb',forgeArea,0,0,-2.5,1.05);
placeForgeModel('models/model-06.glb',forgeArea,-2.6,0,-2.5,1.8);
placeForgeModel('models/model-07.glb',forgeArea,3,0,0.4,0.65);
placeForgeModel('models/model-08.glb',forgeArea,2.8,0,-2.7,0.7);
placeForgeModel('models/model-09.glb',forgeArea,-0.8,1.05,-2.85,0.42);
placeForgeModel('models/model-10.glb',forgeArea,-0.30000000000000004,1.05,-2.85,0.42);
placeForgeModel('models/model-11.glb',forgeArea,0.19999999999999996,1.05,-2.85,0.42);
placeForgeModel('models/model-12.glb',forgeArea,0.7,1.05,-2.85,0.42);
placeForgeModel('models/model-13.glb',forgeArea,-0.8,1.05,-2.63,0.42);
placeForgeModel('models/model-14.glb',forgeArea,-0.30000000000000004,1.05,-2.63,0.42);
placeForgeModel('models/model-15.glb',forgeArea,0.19999999999999996,1.05,-2.63,0.42);
placeForgeModel('models/model-16.glb',forgeArea,0.7,1.05,-2.63,0.42);
placeForgeModel('models/model-17.glb',forgeArea,-0.8,1.05,-2.41,0.42);
placeForgeModel('models/model-18.glb',forgeArea,-0.30000000000000004,1.05,-2.41,0.42);
placeForgeModel('models/model-19.glb',forgeArea,0.19999999999999996,1.05,-2.41,0.42);
placeForgeModel('models/model-20.glb',forgeArea,0.7,1.05,-2.41,0.13);
placeForgeModel('models/model-21.glb',forgeArea,-0.8,1.05,-2.19,0.42);
placeForgeModel('models/model-22.glb',forgeArea,-0.30000000000000004,1.05,-2.19,0.42);
placeForgeModel('models/model-23.glb',forgeArea,0.19999999999999996,1.05,-2.19,0.42);
placeForgeModel('models/model-24.glb',forgeArea,0.7,1.05,-2.19,0.42);


const enemyMat=mat(0x51404a),spiritMat=new THREE.MeshStandardMaterial({color:0x65c5d9,emissive:0x1c819b,emissiveIntensity:1.4,transparent:true,opacity:.9});
function wolf(){const g=new THREE.Group(),fur=mat(0x34313b,.92),mane=mat(0x594653),eye=mat(0xffbd63,.25,0,1.2);const body=sphere(.7,fur,0,.82,0,g);body.scale.set(1.35,.78,.72);const maneMesh=sphere(.55,mane,-.05,1.12,-.03,g);maneMesh.scale.set(1.2,.9,.9);const head=sphere(.4,fur,.78,1.18,0,g);head.scale.set(1.05,.9,.9);const muzzle=sphere(.22,mat(0x927c78),1.08,1.02,.06,g);for(const side of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.14,.42,7),fur);ear.position.set(.7,1.55,side*.24);ear.rotation.z=-.25;g.add(ear);const eyeBall=sphere(.055,eye,.96,1.28,side*.3,g);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,5,8),fur);leg.position.set(side*.42,.36,side*.25);g.add(leg);const claw=sphere(.09,mat(0xaaa4a0),side*.42,.12,side*.25,g);}const tail=new THREE.Mesh(new THREE.ConeGeometry(.14,.78,8),mane);tail.position.set(-1.02,1.08,0);tail.rotation.z=1.1;g.add(tail);g.userData.enemyParts={body,head,tail};return g;}
function spirit(){const g=new THREE.Group(),aura=new THREE.MeshStandardMaterial({color:0x5bc4d1,emissive:0x176c83,emissiveIntensity:1.8,transparent:true,opacity:.78});const core=new THREE.Mesh(new THREE.SphereGeometry(.58,24,18),aura);core.scale.set(.8,1.25,.62);core.position.y=1.35;g.add(core);const hood=new THREE.Mesh(new THREE.SphereGeometry(.43,18,12),mat(0x263e58,.5,.3));hood.position.set(0,1.82,-.02);hood.scale.set(1,.85,.8);g.add(hood);const face=new THREE.Mesh(new THREE.SphereGeometry(.25,16,12),mat(0x101c2a,.2,0));face.position.set(0,1.72,.34);g.add(face);const glow=mat(0xa6f7ff,.2,0,1.8);sphere(.07,glow,-.11,1.78,.57,g);sphere(.07,glow,.11,1.78,.57,g);for(let i=0;i<5;i++){const shard=new THREE.Mesh(new THREE.ConeGeometry(.14,.62,6),aura);shard.position.set(Math.sin(i*1.25)*.48,.45+(i%2)*.22,Math.cos(i*1.25)*.35);shard.rotation.z=Math.PI;g.add(shard);}g.userData.enemyParts={core};return g;}
// Modelos GLB aportados por el usuario: jefe gigante y gólems de los alrededores.
const GIANT_GOLEM_GLB_B64='models/model-25.glb';
const LOW_GOLEM_GLB_B64='models/magic_wolf.glb';
let giantGolemTemplate=null,giantGolemAnimations=[],lowGolemTemplate=null;
function parseEmbeddedGLB(encoded,onReady,onError){
 try{
  new THREE.GLTFLoader().load(encoded,g=>{g.scene.traverse(o=>{if(!o.isMesh)return;for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(!m)continue;for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap']){const t=m[k];if(t)t.anisotropy=Math.min(mobileQuality?4:8,renderer.capabilities.getMaxAnisotropy());}}});onReady(g);},undefined,onError);
 }catch(err){if(onError)onError(err);}
}

function loadOriental(encoded,kind){parseEmbeddedGLB(encoded,g=>{
 const model=g.scene;const root=new THREE.Group();root.add(model);scene.add(root);root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 const f=(kind==='mill'?14:17)/Math.max(size.x,size.y,size.z);model.scale.multiplyScalar(f);model.position.sub(center.multiplyScalar(f));model.position.y+=size.y*f/2;root.updateMatrixWorld(true);
 if(kind==='mill'){
 const wheel=model.getObjectByName('group36');
 if(wheel){const wb=new THREE.Box3().setFromObject(wheel),wc=wb.getCenter(new THREE.Vector3());const delta=wc.clone().sub(new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()));root.rotation.y=Math.atan2(delta.z,-delta.x)-Math.PI/2;root.updateMatrixWorld(true);const w=new THREE.Box3().setFromObject(wheel),c=w.getCenter(new THREE.Vector3());root.position.set(-38-c.x,0,-5-c.z);root.updateMatrixWorld(true);const wheelVisible=wheel.visible;const wheelParent=wheel.parent;wheelParent.remove(wheel);root.updateMatrixWorld(true);const grounded=new THREE.Box3().setFromObject(model);root.position.x+=Math.min(0,-25.65-grounded.max.x);wheelParent.add(wheel);wheel.visible=wheelVisible;root.position.y-=grounded.min.y;root.updateMatrixWorld(true);setupMillWaterFX(wheel);
 // Compute foundation in the mill's own axes, excluding the waterwheel.
 const foundationBounds=new THREE.Box3(),inverseRoot=root.matrixWorld.clone().invert();
 model.traverse(o=>{if(!o.isMesh)return;let n=o;while(n&&n!==model){if(n===wheel)return;n=n.parent;}o.geometry.computeBoundingBox();foundationBounds.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverseRoot,o.matrixWorld)));});
 const fc=foundationBounds.getCenter(new THREE.Vector3()),fs=foundationBounds.getSize(new THREE.Vector3());
 const bottom=foundationBounds.min.y,hw=fs.x*.34,hd=fs.z*.34;
 let floor=Infinity;for(const dx of [-hw,0,hw])for(const dz of [-hd,0,hd]){const pt=root.localToWorld(new THREE.Vector3(fc.x+dx,bottom,fc.z+dz));floor=Math.min(floor,landHeight(pt.x,pt.z)-root.position.y);}
 const depth=Math.max(.22,bottom-floor+.18);const plinth=new THREE.Mesh(new THREE.BoxGeometry(hw*2,depth,hd*2),mats.stone);plinth.position.set(fc.x,bottom-depth/2+.015,fc.z);plinth.receiveShadow=true;root.add(plinth);}
 else root.position.set(-38,0,-12);
 root.updateMatrixWorld(true);const mb=new THREE.Box3().setFromObject(model);const mc=mb.getCenter(new THREE.Vector3()),ms=mb.getSize(new THREE.Vector3());worldColliders.push({type:"rect",x:mc.x,z:mc.z,hx:ms.x*.32,hz:ms.z*.32});
 if(g.animations.length){millMixer=new THREE.AnimationMixer(model);millMixer.clipAction(g.animations[0]).play();}
 }else{root.rotation.y=Math.PI;root.position.set(-11,-0.28,12);worldColliders.push({type:'rect',x:-11,z:12,hx:size.x*f*.43,hz:size.z*f*.43});}
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(kind==='mill'){o.frustumCulled=false;const fix=m=>{if(!m)return m;const c=m.clone();c.transparent=false;c.opacity=1;c.depthTest=true;c.depthWrite=true;c.side=THREE.DoubleSide;c.needsUpdate=true;return c;};o.material=Array.isArray(o.material)?o.material.map(fix):fix(o.material);}}});
},e=>console.warn('Modelo oriental',e));}
loadOriental('models/model-27.glb','mill');
loadOriental('models/model-28.glb','house');

function cloneRiggedModel(source){
 if(THREE.SkeletonUtils&&THREE.SkeletonUtils.clone)return THREE.SkeletonUtils.clone(source);
 return source.clone(true);
}
function fitModelToHeight(model,targetHeight){
 model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model);
 const size=bounds.getSize(new THREE.Vector3());
 const center=bounds.getCenter(new THREE.Vector3());
 const scale=targetHeight/Math.max(size.y,.001);
 model.scale.setScalar(scale);
 model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
 model.updateMatrixWorld(true);
 return model;
}
function fitWolf(model,height){
 const fit=new THREE.Group();fit.add(model);fit.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 const scale=height/Math.max(size.y,.001);fit.scale.setScalar(scale);fit.position.set(-center.x*scale,-bounds.min.y*scale-.10,-center.z*scale);return fit;
}
function wolfClips(clips){const find=re=>clips.find(c=>re.test(c.name));return {idle:find(/idle|stand|rest|breath/i),walk:find(/walk|run|trot|locomotion/i),attack:find(/attack|bite|slash|pounce/i),damage:find(/hit|damage|hurt/i)};}
function loadGolemAssets(){
 parseEmbeddedGLB(LOW_GOLEM_GLB_B64,gltf=>{
  lowGolemTemplate=gltf.scene;
  // Sustituye los gólems grises por el nuevo monstruo rigged con animaciones.
  for(const mob of mobs.filter(m=>m.userData.type==='wolf')){
   const model=cloneRiggedModel(lowGolemTemplate);
   const visual=new THREE.Group();visual.add(fitWolf(model,1.65));
   mob.add(visual);mob.userData.wolfVisual=visual;
   if(mob.userData.healthBar)mob.userData.healthBar.group.position.y=2.055;
   model.traverse(o=>{if(o.isMesh){o.castShadow=!mobileQuality;o.receiveShadow=!mobileQuality;}});
   mob.userData.golemLoaded=true;
   mob.userData.golemMixer=new THREE.AnimationMixer(model);
   mob.userData.golemActions={};
   const clips=gltf.animations||[],find=re=>clips.find(c=>re.test(c.name));
   const mapping={idle:find(/idle|stand|rest|breath/i),walk:find(/walk|run|trot|locomotion/i),attack:find(/attack|bite|slash|pounce/i),damage:find(/hit|damage|hurt/i)};
   for(const [key,clip] of Object.entries(mapping))if(clip)mob.userData.golemActions[key]=mob.userData.golemMixer.clipAction(clip);
   if(!mapping.idle&&clips.length===1&&!mapping.walk&&!mapping.attack&&!mapping.damage)mob.userData.golemActions.idle=mob.userData.golemMixer.clipAction(clips[0]);
   mob.userData.golemState='';
   playGolemAction(mob,'idle',true);mob.userData.golemMixer.update(0);groundAlphaWolf(mob);mob.userData.wolfGroundTimer=(mob.userData.phase%8)*.04;
  }
  giantGolemTemplate=gltf.scene;giantGolemAnimations=gltf.animations||[];
  if(boss?.userData.isGiantBoss)attachGiantBossModel(boss);
 },err=>{console.error('No se pudo cargar el lobo mágico',err);msg('No se pudo cargar el modelo de lobos');});
}
function playGolemAction(mob,state,force=false){
 const actions=mob.userData.golemActions;
 if(!actions)return;
 const key=state.toLowerCase();
 const next=actions[key]||(key==='walk'?actions.idle:null);
 if(!next)return;
 if(!force&&mob.userData.golemState===key)return;
 const prev=actions[mob.userData.golemState];
 next.enabled=true;
 next.reset();
 next.setEffectiveTimeScale(key==='attack'?Math.max(1,next.getClip().duration/.4):(mob.userData.type==='bear'&&key==='walk'?.65:1));
 next.setEffectiveWeight(1);
 if(key==='attack'||key==='damage'||key==='death'||key==='death_2'){
  next.setLoop(THREE.LoopOnce,1);
  next.clampWhenFinished=true;
 }else{
  next.setLoop(THREE.LoopRepeat,Infinity);
  next.clampWhenFinished=false;
 }
 next.play();
 if(prev&&prev!==next)next.crossFadeFrom(prev,.12,false);
 mob.userData.golemState=key;
}
function groundAlphaWolf(group){
 const visual=group.userData.giantModel||group.userData.wolfVisual;if(!visual)return;
 visual.position.y=0;group.updateMatrixWorld(true);
 let minY=Infinity;const v=new THREE.Vector3();
 visual.traverse(o=>{
  if(!o.isMesh||!o.geometry?.attributes.position)return;
  const pos=o.geometry.attributes.position;
  if(o.isSkinnedMesh){o.skeleton.update();const step=Math.max(1,Math.floor(pos.count/(group.userData.isGiantBoss?1800:900)));for(let i=0;i<pos.count;i+=step){v.fromBufferAttribute(pos,i);if(o.boneTransform)o.boneTransform(i,v);else if(o.applyBoneTransform)o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);minY=Math.min(minY,v.y);}}
  else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);minY=Math.min(minY,b.min.y);}
 });
 if(Number.isFinite(minY))visual.position.y=group.position.y-minY-.035;
}
function attachGiantBossModel(group){
 if(!giantGolemTemplate||group.userData.giantModel)return;
 const model=cloneRiggedModel(giantGolemTemplate);
 const bossVisual=new THREE.Group();bossVisual.add(fitWolf(model,6.8544));
 // Corrección de orientación del GLB: el frente quedaba invertido al combinarse con el giro de persecución del jefe.
 // Preserve the GLB authored root transform; normal wolves use the same orientation.
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 group.add(bossVisual);
 group.userData.giantModel=bossVisual;
 group.userData.giantBaseY=bossVisual.position.y;
 group.userData.wolfGroundTimer=0;
 group.userData.giantAnimTime=0;
 group.userData.giantAttackPulse=0;
 group.userData.giantMixer=new THREE.AnimationMixer(model);
 group.userData.giantActions={};
 for(const [key,clip] of Object.entries(wolfClips(giantGolemAnimations)))if(clip)group.userData.giantActions[key]=group.userData.giantMixer.clipAction(clip);
 const idle=group.userData.giantActions.idle;
 if(idle){idle.setLoop(THREE.LoopRepeat,Infinity);idle.play();group.userData.giantMixer.update(0);}
 groundAlphaWolf(group);
}

function safeVillage(x,z){return x>-53&&x<24&&z>-38&&z<24;}
// Reusable encounter formation: six five-member packs along the road, two forward guards, one alpha.
const ENEMY_FORMATION={packCenters:[[79,-17],[79,-11],[91,-17],[91,-11],[103,-17],[103,-11]],packSize:3,packRadius:2.1,boss:[142,-14],guardianOffsets:[[-10,-4],[-10,4]],facing:-Math.PI/2};
const BEAR_FORMATION={...ENEMY_FORMATION,packCenters:ENEMY_FORMATION.packCenters.map(([x,z])=>[42-(z+14),x]),boss:[42,142],guardianOffsets:[[-4,-10],[4,-10]],facing:Math.PI};
function encounterSpawns(f){const out=[];for(const [x,z] of f.packCenters)for(let i=0;i<f.packSize;i++){const a=i*Math.PI*2/f.packSize;out.push({x:x+Math.cos(a)*f.packRadius,z:z+Math.sin(a)*f.packRadius,guardian:false});}for(const [dx,dz] of f.guardianOffsets)out.push({x:f.boss[0]+dx,z:f.boss[1]+dz,guardian:true});return out;}
let mobs=[];for(const [i,spawn] of encounterSpawns(ENEMY_FORMATION).entries()){const obj=new THREE.Group();obj.position.set(spawn.x,0,spawn.z);obj.rotation.y=ENEMY_FORMATION.facing;obj.userData={type:'wolf',hp:85,max:85,alive:true,cool:0,phase:i,home:obj.position.clone(),guardian:spawn.guardian,golemLoaded:false,returning:false};scene.add(obj);mobs.push(obj);}
const BEARS_ENABLED182=false;
if(BEARS_ENABLED182)for(const [i,spawn] of encounterSpawns(BEAR_FORMATION).entries()){const obj=new THREE.Group();obj.position.set(spawn.x,surfaceY(spawn.x,spawn.z),spawn.z);obj.rotation.y=BEAR_FORMATION.facing;obj.userData={type:'bear',hp:115,max:115,alive:false,cool:0,phase:i,home:obj.position.clone(),guardian:spawn.guardian,golemLoaded:false,returning:false};scene.add(obj);mobs.push(obj);}
// Patrol within each original spawn's neighbourhood; combat return is independent.
function patrolWolf170(m,dt){
 const u=m.userData,home=u.home,r=u.guardian?.85:1.25;
 u.patrolAngle170=(u.patrolAngle170??(u.phase*2.399)) + dt*(u.guardian?.55:.72);
 const x=home.x+Math.cos(u.patrolAngle170)*r,z=home.z+Math.sin(u.patrolAngle170)*r;
 const dx=x-m.position.x,dz=z-m.position.z,d=Math.hypot(dx,dz);
 if(d<.001)return false;
 const step=Math.min(d,1.15*dt);
 m.position.x+=dx/d*step;m.position.z+=dz/d*step;
 m.rotation.y=Math.atan2(dx,dz);return true;
}
function returnEnemyHome(entity,dt,speed){const u=entity.userData,home=u.home;u.attackWindup=0;u.cool=0;const dx=home.x-entity.position.x,dz=home.z-entity.position.z,d=Math.hypot(dx,dz);if(d<=.08){entity.position.x=home.x;entity.position.z=home.z;entity.rotation.y=u.type==='bear'?BEAR_FORMATION.facing:ENEMY_FORMATION.facing;u.returning=false;return false;}const step=Math.min(d,speed*dt);entity.position.x+=dx/d*step;entity.position.z+=dz/d*step;entity.rotation.y=Math.atan2(dx,dz);return true;}
loadGolemAssets();
let boss=null,bossRespawnAt=0,bearBoss=null,bearBossRespawnAt=0,bearTemplate=null,bearAnimations=[];
// Bear animation must be in-place: only the encounter AI moves its world position.
function bearInPlace180(model,clips){
 const roots=new Set(),bones=new Set();
 model.traverse(o=>{if(o.isSkinnedMesh)for(const b of o.skeleton.bones)bones.add(b);});
 for(const b of bones)if(!bones.has(b.parent)){for(let n=b;n;n=n.parent){roots.add(n);if(n===model)break;}}
 roots.add(model);
 const references=new Map();
 return clips.map(original=>{
  const clip=original.clone();
  for(const track of clip.tracks){
   if(!/\.position$/.test(track.name)||track.getValueSize()!==3)continue;
   const parsed=THREE.PropertyBinding.parseTrackName(track.name);
   const node=THREE.PropertyBinding.findNode(model,parsed.nodeName);
   if(!node||!roots.has(node))continue;
   const key=node.uuid;
   if(!references.has(key))references.set(key,node.position.toArray());
   const ref=references.get(key);
   for(let i=0;i<track.values.length;i+=3){track.values[i]=ref[0];track.values[i+1]=ref[1];track.values[i+2]=ref[2];}
  }
  return clip;
 });
}
function attachBear178(m){
 if(!bearTemplate||m.userData.wolfVisual||m.userData.giantModel)return;
 const u=m.userData,model=cloneRiggedModel(bearTemplate),visual=new THREE.Group();const fit=new THREE.Group();fit.add(model);visual.add(fit);m.add(visual);
 model.traverse(o=>{if(o.isMesh){o.castShadow=!mobileQuality;o.receiveShadow=!mobileQuality;o.frustumCulled=false;}});
 const mixer=new THREE.AnimationMixer(model),actions={},clips=bearInPlace180(model,bearAnimations);
 const mapping=wolfClips(clips);mapping.walk=clips.find(c=>/walk|trot/i.test(c.name))||clips.find(c=>/run|locomotion|moving/i.test(c.name))||mapping.walk;mapping.attack=clips.find(c=>/attack|bite|slash|pounce|swipe|maul/i.test(c.name))||mapping.attack;
 if(!mapping.idle){const source=mapping.walk||clips[0];if(source){mapping.idle=source.clone();mapping.idle.name='BearIdlePose';for(const t of mapping.idle.tracks){const n=t.getValueSize();t.times=new Float32Array([0,1]);t.values=new Float32Array([...t.values.slice(0,n),...t.values.slice(0,n)]);}mapping.idle.duration=1;}}
 for(const [key,clip] of Object.entries(mapping))if(clip)actions[key]=mixer.clipAction(clip);
 if(u.isGiantBoss){u.giantModel=visual;u.giantMixer=mixer;u.giantActions=actions;actions.idle?.play();}else{u.wolfVisual=visual;u.golemMixer=mixer;u.golemActions=actions;u.golemLoaded=true;playGolemAction(m,'idle',true);}
 mixer.update(0);
 // The authored bear's skin uses different units from its bind-pose geometry.
 // Measure the evaluated skin in the holder frame, not the unanimated geometry bounds.
 const h=u.isGiantBoss?4.5:1.65;
 function measure(){m.updateMatrixWorld(true);const bounds=new THREE.Box3(),v=new THREE.Vector3(),inv=new THREE.Matrix4().copy(visual.matrixWorld).invert();model.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;const pos=o.geometry.attributes.position;if(o.isSkinnedMesh)o.skeleton.update();const step=Math.max(1,Math.floor(pos.count/(u.bearCenter180?220:8000)));for(let i=0;i<pos.count;i+=step){v.fromBufferAttribute(pos,i);if(o.isSkinnedMesh){if(o.boneTransform)o.boneTransform(i,v);else if(o.applyBoneTransform)o.applyBoneTransform(i,v);}v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);if(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z))bounds.expandByPoint(v);}});return bounds;}
 for(let i=0;i<3;i++){const b=measure(),size=b.getSize(new THREE.Vector3());if(b.isEmpty()||size.y<.000001)break;const k=Math.min(h/size.y,(u.isGiantBoss?8:3.2)/Math.max(size.x,size.z,.000001));fit.scale.multiplyScalar(k);if(Math.abs(k-1)<.005)break;}
 const b=measure();if(!b.isEmpty()){const c=b.getCenter(new THREE.Vector3());fit.position.x-=c.x;fit.position.z-=c.z;fit.position.y-=b.min.y;}
 // Keep evaluated mesh centered even when locomotion is baked into a non-root joint.
 u.bearCenter180=()=>{const b=measure();if(b.isEmpty())return;const c=b.getCenter(new THREE.Vector3());fit.position.x-=c.x;fit.position.z-=c.z;};
 groundAlphaWolf(m);u.wolfGroundTimer=(u.phase||0)%8*.04;
}
function spawnBearBoss178(){
 if(bearBoss||!bearTemplate)return;
 const m=new THREE.Group();m.position.set(42,surfaceY(42,142),142);m.rotation.y=BEAR_FORMATION.facing;m.userData={type:'bear',hp:2200,max:2200,cool:1.2,alive:true,isGiantBoss:true,home:m.position.clone(),returning:false,giantAttackPulse:0,giantAnimTime:0};bearBoss=m;scene.add(m);attachBear178(m);m.userData.healthBar=makeHealthBar(m,5.0,3.24);
}
if(BEARS_ENABLED182)parseEmbeddedGLB('models/realistic_animated_bear_3d_model.glb',g=>{bearTemplate=g.scene;bearAnimations=g.animations||[];for(const m of mobs)if(m.userData.type==='bear'){attachBear178(m);m.userData.alive=true;}},e=>{console.error('Modelo de osos',e);msg('No se pudo cargar el modelo de osos');});
function bossRef178(){return boss;}
function spawnBoss(){
 if(boss)return;
 boss=new THREE.Group();
 boss.position.set(ENEMY_FORMATION.boss[0],surfaceY(...ENEMY_FORMATION.boss),ENEMY_FORMATION.boss[1]);boss.rotation.y=-Math.PI/2;
 boss.userData={hp:1800,max:1800,cool:1.2,alive:true,isGiantBoss:true,home:boss.position.clone(),returning:false,giantAttackPulse:0,giantAnimTime:0};
 scene.add(boss);
 if(giantGolemTemplate)attachGiantBossModel(boss);
 boss.userData.healthBar=makeHealthBar(boss,7.33,3.24);
 document.getElementById('bossbar').style.display='none';
 document.getElementById('bossname').textContent='ALFA DE LOS LOBOS MÁGICOS';
}

 // Dragonkin plateado como protagonista jugable.
 const DRAGONKIN_GLB_B64='models/model-29.glb';
 

let dragonkin=null,dragonkinMixer=null,dragonkinActions={},dragonkinCurrent='';
 function setDragonkinAnimation(kind){
  if(!dragonkinMixer)return;
  const patterns={
   idle:/Btl_Std01$/,
   walk:/Btl_Walk01$/,
   run:/Btl_Run01$/,
   attack:/Btl_Atk0[1-4]$/,
   skill:/Btl_Skl0[1-8]$/
  };
  const pattern=patterns[kind]||patterns.idle;
  const name=Object.keys(dragonkinActions).find(n=>pattern.test(n));
  if(!name||name===dragonkinCurrent)return;
  const next=dragonkinActions[name],prev=dragonkinActions[dragonkinCurrent];
  next.enabled=true;
  next.setLoop(THREE.LoopRepeat,Infinity);
  next.clampWhenFinished=false;
  // El clip de caminata del GLB está exportado con 65 s de duración.
  // Aceleramos la reproducción para que el ciclo sea visible al caminar.
  next.timeScale=(kind==='walk'?1.35:(kind==='run'?1.5:1));
  next.reset();
  next.play();
  if(prev)next.crossFadeFrom(prev,.12,false);
  dragonkinCurrent=name;
 }
 const HAN_SWORD_B64='models/model-30.glb';
 function attachHanSword(){
  const hand=dragonkin.getObjectByName('Hand_R_020');
  if(!hand){console.warn('No se encontró la mano derecha');return;}
  const loader=new THREE.GLTFLoader();
  function equipSword(g,isNew){
   const model=g.scene, oriented=new THREE.Group();oriented.add(model);oriented.updateMatrixWorld(true);
   let bounds=new THREE.Box3().setFromObject(oriented),size=bounds.getSize(new THREE.Vector3());
   if(isNew){if(size.x>size.y&&size.x>=size.z)model.rotation.z+=Math.PI/2;else if(size.z>size.y&&size.z>size.x)model.rotation.x-=Math.PI/2;oriented.updateMatrixWorld(true);bounds=new THREE.Box3().setFromObject(oriented);size=bounds.getSize(new THREE.Vector3());}
   const center=bounds.getCenter(new THREE.Vector3());
   if(!Number.isFinite(size.y)||size.y<.001)throw Error('Espada sin dimensiones');
   hand.updateWorldMatrix(true,false);const ws=hand.getWorldScale(new THREE.Vector3());
   const grip=new THREE.Group();grip.name='HanSwordGrip';
   oriented.position.set(-center.x,-bounds.min.y-size.y*.88,-center.z);
   grip.add(oriented);grip.scale.setScalar(1.65/(size.y*Math.max(Math.abs(ws.x),.000001)));grip.rotation.z=Math.PI/2;grip.position.set(9,0,0);
   const old=hand.getObjectByName('HanSwordGrip');if(old)old.removeFromParent();hand.add(grip);
   model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  }
  loader.load(HAN_SWORD_B64,g=>equipSword(g,false),undefined,e=>console.warn('Espada original',e));
 }
 function loadDragonkin(){
  try{
   const loader=new THREE.GLTFLoader();
   loader.load(DRAGONKIN_GLB_B64,gltf=>{
    dragonkin=gltf.scene;
    // The wings are a separate skinned mesh; keep every original bone and animation.
    const wings=dragonkin.getObjectByName('Object_8');
    if(wings&&wings.isMesh)wings.removeFromParent();

    dragonkin.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(dragonkin);
    const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    // Character scale: keep a playable humanoid/dragonkin silhouette, not the giant world-creature scale.
    const scale=2.05/Math.max(size.y,.001);
    dragonkin.scale.setScalar(scale);
    dragonkin.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
    dragonkin.rotation.y=0;
    dragonkin.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    // Hide the temporary low-poly hero, while preserving the separately attached health bar.
    player.traverse(o=>{if(o.isMesh)o.visible=false;});
    player.add(dragonkin);
    attachHanSword();
    dragonkinMixer=new THREE.AnimationMixer(dragonkin);
    dragonkinActions={};
    gltf.animations.forEach(clip=>{
     let minTime=Infinity,maxTime=-Infinity;
     for(const track of clip.tracks){
      const times=track.times;
      if(times&&times.length){minTime=Math.min(minTime,times[0]);maxTime=Math.max(maxTime,times[times.length-1]);}
     }
     if(!Number.isFinite(minTime)||!Number.isFinite(maxTime)||maxTime<=minTime)return;
     // Los clips del GLB conservan el tiempo absoluto de la sesión de captura.
     // Recortamos desde la primera clave hasta la última y reiniciamos en t=0.
     const startFrame=Math.max(0,Math.floor(minTime*30));
     const endFrame=Math.max(startFrame+1,Math.ceil(maxTime*30));
     const cleanClip=THREE.AnimationUtils.subclip(clip,clip.name,startFrame,endFrame,30);
     dragonkinActions[clip.name]=dragonkinMixer.clipAction(cleanClip);
    });
    player.userData.dragonkinReady=true;
    refreshEquipmentVisual();
    setDragonkinAnimation('idle');
    // Move the hero health bar above the new character.
    if(heroHealth?.group)heroHealth.group.position.y=2.45;
    msg('Dragonkin sin alas · espada Han');
   },undefined,err=>{
    console.error('Dragonkin GLB parse error',err);
    msg('No se pudo cargar el Dragonkin; se mantiene el guerrero provisional');
   });
  }catch(err){
   console.error('Dragonkin decode error',err);
   msg('Error al preparar el Dragonkin; se mantiene el guerrero provisional');
  }
 }
 function loadLionheart117(){
 const loader=new THREE.GLTFLoader();
 loader.load('models/lionheart_experimental.glb',gltf=>{
  const model=gltf.scene;
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  const clips=gltf.animations||[];
  if(!Number.isFinite(size.y)||size.y<.001||!clips.some(c=>/idle/i.test(c.name))||!clips.some(c=>/walk/i.test(c.name))){
   console.warn('Lionheart: invalid model or missing locomotion clips');loadDragonkin();return;
  }
  const scale=2.05/size.y;
  model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  model.traverse(o=>{if(o.isMesh){o.castShadow=!mobileQuality;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
  player.traverse(o=>{if(o.isMesh)o.visible=false;});
  // The scanned armor, cape and weapon are one welded surface. Preserve the bind pose
  // with rigid root weights until a proper segmented rig can be authored.
  model.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   const rootIndex=o.skeleton.bones.findIndex(b=>b.name==='Root');
   if(rootIndex<0)throw new Error('Lionheart root bone missing');
   const joints=o.geometry.attributes.skinIndex,weights=o.geometry.attributes.skinWeight;
   for(let j=0;j<joints.count;j++){joints.setXYZW(j,rootIndex,0,0,0);weights.setXYZW(j,1,0,0,0);}
   joints.needsUpdate=true;weights.needsUpdate=true;
  });
  model.userData.rigidLionheart118=true;
  model.userData.baseLionheartY=model.position.y;
  dragonkin=model;player.add(model);
  dragonkinMixer=new THREE.AnimationMixer(model);dragonkinActions={};dragonkinCurrent='';
  const names={idle:'Btl_Std01',walk:'Btl_Walk01',run:'Btl_Run01'};
  for(const [kind,name] of Object.entries(names)){
   const clip=clips.find(c=>new RegExp(kind,'i').test(c.name));
   if(clip)dragonkinActions[name]=dragonkinMixer.clipAction(clip);
  }
  player.userData.dragonkinReady=true;player.userData.lionheartReady=true;
  refreshEquipmentVisual();
  if(heroHealth?.group)heroHealth.group.position.y=2.45;
  msg('Lionheart · geometría protegida');
 },undefined,err=>{console.warn('Lionheart load failed; restoring Dragonkin',err);loadDragonkin();});
 }

let chosen='warrior',p={hp:125,maxHp:125,mp:45,maxMp:45,lvl:1,xp:0,next:100,gold:0,pots:3,damage:23,skillPoints:0},kills=0,questKills=0,target=null;
function makeHealthBar(parent,y,width=1.35){
 const group=new THREE.Group();group.position.set(0,y,0);parent.add(group);
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
 const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
 texture.encoding=THREE.sRGBEncoding;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:!parent.userData.isGiantBoss,depthWrite:false,toneMapped:false}));
 const labelWidth=parent.userData.isGiantBoss?3.7:2.25;sprite.scale.set(labelWidth,labelWidth*112/512,1);sprite.renderOrder=parent.userData.isGiantBoss?10000:30;group.add(sprite);
 const name=parent.userData.type==='bear'?(parent.userData.isGiantBoss?'Oso Alfa de Nivel 9':'Oso Salvaje de Nivel 7'):(parent.userData.isGiantBoss?'Lobo Alfa de Nivel 7':'Lobo Mágico de Nivel 5');
 let previous='';
 function redraw(value,show=false){group.visible=show;if(!show)return;const max=parent.userData.max||1,hp=Math.max(0,Math.ceil(value*max)),key=hp+'/'+max+'/'+show;if(key===previous)return;previous=key;
 ctx.clearRect(0,0,512,112);ctx.textAlign='center';ctx.font='bold 33px sans-serif';ctx.lineWidth=6;ctx.strokeStyle='#151515';ctx.strokeText(name,256,40);ctx.fillStyle='#fff';ctx.fillText(name,256,40);
 if(show){ctx.fillStyle='#17191c';ctx.fillRect(95,55,322,35);ctx.fillStyle='#b52b32';ctx.fillRect(98,58,316*THREE.MathUtils.clamp(value,0,1),29);ctx.strokeStyle='#b8b5af';ctx.lineWidth=2;ctx.strokeRect(95,55,322,35);ctx.font='bold 26px sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#171717';ctx.strokeText(hp+'/'+max,256,81);ctx.fillStyle='#fff';ctx.fillText(hp+'/'+max,256,81);}
 texture.needsUpdate=true;}
 redraw(1);return {group,sprite,texture,canvas,width,set: redraw};
}
const heroHealth={group:new THREE.Group(),set(){}};
for(const m of mobs)m.userData.healthBar=makeHealthBar(m,m.userData.type==='bear'?2.1:m.userData.type==='wolf'?2.055:m.userData.type==='spirit'?2.35:2.05,1.15);

let move={x:0,y:0},stickActive=false,camYaw=0,camPitch=.22,camDistance=7.0,camDrag=false,lastX=0,lastY=0,lastTime=performance.now(),attackCD=0,specialCD=0;

let smithNearby=false;
function interactSmith(){
 if(!smithNearby){msg('Acércate al herrero para hablar con él');return;}
 openPanel('smith');
}
window.interactSmith=interactSmith;

function msg(t){const e=document.getElementById('message');e.textContent=t;e.style.opacity=1;clearTimeout(msg.timer);msg.timer=setTimeout(()=>e.style.opacity=0,1500)}
function hud(){for(const [id,now,max] of [['hp',p.hp,p.maxHp],['mp',p.mp,p.maxMp],['energy76',energy76,100],['xp',p.xp,p.next]]){const el=document.getElementById(id+'Value174');if(el)el.textContent=Math.ceil(Math.max(0,now))+'/'+max;}for(const [id,v] of [['hp',p.hp/p.maxHp*100],['mp',p.mp/p.maxMp*100],['xp',p.xp/p.next*100]])document.getElementById(id).style.width=Math.max(0,v)+'%';document.getElementById('hpText').textContent=`PV ${Math.ceil(p.hp)} / ${p.maxHp}`;document.getElementById('mpText').textContent=`Energía ${Math.ceil(p.mp)} / ${p.maxMp}`;document.getElementById('xpText').textContent=`EXP ${p.xp} / ${p.next}`;document.getElementById('level').textContent='Nv. '+p.lvl;document.getElementById('gold').textContent=p.gold;document.getElementById('pots').textContent=(p.inventory||[]).filter(i=>i.kind==='potion').reduce((n,i)=>n+i.qty,0);refreshBelt165();document.getElementById('power').textContent=p.damage}
function save(){try{localStorage.setItem('mirWorld3D',JSON.stringify({p,kills,questKills,bossRespawnAt,bearBossRespawnAt}))}catch(e){}}
function gainXP(n){p.xp+=n;while(p.xp>=p.next){p.xp-=p.next;p.lvl++;p.maxHp+=12;p.maxMp+=7;p.hp=p.maxHp;p.mp=p.maxMp;p.baseDamage=(p.baseDamage||p.damage)+3;recalcEquipment();msg('¡Nivel '+p.lvl+'!')}}
function nearest(range=3.6){let best=null,d0=range;for(const m of mobs)if(m.userData.alive){const d=player.position.distanceTo(m.position);if(d<d0){best=m;d0=d}}for(const b of [boss,bearBoss])if(b?.userData.alive){const d=player.position.distanceTo(b.position);if(d<d0){best=b;d0=d}}return best}
const EQUIPMENT_CATALOG=[
 {name:'Espada de aprendiz',icon:'🗡️',rarity:'Común',slot:'weapon',attack:5,defense:0,hp:0},
 {name:'Espada de acero',icon:'⚔️',rarity:'Raro',slot:'weapon',attack:12,defense:0,hp:0},
 {name:'Hoja de magma',icon:'🔥',rarity:'Épico',slot:'weapon',attack:22,defense:0,hp:0},
 {name:'Casco de guardián',icon:'🪖',rarity:'Poco común',slot:'helmet',attack:0,defense:3,hp:8},
 {name:'Coraza antigua',icon:'🛡️',rarity:'Raro',slot:'chest',attack:0,defense:8,hp:22},
 {name:'Botas del viajero',icon:'🥾',rarity:'Común',slot:'boots',attack:0,defense:2,hp:5}
];
const EQUIP_SLOTS=[['weapon','Arma'],['helmet','Casco'],['chest','Armadura'],['boots','Botas']];
function ensureEquipment(){if(!p.equipment)p.equipment={};if(!p.baseDamage)p.baseDamage=p.damage||23;if(!Number.isFinite(p.defense))p.defense=0;}
function equipmentBonus(slot,field){const item=p.equipment&&p.equipment[slot];return item?(item[field]||0):0;}
function recalcEquipment(){
 ensureEquipment();
 p.damage=p.baseDamage+EQUIP_SLOTS.reduce((n,[s])=>n+equipmentBonus(s,'attack'),0);
 p.defense=EQUIP_SLOTS.reduce((n,[s])=>n+equipmentBonus(s,'defense'),0);
 const extraHp=EQUIP_SLOTS.reduce((n,[s])=>n+equipmentBonus(s,'hp'),0);
 const oldExtra=p._equipmentHp||0;
 p.maxHp=Math.max(1,p.maxHp-oldExtra+extraHp);
 p.hp=Math.min(p.maxHp,p.hp+(extraHp-oldExtra));
 p._equipmentHp=extraHp;
}
function equipItem(name){
 ensureEquipment();
 const item=(p.inventory||[]).find(x=>x.name===name);
 if(!item||item.kind!=='equipment'){msg('Ese objeto no se puede equipar');return;}
 const old=p.equipment[item.slot];
 if(old)addLoot({...old,qty:1});
 p.equipment[item.slot]={...item};
 item.qty--;if(item.qty<=0)p.inventory=p.inventory.filter(x=>x.qty>0);
 recalcEquipment();refreshEquipmentVisual();save();hud();openPanel('bag');msg(item.name+' equipado');
}
let modularGearRevision149=0,modularGearSignature149='';
async function syncModularClothes149(){
 const cfg=player.userData.appearance119;if(!cfg?.sex||!modularHero119)return;
 const gear={chest:p.equipment?.chest||null,boots:p.equipment?.boots||null,helmet:p.equipment?.helmet||null};
 const signature=JSON.stringify(gear);if(signature===modularGearSignature149)return;
 modularGearSignature149=signature;const token=++modularGearRevision149;
 try{const next=await window.MirModularAvatar.create(THREE,{...cfg,equipment:gear,armed:true});if(token!==modularGearRevision149){next.dispose();return;}
 const old=modularHero119;player.remove(old.root);player.add(next.root);modularHero119=next;old.dispose?.();updateHeroPortrait(next.root);
 }catch(e){if(token===modularGearRevision149)modularGearSignature149='';console.warn('Modular clothing update',e);}
}
function refreshEquipmentVisual(){
 if(!player)return;
 if(modularHero119){syncModularClothes149();return;}
 if(player.userData.gearVisual){player.remove(player.userData.gearVisual);player.userData.gearVisual=null;}
 // Keep rigged Dragonkin armor and sword; hide placeholder equipment meshes.
 if(dragonkin)return;
 const visual=new THREE.Group();visual.name='equipped_gear_visual';
 const weapon=p.equipment&&p.equipment.weapon;
 if(weapon&&!dragonkin){
  const gold=weapon.rarity==='Épico'?0xff7435:0xc9d5e0;
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.10,.82,.055),new THREE.MeshStandardMaterial({color:gold,metalness:.72,roughness:.28,emissive:weapon.rarity==='Épico'?0x7d2108:0x000000,emissiveIntensity:.7}));
  blade.position.set(.48,1.53,.28);visual.add(blade);
  const guard=new THREE.Mesh(new THREE.BoxGeometry(.34,.07,.10),new THREE.MeshStandardMaterial({color:0xb78b43,metalness:.65,roughness:.3}));guard.position.set(.48,1.11,.28);visual.add(guard);
  const grip=new THREE.Mesh(new THREE.CylinderGeometry(.045,.05,.28,8),new THREE.MeshStandardMaterial({color:0x493024}));grip.position.set(.48,.93,.28);visual.add(grip);
 }
 const armor=p.equipment&&p.equipment.chest;
 if(armor){
  const plate=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),new THREE.MeshStandardMaterial({color:armor.rarity==='Raro'?0x567b9d:0x92734c,metalness:.55,roughness:.38}));
  plate.scale.set(.39,.43,.25);plate.position.set(0,1.58,.04);visual.add(plate);
 }
 const helmet=p.equipment&&p.equipment.helmet;
 if(helmet){
  const cap=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshStandardMaterial({color:0x9b9b9b,metalness:.7,roughness:.3}));
  cap.scale.set(.28,.18,.27);cap.position.set(0,2.88,0);visual.add(cap);
 }
 const boots=p.equipment&&p.equipment.boots;
 if(boots){
  const bootMat=new THREE.MeshStandardMaterial({color:0x55402f,metalness:.15,roughness:.8});
  for(const x of [-.16,.16]){const boot=new THREE.Mesh(new THREE.BoxGeometry(.2,.22,.34),bootMat);boot.position.set(x,.12,.08);visual.add(boot);}
 }
 if(visual.children.length){player.add(visual);player.userData.gearVisual=visual;}
}
// Combat rewards are deliberately empty until the new loot tables are designed.
const LEGACY_LOOT_NAMES=new Set([...EQUIPMENT_CATALOG.map(i=>i.name),'Fragmento de magma','Piedra antigua','Esencia sombría','Cristal ardiente','Núcleo de gólem','Núcleo de magma']);
function clearLegacyLoot162(){if(p.lootRevision>=162)return;ensureEquipment();p.inventory=(p.inventory||[]).filter(i=>!LEGACY_LOOT_NAMES.has(i.name));for(const [slot] of EQUIP_SLOTS)if(LEGACY_LOOT_NAMES.has(p.equipment[slot]?.name))delete p.equipment[slot];p.lootRevision=162;}
function addLoot(item){
 if(!p.inventory)p.inventory=[];
 const found=p.inventory.find(x=>x.name===item.name);
 if(found)found.qty++;
 else p.inventory.push({...item,qty:1});
}
function defeat(m){
 const wasBoss=!!m.userData.isGiantBoss;
 if(!m.userData.alive)return;
 m.userData.alive=false;
 scene.remove(m);
 if(!wasBoss){m.userData.respawnAt=Date.now()+15000+Math.random()*5000;m.userData.golemMixer?.stopAllAction();}
 kills++;questKills++;p.bestiary182=p.bestiary182||{};const species=wasBoss?'alpha':'wolf';p.bestiary182[species]=(p.bestiary182[species]||0)+1;
 const goldReward=wasBoss?250:12,xpReward=wasBoss?250:42;
 p.gold+=goldReward;gainXP(xpReward);
 floatingCombatText(m.position,'+'+goldReward+' 🪙','#ffd45c');
 msg('+'+xpReward+' EXP · +'+goldReward+' oro');
 if(questKills>=4){questKills=0;p.gold+=60;msg('Encargo cumplido: +60 monedas')}
 document.getElementById('questText').textContent=`Derrota 4 lobos mágicos (${questKills}/4)`;
 if(wasBoss){if(m===bearBoss)bearBossRespawnAt=Date.now()+300000;else bossRespawnAt=Date.now()+300000;m.userData.giantMixer?.stopAllAction();m.userData.healthBar?.texture.dispose();m.userData.healthBar?.sprite.material.dispose();if(m===bearBoss)bearBoss=null;else boss=null;document.getElementById('bossbar').style.display='none';msg('¡Jefe derrotado!')}
 save();hud()
}

const combatEffects=[];
function floatingCombatText(worldPos,label,color='#ffd36b'){
 const v=worldPos.clone();v.y+=2.2;
 const el=document.createElement('div');el.className='combat-float';el.textContent=label;el.style.color=color;
 document.body.appendChild(el);
 combatEffects.push({el,pos:v,life:.85,maxLife:.85});
}
function impactFlash(entity,color=0xffb347){
 if(!entity)return;
 const ring=new THREE.Mesh(
  new THREE.TorusGeometry(.48,.055,6,24),
  new THREE.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false})
 );
 ring.rotation.x=Math.PI/2;ring.position.copy(entity.position);ring.position.y=.12;scene.add(ring);
 combatEffects.push({mesh:ring,life:.34,maxLife:.34});
}
function updateCombatEffects(dt){
 for(let i=combatEffects.length-1;i>=0;i--){
  const fx=combatEffects[i];fx.life-=dt;
  if(fx.el){
   const q=camera.position.clone();q.project(camera);
   const p=fx.pos.clone();p.y+=dt*1.35;p.project(camera);
   fx.pos.y+=dt*1.35;
   fx.el.style.left=((p.x*.5+.5)*innerWidth)+'px';
   fx.el.style.top=((-p.y*.5+.5)*innerHeight)+'px';
   fx.el.style.opacity=String(Math.max(0,fx.life/fx.maxLife));
  }
  if(fx.mesh){fx.mesh.scale.setScalar(1+(1-fx.life/fx.maxLife)*1.8);fx.mesh.material.opacity=Math.max(0,fx.life/fx.maxLife);}
  if(fx.life<=0){if(fx.el)fx.el.remove();if(fx.mesh){scene.remove(fx.mesh);fx.mesh.geometry.dispose();fx.mesh.material.dispose()}combatEffects.splice(i,1);}
 }
}
function damageEnemy(entity,amount){
 entity.userData.hp=Math.max(0,entity.userData.hp-amount);
 floatingCombatText(entity.position,'-'+Math.round(amount),'#ffd36b');
 impactFlash(entity,entity.userData.isGiantBoss?0xff542e:0xffd18a);
 if(!entity.userData.isGiantBoss&&entity.userData.golemMixer)playGolemAction(entity,'damage',true);
 if(entity.userData.hp<=0)defeat(entity);
}
function attack(){if(attackCD>0||energy76<8||(player.userData.attackAnim>0&&player.userData.skillAnim128>=0))return;energy76-=8;player.userData.skillAnim128=-1;player.userData.attackAnim=.42;attackCD=.58;const m=(target&&target.userData.alive&&player.position.distanceTo(target.position)<4.2)?target:nearest(4.2);if(!m){msg('Acércate a un enemigo');return}damageEnemy(m,p.damage);const dir=new THREE.Vector3().subVectors(m.position,player.position).normalize();m.position.addScaledVector(dir,.22);if(m.userData.hp>0)msg('¡Impacto!')}
const skills76=[{name:'Corte del Dragón',cd:5,cost:12,range:6,mult:2.4,color:0xffc34d},{name:'Torbellino espiritual',cd:8,cost:18,range:5,mult:1.8,color:0x50caff},{name:'Protección ancestral',cd:15,cost:15,range:0,mult:0,color:0x83ffad},{name:'Furia del Dragón',cd:30,cost:30,range:9,mult:4,color:0xff5533}];
const cooldown76=[0,0,0,0];let shield76=0,energy76=100,tick76=0;
function skillRank76(){return 1+Math.floor((p.lvl-1)/10)}
function cast76(i){if(player.userData.attackAnim>0&&player.userData.skillAnim128>=0)return;const a=skills76[i];if(!a||cooldown76[i]>0||document.getElementById('modal').style.display==='flex')return;if(p.mp<a.cost)return msg('Maná insuficiente');if(i!==2&&safeVillage(player.position.x,player.position.z))return msg('Zona segura');const enemies=[...mobs,...[boss,bearBoss].filter(Boolean)].filter(m=>m.userData.alive&&m.position.distanceTo(player.position)<=a.range&&!safeVillage(m.position.x,m.position.z));if(i!==2&&!enemies.length)return msg('No hay enemigos cerca');p.mp-=a.cost;cooldown76[i]=a.cd;player.userData.skillAnim128=i;player.userData.attackAnim=[.55,.5,.65,1][i];if(i===2)shield76=6;else{enemies.sort((x,y)=>x.position.distanceTo(player.position)-y.position.distanceTo(player.position));const hits=i===0?[enemies[0]]:enemies;for(const m of hits)damageEnemy(m,p.damage*a.mult*(1+.05*(skillRank76()-1)));}const ring=new THREE.Mesh(new THREE.TorusGeometry(i===2?.75:Math.max(1,a.range*.35),.075,8,48),new THREE.MeshBasicMaterial({color:a.color,transparent:true,opacity:.9,depthWrite:false}));ring.rotation.x=Math.PI/2;ring.position.copy(player.position);ring.position.y+=i===2?1:.25;scene.add(ring);combatEffects.push({mesh:ring,life:.65,maxLife:.65});msg(a.name);hud();save();}
window.cast76=cast76;
function tickSkills76(dt){shield76=Math.max(0,shield76-dt);p.mp=Math.min(p.maxMp,p.mp+dt*Math.max(2,p.maxMp*.025));energy76=Math.min(100,energy76+dt*12);for(let i=0;i<4;i++){cooldown76[i]=Math.max(0,cooldown76[i]-dt);const el=document.getElementById('cd76'+i);const v=cooldown76[i]>0?String(Math.ceil(cooldown76[i])):'';if(el.textContent!==v)el.textContent=v;document.getElementById('skill76'+i).disabled=cooldown76[i]>0;}tick76+=dt;if(tick76>.15){tick76=0;hud();document.getElementById('energy76').style.width=energy76+'%';}}
function special(){if(specialCD>0)return;if(p.mp<18){msg('Energía insuficiente');return}p.mp-=18;specialCD=3.5;const m=(target&&target.userData.alive)?target:nearest(8);if(m){player.userData.skillAnim128=0;player.userData.attackAnim=.55;damageEnemy(m,p.damage*2.2);msg('¡Técnica especial!')}else msg('No hay enemigos cerca');hud()}
const POTIONS165=[
 {id:'hp25',name:'Poción de vida 25%',resource:'hp',percent:.25,price:15},
 {id:'hp50',name:'Poción de vida 50%',resource:'hp',percent:.50,price:30},
 {id:'mp25',name:'Poción de maná 25%',resource:'mp',percent:.25,price:15},
 {id:'mp50',name:'Poción de maná 50%',resource:'mp',percent:.50,price:30}
];
function potionItem165(id){return p.inventory.find(i=>i.kind==='potion'&&i.potionId===id);}
function addPotion165(def){addLoot({name:def.name,kind:'potion',slot:'potion',potionId:def.id});}
function migratePotions165(){if(!Array.isArray(p.belt165))p.belt165=['hp25',null,null,null];p.belt165=Array.from({length:4},(_,i)=>POTIONS165.some(d=>d.id===p.belt165[i])?p.belt165[i]:null);const old=Math.max(0,Math.floor(Number(p.pots)||0));if(old){const item=potionItem165('hp25');if(item)item.qty+=old;else p.inventory.push({name:POTIONS165[0].name,kind:'potion',slot:'potion',potionId:'hp25',qty:old});}p.pots=0;}
function potionIcon165(id){const d=POTIONS165.find(x=>x.id===id);if(!d)return '';const color=d.resource==='hp'?'#c54251':'#378cda';return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M25 7h14v15l13 20q7 17-20 17T12 42l13-20z" fill="'+color+'" stroke="#dfd9c7" stroke-width="2"/><path d="M23 7h18v8H23z" fill="#c6a16a"/><path d="M19 41l4-8" stroke="#fff" stroke-width="3" opacity=".65"/><text x="32" y="51" text-anchor="middle" font-size="15" font-weight="bold" fill="white">'+Math.round(d.percent*100)+'%</text></svg>');}
function usePotion165(id){const d=POTIONS165.find(x=>x.id===id),it=potionItem165(id);if(!d||!it||it.qty<=0)return msg('No tienes esta poción');const max=d.resource==='hp'?p.maxHp:p.maxMp;if(p[d.resource]>=max)return msg(d.resource==='hp'?'Vida completa':'Maná completo');const before=p[d.resource];p[d.resource]=Math.min(max,before+max*d.percent);if(--it.qty<=0)p.inventory.splice(p.inventory.indexOf(it),1);hud();save();msg('+'+Math.round(p[d.resource]-before)+(d.resource==='hp'?' PV':' maná')); }
function potion(){usePotion165(p.belt165?.[0]);}
function beltMarkup165(inventory=false){return Array.from({length:4},(_,i)=>{const id=p.belt165?.[i],d=POTIONS165.find(x=>x.id===id),qty=potionItem165(id)?.qty||0;return '<button class="beltSlot165'+(qty?'':' depleted')+'" title="'+(d?d.name:'Hueco vacío')+'" aria-label="'+(inventory?'Configurar':'Usar')+' hueco '+(i+1)+' '+(d?d.name:'vacío')+'" onclick="'+(inventory?'configureBelt165':'useBelt165')+'('+i+')"><span class="beltKey165">'+(i+5)+'</span>'+(d?'<img src="'+potionIcon165(id)+'" alt=""><b>'+qty+'</b>':'<span class="beltPlus165">+</span>')+'</button>';}).join('');}
let beltCache165='';
function refreshBelt165(){const el=document.getElementById('belt165');if(!el||!p.belt165)return;const signature=JSON.stringify(p.belt165.map(id=>[id,potionItem165(id)?.qty||0]));if(signature!==beltCache165){beltCache165=signature;el.innerHTML=beltMarkup165();}}
window.useBelt165=i=>{if(document.getElementById('modal').style.display==='flex')return;const id=p.belt165?.[i];if(!id)return msg('Asigna una poción en la bolsa');usePotion165(id);};
window.configureBelt165=i=>{if(i<0||i>3)return;document.getElementById('invDetail162').innerHTML='<strong>Asignar hueco '+(i+1)+'</strong><div class="beltChoices165">'+POTIONS165.map((d,j)=>'<button onclick="assignBelt165('+i+','+j+')"><img src="'+potionIcon165(d.id)+'" alt="">'+d.name+' · '+(potionItem165(d.id)?.qty||0)+'</button>').join('')+'<button onclick="assignBelt165('+i+',-1)">Vaciar hueco</button></div>';document.getElementById('invDetail162').scrollIntoView({block:'nearest'});};
window.assignBelt165=(i,j)=>{if(i<0||i>3)return;p.belt165[i]=POTIONS165[j]?.id||null;save();refreshBelt165();openPanel('bag');};
window.useInventoryPotion165=i=>{const it=p.inventory[i];if(it?.kind==='potion')usePotion165(it.potionId);openPanel('bag');};
function lockTarget(){const all=mobs.filter(m=>m.userData.alive);for(const b of [boss,bearBoss])if(b?.userData.alive)all.push(b);if(!all.length){target=null;return msg('No hay objetivos')}all.sort((a,b)=>player.position.distanceTo(a.position)-player.position.distanceTo(b.position));target=all[0];msg('Objetivo fijado')}

const SMITH_MATERIALS=[
 {name:'Fragmento de magma',icon:'🔥'},
 {name:'Piedra antigua',icon:'🪨'},
 {name:'Esencia sombría',icon:'🟣'},
 {name:'Cristal ardiente',icon:'💎'},
 {name:'Núcleo de gólem',icon:'🌋'}
];
function smithCost(level){
 const next=level+1;
 return {gold:next*45,materials:[
  {name:'Fragmento de magma',qty:next},
  {name:'Piedra antigua',qty:Math.max(1,Math.ceil(next/2))}
 ]};
}
function inventoryQty(name){
 const it=(p.inventory||[]).find(x=>x.name===name);
 return it?it.qty:0;
}
function smithCanPay(cost){
 return p.gold>=cost.gold&&cost.materials.every(m=>inventoryQty(m.name)>=m.qty);
}
function smithPay(cost){
 p.gold-=cost.gold;
 for(const need of cost.materials){
  const it=(p.inventory||[]).find(x=>x.name===need.name);
  if(it){it.qty-=need.qty;if(it.qty<=0)p.inventory=p.inventory.filter(x=>x.qty>0);}
 }
}
function smithUpgrade(kind,index){
 ensureEquipment();
 let item=null;
 if(kind==='equipped') item=p.equipment[EQUIP_SLOTS[index]?.[0]];
 else item=(p.inventory||[])[index];
 if(!item||(kind!=='equipped'&&item.kind!=='equipment')){
  msg('Selecciona una pieza de equipo');return;
 }
 const level=Number(item.level)||0;
 if(level>=5){msg('Esta pieza ya está en +5');return;}
 const cost=smithCost(level);
 if(!smithCanPay(cost)){msg('Materiales u oro insuficientes');return;}
 smithPay(cost);
 item.level=level+1;
 if(item.slot==='weapon')item.attack=(item.attack||0)+3;
 else {item.defense=(item.defense||0)+2;item.hp=(item.hp||0)+8;}
 if(kind==='equipped'){recalcEquipment();refreshEquipmentVisual();}
 save();hud();openPanel('smith');msg(item.name+' mejorado a +'+item.level);
}
function smithItemCard(item,kind,index){
 const level=Number(item.level)||0;
 const cost=smithCost(level);
 const materials=cost.materials.map(m=>`${m.name} ${m.qty} (tienes ${inventoryQty(m.name)})`).join(' · ');
 const can=level<5&&smithCanPay(cost);
 const stats=item.slot==='weapon'?`Ataque +${item.attack||0}`:`Defensa +${item.defense||0} · PV +${item.hp||0}`;
 const action=level>=5?'MÁXIMO +5':`<button style="width:100%;min-height:40px;margin-top:6px" ${can?'':'disabled'} onclick="smithUpgrade('${kind}',${index})">MEJORAR A +${level+1} · 🪙 ${cost.gold}</button>`;
 return `<div class="panel" style="margin:7px 0;padding:9px"><b>${item.icon||'⚔️'} ${item.name} <span style="color:#eac77f">+${level}</span></b><p>${stats}</p><p style="font-size:10px">Coste: ${materials}</p>${action}</div>`;
}
function openSmith(){return '<h2>Forja de la Aldea</h2><p>Refuerzo de equipo equipado · hasta +5.</p><p>Oro disponible: '+p.gold+'</p>'+EQUIP_SLOTS.map(([slot,label],i)=>{const it=p.equipment[slot],rank=Math.max(0,Math.min(5,Number(it?.reinforce182)||0));return '<p>'+label+': '+(it?inventoryEscape162(it.name)+' +'+rank:'Vacío')+(it&&rank<5?' <button onclick="reinforce182('+i+')">Mejorar · '+(80*(rank+1))+' oro</button>':'')+'</p>';}).join('');}
window.reinforce182=i=>{if(!smithNearby)return msg('Acércate al herrero');const slot=EQUIP_SLOTS[i]?.[0],it=p.equipment[slot];if(!it)return;const rank=Math.max(0,Math.min(5,Number(it.reinforce182)||0)),cost=80*(rank+1);if(rank>=5)return msg('Refuerzo máximo');if(p.gold<cost)return msg('Oro insuficiente');p.gold-=cost;it.reinforce182=rank+1;if(slot==='weapon')it.attack=(Number(it.attack)||0)+3;else{it.defense=(Number(it.defense)||0)+2;it.hp=(Number(it.hp)||0)+5;}recalcEquipment();hud();save();openPanel('smith');msg('Equipo reforzado +'+it.reinforce182);};
function bestiary182(){const b=p.bestiary182||{};return '<h2>Bestiario</h2><p>Registro de criaturas desde esta actualización.</p><h3>Lobo Mágico de Nivel 5</h3><p>85 PV · Reaparición: 15–20 s · Derrotados: '+(b.wolf||0)+'</p><h3>Lobo Alfa de Nivel 7</h3><p>1800 PV · Reaparición: 5 min · Derrotados: '+(b.alpha||0)+'</p>';}


const villagers72=[];
const npcGeo72={head:new THREE.SphereGeometry(.19,12,8),body:new THREE.CylinderGeometry(.24,.34,.77,10),limb:new THREE.CylinderGeometry(.075,.09,.43,8),hat:new THREE.ConeGeometry(.42,.24,16),belt:new THREE.CylinderGeometry(.27,.29,.09,10)};
function makeVillager72(name,role,x,z,color,walking=false){
 const g=new THREE.Group(),cloth=new THREE.MeshStandardMaterial({color,roughness:.9}),skin=new THREE.MeshStandardMaterial({color:0xcfa780}),dark=new THREE.MeshStandardMaterial({color:0x302a25}),hat=new THREE.MeshStandardMaterial({color:0xbba06a});
 function part(geo,mat,x,y,z,parent=g){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
 part(npcGeo72.body,cloth,0,1.05,0);part(npcGeo72.belt,dark,0,.92,0);part(npcGeo72.head,skin,0,1.65,0);part(npcGeo72.hat,hat,0,1.88,0);
 const limbs=[];for(const sign of [-1,1]){for(const arm of [false,true]){const pivot=new THREE.Group();pivot.position.set(sign*(arm?.29:.13),arm?1.39:.72,0);g.add(pivot);part(npcGeo72.limb,arm?cloth:dark,0,-.22,0,pivot);limbs.push(pivot);}}
 const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.strokeStyle='#171d19';ctx.lineWidth=7;ctx.strokeText(name,256,40);ctx.fillStyle='#ffe2a0';ctx.fillText(name,256,40);ctx.font='25px sans-serif';ctx.strokeText(role,256,76);ctx.fillStyle='#ffffff';ctx.fillText(role,256,76);const tex=new THREE.CanvasTexture(c);const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false}));label.renderOrder=10000;label.position.y=2.65;label.scale.set(3.5,.66,1);g.add(label);g.position.set(x,surfaceY(x,z),z);scene.add(g);const v={g,name,role,x,z,walking,limbs,t:0};villagers72.push(v);if(!walking){v.collider={type:'circle',x,z,r:.35};worldColliders.push(v.collider);}return v;
}
const npcModels73=["models/model-31.glb","models/model-32.glb","models/model-33.glb"];
const mainNPC73=[makeVillager72('Liang','Equipamiento',-19,-26,0x405e83),makeVillager72('Mei','Alquimista',5,-8,0x477b64),makeVillager72('Shen','Misiones',14,-20,0x8c5340)];
// Dedicated establishments, preserving original model geometry and materials.
const npcShops97=[
 {url:'models/casa%20comerciante.glb',x:-19,z:-31,width:10,height:11,rotation:Math.PI/2},
 {url:'models/puesto_alquimista_optimizado.glb',x:11,z:-8,width:4.2,height:3.675,rotation:0},
 {url:'models/tavern_medieval_house.glb',x:14,z:-29,width:16,height:16,rotation:Math.PI}
];
function loadNPCShop97(i){
 if(i>=npcShops97.length)return;
 const spec=npcShops97[i],v=mainNPC73[i];
 parseEmbeddedGLB(spec.url,g=>{
  try{
   const root=new THREE.Group(),pivot=new THREE.Group(),model=g.scene;root.add(pivot);pivot.add(model);
   root.updateMatrixWorld(true);
   if(i===1){
    const all=new THREE.Box3().setFromObject(model),as=all.getSize(new THREE.Vector3()),remove=[];
    model.traverse(o=>{if(!o.isMesh)return;const bb=new THREE.Box3().setFromObject(o),ss=bb.getSize(new THREE.Vector3());if(ss.x>as.x*.55&&ss.z>as.z*.55&&ss.y<as.y*.12&&bb.min.y<all.min.y+as.y*.15)remove.push(o);});
    for(const o of remove)o.removeFromParent();
   }
   const b=new THREE.Box3().setFromObject(model),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
   if(![sz.x,sz.y,sz.z].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid shop bounds');
   const f=Math.min(spec.width/Math.max(sz.x,sz.z),spec.height/sz.y);
   pivot.scale.setScalar(f);pivot.position.set(-c.x*f,-b.min.y*f,-c.z*f);
   root.rotation.y=spec.rotation;root.position.set(spec.x,surfaceY(spec.x,spec.z)-.04,spec.z);
   model.traverse(o=>{if(o.isMesh){o.castShadow=!mobileQuality;o.receiveShadow=true;}});
   scene.add(root);root.updateMatrixWorld(true);
   const wb=new THREE.Box3().setFromObject(root),ws=wb.getSize(new THREE.Vector3()),wc=wb.getCenter(new THREE.Vector3());
   worldColliders.push({type:'rect',x:wc.x,z:wc.z,hx:ws.x*(i===1?.34:.43),hz:ws.z*(i===1?.30:i===0?.32:.43)});if(i!==2){const front=i===1?-1:1;v.x=wc.x+(i===0?1.8:0);v.z=wc.z+front*ws.z*(i===0?.53:.36)-(i===0?1.65:0);v.g.position.set(v.x,surfaceY(v.x,v.z),v.z);if(v.collider){v.collider.x=v.x;v.collider.z=v.z;}}
  }catch(e){console.warn('Establecimiento NPC',spec.url,e);}
  loadNPCShop97(i+1);
 },e=>{console.warn('Establecimiento NPC',spec.url,e);loadNPCShop97(i+1);});
}
loadNPCShop97(0);
// LXXIV: measure the actual posed vertices, not the unskinned geometry bounds.
function shenVisibleBounds74(root){
 root.updateMatrixWorld(true);
 const bounds=new THREE.Box3(),pt=new THREE.Vector3();
 root.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;
  for(let n=o;n;n=n.parent){if(!n.visible)return;}
  if(o.isSkinnedMesh&&o.skeleton)o.skeleton.update();
  const pos=o.geometry.attributes.position;
  for(let j=0;j<pos.count;j++){
   pt.fromBufferAttribute(pos,j);
   if(o.isSkinnedMesh){if(typeof o.boneTransform==='function')o.boneTransform(j,pt);else if(typeof o.applyBoneTransform==='function')o.applyBoneTransform(j,pt);}
   pt.applyMatrix4(o.matrixWorld);
   if(Number.isFinite(pt.x)&&Number.isFinite(pt.y)&&Number.isFinite(pt.z))bounds.expandByPoint(pt);
  }
 });
 return bounds.isEmpty()?new THREE.Box3().setFromObject(root):bounds;
}
function loadNPC73(i){if(i>=mainNPC73.length)return;const v=mainNPC73[i];parseEmbeddedGLB(npcModels73[i],gl=>{try{const model=gl.scene;model.updateMatrixWorld(true);const b=i===2?shenVisibleBounds74(model):new THREE.Box3().setFromObject(model),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());if(!Number.isFinite(sz.y)||sz.y<=0)throw Error('NPC bounds');const f=(i===2?1.72:1.85)/sz.y;const holder=new THREE.Group();holder.add(model);holder.scale.setScalar(f);holder.position.set(-c.x*f,-b.min.y*f,-c.z*f);model.traverse(o=>{if(o.isMesh){o.castShadow=!mobileQuality;o.receiveShadow=!mobileQuality;}});for(const child of [...v.g.children])if(!child.isSprite)v.g.remove(child);v.g.add(holder);v.g.rotation.y=i===1?Math.PI:i===2?3*Math.PI/2:0;if(i===2){v.g.position.y=surfaceY(v.x,v.z);for(const child of v.g.children)if(child.isSprite)child.position.y=2.04;}}catch(e){console.warn('NPC fallback',e);}loadNPC73(i+1);},e=>{console.warn('NPC fallback',e);loadNPC73(i+1);});}loadNPC73(0);

const stock72=[{name:'Espada de la aldea',icon:'⚔️',slot:'weapon',attack:8,price:100},{name:'Casco de viajero',icon:'🪖',slot:'helmet',defense:2,hp:10,price:65},{name:'Túnica reforzada',icon:'🛡️',slot:'chest',defense:4,hp:20,price:120},{name:'Botas de viajero',icon:'🥾',slot:'boots',defense:2,hp:8,price:55}];
let near72=null;
function nearRole72(role){return villagers72.some(v=>v.role===role&&v.g.position.distanceTo(player.position)<4);}
function talk72(){if(near72&&near72.g.position.distanceTo(player.position)<4){openPanel('npc72:'+near72.role);}else if(smithNearby)interactSmith();}
function panel72(role){let s=`<h2>${role}</h2><p>Oro: ${p.gold}</p>`;if(role==='Equipamiento'){s+=stock72.map((it,i)=>`<p>${it.icon} ${it.name} · ${it.price} oro · ${it.attack?'Ataque +'+it.attack:'Defensa +'+it.defense+' / PV +'+it.hp} <button onclick="buy72(${i})">Comprar</button></p>`).join('');s+='<h3>Vender equipo de la bolsa</h3>'+p.inventory.map((it,i)=>it.kind==='equipment'?`<p>${it.name} · <button onclick="sell72(${i})">Vender por 20 oro</button></p>`:'').join('');}else if(role==='Alquimista')s+=POTIONS165.map((d,i)=>'<div class="potionShop165"><img src="'+potionIcon165(d.id)+'" alt=""><div><strong>'+d.name+'</strong><p>Recupera '+Math.round(d.percent*100)+'% del máximo de '+(d.resource==='hp'?'vida':'maná')+'</p><button onclick="buyPotion165('+i+')">Comprar · '+d.price+' oro</button></div></div>').join('');else if(role==='Misiones'){const q=p.villageQuest72;s+=!q?'<p>Derrota 8 criaturas de las tierras salvajes. Recompensa: 150 oro y 100 EXP.</p><button onclick="quest72()">Aceptar encargo</button>':`<p>Progreso: ${Math.min(8,Math.max(0,kills-q.start))}/8</p><button onclick="quest72()">Reclamar recompensa</button>`;}else s+='<p>Bienvenido a la aldea. Las tierras salvajes están al este.</p>';return s;}
window.buyPotion165=i=>{const d=POTIONS165[i];if(!d||!nearRole72('Alquimista'))return msg('Acércate a la alquimista');if(p.gold<d.price)return msg('Oro insuficiente');p.gold-=d.price;addPotion165(d);save();hud();openPanel('npc72:Alquimista');};
window.buy72=function(i){if(!nearRole72('Equipamiento'))return msg('Acércate al comerciante');const it=stock72[i];if(!it||p.gold<it.price)return msg('Oro insuficiente');p.gold-=it.price;addLoot({...it,kind:'equipment',rarity:'Común',level:0});save();hud();openPanel('npc72:Equipamiento');};
window.sell72=function(i){if(!nearRole72('Equipamiento'))return;const it=p.inventory[i];if(!it||it.kind!=='equipment')return;it.qty--;if(it.qty<=0)p.inventory.splice(i,1);p.gold+=20;save();hud();openPanel('npc72:Equipamiento');};
window.quest72=function(){if(!nearRole72('Misiones'))return;if(!p.villageQuest72){p.villageQuest72={start:kills};msg('Encargo aceptado');}else if(kills-p.villageQuest72.start>=8){delete p.villageQuest72;p.gold+=150;gainXP(100);msg('Encargo completado');}else return msg('Aún faltan criaturas');save();hud();openPanel('npc72:Misiones');};
window.talk72=talk72;
function updateVillagers72(dt){near72=null;let best=3.8;for(const v of villagers72){if(v.walking){v.t+=dt*.32;const x=v.x+Math.sin(v.t)*2,z=v.z+Math.cos(v.t)*2;if(!blockedAt(x,z)){v.g.rotation.y=Math.atan2(x-v.g.position.x,z-v.g.position.z);v.g.position.set(x,surfaceY(x,z),z);v.limbs.forEach((l,i)=>l.rotation.x=Math.sin(v.t*14)*(i<2?1:-1)*.32);}}const d=v.g.position.distanceTo(player.position);if(d<best){best=d;near72=v;}}const b=document.getElementById('talk72');b.style.display=near72?'inline-flex':'none';if(near72)b.textContent='HABLAR: '+near72.name+' · E';}

let mapBase71=null;
let mapView167={zoom:1,x:270,y:270};
function drawMap71(){const c=document.getElementById('worldMap71');if(!c)return;const ctx=c.getContext('2d'),N=540,k=N/260,X=x=>(x+95)*k,Z=z=>(z+95)*k;
if(!mapBase71){mapBase71=document.createElement('canvas');mapBase71.width=mapBase71.height=N;const b=mapBase71.getContext('2d');for(let j=0;j<N;j+=3)for(let i=0;i<N;i+=3){const x=i/k-95,z=j/k-95,h=landHeight(x,z),r=rockMask68(x,z),shade=Math.max(-20,Math.min(25,(landHeight(x-1,z-1)-h)*12));b.fillStyle=lakeDistance(x,z)<0?'#377d8c':`rgb(${Math.round(65+75*r+shade)},${Math.round(112-15*r+shade)},${Math.round(53+40*r+shade)})`;if(villageStone164(x,z)>.5)b.fillStyle='#a89b82';b.fillRect(i,j,3,3);}b.strokeStyle='#c9ac79';b.lineWidth=9;for(const [x,z,u,v] of [[24,-14,78,-14],...bearRoad178]){b.beginPath();b.moveTo(X(x),Z(z));b.lineTo(X(u),Z(v));b.stroke();}for(const t of forestSites){b.fillStyle=t===forestSites[0]?'#e98a36':'#d99ab9';b.beginPath();b.arc(X(t.x),Z(t.z),4,0,Math.PI*2);b.fill();}b.strokeStyle='#d5c7aa';b.lineWidth=4;for(const [x,z,u,v] of villageWalls71){b.beginPath();b.moveTo(X(x),Z(z));b.lineTo(X(u),Z(v));b.stroke();}}
ctx.clearRect(0,0,N,N);ctx.save();ctx.translate(N/2,N/2);ctx.scale(mapView167.zoom,mapView167.zoom);ctx.translate(-mapView167.x,-mapView167.y);ctx.drawImage(mapBase71,0,0);function mark(x,z,color,label){ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(x),Z(z),5/mapView167.zoom,0,Math.PI*2);ctx.fill();if(label){ctx.font='bold '+(12/mapView167.zoom)+'px sans-serif';ctx.textAlign='center';ctx.strokeStyle='#15211b';ctx.lineWidth=3/mapView167.zoom;ctx.strokeText(label,X(x),Z(z)-9/mapView167.zoom);ctx.fillStyle='#fff4d7';ctx.fillText(label,X(x),Z(z)-9/mapView167.zoom);}}
mark(-11,12,'#e8c184','Casa oriental');mark(-38,-12,'#e8c184','Molino');mark(-38,-12,'#8de1ed','Lago');mark(npc.position.x,npc.position.z,'#e8c184','Forja');mark(132,-14,'#c7a2ef','Lobos');if(BEARS_ENABLED182)mark(42,142,'#c7a2ef','Osos');for(const m of mobs)if(m.userData.alive)mark(m.position.x,m.position.z,'#e77962','');mark(boss?boss.position.x:ENEMY_FORMATION.boss[0],boss?boss.position.z:-14,'#c54b8d',boss?'Jefe':'Zona del jefe');for(const v of villagers72)mark(v.g.position.x,v.g.position.z,'#72d9c0',v.walking?'':v.role);mark(player.position.x,player.position.z,'#fff','TÚ');ctx.restore();ctx.fillStyle='#fff';ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.fillText('N ↑',N-25,22);}

function clampMap167(){const half=270/mapView167.zoom;mapView167.x=THREE.MathUtils.clamp(mapView167.x,half,540-half);mapView167.y=THREE.MathUtils.clamp(mapView167.y,half,540-half);}
function zoomMap167(f,x=270,y=270){const v=mapView167,old=v.zoom,next=THREE.MathUtils.clamp(old*f,1,5);v.x+=(x-270)*(1/old-1/next);v.y+=(y-270)*(1/old-1/next);v.zoom=next;clampMap167();drawMap71();const label=document.getElementById('mapZoom167');if(label)label.textContent=Math.round(next*100)+'%';}
window.zoomMap167=zoomMap167;
window.centerMap167=()=>{mapView167.x=(player.position.x+95)*540/260;mapView167.y=(player.position.z+130)*540/260;zoomMap167(Math.max(1,2/mapView167.zoom));};
window.resetMap167=()=>{mapView167={zoom:1,x:270,y:270};zoomMap167(1);};
function setupMap167(){const canvas=document.getElementById('worldMap71'),points=new Map();let previous=null;const pos=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*540/r.width,y:(e.clientY-r.top)*540/r.height};};const gesture=()=>{const a=[...points.values()];return a.length>1?{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}:a[0];};canvas.addEventListener('wheel',e=>{e.preventDefault();const q=pos(e);zoomMap167(Math.exp(-e.deltaY*.002),q.x,q.y);},{passive:false});canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,pos(e));previous=gesture();});canvas.addEventListener('pointermove',e=>{if(!points.has(e.pointerId))return;points.set(e.pointerId,pos(e));const q=gesture();if(previous&&q){mapView167.x-=(q.x-previous.x)/mapView167.zoom;mapView167.y-=(q.y-previous.y)/mapView167.zoom;if(q.d&&previous.d)zoomMap167(q.d/previous.d,q.x,q.y);else{clampMap167();drawMap71();}}previous=q;});for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{points.delete(e.pointerId);previous=gesture();});drawMap71();}
function inventoryIcon162(kind){
 const shapes={weapon:'<path d="M17 48L45 10l8 1-1 8-29 35z" fill="#b9d5df" stroke="#e8f4fa" stroke-width="2"/><path d="M12 42l15 12M17 50l-8 9" stroke="#ba9355" stroke-width="5" stroke-linecap="round"/>',helmet:'<path d="M12 32a20 22 0 0 1 40 0v17l-14 7V36H26v20l-14-7z" fill="#91aab8" stroke="#d6e1e6" stroke-width="2"/>',chest:'<path d="M21 10l11 7 11-7 15 12-9 13-6-4v25H21V31l-6 4-9-13z" fill="#987c56" stroke="#d6b98b" stroke-width="2"/>',boots:'<path d="M15 10h15v28l-15 9H7v10h23l8-9V10h15v36l-9 11H32" fill="#8a6848" stroke="#caaa84" stroke-width="2"/>',potion:'<path d="M26 8h12v14l13 21q6 15-19 15T13 43l13-21z" fill="#b94051" stroke="#e9c2bc" stroke-width="2"/><path d="M24 8h16v7H24z" fill="#c59b60"/><path d="M21 38l-4 9" stroke="#ffd4d9" stroke-width="3"/>',other:'<path d="M10 21l22-12 22 12v28L32 60 10 49z" fill="#557784" stroke="#a6c3cb" stroke-width="2"/><path d="M10 21l22 13 22-13M32 34v26" fill="none" stroke="#a6c3cb" stroke-width="2"/>'};
 return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+(shapes[kind]||shapes.other)+'</svg>');
}
function inventoryEscape162(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
let bagSelection184=null,bagPreview184=null,bagAngle184=.25;
const bagEsc184=inventoryEscape162;
function bagIcon184(it){return it.kind==='potion'?potionIcon165(it.potionId):inventoryIcon162(it.slot||'other');}
function bagRarity184(it){return /legend/i.test(it.rarity||'')?'legend':/épico|epic/i.test(it.rarity||'')?'epic':/raro|rare/i.test(it.rarity||'')?'rare':/poco|uncommon/i.test(it.rarity||'')?'green':'common';}
function bagTile184(it,label){return it?'<img src="'+bagIcon184(it)+'" alt=""><span>'+bagEsc184(label||it.name)+'</span>'+(it.qty>1?'<b>'+it.qty+'</b>':''):'<span class="bagEmpty184">◇ '+bagEsc184(label||'')+'</span>';}
function renderInventory162(){
 const items=p.inventory||[],capacity=Math.max(30,items.length), filtered=items.map((it,i)=>({it,i}));
 return '<header class="bagHeader184"><div><small>CRÓNICAS DE MIR · AVENTURERO</small><h2>Equipo y bolsa</h2></div><div class="bagGold184">◈ '+p.gold+' oro <span>'+items.length+'/'+capacity+' espacios</span></div><button onclick="closePanel()" aria-label="Cerrar bolsa">✕</button></header><div class="bagLayout184"><aside class="bagGear184"><h3>Equipado</h3>'+EQUIP_SLOTS.map(([slot,label],i)=>'<button class="bagTile184 gear '+(p.equipment[slot]?bagRarity184(p.equipment[slot]):'empty')+'" onclick="bagInspectGear184('+i+')">'+bagTile184(p.equipment[slot],label)+'</button>').join('')+'<button onclick="openPanel(\'smith\')">Forja ↗</button></aside><section class="bagCharacter184"><div class="bagName184">'+bagEsc184(player.userData.appearance119?.name||'Aventurero')+' <small>Nv. '+p.lvl+'</small></div><canvas id="bagCanvas184" width="320" height="400" aria-label="Vista 3D del personaje"></canvas><div class="bagRotate184"><button onclick="bagRotate184(-.5)">↶</button><span>Arrastra para girar</span><button onclick="bagRotate184(.5)">↷</button></div><button class="bagStatButton185" onclick="bagAttributes185()">⌕ Atributos detallados</button><div class="bagStats184"><div>Ataque <b>'+p.damage+'</b></div><div>Defensa <b>'+(p.defense||0)+'</b></div><div>Vida <b>'+Math.ceil(p.hp)+'/'+p.maxHp+'</b></div><div>Maná <b>'+Math.ceil(p.mp)+'/'+p.maxMp+'</b></div></div></section><section class="bagStorage184"><h3>Inventario</h3><div class="bagGrid184">'+filtered.map(({it,i})=>'<button class="bagTile184 '+bagRarity184(it)+'" onclick="inspectItem162('+i+')" data-index="'+i+'" title="'+bagEsc184(it.name)+'">'+bagTile184(it)+'</button>').join('')+Array.from({length:Math.max(0,capacity-items.length)},()=>'<div class="bagTile184 empty"></div>').join('')+'</div><div id="invDetail162" aria-live="polite">Selecciona un objeto para consultar sus atributos.</div><h3>Cinturón rápido</h3><div class="invBelt165">'+beltMarkup165(true)+'</div></section></div>';
}
window.bagAttributes185=()=>{
 const eq=field=>EQUIP_SLOTS.reduce((n,[slot])=>n+equipmentBonus(slot,field),0);
 const rows=[['Ataque',p.damage,p.baseDamage,eq('attack')],['Defensa',p.defense||0,0,eq('defense')],['Vida máxima',p.maxHp,p.maxHp-eq('hp'),eq('hp')],['Maná máximo',p.maxMp,p.maxMp,0],['Evasión','—','—','—'],['Precisión','—','—','—'],['Bonificación EXP','0 %','0 %','0 %'],['Bonificación ataque','—','—','—']];
 document.getElementById('invDetail162').innerHTML='<h3>Atributos y procedencia</h3><div class="bagAttr185"><table><thead><tr><th>Atributo</th><th>Total</th><th>Base</th><th>Equipo</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+bagEsc184(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table><p>Espíritus · Códice · Piedras mágicas: sistemas aún no disponibles.</p><p>— indica un atributo todavía no implementado.</p></div>';
};
function bagDetails184(it,actions){return '<div class="bagDetail184"><img src="'+bagIcon184(it)+'" alt=""><div><strong>'+bagEsc184(it.name)+'</strong> '+(it.reinforce182?' +'+it.reinforce182:'')+'<p>'+bagEsc184(it.rarity||'Común')+' · Cantidad: '+(it.qty||1)+'</p>'+(it.kind==='equipment'?'<p>Ataque +'+(it.attack||0)+' · Defensa +'+(it.defense||0)+' · PV +'+(it.hp||0)+'</p>':'')+actions+'</div></div>';}
window.inspectItem162=i=>{const it=p.inventory[i];if(!it)return;bagSelection184=it;document.querySelectorAll('.bagGrid184 button').forEach(el=>el.classList.toggle('selected',Number(el.dataset.index)===i));document.getElementById('invDetail162').innerHTML=bagDetails184(it,it.kind==='equipment'?'<button onclick="equipInventory162('+i+')">Equipar</button>':it.kind==='potion'?'<button onclick="useInventoryPotion165('+i+')">Usar</button>':'');};
window.bagInspectGear184=i=>{const slot=EQUIP_SLOTS[i]?.[0],it=p.equipment[slot];document.getElementById('invDetail162').innerHTML=it?bagDetails184(it,'<button onclick="bagUnequip184('+i+')">Desequipar</button>'):'Hueco de equipo vacío.';};
function bagReturn184(it){p.inventory.push({...it,qty:1});}
function bagChanged184(){recalcEquipment();p.hp=Math.max(0,p.hp);refreshEquipmentVisual();save();hud();openPanel('bag');}
window.equipInventory162=i=>{const it=p.inventory[i];if(!it||it.kind!=='equipment'||!EQUIP_SLOTS.some(([slot])=>slot===it.slot))return;const old=p.equipment[it.slot];p.equipment[it.slot]={...it,qty:1};if(--it.qty<=0)p.inventory.splice(i,1);if(old)bagReturn184(old);bagChanged184();msg(it.name+' equipado');};
window.bagUnequip184=i=>{const slot=EQUIP_SLOTS[i]?.[0],it=p.equipment[slot];if(!it)return;if(p.inventory.length>=30)return msg('Bolsa llena');bagReturn184(it);delete p.equipment[slot];bagChanged184();};
function stopBag184(){if(bagPreview184){bagPreview184.target.dispose();bagPreview184=null;}}
window.bagRotate184=angle=>{bagAngle184+=angle;};
function setupBag184(){const c=document.getElementById('bagCanvas184');let x=null;c.onpointerdown=e=>{x=e.clientX;c.setPointerCapture(e.pointerId);};c.onpointermove=e=>{if(x!==null){bagAngle184+=(e.clientX-x)*.012;x=e.clientX;}};c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>{x=null;};}
function drawBag184(t){
 const c=document.getElementById('bagCanvas184');if(!c)return;
 const source=modularHero119?.root||player;
 if(!bagPreview184||bagPreview184.source!==source){
 stopBag184();
 const scene184=new THREE.Scene(),model=cloneRiggedModel(source);model.position.set(0,0,0);model.rotation.set(0,0,0);model.traverse(o=>{if(o.isSprite)o.visible=false;});scene184.add(model);model.updateMatrixWorld(true);
 const cam=new THREE.PerspectiveCamera(34,320/400,.01,30);cam.position.set(0,1.12,4.6);cam.lookAt(0,1.02,0);
 scene184.background=new THREE.Color(0x182c2d);scene184.add(new THREE.HemisphereLight(0xfff6e7,0x465e5c,1.5));const light=new THREE.DirectionalLight(0xffe3b2,1.5);light.position.set(3,5,4);scene184.add(light);
 bagPreview184={source,scene184,model,cam,target:new THREE.WebGLRenderTarget(320,400),pixels:new Uint8Array(320*400*4),next:0};
 }
 const q=bagPreview184;if(t<q.next)return;q.next=t+90;q.model.rotation.y=bagAngle184;
 const prev=renderer.getRenderTarget();try{renderer.setRenderTarget(q.target);renderer.render(q.scene184,q.cam);renderer.readRenderTargetPixels(q.target,0,0,320,400,q.pixels);const ctx=c.getContext('2d'),img=ctx.createImageData(320,400);for(let y=0;y<400;y++)img.data.set(q.pixels.subarray((399-y)*1280,(400-y)*1280),y*1280);ctx.putImageData(img,0,0);}finally{renderer.setRenderTarget(prev);}
}
function openPanel(type){document.getElementById('menu167').hidden=true;document.getElementById('menuToggle167').setAttribute('aria-expanded','false');document.getElementById('modal').classList.toggle('map167',type==='map');document.getElementById('modal').classList.toggle('bag184',type==='bag');if(type!=='bag')stopBag184();let s='';ensureEquipment();if(type==='hero')s=`<h2>Héroe · Nivel ${p.lvl}</h2><p>PV ${Math.ceil(p.hp)}/${p.maxHp} · Maná ${Math.ceil(p.mp)}/${p.maxMp} · Energía ${Math.round(energy76)}/100 · EXP ${p.xp}/${p.next} · Ataque ${p.damage} · Defensa ${p.defense||0}</p><p>Puntos de mejora: ${p.skillPoints}</p><h3>Habilidades · Rango ${skillRank76()}</h3>${skills76.map(a=>`<p>${a.name} · ${a.cost} maná · ${a.cd}s</p>`).join('')}<h3>Equipamiento</h3>${EQUIP_SLOTS.map(([slot,label])=>`<p>${label}: ${p.equipment[slot]?p.equipment[slot].icon+' '+p.equipment[slot].name:'Vacío'}</p>`).join('')}<button onclick="upgrade()">Mejorar ataque (+5)</button>`;if(type==='bag')s=renderInventory162();if(type==='bestiary')s=bestiary182();if(type==='smith')s=openSmith();if(type.startsWith('npc72:'))s=panel72(type.slice(6));if(type==='map')s=`<h2>Mapa del mundo</h2><div class="mapToolbar167"><button onclick="zoomMap167(0.8)">−</button><span id="mapZoom167">100%</span><button onclick="zoomMap167(1.25)">+</button><button onclick="centerMap167()">Mi posición</button><button onclick="resetMap167()">Vista general</button></div><canvas id="worldMap71" width="540" height="540"></canvas><p>Arrastra para explorar · Rueda o pellizco para ampliar</p><p>⚪ Tú · 🟠 Monstruos · 🟣 Jefe · 🟡 Edificios</p>`;document.getElementById('modalContent').innerHTML=s;document.getElementById('modal').style.display='flex';if(type==='bag')setupBag184();if(type==='map'){mapView167={zoom:1,x:270,y:270};setupMap167();}}
function closePanel(){stopBag184();document.getElementById('modal').style.display='none'}
function upgrade(){if(p.skillPoints<=0){msg('No tienes puntos');return}p.skillPoints--;p.baseDamage=(p.baseDamage||p.damage)+5;recalcEquipment();openPanel('hero');save()}
window.attack=attack;window.special=special;window.potion=potion;window.lockTarget=lockTarget;window.openPanel=openPanel;window.closePanel=closePanel;window.upgrade=upgrade;window.equipItem=equipItem;
// Joystick: left screen zone; camera: right screen zone. They never share movement state.
const stick=document.getElementById('stick'),knob=document.getElementById('knob');
function layoutCompactHUD(){const stats=document.getElementById('stats'),quest=document.getElementById('quest');quest.style.top=matchMedia('(orientation:landscape) and (max-height:600px), (orientation:landscape) and (pointer:coarse)').matches?(stats.offsetTop+stats.offsetHeight+4)+'px':'';}
window.addEventListener('resize',layoutCompactHUD);if(window.ResizeObserver)new ResizeObserver(layoutCompactHUD).observe(document.getElementById('stats'));layoutCompactHUD();
let stickPointerId=null;
function stickSet(e){
 const r=stick.getBoundingClientRect();
 let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
 // Keep the knob fully inside the base; normalize diagonals to equal speed.
 const knobSize=knob.getBoundingClientRect().width;
 const max=Math.max(12,(r.width-knobSize)/2-5);
 const d=Math.hypot(dx,dy);
 if(d>max){dx=dx/d*max;dy=dy/d*max}
 move.x=THREE.MathUtils.clamp(dx/max,-1,1);
 move.y=THREE.MathUtils.clamp(dy/max,-1,1);
 knob.style.transform=`translate(${dx}px,${dy}px)`;
}
stick.addEventListener('pointerdown',e=>{
 e.preventDefault();stickActive=true;stickPointerId=e.pointerId;
 try{stick.setPointerCapture(e.pointerId)}catch(_){}
 stickSet(e);
});
stick.addEventListener('pointermove',e=>{if(stickActive&&e.pointerId===stickPointerId){e.preventDefault();stickSet(e)}});
function stickEnd(e){if(e&&stickPointerId!==null&&e.pointerId!==stickPointerId)return;stickActive=false;stickPointerId=null;move={x:0,y:0};knob.style.transform='translate(0,0)'}
stick.addEventListener('pointerup',stickEnd);stick.addEventListener('pointercancel',stickEnd);stick.addEventListener('lostpointercapture',stickEnd);
canvas.addEventListener('pointerdown',e=>{if(e.clientX>innerWidth*.48&&e.clientY>70&&e.clientY<innerHeight-115){camDrag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);e.preventDefault()}},{passive:false});
canvas.addEventListener('pointermove',e=>{if(!camDrag)return;camYaw-=(e.clientX-lastX)*.006;camPitch=THREE.MathUtils.clamp(camPitch+(e.clientY-lastY)*.003,-.05,.72);lastX=e.clientX;lastY=e.clientY;e.preventDefault()},{passive:false});
function cameraEnd(){camDrag=false}canvas.addEventListener('pointerup',cameraEnd);canvas.addEventListener('pointercancel',cameraEnd);
let keys={};window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' ')attack();if(!e.repeat&&/^[1-4]$/.test(e.key))cast76(Number(e.key)-1);if(!e.repeat&&/^[5-8]$/.test(e.key))window.useBelt165(Number(e.key)-5);if(e.key.toLowerCase()==='e'&&!e.repeat)talk72()});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function blockedAt(x,z){
 const radius=.48;
 for(const o of worldColliders){
  if(o.type==='circle'){const dx=x-o.x,dz=z-o.z;if(dx*dx+dz*dz<(o.r+radius)*(o.r+radius))return true;}
  else if(Math.abs(x-o.x)<o.hx+radius&&Math.abs(z-o.z)<o.hz+radius)return true;
 }
 return false;
}
function moveHero(dx,dz){
 // Ejes separados: permite deslizarse por paredes y esquinas sin quedarse atascado.
 const nx=THREE.MathUtils.clamp(player.position.x+dx,-78,150);
 if(!blockedAt(nx,player.position.z))player.position.x=nx;
 const nz=THREE.MathUtils.clamp(player.position.z+dz,-78,150);
 if(!blockedAt(player.position.x,nz))player.position.z=nz;
}
let wasSafe=true;
let mapTick71=0;
function update(dt){tickSkills76(dt);updateVillagers72(dt);mapTick71+=dt;if(mapTick71>.25){mapTick71=0;if(document.getElementById('modal').style.display==='flex')drawMap71();}
 const safeNow=safeVillage(player.position.x,player.position.z);if(safeNow!==wasSafe){msg(safeNow?"Aldea oriental · Zona segura":"Tierras salvajes · Zona de monstruos");wasSafe=safeNow;}
 const smithDistance=player.position.distanceTo(npc.position);
 smithNearby=smithDistance<4.2;
 const smithButton=document.getElementById('smithInteract');
 if(smithButton){const display=smithNearby?'inline-flex':'none';if(smithButton.style.display!==display)smithButton.style.display=display;}

 let ix=move.x,iy=move.y;if(!stickActive){ix=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);iy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)}
 const len=Math.hypot(ix,iy);if(len>.08){
 const mag=Math.min(1,len);ix=ix/len*mag;iy=iy/len*mag;
 // Movimiento relativo a la cámara: arriba avanza hacia lo que vemos,
 // abajo retrocede hacia nosotros, e izquierda/derecha siguen la pantalla.
 // dy negativo equivale a empujar el joystick hacia arriba.
 const moveX=ix*Math.cos(camYaw)+iy*Math.sin(camYaw);
 const moveZ=-ix*Math.sin(camYaw)+iy*Math.cos(camYaw);
 moveHero(moveX*(swimming?2.1:3.4)*dt,moveZ*(swimming?2.1:3.4)*dt);
 player.rotation.y=Math.atan2(moveX,moveZ);
 }
 // Animaciones esqueléticas originales del Dragonkin; el héroe provisional queda como respaldo.
 const moving=Math.hypot(ix,iy)>.08;localNet181.moving=moving;
 swimming=lakeDistance(player.position.x,player.position.z)<-1.2;
 lakeUniforms.time.value+=dt;lakeUniforms.eye.value.copy(camera.position);if(millMixer)millMixer.update(dt);updateMillWaterFX(dt);

 player.userData.attackAnim=Math.max(0,(player.userData.attackAnim||0)-dt);
 if(modularHero119){modularHero119.animate(dt,Math.min(1,Math.hypot(ix,iy)),player.userData.attackAnim,player.userData.skillAnim128??-1,safeNow);}
 else if(dragonkin?.userData.rigidLionheart118){
  // Move the entire rigid model instead of bending the connected armor geometry.
  dragonkinMixer.stopAllAction();
  const speed=Math.hypot(ix,iy),phase=(player.userData.lionheartPhase118||0)+dt*(moving?9:2);
  player.userData.lionheartPhase118=phase;
  dragonkin.position.y=dragonkin.userData.baseLionheartY+(moving?Math.abs(Math.sin(phase))*.035:Math.sin(phase)*.006);
 }else if(dragonkinMixer){
  dragonkinMixer.update(dt);
  if(player.userData.attackAnim>0&&!player.userData.lionheartReady)setDragonkinAnimation('attack');
  else if(moving){
   if(player.userData.lionheartReady&&Math.hypot(ix,iy)>.75&&dragonkinActions.Btl_Run01)setDragonkinAnimation('run');
   else if(Object.keys(dragonkinActions).some(n=>/Btl_Walk01$/.test(n)))setDragonkinAnimation('walk');
   else if(Object.keys(dragonkinActions).some(n=>/Btl_Run01$/.test(n)))setDragonkinAnimation('run');
   else setDragonkinAnimation('idle');
  }else setDragonkinAnimation('idle');
 }else{
  const anim=player.userData.animParts;
  player.userData.animTime=(player.userData.animTime||0)+dt*(moving?12:2.2);
  const phase=player.userData.animTime,swing=moving?Math.sin(phase)*.62:0;
  anim.legs[0].rotation.x=swing;anim.legs[1].rotation.x=-swing;
  anim.arms[0].rotation.x=-swing*.55;anim.arms[1].rotation.x=swing*.55;
  anim.torso.position.y=1.85+(moving?Math.abs(Math.sin(phase*2))*.045:Math.sin(phase)*.025);
  if(player.userData.attackAnim>0){
   const t=1-player.userData.attackAnim/.34;
   anim.arms[1].rotation.x=-1.9*Math.sin(Math.min(1,t*1.35)*Math.PI/2);
   anim.arms[1].rotation.z=-.55*Math.sin(Math.min(1,t*1.35)*Math.PI/2);
   anim.sword.rotation.x=-.25;
  }else{anim.arms[1].rotation.z=0;anim.sword.rotation.x=0;}
 }
 heroHealth.set(p.hp/p.maxHp);
 for(const m of mobs)if(m.userData.alive&&m.userData.healthBar)m.userData.healthBar.set(m.userData.hp/m.userData.max,target===m||m.position.distanceTo(player.position)<15||m.userData.hp<m.userData.max);
 for(const b of [boss,bearBoss])if(b?.userData.healthBar)b.userData.healthBar.set(b.userData.hp/b.userData.max,target===b||Math.hypot(b.position.x-player.position.x,b.position.z-player.position.z)<28||b.userData.hp<b.userData.max);
 attackCD=Math.max(0,attackCD-dt);specialCD=Math.max(0,specialCD-dt);
 updateCombatEffects(dt);
 for(const m of mobs)if(m.userData.alive&&(m.userData.type!=='bear'||m.userData.golemLoaded)){
  let d=safeVillage(player.position.x,player.position.z)?Infinity:m.position.distanceTo(player.position);
  if(d>=15&&m.userData.aggro170){m.userData.aggro170=false;m.userData.returning=true;playGolemAction(m,'walk',true);}if(d<15&&!m.userData.returning)m.userData.aggro170=true;
  let chasing=false;
  if(m.userData.returning){chasing=returnEnemyHome(m,dt,2.1);d=Infinity;}else if(!m.userData.aggro170){chasing=patrolWolf170(m,dt);}
  if(d<15&&d>2.0){const v=new THREE.Vector3().subVectors(player.position,m.position);v.y=0;v.normalize();m.position.addScaledVector(v,Math.min(1.2*dt,Math.max(0,d-2.0)));if(m.userData.type==='bear'){m.position.z=Math.max(m.userData.guardian?125:73,m.position.z);m.position.x=THREE.MathUtils.clamp(m.position.x,17,67);}else{m.position.x=Math.max(m.userData.guardian?125:73,m.position.x);m.position.z=THREE.MathUtils.clamp(m.position.z,-39,11);}chasing=true;m.rotation.y=Math.atan2(v.x,v.z);}
  if(m.userData.golemMixer&&(m.userData.type!=='bear'||m.position.distanceToSquared(player.position)<85*85)){
   m.userData.golemMixer.update(dt);m.userData.bearCenter180?.();
   if(m.userData.golemState==='attack'&&(!m.userData.golemActions.attack||!m.userData.golemActions.attack.isRunning()))playGolemAction(m,chasing?'walk':'idle',true);
   else if(m.userData.golemState!=='attack')playGolemAction(m,chasing?'walk':'idle');
  }
  if(m.userData.wolfVisual&&(m.userData.type!=='bear'||m.position.distanceToSquared(player.position)<85*85)){
   const v=m.userData.wolfVisual,actions=m.userData.golemActions||{};
   const wind=m.userData.attackWindup||0;
   m.userData.wolfGroundTimer=(m.userData.wolfGroundTimer||0)-dt;
   if(m.userData.wolfGroundTimer<=0){groundAlphaWolf(m);m.userData.wolfGroundTimer=.22;}
   v.position.z=wind>0&&!actions.attack?.22*Math.sin(Math.PI*(1-wind/.20)):0;
  }
  if(d>=2.65){m.userData.cool=0;m.userData.attackWindup=0;}
  if(d<2.65){
   m.rotation.y=Math.atan2(player.position.x-m.position.x,player.position.z-m.position.z);
   m.userData.cool-=dt;
   if(m.userData.cool<=0){
    m.userData.cool=1.55;
    if(m.userData.golemMixer)playGolemAction(m,'attack',true);
    // Hit is applied at the end of a short wind-up, only if the hero remains in reach.
    m.userData.attackWindup=.20;
   }
  }
  if(m.userData.attackWindup>0){
   m.userData.attackWindup-=dt;
   if(m.userData.attackWindup<=0&&m.position.distanceTo(player.position)<2.9){
    const dealt=Math.max(1,(m.userData.type==='bear'?10:7)-Math.floor((p.defense||0)*.25));p.hp=Math.max(0,p.hp-dealt*(shield76>0?.4:1));
    floatingCombatText(player.position,'-'+dealt,'#ff6666');
    impactFlash(player,0xff4444);
    hud();
   }
  }
 }
 for(const boss of [bossRef178(),bearBoss].filter(Boolean)){
  let d=safeVillage(player.position.x,player.position.z)?Infinity:boss.position.distanceTo(player.position);
  if(d>=28&&!boss.userData.returning&&Math.hypot(boss.position.x-boss.userData.home.x,boss.position.z-boss.userData.home.z)>.08){boss.userData.returning=true;boss.userData.giantActions?.attack?.stop();boss.userData.giantAnimState='';}
  const returning=boss.userData.returning;if(returning){d=Infinity;}
  if(!Number.isFinite(d))boss.userData.attackWindup=0;
  document.getElementById('bossbar').style.display='none';
  boss.userData.giantMoving=returning?returnEnemyHome(boss,dt,2.8):(d<28&&d>3.35);
  if(d<28){
   const v=new THREE.Vector3().subVectors(player.position,boss.position);
   v.y=0;
   if(v.lengthSq()>.0001){
    v.normalize();
    boss.rotation.y=Math.atan2(v.x,v.z);
    if(boss.userData.giantMoving){boss.position.addScaledVector(v,boss.userData.type==='bear'?Math.min(2.0*dt,Math.max(0,d-3.35)):2.0*dt);if(boss.userData.type==='bear'){boss.position.z=Math.max(134,boss.position.z);boss.position.x=THREE.MathUtils.clamp(boss.position.x,27,57);}else{boss.position.x=Math.max(134,boss.position.x);boss.position.z=THREE.MathUtils.clamp(boss.position.z,-29,1);}}
   }
  }
  if(boss.userData.giantModel&&(boss.userData.type!=='bear'||boss.position.distanceToSquared(player.position)<85*85)){
   const mixer=boss.userData.giantMixer,actions=boss.userData.giantActions||{};
   if(mixer)mixer.update(dt);boss.userData.bearCenter180?.();
   boss.userData.wolfGroundTimer=(boss.userData.wolfGroundTimer||0)-dt;
   if(boss.userData.wolfGroundTimer<=0){groundAlphaWolf(boss);boss.userData.wolfGroundTimer=.10;}
   boss.userData.giantAttackPulse=Math.max(0,(boss.userData.giantAttackPulse||0)-dt);
   const moving=!!boss.userData.giantMoving;
   // Mantener el clip completo de ataque: antes se interrumpía al terminar el breve wind-up.
   let state='idle';
   const attackStillPlaying=!!(actions.attack&&actions.attack.isRunning());
   if(boss.userData.attackWindup>0||attackStillPlaying)state='attack';
   else if(moving)state='walk';
   if(boss.userData.giantAnimState!==state&&actions[state]){
    const previous=actions[boss.userData.giantAnimState];
    const next=actions[state];
    next.reset();next.enabled=true;
    next.setEffectiveTimeScale(state==='walk'?(boss.userData.type==='bear'?.65:1.0):(state==='attack'?.78:1));
    next.setEffectiveWeight(state==='attack'?.68:1);
    next.setLoop(state==='attack'||state==='hit'?THREE.LoopOnce:THREE.LoopRepeat,state==='attack'||state==='hit'?1:Infinity);
    next.clampWhenFinished=state==='attack'||state==='hit';
    next.play();
    if(previous&&previous!==next)next.crossFadeFrom(previous,.22,false);
    boss.userData.giantAnimState=state;
   }
   if(actions.attack&&boss.userData.giantAnimState==='attack'&&!actions.attack.isRunning()){
    boss.userData.giantAnimState='';
   }
  }
  if(d<4.2){
   boss.rotation.y=Math.atan2(player.position.x-boss.position.x,player.position.z-boss.position.z);
   boss.userData.cool-=dt;
   if(boss.userData.cool<=0){
    boss.userData.cool=2.6;
    boss.userData.giantAttackPulse=1.05;
    boss.userData.attackWindup=.48;
    boss.userData.giantAnimState='';
    msg(boss.userData.type==='bear'?'¡El oso alfa prepara su ataque!':'¡El lobo alfa prepara su ataque!');
   }
  }
  if(boss.userData.attackWindup>0){
   boss.userData.attackWindup-=dt;
   if(boss.userData.attackWindup<=0&&boss.position.distanceTo(player.position)<4.8){
    const dealt=Math.max(1,(boss.userData.type==='bear'?24:18)-Math.floor((p.defense||0)*.45));p.hp=Math.max(0,p.hp-dealt*(shield76>0?.4:1));
    floatingCombatText(player.position,'-'+dealt,'#ff5555');
    impactFlash(player,0xff3d1c);
    hud();
   }
  }
  document.getElementById('bosshp').style.width=Math.max(0,boss.userData.hp/boss.userData.max*100)+'%';
 }
 if(p.hp<=0){p.hp=p.maxHp;p.mp=p.maxMp;p.gold=Math.max(0,p.gold-15);player.position.set(12,0,13);msg('Has regresado a la aldea');hud()}
 for(const m of mobs)if(m.userData.alive)m.position.y=surfaceY(m.position.x,m.position.z);if(boss&&boss.userData.alive)boss.position.y=surfaceY(boss.position.x,boss.position.z);if(bearBoss)bearBoss.position.y=surfaceY(bearBoss.position.x,bearBoss.position.z);if(BEARS_ENABLED182&&!bearBoss&&Date.now()>=bearBossRespawnAt)spawnBearBoss178();if(!boss&&Date.now()>=bossRespawnAt){bossRespawnAt=0;spawnBoss();}
 for(const m of mobs){const u=m.userData;if(u.alive||!u.respawnAt||Date.now()<u.respawnAt)continue;u.respawnAt=0;u.alive=true;u.hp=u.max;u.cool=0;u.attackWindup=0;u.golemState='';u.returning=false;u.aggro170=false;u.patrolAngle170=undefined;m.position.copy(u.home);m.position.y=surfaceY(m.position.x,m.position.z);m.rotation.y=u.type==='bear'?BEAR_FORMATION.facing:-Math.PI/2;scene.add(m);u.healthBar?.set(1);playGolemAction(m,'idle',true);u.golemMixer?.update(0);groundAlphaWolf(m);}
 if(target&&!target.userData.alive)target=null;
 const desired=new THREE.Vector3(player.position.x+Math.sin(camYaw)*camDistance*Math.cos(camPitch),player.position.y+1.8+camDistance*Math.sin(camPitch),player.position.z+Math.cos(camYaw)*camDistance*Math.cos(camPitch));
 camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(player.position.x,Math.max(.7,player.position.y+1.05),player.position.z);
 const depth=THREE.MathUtils.clamp(-lakeDistance(player.position.x,player.position.z)/2,0,1);player.position.y=THREE.MathUtils.lerp(player.position.y,surfaceY(player.position.x,player.position.z)-1.18*depth+(swimming?Math.sin(lakeUniforms.time.value*3)*.06:0),Math.min(1,dt*7));
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobileQuality?1.15:1.5))}
window.addEventListener('resize',resize);
try{const d=JSON.parse(localStorage.getItem('mirWorld3D'));if(d){Object.assign(p,d.p);kills=d.kills||0;questKills=d.questKills||0;bossRespawnAt=Number(d.bossRespawnAt)||0;bearBossRespawnAt=Number(d.bearBossRespawnAt)||0}}catch(e){} if(!Array.isArray(p.inventory))p.inventory=[];migratePotions165();ensureEquipment();clearLegacyLoot162();recalcEquipment();refreshEquipmentVisual();save();
document.getElementById('questText').textContent='Derrota 4 lobos mágicos ('+questKills+'/4)';hud();load.textContent='Mundo preparado. ¡Adéntrate en el entorno!';document.getElementById('loading').style.display='none';
// Local multiplayer prototype: opt-in only when served by the loopback server.
const localNet181={enabled:location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname),token:null,busy:false,next:0,peers:new Map(),label:null};
function netLabel181(text){if(!localNet181.label){const el=document.createElement('div');el.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:15;background:#202830dd;color:#e4e9eb;padding:5px 12px;border-radius:12px;font:12px sans-serif;pointer-events:none';document.body.appendChild(el);localNet181.label=el;}localNet181.label.textContent=text;}
function removePeer181(id){const remote=localNet181.peers.get(id);if(!remote)return;scene.remove(remote.g);if(remote.avatar){remote.g.remove(remote.avatar.root);remote.avatar.dispose();}remote.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){if(o.isSprite)m.map?.dispose();m.dispose();}}});localNet181.peers.delete(id);}
function peerLabel181(name){const c=document.createElement('canvas');c.width=256;c.height=48;const ctx=c.getContext('2d');ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.strokeStyle='#111';ctx.lineWidth=4;ctx.strokeText(name,128,30);ctx.fillStyle='#fff';ctx.fillText(name,128,30);const tex=new THREE.CanvasTexture(c);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:true}));sprite.scale.set(2.3,.43,1);sprite.position.y=3.85;return sprite;}
async function sync181(){const n=localNet181;if(n.busy)return;n.busy=true;try{
 const post=async(path,data)=>{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(3000)});if(r.status===401)n.token=null;if(!r.ok)throw Error(r.status);return r.json();};
 if(!n.token){const joined=await post('/api/join',{name:player.userData.appearance119?.name||'Aventurero',appearance:player.userData.appearance119});n.token=joined.token;}
 const result=await post('/api/state',{token:n.token,x:player.position.x,y:player.position.y,z:player.position.z,angle:player.rotation.y,moving:n.moving,attack:player.userData.attackAnim||0,skill:player.userData.skillAnim128??-1});
 const seen=new Set();for(const p of result.players){seen.add(p.id);let remote=n.peers.get(p.id);if(!remote){const g=humanoid(0x437c9b,'hero');g.scale.setScalar(.55);g.position.set(p.x,p.y,p.z);g.add(peerLabel181(p.name));scene.add(g);remote={g,target:new THREE.Vector3(),phase:0};n.peers.set(p.id,remote);const current=remote;window.MirModularAvatar.create(THREE,{...p.appearance,armed:true}).then(a=>{if(n.peers.get(p.id)!==current){a.dispose();return;}const label=g.children.find(o=>o.isSprite);for(const child of [...g.children])if(child!==label)child.visible=false;g.scale.setScalar(1);label.position.y=2.1;label.scale.set(1.8,.33,1);g.add(a.root);current.avatar=a;}).catch(()=>{});}remote.target.set(p.x,p.y,p.z);remote.angle=p.angle;remote.moving=p.moving;remote.attack=p.attack;remote.skill=p.skill;}
 for(const id of n.peers.keys())if(!seen.has(id))removePeer181(id);netLabel181('LOCAL · '+(n.peers.size+1)+' jugadores');
 }catch(e){netLabel181('LOCAL · reconectando');for(const id of n.peers.keys())removePeer181(id);}finally{n.busy=false;}}
function updateNetwork181(dt,t){const n=localNet181;if(!n.enabled)return;if(t>=n.next){n.next=t+150;sync181();}for(const r of n.peers.values()){r.g.position.lerp(r.target,1-Math.exp(-dt*12));const delta=Math.atan2(Math.sin(r.angle-r.g.rotation.y),Math.cos(r.angle-r.g.rotation.y));r.g.rotation.y+=delta*Math.min(1,dt*12);if(r.avatar){r.avatar.animate(dt,r.moving?1:0,r.attack,r.skill);r.attack=Math.max(0,r.attack-dt);continue;}r.phase+=dt*10;const swing=r.moving?Math.sin(r.phase)*.65:0;const a=r.g.userData.animParts;a.legs[0].rotation.x=swing;a.legs[1].rotation.x=-swing;a.arms[0].rotation.x=-swing*.6;a.arms[1].rotation.x=r.attack>0?-1.2:swing*.6;r.attack=Math.max(0,r.attack-dt);}}
let last=performance.now();function loop(t){const dt=Math.min(.10,(t-last)/1000);last=t;if(!creatorOpen119){vegetationWind162.value=t*.001;update(dt);updateNetwork181(dt,t);updateMeadow183();contact183.position.set(player.position.x,surfaceY(player.position.x,player.position.z)+.065,player.position.z);contact183.visible=lakeDistance(player.position.x,player.position.z)>0;updateWorldShadows173(dt);renderer.render(scene,camera);if(document.getElementById('modal').style.display==='flex'&&document.getElementById('bagCanvas184')){try{drawBag184(t);}catch(e){console.warn('Bag preview',e);stopBag184();}}}requestAnimationFrame(loop)}
function updateHeroPortrait(root){
 const img=document.getElementById('heroPortrait');if(!img||!root)return;
 const previous=renderer.getRenderTarget(),target=new THREE.WebGLRenderTarget(192,192);
 try{
 const portraitScene=new THREE.Scene();portraitScene.background=new THREE.Color(0x202b32);
 const model=cloneRiggedModel(root);model.position.set(0,0,0);model.rotation.set(0,0,0);portraitScene.add(model);portraitScene.updateMatrixWorld(true);
 let head=null;model.traverse(o=>{if(o.isBone&&/^head$/i.test(o.name))head=o;});
 const focus=head?head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.09,0)):new THREE.Vector3(0,1.62,0);
 const cam=new THREE.PerspectiveCamera(32,1,.01,10);cam.position.copy(focus).add(new THREE.Vector3(0,.04,.85));cam.lookAt(focus);
 portraitScene.add(new THREE.HemisphereLight(0xffffff,0x75614d,1.6));const light=new THREE.DirectionalLight(0xffe1bd,1.8);light.position.set(2,3,4);portraitScene.add(light);
 renderer.setRenderTarget(target);renderer.render(portraitScene,cam);
 const pixels=new Uint8Array(192*192*4);renderer.readRenderTargetPixels(target,0,0,192,192,pixels);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;const ctx=canvas.getContext('2d'),data=ctx.createImageData(192,192);
 for(let y=0;y<192;y++)data.data.set(pixels.subarray((191-y)*768,(192-y)*768),y*768);
 ctx.putImageData(data,0,0);img.src=canvas.toDataURL('image/png');
 }catch(e){console.warn('Portrait',e);}finally{renderer.setRenderTarget(previous);target.dispose();}
}
async function enterModular119(config){
 try{
  modularHero119=await (config.sex?window.MirModularAvatar:window.MirWarrior).create(THREE,config.sex?{...config,equipment:p.equipment,armed:true}:config);
  for(const child of [...player.children])if(child!==heroHealth.group)player.remove(child);
  player.add(modularHero119.root);player.userData.appearance119=config;updateHeroPortrait(modularHero119.root);
  player.userData.dragonkinReady=true;heroHealth.group.position.y=2.03;
  refreshEquipmentVisual();const label=document.getElementById('className');if(label)label.textContent=config.name+' · '+(config.sex==='Male'?'Guerrero':'Guerrera');
  creatorOpen119=false;msg('Bienvenido, '+config.name);
 }catch(e){console.error('Warrior fallback',e);modularHero119=null;creatorOpen119=false;const oldSword=player.userData.animParts?.sword;if(oldSword)oldSword.visible=false;}
}
try{const savedModular=JSON.parse(localStorage.getItem('mirModular139')||'null');if(savedModular&&['Male','Female'].includes(savedModular.sex)){enterModular119({...savedModular,name:String(savedModular.name||'Aventurero').slice(0,24)});}else location.replace('modular-preview.html?v=152');}catch(e){console.error('Modular profile unavailable',e);location.replace('modular-preview.html?v=152');}


// GPU vegetation sway: anchored roots, independent phase per instance.
const vegetationWind162={value:0};
function windMaterial162(source,strength){
 const mat=source.clone();
 const previous=mat.onBeforeCompile;
 mat.onBeforeCompile=shader=>{
 if(previous)previous.call(mat,shader);
 shader.uniforms.mirWindTime=vegetationWind162;
 shader.vertexShader='uniform float mirWindTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 float mirPhase=instanceMatrix[3].x*.17+instanceMatrix[3].z*.23;
 float mirHeight=clamp(position.y,0.0,1.0);
 float mirBend=mirHeight*mirHeight;
 transformed.x+=mirBend*${strength.toFixed(3)}*(sin(mirWindTime*1.4+mirPhase)+.35*sin(mirWindTime*2.7+mirPhase*1.7));
 transformed.z+=mirBend*${(strength*.55).toFixed(3)}*cos(mirWindTime*1.1+mirPhase);
 #endif`);
 };
 mat.customProgramCacheKey=()=> 'mirWind162:'+strength;
 return mat;
}
function installForest(encoded,kind){parseEmbeddedGLB(encoded,g=>{
 try{
 const root=g.scene;root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 if(!Number.isFinite(size.y)||size.y<=0)throw Error('Árbol sin dimensiones');
 const buckets=new Map();
 root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrixWorld);if(!geo.attributes.normal)geo.computeVertexNormals();const mat=o.material; if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(geo);});
 const sites=forestSites.filter((v,i)=>kind===0?i===0:i!==0);const group=new THREE.Group();
 for(const [mat,geos] of buckets){const count=geos.reduce((n,g)=>n+g.attributes.position.count,0);const pos=new Float32Array(count*3),nor=new Float32Array(count*3),uv=new Float32Array(count*2);let off=0;
 for(const geo of geos){const a=geo.attributes.position,b=geo.attributes.normal,c=geo.attributes.uv;for(let i=0;i<a.count;i++){const j=off+i;pos.set([(a.getX(i)-center.x)/size.y,(a.getY(i)-bounds.min.y)/size.y,(a.getZ(i)-center.z)/size.y],j*3);nor.set([b.getX(i),b.getY(i),b.getZ(i)],j*3);if(c)uv.set([c.getX(i),c.getY(i)],j*2);}off+=a.count;geo.dispose();}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.computeBoundingSphere();
 const foliageMat=windMaterial162(mat,.022);const mesh=new THREE.InstancedMesh(geo,foliageMat,sites.length);
 // Alpha-masked leaf cards must cast leaf silhouettes, never solid rectangular cards.
 if(mat.alphaTest>0||mat.transparent||mat.alphaMap){const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaMap:mat.alphaMap,alphaTest:Math.max(mat.alphaTest||0,.45),side:THREE.DoubleSide});mesh.customDepthMaterial=windMaterial162(depth,.022);}
 const dummy=new THREE.Object3D();sites.forEach((v,i)=>{dummy.position.set(v.x,surfaceY(v.x,v.z)-(kind===0?1.7:.2),v.z);dummy.rotation.y=i*2.399;dummy.scale.setScalar(v.s*(kind===0?7.2:10.0));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.castShadow=!mobileQuality;mesh.receiveShadow=!mobileQuality;group.add(mesh);
 }if(!group.children.length)throw Error('Árbol sin mallas');scene.add(group);sites.forEach(v=>scene.remove(v.g));
 }catch(e){console.warn('Bosque: se mantienen árboles provisionales',e);}
 },e=>console.warn('No se pudo cargar árbol',e));}
installForest("models/model-34.glb",0);
installForest("models/model-35.glb",1);

// LXXXI: only the eight small plant variants; no trees from the kit.
 function installSmallPlants81(){
  parseEmbeddedGLB('models/shapespark-low-poly-plants-kit-double-sided-for-baking.gltf',g=>{
   const variants=[];g.scene.traverse(n=>{if(/^(Bush|Grass)[ _.-]*0*[1-9](?:\D.*)?$/i.test(n.name)&&!variants.some(v=>{let p=n.parent;while(p){if(p===v)return true;p=p.parent;}return false;}))variants.push(n);});
   if(!variants.length){console.warn('No se encontraron plantas pequeñas');return;}
   g.scene.updateMatrixWorld(true);
   const roadSamples=pathCurve.getPoints(180);
   let seed=8126;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   const sites=[];const centers=[[-52,-15],[-52,15],[-45,42],[-24,45],[0,45],[21,43],[35,26],[43,-35],[55,5],[63,-33],[-10,-48],[18,-48],[35,-48],[-55,-48],[0,8],[8,0],[20,-5],[32,-5],[45,-5],[55,-23],[65,-5],[80,-25],[95,-4],[110,-25]];
   centers.push([73,-30],[85,-31],[98,-31],[112,-31],[125,-28],[144,-27],[153,-18],[151,-3],[137,3],[123,3],[111,1],[97,1],[83,1],[72,-3]);
   centers.push([26,72],[25,85],[25,99],[25,113],[25,130],[59,72],[59,85],[59,99],[59,113],[59,130],[33,150],[51,150]);
   centers.push([-46,-31],[-35,-32],[-28,-32],[-12,-34],[5,-34],[20,-34],[-46,17],[-36,17],[-24,19],[0,19],[12,19],[20,12],[19,1],[-7,-14],[-16,-14],[-31,-1],[-47,-2]);
   for(const [cx,cz] of centers){for(let i=0;i<(mobileQuality?20:42);i++){
    const x=cx+(rnd()-.5)*9,z=cz+(rnd()-.5)*9;
    if(villageInside164(x,z)&&villageStone164(x,z)>.05)continue;
    if((x> -55&&x<26&&z> -40&&z<26&&(x< -51||x>22||z< -36||z>22))||(Math.hypot(x-11,z+8)<4)||(Math.hypot(x-14,z+20)<4)||(Math.hypot(x+17,z+26)<4)||(Math.hypot(x+5,z+29)<4)||(x>-32&&x< -6&&z>3&&z<22)||(x>-25&&x<22&&z>-37&&z< -25)||(x>0&&x<10&&z>-8&&z<3)||Math.hypot(x+11.5,z+14)<4||lakeDistance(x,z)<2.5||surfaceY(x,z)>9||roadSamples.some(p=>Math.hypot(p.x-x,p.z-z)<4))continue;
    if(x>70&&z>-40&&z<14&&(Math.abs(z+14)<5||ENEMY_FORMATION.packCenters.some(([px,pz])=>Math.hypot(x-px,z-pz)<5.8)||Math.hypot(x-142,z+14)<9||Math.hypot(x-132,z+14)<6))continue;
    if(z>65&&(Math.abs(x-42)<5||BEAR_FORMATION.packCenters.some(([px,pz])=>Math.hypot(x-px,z-pz)<5.8)||Math.hypot(x-42,z-142)<9||Math.hypot(x-42,z-132)<6))continue;
    if(worldColliders.some(o=>o.type==='circle'?Math.hypot(x-o.x,z-o.z)<o.r+1:Math.abs(x-o.x)<o.hx+1&&Math.abs(z-o.z)<o.hz+1))continue;
    if(sites.some(p=>Math.hypot(p.x-x,p.z-z)<1.1))continue;
    sites.push({x,z,bush:rnd()<.32,angle:rnd()*Math.PI*2,scale:.8+rnd()*.85});
   }}
   // Additional plant clusters only on the two retained village grass islands.
   function villagePlant164(x,z){
    if(!villageInside164(x,z)||villageStone164(x,z)>.04||lakeDistance(x,z)<1.1||Math.hypot(x+11.5,z+14)<3.1)return;
    if(worldColliders.some(o=>o.type==='circle'?Math.hypot(x-o.x,z-o.z)<o.r+.65:Math.abs(x-o.x)<o.hx+.65&&Math.abs(z-o.z)<o.hz+.65))return;
    if(sites.some(p=>Math.hypot(p.x-x,p.z-z)<.9))return;
    sites.push({x,z,bush:rnd()<.35,angle:rnd()*Math.PI*2,scale:.65+rnd()*.7});
   }
   for(let i=0;i<(mobileQuality?95:180);i++){
    const a=rnd()*Math.PI*2,r=lakeEdge(a)+1.4+rnd()*1.9;
    villagePlant164(-38+Math.cos(a)*r,-12+Math.sin(a)*r);
   }
   for(let i=0;i<(mobileQuality?55:100);i++){
    const a=rnd()*Math.PI*2,r=.48+rnd()*.39;
    villagePlant164(-11.5+Math.cos(a)*8*r,-14+Math.sin(a)*7*r);
   }
   const bushes=variants.filter(n=>/^bush/i.test(n.name)),grasses=variants.filter(n=>/^grass/i.test(n.name));
   for(const p of sites){const preferred=p.bush?bushes:grasses;const pool=preferred.length?preferred:variants;p.variant=pool[Math.floor(rnd()*pool.length)];}
   for(const v of variants){
    const points=sites.filter(p=>p.variant===v);if(!points.length)continue;
    const b=new THREE.Box3().setFromObject(v),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());if(sz.y<.001)continue;
    v.traverse(o=>{if(!o.isMesh)return;
     const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);geo.translate(-c.x,-b.min.y,-c.z);geo.scale(1/sz.y,1/sz.y,1/sz.y);
     const mesh=new THREE.InstancedMesh(geo,Array.isArray(o.material)?o.material.map(m=>windMaterial162(m,.085)):windMaterial162(o.material,.085),points.length),d=new THREE.Object3D();
     points.forEach((p,i)=>{d.position.set(p.x,surfaceY(p.x,p.z)-.04,p.z);d.rotation.y=p.angle;d.scale.setScalar(p.scale*(p.bush?.95:.48));d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});
     mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.castShadow=!mobileQuality;mesh.receiveShadow=!mobileQuality;if(!Array.isArray(o.material)){const mat=o.material;if(mat.transparent||mat.alphaTest>0||mat.alphaMap){mesh.customDepthMaterial=windMaterial162(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:mat.map,alphaMap:mat.alphaMap,alphaTest:Math.max(mat.alphaTest||0,.45),side:THREE.DoubleSide}),.085);}}scene.add(mesh);
    });
   }
  },e=>console.warn('Vegetación opcional no disponible',e));
 }
 installSmallPlants81();

 // v183: original meadow layers, chunked by distance to keep draw cost bounded.
 const meadowChunks183=[];
 function installMeadow183(){
 let seed=18391;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const vertices=[],colors=[];const palette=[0x536b35,0x71804a,0x899052,0x747745,0xa49a66].map(c=>new THREE.Color(c));
 function tri(a,b,c,ca,cb,cc){vertices.push(...a,...b,...c);for(const col of [ca,cb,cc])colors.push(col.r,col.g,col.b);}
 for(let i=0;i<9;i++){const a=rnd()*6.283,dx=Math.cos(a),dz=Math.sin(a),x=(rnd()-.5)*.46,z=(rnd()-.5)*.46,w=.018+rnd()*.025,y=.23+rnd()*.43,bend=.09+rnd()*.13;
 const col=palette[i%palette.length],base=col.clone().multiplyScalar(.62),tip=col.clone().multiplyScalar(1.18);
 const A=[x-dz*w,0,z+dx*w],B=[x+dz*w,0,z-dx*w],C=[x+dx*bend*.4-dz*w*.65,y*.55,z+dz*bend*.4+dx*w*.65],D=[x+dx*bend*.4+dz*w*.65,y*.55,z+dz*bend*.4-dx*w*.65],E=[x+dx*bend,y,z+dz*bend];tri(A,B,C,base,base,col);tri(B,D,C,base,col,col);tri(C,D,E,col,col,tip);}
 const grassGeo=new THREE.BufferGeometry();grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));grassGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));grassGeo.computeVertexNormals();
 const grassMat=windMaterial162(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}),.15);
 const flowerGeo=new THREE.BufferGeometry(),fv=[],fc=[];function flowerTri(a,b,c,col){fv.push(...a,...b,...c);for(let i=0;i<3;i++)fc.push(col.r,col.g,col.b);}
 const stem=new THREE.Color(0x52663a),petal=new THREE.Color(0xffffff),center=new THREE.Color(0xd9a23b);
 for(let j=0;j<3;j++){const x=(rnd()-.5)*.28,z=(rnd()-.5)*.28,y=.22+rnd()*.18;flowerTri([x-.009,0,z],[x+.009,0,z],[x,y,z],stem);flowerTri([x,0,z-.009],[x,0,z+.009],[x,y,z],stem);for(let k=0;k<7;k++){const a=k*6.283/7,b=a+.34,c=a-.34;flowerTri([x,y,z],[x+Math.cos(b)*.078,y+.012,z+Math.sin(b)*.078],[x+Math.cos(c)*.078,y+.012,z+Math.sin(c)*.078],petal);flowerTri([x,y+.015,z],[x+Math.cos(a)*.023,y+.015,z+Math.sin(a)*.023],[x+Math.cos(a+.9)*.023,y+.015,z+Math.sin(a+.9)*.023],center);}}
 flowerGeo.setAttribute('position',new THREE.Float32BufferAttribute(fv,3));flowerGeo.setAttribute('color',new THREE.Float32BufferAttribute(fc,3));flowerGeo.computeVertexNormals();
 const flowerMat=windMaterial162(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1}),.09);
 const rockGeo=new THREE.IcosahedronGeometry(1,1);const pos=rockGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=1+.09*Math.sin(x*13+y*17+z*11);pos.setXYZ(i,x*k,y*k,z*k);}rockGeo.computeVertexNormals();
 const rockMat=new THREE.MeshStandardMaterial({map:rock67,color:0xb1a99a,roughness:1});
 const dummy=new THREE.Object3D(),tile=14;
 function batch(geo,mat,points,kind,parent){if(!points.length)return;const mesh=new THREE.InstancedMesh(geo,mat,points.length);for(let i=0;i<points.length;i++){const p=points[i];dummy.position.set(p.x,landHeight(p.x,p.z)+(kind==='rock'?-.035:.015),p.z);dummy.rotation.set(kind==='rock'?p.t:0,p.a,0);dummy.scale.set(p.s,kind==='rock'?p.s*.55:p.s,p.s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(kind==='flower')mesh.setColorAt(i,new THREE.Color(p.yellow?0xffc34f:0xffffff));}mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.receiveShadow=!mobileQuality;mesh.castShadow=kind==='rock'&&!mobileQuality;parent.add(mesh);}
 for(let cx=-56;cx<156;cx+=tile)for(let cz=-42;cz<78;cz+=tile){const grass=[],flowers=[],rocks=[];const count=mobileQuality?75:220;for(let i=0;i<count;i++){
 const x=cx+rnd()*tile,z=cz+rnd()*tile,stone=villageInside164(x,z)?villageStone164(x,z):0,d=lakeDistance(x,z);if(d<.55||landHeight(x,z)>8||blockedAt(x,z))continue;
 const road=Math.min(x>24&&x<78?Math.abs(z+14):99,...bearRoad178.map(r=>roadDistance111(x,z,r))); if(road<1.65||stone>.72)continue;
 const patch=.5+.28*Math.sin(x*.73+Math.sin(z*.39)*2)+.22*Math.cos(z*.84-x*.41);if(rnd()>.35+patch*.65)continue;
 const p={x,z,a:rnd()*6.283,s:.55+rnd()*.7,t:rnd()*.5,yellow:rnd()<.45};grass.push(p);
 if(patch>.62&&rnd()<.07)flowers.push({...p,s:.7+rnd()*.4});if(rnd()<.017&&road>2.5)rocks.push({...p,s:.14+rnd()*.45});}
 if(!grass.length)continue;const group=new THREE.Group();batch(grassGeo,grassMat,grass,'grass',group);batch(flowerGeo,flowerMat,flowers,'flower',group);batch(rockGeo,rockMat,rocks,'rock',group);scene.add(group);meadowChunks183.push({group,x:cx+tile/2,z:cz+tile/2});}
 }
 function updateMeadow183(){for(const c of meadowChunks183)c.group.visible=Math.hypot(c.x-player.position.x,c.z-player.position.z)<(mobileQuality?31:49);}
 installMeadow183();updateMeadow183();
 const contactCanvas183=document.createElement('canvas');contactCanvas183.width=contactCanvas183.height=64;const contactCtx183=contactCanvas183.getContext('2d'),contactGrad183=contactCtx183.createRadialGradient(32,32,3,32,32,31);contactGrad183.addColorStop(0,'rgba(15,23,17,.36)');contactGrad183.addColorStop(1,'rgba(15,23,17,0)');contactCtx183.fillStyle=contactGrad183;contactCtx183.fillRect(0,0,64,64);const contact183=new THREE.Mesh(new THREE.PlaneGeometry(1.55,1.25),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(contactCanvas183),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));contact183.rotation.x=-Math.PI/2;scene.add(contact183);

 // Real grass: use the opaque ground material from the supplied GLB, not its 2000 individual cards.
 function installForestGround114(){
 const material=ground.material,loader=new THREE.TextureLoader();
 const repeat=95; // approximately four world units per tile
 function loadGrass(suffix,field,srgb){
  loader.load('textures/cesped/grass_ground_'+suffix+'_2k.jpg',tex=>{
   tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
   tex.repeat.set(repeat,repeat);
   tex.anisotropy=Math.min(mobileQuality?4:8,renderer.capabilities.getMaxAnisotropy());
   if(srgb){tex.encoding=THREE.sRGBEncoding;material.color.setHex(0xd4dec0);}
   material[field]=tex;material.needsUpdate=true;
  },undefined,()=>console.warn('Grass Ground texture unavailable:',suffix));
 }
 material.bumpMap=null;material.roughness=1;
 material.normalScale.set(mobileQuality?.5:.85,mobileQuality?.5:.85);
 loadGrass('diff','map',true);
 loadGrass('nor_gl','normalMap',false);
 loadGrass('rough','roughnessMap',false);
 }
 installForestGround114();

requestAnimationFrame(loop);
} catch(err) {
 const label=document.getElementById('loadText');
 if(label) label.textContent='No se pudo iniciar el motor 3D: '+(err&&err.message?err.message:'error desconocido')+'. Prueba Chrome actualizado y conexión a internet.';
 console.error('Crónicas de MIR init error',err);
}

 }
 boot();
})();

 