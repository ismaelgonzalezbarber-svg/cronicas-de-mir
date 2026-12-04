/* Native female character trial; shared model, independent animation mixers. */
window.MirWarrior=(()=>{
 const defaults={name:'Guerrera',armor:'#ffffff',hair:'#ffffff',cuirass:'#ffffff',arms:'#ffffff',legs:'#ffffff',sock:'#ffffff',boots:'#ffffff'};
 let source,bootSource;
 function loadBoots(T){return bootSource||(bootSource=new Promise((ok,fail)=>new T.GLTFLoader().load('models/medieval_leather_boots.glb',ok,undefined,fail)).catch(e=>{bootSource=null;throw e;}));}
 function load(T){return source||(source=new Promise((ok,fail)=>new T.GLTFLoader().load('models/female%20warrior.glb',ok,undefined,fail)).catch(e=>{source=null;throw e;}));}
 async function create(T,cfg){
  const g=await load(T),model=T.SkeletonUtils.clone(g.scene),root=new T.Group(),pivot=new T.Group();root.add(pivot);pivot.add(model);
  const plane=model.getObjectByName('Plane');if(plane)plane.removeFromParent();
  const materials=new Map();
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
   const clone=m=>{const c=m.clone();materials.set(c,c.color?.clone());return c;};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
  });
  model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model),sz=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());if(!Number.isFinite(sz.y)||sz.y<.001)throw Error('Invalid character dimensions');const f=1.80/sz.y;pivot.scale.setScalar(f);pivot.position.set(-c.x*f,-box.min.y*f,-c.z*f);
  const hand=model.getObjectByName('RightHand'),socket=new T.Group();socket.name='EquipmentSocket';if(hand)hand.add(socket);
  // Fit separate boot halves to the original foot joints in the bind pose.
  const bootMaterials=new Map(),bootFits=[];
  try{
   const asset=await loadBoots(T),src=asset.scene;src.updateMatrixWorld(true);root.updateMatrixWorld(true);
   const bb=new T.Box3().setFromObject(src),bs=bb.getSize(new T.Vector3()),bc=bb.getCenter(new T.Vector3());
   const split=bs.x>=bs.z?'x':'z',forward=split==='x'?'z':'x';
   const halves=[new T.Group(),new T.Group()];
   src.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrixWorld);const p=geo.attributes.position;
    for(let side=0;side<2;side++){const ids=[];for(let j=0;j<p.count;j+=3){const v=(p.getComponent?p.getComponent(j,split==='x'?0:2):split==='x'?p.getX(j):p.getZ(j))+(split==='x'?p.getX(j+1)+p.getX(j+2):p.getZ(j+1)+p.getZ(j+2));if((v/3>=bc[split]?1:0)===side)ids.push(j,j+1,j+2);}
     if(!ids.length)continue;const part=new T.BufferGeometry();for(const [name,attr] of Object.entries(geo.attributes)){if(!['position','normal','uv','uv2','color','tangent'].includes(name))continue;const arr=new Float32Array(ids.length*attr.itemSize);for(let k=0;k<ids.length;k++)for(let q=0;q<attr.itemSize;q++)arr[k*attr.itemSize+q]=attr.array[ids[k]*attr.itemSize+q];part.setAttribute(name,new T.BufferAttribute(arr,attr.itemSize));}
     if(!part.attributes.normal)part.computeVertexNormals();const mat=(Array.isArray(o.material)?o.material[0]:o.material).clone();bootMaterials.set(mat,mat.color?.clone());const mesh=new T.Mesh(part,mat);mesh.castShadow=true;mesh.receiveShadow=true;halves[side].add(mesh);
    }geo.dispose();
   });
   const feet=['Left','Right'].map(side=>({foot:model.getObjectByName(side+'Foot'),toe:model.getObjectByName(side+'Toe_End')}));feet.splice(0,feet.length,...feet.filter(a=>a.foot&&a.toe));feet.sort((a,b)=>a.foot.getWorldPosition(new T.Vector3()).x-b.foot.getWorldPosition(new T.Vector3()).x);
   for(let i=0;i<feet.length;i++){const {foot,toe}=feet[i],half=halves[i];if(!foot||!toe||!half.children.length)continue;const b=new T.Box3().setFromObject(half),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());if(size[forward]<.0001)continue;
    const ankle=foot.getWorldPosition(new T.Vector3()),tip=toe.getWorldPosition(new T.Vector3()),dir=tip.clone().sub(ankle);dir.y=0;const len=dir.length();if(len<.001)continue;dir.normalize();
    const fit=new T.Group();fit.add(half);half.position.set(-center.x,-b.min.y,-center.z);const scale=(len*2.08)/size[forward];fit.scale.set(forward==='x'?scale:scale*1.08,scale*.76,forward==='z'?scale:scale*1.08);
    // Identify the toe end from the lower portion of the mesh, rather than assuming its direction.
    let lowMin=Infinity,lowMax=-Infinity,highMin=Infinity,highMax=-Infinity;
    half.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){const v=forward==='x'?p.getX(j):p.getZ(j),y=p.getY(j);if(y<b.min.y+size.y*.30){lowMin=Math.min(lowMin,v);lowMax=Math.max(lowMax,v);}if(y>b.min.y+size.y*.70){highMin=Math.min(highMin,v);highMax=Math.max(highMax,v);}}});
    const reverse=Number.isFinite(lowMin)&&Number.isFinite(highMin)&&(highMin-lowMin>lowMax-highMax);
    fit.rotation.y=Math.atan2(dir.x,dir.z)-(forward==='x'?Math.PI/2:0)+(reverse?Math.PI:0);
    fit.position.copy(ankle).addScaledVector(dir,len*.38);fit.position.y=.045;root.add(fit);root.updateMatrixWorld(true);foot.attach(fit);bootFits.push(fit);
   }
  }catch(e){console.warn('Boot fitting trial',e);}
  const mixer=new T.AnimationMixer(model),actions={};
  for(const clip of g.animations){if(!clip.duration)continue;const copy=clip.clone();for(const tr of copy.tracks){if(/^Hips\.position$/.test(tr.name)){const v=tr.values;for(let i=0;i<v.length;i+=3){v[i]=v[0];v[i+2]=v[2];}}}actions[clip.name]=mixer.clipAction(copy);}
  const idle='StandingIdleUnarmed',combatIdle='SwordAndShieldIdle',walk='SwordAndShieldWalk',run='RunningWithASwordInTheRightHand',gestures=['SwordAndShieldHighAttack','SwordAndShieldLowAttack','SwordAndShieldCrossSlash'],skills=['OneHandedSwordComboAttack','GreatSwordSpellCasting','SwordAndShieldBlockIdle','SwordAndShieldPoweringUp'];
  let current='',remaining=0,last=0,seq=0,combat=0;
  function play(name,once=false){const resolved=actions[name]?name:(once?Object.keys(actions).find(n=>/attack|slash|combo/i.test(n)):'StandingIdleUnarmed');const a=actions[resolved];if(!a||(!once&&current===resolved))return;const old=actions[current];if(old&&old!==a)old.stop();a.reset();a.setEffectiveWeight(1);a.setEffectiveTimeScale(once?Math.max(1,a.getClip().duration/.65):1);a.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.play();current=resolved;}
  function animate(dt,speed=0,gesture=0,skill=-1,safe=true){combat=Math.max(0,combat-dt);if(gesture>0&&!safe)combat=3;if(gesture>0&&(last<=0||gesture>last+.1)){play(skill>=0?skills[skill%skills.length]:gestures[seq++%gestures.length],true);remaining=.65;}last=gesture;remaining=Math.max(0,remaining-dt);if(!remaining)play(speed>.75?run:speed>.08?walk:(!safe&&combat>0?combatIdle:idle));mixer.update(dt);if(bootFits.length){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert();let minY=Infinity;for(const fit of bootFits){fit.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));minY=Math.min(minY,b.min.y);});}if(Number.isFinite(minY)){const correction=Math.max(-.12,Math.min(.22,.015-minY));pivot.position.y+=correction;}}}
  function recolor(config){for(const [m,c] of materials){const key=({Armor:'armor',leg_armor:'legs',Arm_Armor:'arms',cuirass:'cuirass',sock:'sock',SHORT_TRIBAL_BRAIDS_HAIR_0009_Hair:'hair'})[m.name];if(c&&key)m.color.copy(c).multiply(new T.Color(config[key]||'#ffffff'));}for(const [m,c] of bootMaterials)if(c)m.color.copy(c).multiply(new T.Color(config.boots||'#ffffff'));}
  recolor(cfg);play(idle);function dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);for(const m of materials.keys())m.dispose();for(const m of bootMaterials.keys())m.dispose();root.traverse(o=>{if(o.isMesh&&bootMaterials.has(o.material))o.geometry.dispose();});}
  return {root,animate,recolor,dispose,socket,originalClips:g.animations};
 }
 return {defaults,create};
})();
