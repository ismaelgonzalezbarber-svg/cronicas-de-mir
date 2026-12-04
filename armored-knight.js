/* Armored Knight Hero — original geometry and materials, visual test. */
window.MirWarrior=(()=>{
 const defaults={name:'Guerrero'};
 let source,motion;
 function loadMotion(T){return motion||(motion=new Promise((resolve,reject)=>new T.GLTFLoader().load('models/model-29.glb',resolve,undefined,reject)).catch(e=>{motion=null;throw e;}));}
 function load(T){return source||(source=new Promise((resolve,reject)=>new T.GLTFLoader().load('models/armored_knight_hero__gameready_model.glb',resolve,undefined,reject)).catch(e=>{source=null;throw e;}));}
 async function create(T,cfg){
  const g=await load(T);if(!T.SkeletonUtils)throw Error('SkeletonUtils no disponible');
  const model=T.SkeletonUtils.clone(g.scene),root=new T.Group(),holder=new T.Group();root.add(holder);holder.add(model);
  model.updateMatrixWorld(true);const bounds=new T.Box3(),v=new T.Vector3(),materials=new Set();
  model.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;
   if(o.isSkinnedMesh)o.skeleton.update();
   const p=o.geometry.attributes.position;
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(o.isSkinnedMesh)o.boneTransform(i,v);v.applyMatrix4(o.matrixWorld);bounds.expandByPoint(v);}
   o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
  });
  const s=bounds.getSize(new T.Vector3());if(!Number.isFinite(s.y)||s.y<.001)throw Error('Dimensiones inválidas');
  const center=bounds.getCenter(new T.Vector3()),scale=2.05/s.y;holder.scale.setScalar(scale);holder.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  // Retarget authored clips from the existing Dragonkin asset; never copy translations or scales.
  const targetBones=new Map();model.traverse(o=>{if(o.isBone)targetBones.set(o.name,o);});
  const mapping=[
   ['Hips_00','Pelvis_02'],['LeftUpLeg_01','Thigh_L_030'],['LeftLeg_02','calf_l_031'],['LeftFoot_03','Foot_L_032'],['LeftToeBase_04','ball_l_033'],
   ['RightUpLeg_05','Thigh_R_034'],['RightLeg_06','calf_r_035'],['RightFoot_07','Foot_R_036'],['RightToeBase_08','ball_r_037'],
   ['Spine02_09','spine_01_03'],['Spine_011','spine_02_04'],['LeftShoulder_012','clavicle_l_07'],['LeftArm_013','UpperArm_L_08'],['LeftForeArm_014','lowerarm_l_09'],['LeftHand_015','Hand_L_010'],
   ['RightShoulder_016','clavicle_r_017'],['RightArm_017','UpperArm_R_018'],['RightForeArm_018','lowerarm_r_019'],['RightHand_019','Hand_R_020'],['neck_020','neck_01_05'],['Head_021','head_06']
  ];
  let rig=null,closed=false;
  const Q=()=>new T.Quaternion(),V=()=>new T.Vector3();
  function frame(b,l,r,h,f,toe,foot){
   const x=b.get(l).getWorldPosition(V()).sub(b.get(r).getWorldPosition(V())).normalize();
   const y=b.get(h).getWorldPosition(V()).sub(b.get(f).getWorldPosition(V())).normalize();
   const z=new T.Vector3().crossVectors(x,y).normalize();y.crossVectors(z,x).normalize();
   return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  }
  loadMotion(T).then(asset=>{
   if(closed)return;
   const src=T.SkeletonUtils.clone(asset.scene),sb=new Map();src.traverse(o=>{if(o.isBone)sb.set(o.name,o);});src.updateMatrixWorld(true);holder.updateWorldMatrix(true,true);
   const pairs=mapping.map(([a,b])=>({t:targetBones.get(a),s:sb.get(b)})).filter(p=>p.t&&p.s);
   if(pairs.length<18)throw Error('Esqueleto de animación incompatible: '+pairs.length);
   const a=frame(sb,'UpperArm_L_08','UpperArm_R_018','head_06','Pelvis_02');
   const b=frame(targetBones,'LeftArm_013','RightArm_017','Head_021','Hips_00');
   const base=holder.getWorldQuaternion(Q()),alignment=base.clone().invert().multiply(b).multiply(a.clone().invert()),inv=alignment.clone().invert();
   pairs.forEach(p=>{p.s0=p.s.getWorldQuaternion(Q());p.t0=base.clone().invert().multiply(p.t.getWorldQuaternion(Q()));p.local=p.t.quaternion.clone();});
   const mixer=new T.AnimationMixer(src),actions={};
   for(const [kind,pattern] of Object.entries({idle:/Btl_Std01$/,walk:/Btl_Walk01$/,run:/Btl_Run01$/})){
    const clip=asset.animations.find(c=>pattern.test(c.name));if(!clip)continue;
    let lo=Infinity,hi=-Infinity;for(const tr of clip.tracks){if(tr.times.length){lo=Math.min(lo,tr.times[0]);hi=Math.max(hi,tr.times[tr.times.length-1]);}}
    if(!Number.isFinite(lo)||hi<=lo)continue;
    const clean=T.AnimationUtils.subclip(clip,kind,Math.floor(lo*30),Math.ceil(hi*30)+1,30);
    if(clean.duration>0)actions[kind]=mixer.clipAction(clean).setLoop(T.LoopRepeat,Infinity);
   }
   if(!actions.idle||!actions.walk)throw Error('No hay clips de reposo y caminar compatibles');
   rig={src,pairs,mixer,actions,alignment,inv,current:'',blend:0};
  }).catch(e=>console.warn('Knight retarget: original pose retained',e));
  function animate(dt,speed=0){
   if(!rig||closed)return;
   const {src,pairs,mixer,actions,alignment,inv}=rig;
   const kind=speed>.75&&actions.run?'run':speed>.08?'walk':'idle';
   if(rig.current!==kind){const prev=actions[rig.current],next=actions[kind];next.reset().play();if(prev)next.crossFadeFrom(prev,.22,false);rig.current=kind;}
   mixer.update(dt);src.updateMatrixWorld(true);holder.updateWorldMatrix(true,true);
   const base=holder.getWorldQuaternion(Q());rig.blend=Math.min(1,rig.blend+dt*2);
   for(const p of pairs){
    const delta=p.s.getWorldQuaternion(Q()).multiply(p.s0.clone().invert());
    const desired=base.clone().multiply(alignment).multiply(delta).multiply(inv).multiply(p.t0);
    const local=p.t.parent.getWorldQuaternion(Q()).invert().multiply(desired);
    // Keep bind-pose proportions and use a conservative rotation blend for the first trial.
    p.t.quaternion.copy(p.local).slerp(local,.65*rig.blend);p.t.updateWorldMatrix(false,true);
   }
  }
  function recolor(){} function dispose(){closed=true;if(rig)rig.mixer.stopAllAction();}
  return {root,animate,recolor,dispose,originalClips:g.animations};
 }
 return {defaults,create};
})();
