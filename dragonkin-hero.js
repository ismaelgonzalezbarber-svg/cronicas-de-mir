/* Dragonkin original rig, native animation clips and equipment attachment. */
window.MirWarrior=(()=>{
 const defaults={name:'Guerrero',armor:'#ffffff'};
 let source;
 function load(T){return source||(source=new Promise((resolve,reject)=>new T.GLTFLoader().load('models/model-29.glb',resolve,undefined,reject)).catch(e=>{source=null;throw e;}));}
 async function create(T,cfg){
  const g=await load(T),model=T.SkeletonUtils.clone(g.scene),root=new T.Group();
  const wings=model.getObjectByName('Object_8');if(wings?.isMesh)wings.removeFromParent();
  const materials=new Set();let helmetFound=false;
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
   if(/helmet|helm|casco/i.test(o.name)){o.visible=false;helmetFound=true;}
   o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
   for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
  });
  model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model),s=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3());
  if(!Number.isFinite(s.y)||s.y<.001)throw Error('Dragonkin bounds');
  const f=2.05/s.y;model.scale.multiplyScalar(f);model.position.set(-c.x*f,-bounds.min.y*f,-c.z*f);root.add(model);
  const hand=model.getObjectByName('Hand_R_020'),socket=new T.Group();socket.name='EquipmentSocket';if(hand)hand.add(socket);
  // Equip the digital prop on the existing animated right-hand bone.
  if(hand){
   try{
    const asset=await new Promise((resolve,reject)=>new T.GLTFLoader().load('models/fantasy_sword.glb',resolve,undefined,reject));
    const prop=asset.scene,oriented=new T.Group();oriented.add(prop);oriented.updateMatrixWorld(true);
    let b=new T.Box3().setFromObject(oriented),sz=b.getSize(new T.Vector3());
    if(sz.x>sz.y&&sz.x>=sz.z)prop.rotation.z+=Math.PI/2;
    else if(sz.z>sz.y&&sz.z>sz.x)prop.rotation.x-=Math.PI/2;
    oriented.updateMatrixWorld(true);b.setFromObject(oriented);sz=b.getSize(new T.Vector3());
    if(sz.y>.001){
     const center=b.getCenter(new T.Vector3());oriented.position.set(-center.x,-b.min.y-sz.y*.15,-center.z);
     hand.updateWorldMatrix(true,false);const ws=hand.getWorldScale(new T.Vector3());
     socket.scale.setScalar(1.35/(sz.y*Math.max(Math.abs(ws.x),.000001)));
     socket.rotation.z=Math.PI/2;socket.position.set(9,0,0);socket.add(oriented);
     prop.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    }
   }catch(e){console.warn('Digital equipment unavailable',e);}
  }
  const mixer=new T.AnimationMixer(model),actions={};
  for(const clip of g.animations){let lo=Infinity,hi=-Infinity;for(const tr of clip.tracks){if(tr.times.length){lo=Math.min(lo,tr.times[0]);hi=Math.max(hi,tr.times[tr.times.length-1]);}}if(!Number.isFinite(lo)||hi<=lo)continue;
   const clean=T.AnimationUtils.subclip(clip,clip.name,Math.floor(lo*30),Math.ceil(hi*30)+1,30);if(clean.duration>0)actions[clip.name]=mixer.clipAction(clean);
  }
  const names=Object.keys(actions),find=re=>names.find(n=>re.test(n)),idle=find(/Btl_Std01$/)||names[0],walk=find(/Btl_Walk01$/),run=find(/Btl_Run01$/),attacks=names.filter(n=>/Btl_Atk0[1-4]$/.test(n)),skills=names.filter(n=>/Btl_Skl0[1-8]$/.test(n));
  let current='',lastGesture=0,oneshot=0,attackIndex=0;
  function play(name,once=false){if(!name||(!once&&name===current))return;const next=actions[name],prev=actions[current];next.reset();next.enabled=true;next.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;next.setEffectiveTimeScale(once?Math.max(1,next.getClip().duration/.65):name===walk?1.35:1);next.play();if(prev&&prev!==next)next.crossFadeFrom(prev,.12,false);current=name;}
  function animate(dt,speed=0,gesture=0,skill=-1){if(gesture>0&&(lastGesture<=0||gesture>lastGesture+.1)){const n=skill>=0?skills[skill%Math.max(1,skills.length)]:attacks[attackIndex++%Math.max(1,attacks.length)];if(n){play(n,true);oneshot=.65;}}lastGesture=gesture;oneshot=Math.max(0,oneshot-dt);if(!oneshot)play(speed>.75?(run||walk||idle):speed>.08?(walk||run||idle):idle);mixer.update(dt);}
  const originals=new Map([...materials].map(m=>[m,m.color?.clone()]));function recolor(config){for(const [m,c] of originals){if(c&&m.color)m.color.copy(c).multiply(new T.Color(config.armor||'#ffffff'));}}
  recolor(cfg);play(idle);function dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);materials.forEach(m=>m.dispose());}
  return {root,animate,recolor,dispose,socket,helmetFound,originalClips:g.animations};
 }
 return {defaults,create};
})();
