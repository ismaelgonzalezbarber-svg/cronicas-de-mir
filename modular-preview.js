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
 const [assets,animationAsset]=await Promise.all([Promise.all(paths.map(async ([kind,path,set])=>[kind,await load(path),set])),load('models/modular/animation/Unreal-Godot/UAL1_Standard.glb')]);if(token!==serial)return;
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
group.updateMatrixWorld(true);const b=new T.Box3().setFromObject(group),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(!Number.isFinite(size.y)||size.y<.001)throw Error('Dimensiones inválidas');const scale=1.8/size.y;const nextController=makeController(group,assets[0][1],animationAsset);const root=new T.Group();root.add(group);group.scale.setScalar(scale);group.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);root.rotation.y=angle;if(controller)controller.dispose();remove(hero);hero=root;controller=nextController;scene.add(root);status.textContent='Vista previa lista · v148';
}catch(e){console.error(e);remove(group);if(token===serial)status.textContent='No se pudo cargar una pieza. Comprueba los recursos y prueba otra combinación.';}}
try{const saved=JSON.parse(localStorage.getItem('mirModular139')||'null');if(saved){for(const slot of ['Body','Arms','Legs','Feet','shoulders','hood'])if(saved[slot+'Color']===undefined)saved[slot+'Color']=saved.clothColor||'#ffffff';}if(saved)for(const e of form.elements)if(e.name&&saved[e.name]!==undefined){if(e.type==='checkbox')e.checked=!!saved[e.name];else e.value=saved[e.name];}}catch(e){}
form.addEventListener('change',e=>{if(e.target.name!=='pose')rebuild();});form.addEventListener('input',e=>{if(e.target.type==='color')rebuild();});form.addEventListener('submit',e=>{e.preventDefault();try{localStorage.setItem('mirModular139',JSON.stringify(config()));status.textContent='Apariencia guardada en este navegador.';}catch(e){status.textContent='No se pudo guardar.';}});
document.getElementById('enterWorld').onclick=()=>{if(!hero||!form.reportValidity())return;try{localStorage.setItem('mirModular139',JSON.stringify(config()));location.href='index.html?avatar=modular&v=152';}catch(e){status.textContent='No se pudo guardar la apariencia.';}};
canvas.onpointerdown=e=>{drag=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(drag){angle+=(e.clientX-lastX)*.012;lastX=e.clientX;if(hero)hero.rotation.y=angle;}};canvas.onpointerup=canvas.onpointercancel=()=>{drag=false;};
// Native animation library, with a single target rig shared by all outfit slots.
let previousMode='',lastFrame=0,controller=null;
const normalize=n=>String(n||'').replace(/^.*[|:]/,'').toLowerCase();
function makeController(group,baseAsset,animationAsset){
 const src=animationAsset.scene;src.updateMatrixWorld(true);
 const sourceBones=new Map(),sourceRest=new Map();
 src.traverse(o=>{if(o.isBone){const k=normalize(o.name);sourceBones.set(k,o);sourceRest.set(k,{q:o.quaternion.clone(),p:o.position.clone()});}});
 let original=null;baseAsset.scene.traverse(o=>{if(!original&&o.isSkinnedMesh)original=o;});
 if(!original||!sourceBones.size||!animationAsset.animations.length)throw Error('Esqueleto o clips no disponibles');
 baseAsset.scene.updateMatrixWorld(true);
 const bones=original.skeleton.bones,lookup=new Map(),targetRest=new Map(),rigRoot=new T.Group();
 rigRoot.name='SharedCharacterRig';group.add(rigRoot);
 for(const old of bones){const bone=new T.Bone();bone.name=old.name;lookup.set(normalize(old.name),bone);}
 for(const old of bones){const bone=lookup.get(normalize(old.name)),parent=lookup.get(normalize(old.parent?.name));
 if(parent&&bones.includes(old.parent)){parent.add(bone);bone.position.copy(old.position);bone.quaternion.copy(old.quaternion);bone.scale.copy(old.scale);}
 else{rigRoot.add(bone);old.matrixWorld.decompose(bone.position,bone.quaternion,bone.scale);}
 targetRest.set(normalize(old.name),{q:bone.quaternion.clone(),p:bone.position.clone()});}
 group.updateMatrixWorld(true);
 const targets=bones.map(b=>lookup.get(normalize(b.name))),targetIndex=new Map(targets.map((b,i)=>[normalize(b.name),i]));
 const skeleton=new T.Skeleton(targets);
 const head=targetIndex.get('head')??0;
 let count=0;
 for(const mesh of [...group.children]){if(!mesh.isMesh)continue;
 const geo=mesh.geometry,d=mesh.userData.rig,mirrored=mesh.scale.x<0;mesh.updateMatrix();
 geo.applyMatrix4(mesh.matrix);
 if(mirrored){if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));const idx=geo.index.array;for(let i=0;i<idx.length;i+=3){const q=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=q;}geo.index.needsUpdate=true;}
 const n=geo.attributes.position.count,indices=new Uint16Array(n*4),weights=new Float32Array(n*4);
 for(let i=0;i<n;i++){let total=0;for(let k=0;k<4;k++){const off=i*4+k;if(!d)continue;let name=normalize(d.names[d.indices[off]]);if(mirrored)name=name.replace(/_([lr])$/,(_,v)=>v==='l'?'_r':'_l');const j=targetIndex.get(name);if(j!==undefined){indices[off]=j;weights[off]=d.weights[off];total+=weights[off];}}if(total>0){for(let k=0;k<4;k++)weights[i*4+k]/=total;}else{indices[i*4]=head;weights[i*4]=1;}}
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 geo.computeBoundingBox();geo.computeBoundingSphere();
 const sk=new T.SkinnedMesh(geo,mesh.material);sk.frustumCulled=false;sk.name=mesh.name;group.remove(mesh);group.add(sk);sk.bind(skeleton,new T.Matrix4());count++;
 }
 const mixer=new T.AnimationMixer(src),clips=animationAsset.animations;
 const pick=(exact,regex)=>clips.find(c=>exact.includes(c.name.toLowerCase()))||clips.find(c=>regex.test(c.name));
 const modes={idle:pick(['idle_loop','idle','idle_01'],/idle/i),walk:pick(['walk_forward_loop','walk_forward','walk_loop','walk'],/walk(?!.*(back|left|right|strafe))/i),run:pick(['jog_fwd_loop','jog_fwd','sprint_loop','sprint','run_forward_loop','run_forward','run_loop','run'],/(?:jog|sprint|run)(?!.*(?:back|left|right|strafe|_l_|_r_))/i)};
 modes.relaxed=modes.idle;
 let active=null,modeNow='',matched=0;for(const k of lookup.keys())if(sourceBones.has(k))matched++;
 if(matched<10)throw Error('Esqueletos incompatibles: '+matched+' huesos comunes');
 function setMode(mode){if(modeNow===mode)return;modeNow=mode;const clip=modes[mode];if(mode==='bind'||!clip){mixer.stopAllAction();active=null;for(const [k,b] of lookup){const rest=targetRest.get(k);b.quaternion.copy(rest.q);b.position.copy(rest.p);}if(mode!=='bind')status.textContent='Clip no encontrado: '+mode;return;}
 const next=mixer.clipAction(clip);if(next!==active){next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(active)next.crossFadeFrom(active,.18,false);active=next;}if(mode==='relaxed'){mixer.setTime(.12);next.paused=true;}else next.paused=false;
 status.textContent='Animación: '+clip.name+' · '+matched+' huesos compatibles';
 }
 function update(dt,mode){setMode(mode);if(!active)return;mixer.update(dt);
 for(const [k,b] of lookup){const source=sourceBones.get(k),sr=sourceRest.get(k),tr=targetRest.get(k);if(!source||!sr)continue;
 b.quaternion.copy(tr.q).multiply(sr.q.clone().invert()).multiply(source.quaternion).normalize();
 b.position.copy(tr.p);
 if(k==='pelvis'){const ratio=tr.p.length()/Math.max(sr.p.length(),.0001);b.position.addScaledVector(source.position.clone().sub(sr.p),Math.min(2,Math.max(.5,ratio)));}
 }
 }
 return {update,dispose(){mixer.stopAllAction();mixer.uncacheRoot(src);skeleton.dispose();},modes,count};
}
function animatePreview(t){const dt=Math.min(.05,Math.max(0,(t-lastFrame)/1000));lastFrame=t;if(controller)controller.update(dt,form.elements.pose.value);}
function tick(t=0){animatePreview(t);const w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h&&(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}renderer.render(scene,camera);requestAnimationFrame(tick);}cameraView();rebuild();tick();
})();