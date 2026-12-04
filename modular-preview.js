(()=>{'use strict';const T=window.THREE,form=document.getElementById('form'),status=document.getElementById('status'),canvas=document.getElementById('preview');if(!T?.GLTFLoader){status.textContent='Motor 3D no disponible';return;}
const manager=new T.LoadingManager();manager.setURLModifier(u=>u.replace(/T_Eye_Normal_png\.png$/,'T_Eye_Normal.png').replace(/T_Hair_1_Normal_png\.png$/,'T_Hair_1_Normal.png'));const loader=new T.GLTFLoader(manager),cache=new Map();
const base='models/modular/base_characters/',parts='models/modular/fantasy_outfits/Exports/glTF (Godot-Unreal)/Modular Parts/';
function load(path){if(!cache.has(path))cache.set(path,new Promise((ok,fail)=>loader.load(encodeURI(path),ok,undefined,fail)).catch(e=>{cache.delete(path);throw e;}));return cache.get(path);}
const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputEncoding=T.sRGBEncoding;renderer.setClearColor(0x1d252e);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.02,50);camera.position.set(0,1.2,4);camera.lookAt(0,.9,0);scene.add(new T.HemisphereLight(0xfff5e3,0x596378,1.5));for(const p of [[3,5,4],[-3,3,-2]]){const l=new T.DirectionalLight(0xffffff,1.2);l.position.set(...p);scene.add(l);}
const floor=new T.Mesh(new T.CylinderGeometry(.8,.85,.08,48),new T.MeshStandardMaterial({color:0x41464a}));floor.position.y=-.04;scene.add(floor);
let hero,angle=0,serial=0,drag=false,lastX=0;const zoom=document.getElementById('zoom');function cameraView(){const v=Number(zoom.value);camera.position.set(0,.98+v*.22,4-v*2.35);camera.lookAt(0,.9+v*.66,0);}zoom.addEventListener('input',cameraView);document.getElementById('front').onclick=()=>{angle=0;if(hero)hero.rotation.y=0;};document.getElementById('resetColors').onclick=()=>{for(const e of form.elements)if(e.type==='color')e.value='#ffffff';rebuild();};function config(){return Object.fromEntries([...form.elements].filter(e=>e.name).map(e=>[e.name,e.type==='checkbox'?e.checked:e.value]));}
function remove(obj){if(!obj)return;scene.remove(obj);obj.traverse(o=>{if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();o.geometry.dispose();}});}
// Use the original bind-space geometry for a static preview. Outfits include their
// own exposed arm/hand geometry; the superhero body must not remain underneath.
const neutralMaps=new WeakMap();
function neutralMap(tex){
 if(!tex?.image)return tex;if(neutralMaps.has(tex))return neutralMaps.get(tex);
 const im=tex.image,canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx||!canvas.width||!canvas.height)return tex;
 try{ctx.drawImage(im,0,0);const data=ctx.getImageData(0,0,canvas.width,canvas.height),p=data.data;
 for(let i=0;i<p.length;i+=4){const lum=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];const shade=Math.min(255,Math.round(92+lum*.64));p[i]=p[i+1]=p[i+2]=shade;}
 ctx.putImageData(data,0,0);const result=tex.clone();result.image=canvas;result.needsUpdate=true;neutralMaps.set(tex,result);return result;
 }catch(e){console.warn('Neutral texture',e);return tex;}
}
function copyMesh(o,group,kind,c,headOnly=false,slot=''){
 const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);
 if(headOnly){
  const pos=geo.attributes.position,skin=geo.attributes.skinIndex,weights=geo.attributes.skinWeight;
  if(!skin||!weights||!o.skeleton){geo.dispose();return;}
  const isHead=j=>/^(head|neck_01)$/i.test(o.skeleton.bones[j]?.name||'');
  const indices=geo.index?Array.from(geo.index.array):Array.from({length:pos.count},(_,i)=>i),keep=[];
  const weight=i=>{let w=0;for(let k=0;k<4;k++){const n=skin.array[i*4+k];if(isHead(n))w+=weights.array[i*4+k];}return w;};
  for(let i=0;i<indices.length;i+=3){const t=indices.slice(i,i+3);if(t.every(j=>weight(j)>.55))keep.push(...t);}
  geo.setIndex(keep);geo.clearGroups();
 }
 const sourceBones=o.skeleton?.bones,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight;
 const rigData=sourceBones&&si&&sw?{names:sourceBones.map(b=>b.name),positions:geo.attributes.position.array.slice(),normals:geo.attributes.normal?.array.slice(),indices:si.array.slice(),weights:sw.array.slice(),pivots:Object.fromEntries(sourceBones.map(b=>[b.name,b.getWorldPosition(new T.Vector3())]))}:null;
 geo.deleteAttribute('skinIndex');geo.deleteAttribute('skinWeight');
 const mats=(Array.isArray(o.material)?o.material:[o.material]).map(m=>{const mat=m.clone();if(kind==='hair'){if(c.hairColor!=='#ffffff'){mat.color.set(c.hairColor);mat.map=neutralMap(mat.map);}}else if(kind==='eyes'){mat.color.multiply(new T.Color(c.eyeColor));}else if(kind==='cloth'&&!/regular/i.test(mat.name)){const tint=c[slot+'Color']||c.clothColor||'#ffffff';if(tint!=='#ffffff'){mat.map=neutralMap(mat.map);mat.color.set(tint);}}return mat;});
 const m=new T.Mesh(geo,mats.length===1?mats[0]:mats);m.userData.slot=slot;m.userData.rig=rigData;m.frustumCulled=false;group.add(m);return m;
}
async function rebuild(){const token=++serial,c=config();status.textContent='Cargando personaje y prendas…';const group=new T.Group();try{
 const outfitPath='models/modular/fantasy_outfits/Exports/glTF (Godot-Unreal)/Outfits/';
 const paths=[['base',base+'Base Characters/Godot - UE/Superhero_'+c.sex+'_FullBody.gltf'],...new Set(['Body','Arms','Legs','Feet'].map(k=>c[k]).concat(c.shoulders||c.hood?['Ranger']:[]))].map(x=>typeof x==='string'?['outfit',outfitPath+c.sex+'_'+x+'.gltf',x]:x);
 if(c.sex==='Male'&&c.beard)paths.push(['beard',base+'Hairstyles/Origin at 0/glTF (Godot)/Hair_Beard.gltf']);
 if(c.hair!=='none'&&!c.hood)paths.push(['hair',base+'Hairstyles/Origin at 0/glTF (Godot)/'+c.hair+'.gltf']);
 const assets=await Promise.all(paths.map(async ([kind,path,set])=>[kind,await load(path),set]));if(token!==serial)return;
 let headTop=null,headCenter=null,headBounds=null;
 for(const [kind,asset,set] of assets){asset.scene.updateMatrixWorld(true);asset.scene.traverse(o=>{if(!o.isMesh)return;
  if(kind==='base'){
   if(/superhero/i.test(o.name)){const m=copyMesh(o,group,'base',c,true);if(m){const b=new T.Box3().setFromObject(m);headTop=b.max.y;headCenter=b.getCenter(new T.Vector3());headBounds=b.clone();}}
   else if(/eye|brow/i.test(o.name))copyMesh(o,group,/brow/i.test(o.name)?'hair':'eyes',c);
  }else if(kind==='outfit'){
   const n=o.name;let slot=/_(Body|Arms|Legs|Feet)(?:_|$)/.exec(n)?.[1];
   if(slot&&c[slot]===set)copyMesh(o,group,'cloth',c,false,slot);
   else if(set==='Ranger'&&c.hood&&/_Head_Hood/.test(n))copyMesh(o,group,'cloth',c,false,'hood');
   else if(set==='Ranger'&&c.shoulders&&/_Acc_/.test(n)){
    const m=copyMesh(o,group,'cloth',c,false,'shoulders');
    if(m){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;if(b.min.x>0||b.max.x<0){const mirror=new T.Mesh(m.geometry.clone(),Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone());mirror.scale.x=-1;mirror.userData.rig=m.userData.rig;mirror.frustumCulled=false;group.add(mirror);}}
   }
  }else if(kind==='beard'){copyMesh(o,group,'hair',c);
  }else if(kind==='hair'){
   const m=copyMesh(o,group,'hair',c);if(m&&Number.isFinite(headTop)){const b=new T.Box3().setFromObject(m);const hc=b.getCenter(new T.Vector3()),hs=b.getSize(new T.Vector3());const target=headBounds.getSize(new T.Vector3());
 // Expand the hair cap slightly around its own center, without moving the lower tips excessively.
 const sx=Math.max(1.035,Math.min(1.20,target.x*1.04/Math.max(hs.x,.001))),sz=1.065;
 m.geometry.translate(-hc.x,0,-hc.z);m.geometry.scale(sx,1,sz);m.geometry.translate(hc.x,0,hc.z);
 m.position.y=headTop+(c.hair==='Hair_Buzzed'||c.hair==='Hair_BuzzedFemale'?.006:.026)-b.max.y;
 m.position.x=headCenter.x-hc.x;m.position.z=(headCenter.z-hc.z)*.22;}
  }
 });}
group.updateMatrixWorld(true);const b=new T.Box3().setFromObject(group),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(!Number.isFinite(size.y)||size.y<.001)throw Error('Dimensiones inválidas');const scale=1.8/size.y;const root=new T.Group();root.add(group);group.scale.setScalar(scale);group.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);root.rotation.y=angle;remove(hero);hero=root;previousMode='';scene.add(root);status.textContent='Vista previa lista · v145';
}catch(e){console.error(e);remove(group);if(token===serial)status.textContent='No se pudo cargar una pieza. Comprueba los recursos y prueba otra combinación.';}}
try{const saved=JSON.parse(localStorage.getItem('mirModular139')||'null');if(saved){for(const slot of ['Body','Arms','Legs','Feet','shoulders','hood'])if(saved[slot+'Color']===undefined)saved[slot+'Color']=saved.clothColor||'#ffffff';}if(saved)for(const e of form.elements)if(e.name&&saved[e.name]!==undefined){if(e.type==='checkbox')e.checked=!!saved[e.name];else e.value=saved[e.name];}}catch(e){}
form.addEventListener('change',e=>{if(e.target.name!=='pose')rebuild();});form.addEventListener('input',e=>{if(e.target.type==='color')rebuild();});form.addEventListener('submit',e=>{e.preventDefault();try{localStorage.setItem('mirModular139',JSON.stringify(config()));status.textContent='Apariencia guardada en este navegador.';}catch(e){status.textContent='No se pudo guardar.';}});
canvas.onpointerdown=e=>{drag=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(drag){angle+=(e.clientX-lastX)*.012;lastX=e.clientX;if(hero)hero.rotation.y=angle;}};canvas.onpointerup=canvas.onpointercancel=()=>{drag=false;};
// Procedural preview cycles in bind space. Each garment uses the same named joint
// rotations as the corresponding body region. No external animation clips required.
const axisX=new T.Vector3(1,0,0),axisZ=new T.Vector3(0,0,1);
function poseMesh(mesh,mode,t){
 const d=mesh.userData.rig;if(!d)return;const p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal;
 const moving=mode==='walk'||mode==='run',phase=t*(mode==='run'?11:6),stride=mode==='run'?.64:.32;
 const transforms=d.names.map(name=>{
  const side=/_l$/.test(name)?'l':/_r$/.test(name)?'r':null;if(!side)return [];
  const sign=side==='l'?1:-1,arm=d.pivots['upperarm_'+side],thigh=d.pivots['thigh_'+side],knee=d.pivots['calf_'+side],ops=[];
  if(/upperarm|lowerarm|hand|thumb|index|middle|ring|pinky/.test(name)&&arm){
   if(mode!=='bind')ops.push([arm,axisZ,-Math.sign(arm.x)*Math.PI*.40]);
   if(moving)ops.push([arm,axisX,-sign*Math.sin(phase)*stride*.65]);
   else if(mode==='idle')ops.push([arm,axisX,Math.sin(t*1.6)*.025]);
  }
  if(moving&&/thigh|calf|foot|ball/.test(name)&&thigh){
   if(/calf|foot|ball/.test(name)&&knee)ops.push([knee,axisX,Math.max(0,sign*Math.sin(phase))*stride*.8]);
   ops.push([thigh,axisX,sign*Math.sin(phase)*stride]);
  }
  return ops;
 });
 const v=new T.Vector3(),nv=new T.Vector3(),out=new T.Vector3(),nn=new T.Vector3(),tmp=new T.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromArray(d.positions,i*3);if(n&&d.normals)nv.fromArray(d.normals,i*3);out.set(0,0,0);nn.set(0,0,0);let total=0;
  for(let k=0;k<4;k++){const w=d.weights[i*4+k];if(!w)continue;const ops=transforms[d.indices[i*4+k]]||[];tmp.copy(v);for(const [pivot,axis,rad] of ops)tmp.sub(pivot).applyAxisAngle(axis,rad).add(pivot);out.addScaledVector(tmp,w);if(n&&d.normals){tmp.copy(nv);for(const [,axis,rad] of ops)tmp.applyAxisAngle(axis,rad);nn.addScaledVector(tmp,w);}total+=w;}
  if(total){out.divideScalar(total);p.setXYZ(i,out.x,out.y,out.z);if(n&&d.normals){nn.normalize();n.setXYZ(i,nn.x,nn.y,nn.z);}}
 }p.needsUpdate=true;if(n)n.needsUpdate=true;
}
let lastPose=0,previousMode='';
function animatePreview(t){if(!hero)return;const mode=form.elements.pose.value;if(mode===previousMode&&(mode==='bind'||mode==='relaxed'))return;if(t-lastPose<40&&mode===previousMode)return;lastPose=t;previousMode=mode;hero.traverse(o=>{if(o.isMesh)poseMesh(o,mode,t/1000);});}
function tick(t=0){animatePreview(t);const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h&&(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}renderer.render(scene,camera);requestAnimationFrame(tick);}cameraView();rebuild();tick();
})();