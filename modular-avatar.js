/* Reusable modular avatar, based on the verified v147 preview. */
window.MirModularAvatar=(()=>{
 const defaults={name:'Aventurero',sex:'Male',hair:'Hair_SimpleParted',hairColor:'#ffffff',eyeColor:'#ffffff',Body:'Peasant',Arms:'Peasant',Legs:'Peasant',Feet:'Peasant',shoulders:false,hood:false,beard:false,BodyColor:'#ffffff',ArmsColor:'#ffffff',LegsColor:'#ffffff',FeetColor:'#ffffff',shouldersColor:'#ffffff',hoodColor:'#ffffff'};
 let api;
 function init(T){
 const manager=new T.LoadingManager();manager.setURLModifier(u=>u.replace(/T_Eye_Normal_png\.png$/,'T_Eye_Normal.png').replace(/T_Hair_1_Normal_png\.png$/,'T_Hair_1_Normal.png'));const loader=new T.GLTFLoader(manager),cache=new Map();
const base='models/modular/base_characters/',parts='models/modular/fantasy_outfits/Exports/glTF (Godot-Unreal)/Modular Parts/';
function load(path){if(!cache.has(path))cache.set(path,new Promise((ok,fail)=>loader.load(encodeURI(path),ok,undefined,fail)).catch(e=>{cache.delete(path);throw e;}));return cache.get(path);}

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

 const normalize=n=>String(n||'').replace(/^.*[|:]/,'').toLowerCase();
function makeController(group,baseAsset,animationAsset,extraAsset){
 const src=T.SkeletonUtils.clone(animationAsset.scene);src.updateMatrixWorld(true);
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
 const sk=new T.SkinnedMesh(geo,mesh.material);sk.userData.slot=mesh.userData.slot;sk.frustumCulled=false;sk.name=mesh.name;group.remove(mesh);group.add(sk);sk.bind(skeleton,new T.Matrix4());count++;
 }
 const mixer=new T.AnimationMixer(src),clips=animationAsset.animations.slice();
 // UAL2 shares the standard skeleton; only import clips with compatible bone bindings.
 if(extraAsset){const extraBones=new Map();extraAsset.scene.traverse(o=>{if(o.isBone)extraBones.set(normalize(o.name),o);});
 for(const clip of extraAsset.animations){const tracks=[];for(const t of clip.tracks){const m=/^(.+)\.(quaternion|position|scale)$/.exec(t.name);if(!m)continue;const k=normalize(m[1]),bone=sourceBones.get(k),other=extraBones.get(k);if(!bone||!other)continue;
 if(Math.abs(bone.quaternion.dot(other.quaternion))<.98)continue;
 const track=t.clone();track.name=bone.name+'.'+m[2];tracks.push(track);}
 if(tracks.filter(t=>t.name.endsWith('.quaternion')).length>=15&&!clips.some(c=>c.name===clip.name))clips.push(new T.AnimationClip(clip.name,clip.duration,tracks));
 }} 
 const pick=(exact,regex)=>clips.find(c=>exact.includes(c.name.toLowerCase()))||clips.find(c=>regex.test(c.name));
 const modes={idle:pick(['idle_loop','idle','idle_01'],/idle/i),walk:pick(['walk_forward_loop','walk_forward','walk_loop','walk'],/walk(?!.*(back|left|right|strafe))/i),run:pick(['jog_fwd_loop','jog_fwd','sprint_loop','sprint','run_forward_loop','run_forward','run_loop','run'],/(?:jog|sprint|run)(?!.*(?:back|left|right|strafe|_l_|_r_))/i)};
 modes.relaxed=modes.idle;
 // Prefer one-handed sword clips; avoid death, ranged and two-handed clips.
 const melee=clips.filter(c=>/attack|slash|strike|swing|chop|thrust/i.test(c.name)&&!/bow|gun|rifle|pistol|shoot|kick|punch|2h|two.hand|staff|shield|unarmed|magic/i.test(c.name));
 const used=new Set();
 function unique(pool,pattern){const c=pool.find(c=>!used.has(c)&&pattern.test(c.name));if(c)used.add(c);return c;}
 const swordClips=melee.filter(c=>/sword|1h|one.hand|melee/i.test(c.name)),pool=[...new Set([...swordClips,...melee])];
 modes.spin=unique(pool,/spin|360|whirl|cyclone/i);
 modes.guard=unique(clips,/(?:block|guard|parry)(?!.*(?:hit|break|walk|run))/i);
 modes.cut=unique(pool,/overhead|downward|vertical|chop|heavy/i);
 // Furia repite un golpe individual cada medio segundo.
 
 modes.attack=unique(pool,/slash|swing|attack|strike/i);
 modes.fury=unique(pool,/overhead|downward|vertical|chop|heavy|slash|swing|attack|strike/i)||modes.attack;
 modes.combatIdle=pick([],/(?:sword|1h|melee|combat).*idle|idle.*(?:sword|1h|melee|combat)/i)||modes.idle;
 let active=null,modeNow='',matched=0;for(const k of lookup.keys())if(sourceBones.has(k))matched++;
 if(matched<10)throw Error('Esqueletos incompatibles: '+matched+' huesos comunes');
 function setMode(mode){if(modeNow===mode)return;modeNow=mode;const clip=modes[mode];if(mode==='bind'||!clip){mixer.stopAllAction();active=null;for(const [k,b] of lookup){const rest=targetRest.get(k);b.quaternion.copy(rest.q);b.position.copy(rest.p);}if(mode!=='bind')console.warn('Clip no encontrado: '+mode);return;}
 const next=mixer.clipAction(clip);if(next!==active||/^(attack|cut|fury|spin|guard)$/.test(mode)){const strike=/^(attack|cut|fury|spin|guard)$/.test(mode);
 next.reset().setLoop(mode==='fury'?T.LoopRepeat:strike?T.LoopOnce:T.LoopRepeat,mode==='fury'?2:strike?1:Infinity);next.clampWhenFinished=strike;
 next.setEffectiveWeight(1).setEffectiveTimeScale(strike?clip.duration/({attack:.42,cut:.55,spin:.5,guard:.65,fury:.5}[mode]||.55):1).play();if(active&&active!==next)next.crossFadeFrom(active,strike?.06:.14,false);active=next;}if(mode==='relaxed'){mixer.setTime(.12);next.paused=true;}else next.paused=false;
 
 }
 function update(dt,mode){setMode(mode);if(!active)return;mixer.update(dt);
 for(const [k,b] of lookup){const source=sourceBones.get(k),sr=sourceRest.get(k),tr=targetRest.get(k);if(!source||!sr)continue;
 b.quaternion.copy(tr.q).multiply(sr.q.clone().invert()).multiply(source.quaternion).normalize();
 b.position.copy(tr.p);
 if(k==='pelvis'){const ratio=tr.p.length()/Math.max(sr.p.length(),.0001);b.position.addScaledVector(source.position.clone().sub(sr.p),Math.min(2,Math.max(.5,ratio)));}
 }
 }
 return {update,lookup,dispose(){mixer.stopAllAction();mixer.uncacheRoot(src);skeleton.dispose();},modes,count};
}

 async function create(cfg){const c={...defaults,...cfg},group=new T.Group();
 const gear=cfg.equipment||{};
 if(gear.chest){c.Body='Ranger';c.shoulders=true;}
 if(gear.boots)c.Feet='Ranger';
 // Hood remains a creator preference; helmets need their own compatible mesh.
  const outfitPath='models/modular/fantasy_outfits/Exports/glTF (Godot-Unreal)/Outfits/';
 const paths=[['base',base+'Base Characters/Godot - UE/Superhero_'+c.sex+'_FullBody.gltf'],...new Set(['Body','Arms','Legs','Feet'].map(k=>c[k]).concat(c.shoulders||c.hood?['Ranger']:[]))].map(x=>typeof x==='string'?['outfit',outfitPath+c.sex+'_'+x+'.gltf',x]:x);
 if(c.sex==='Male'&&c.beard)paths.push(['beard',base+'Hairstyles/Origin at 0/glTF (Godot)/Hair_Beard.gltf']);
 if(c.hair!=='none'&&!c.hood)paths.push(['hair',base+'Hairstyles/Origin at 0/glTF (Godot)/'+c.hair+'.gltf']);
 const [assets,animationAsset,extraAsset]=await Promise.all([Promise.all(paths.map(async ([kind,path,set])=>[kind,await load(path),set])),load('models/modular/animation/Unreal-Godot/UAL1_Standard.glb'),cfg.armed?load('models/modular/animation/UAL 2/Unreal-Godot/UAL2_Standard.glb').catch(e=>{console.warn('Optional UAL2',e);return null;}):null]);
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
    if(m){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;if(b.min.x>0||b.max.x<0){const mirror=new T.Mesh(m.geometry.clone(),Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone());mirror.scale.x=-1;mirror.userData.rig=m.userData.rig;mirror.userData.slot=m.userData.slot;mirror.frustumCulled=false;group.add(mirror);}}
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

 group.updateMatrixWorld(true);const b=new T.Box3().setFromObject(group),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(!Number.isFinite(size.y)||size.y<.001)throw Error('Dimensiones inválidas');
 const controller=makeController(group,assets[0][1],animationAsset,extraAsset),root=new T.Group(),scale=1.8/size.y;root.add(group);group.scale.setScalar(scale);group.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);
 // A rigid socket follows the animated right palm, including wrist rotation.
 let armed=false;
 if(cfg.armed){
 try{
 const weapon=await load('models/modular/weapons/Sword.glb');
 const hand=controller.lookup.get('hand_r'),index=controller.lookup.get('index_01_r'),pinky=controller.lookup.get('pinky_01_r'),middle=controller.lookup.get('middle_01_r');
 if(!hand)throw Error('Right hand bone missing');
 root.updateMatrixWorld(true);
 const local=b=>hand.worldToLocal(b.getWorldPosition(new T.Vector3()));
 const socket=new T.Group();socket.name='RightHandWeaponSocket';
 const a=index?local(index):new T.Vector3(0,.04,0),z=pinky?local(pinky):new T.Vector3(0,-.04,0);
 const palm=middle?local(middle):a.clone().add(z).multiplyScalar(.5);
 socket.position.copy(palm).multiplyScalar(.78);
 const axis=a.clone().sub(z).normalize();if(axis.lengthSq()<.1)axis.set(0,1,0);
 const along=palm.clone().normalize();const normal=new T.Vector3().crossVectors(axis,along).normalize();
 if(normal.lengthSq()<.1)socket.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
 else{const x=new T.Vector3().crossVectors(axis,normal).normalize();socket.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,normal));}
 const sword=weapon.scene.clone(true);
 sword.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();o.castShadow=true;}});
 const hs=hand.getWorldScale(new T.Vector3());socket.scale.set(.95/5.452775/Math.abs(hs.x),.95/5.452775/Math.abs(hs.y),.95/5.452775/Math.abs(hs.z));
 socket.add(sword);hand.add(socket);armed=true;
 }catch(e){console.warn('Sword attachment unavailable',e);}
 }
 controller.update(0,'idle');
 return {root,animate(dt,speed,attack=0,skill=-1){
 const strike=attack>0,requested=skill===2?'guard':skill===1?'spin':skill===3?'fury':skill===0?'cut':'attack';
 const duration={attack:.42,cut:.55,spin:.5,guard:.65,fury:1}[requested];
 const native=strike&&armed&&controller.modes[requested];
 controller.update(dt,native?requested:strike&&armed?'combatIdle':speed>.75?'run':speed>.08?'walk':armed?'combatIdle':'idle');
 group.rotation.y=0;
 if(strike&&armed&&!native){
 const t=Math.max(0,Math.min(1,1-attack/duration)),wave=Math.sin(Math.PI*t);
 const rotate=(name,x,y,z)=>{const bone=controller.lookup.get(name);if(bone)bone.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)));};
 const arm=(x,y,z,elbow,wrist)=>{rotate('upperarm_r',x,y,z);rotate('lowerarm_r',0,0,elbow);rotate('hand_r',0,wrist,0);};
 if(requested==='spin'){group.rotation.y=2*Math.PI*t;arm(-.25*wave,.85*wave,-.7*wave,-.25*wave,.2*wave);rotate('spine_03',0,.35*wave,0);}
 else if(requested==='guard'){arm(-.5*wave,.75*wave,-.8*wave,-1.1*wave,.25*wave);rotate('upperarm_l',-.35*wave,-.4*wave,.45*wave);rotate('lowerarm_l',0,0,.8*wave);rotate('spine_01',.15*wave,0,0);}
 else if(requested==='cut'){const swing=Math.sin(2*Math.PI*t);arm(-1.35*wave,.2*wave,-.65*swing,-.85*wave,.3*swing);rotate('spine_03',.25*swing,0,0);}
 else if(requested==='fury'){const phase=(t*2)%1,w=Math.sin(Math.PI*phase),swings=Math.sin(2*Math.PI*phase)*w;arm(-.55*w,.9*swings,-.7*w,-.65*w,.45*swings);rotate('spine_03',.18*w,.65*swings,0);}
 else{arm(-.4*wave,.7*Math.sin(2*Math.PI*t),-.5*wave,-.65*wave,.3*wave);rotate('spine_03',0,.35*Math.sin(2*Math.PI*t),0);}
 }

 },dispose(){controller.dispose();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});}};
 }
 return {create};
 }
 return {defaults,create(T,cfg){if(!api)api=init(T);return api.create(cfg);}};
})();