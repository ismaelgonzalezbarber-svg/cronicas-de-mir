/* Armored Knight Hero — original geometry and materials, visual test. */
window.MirWarrior=(()=>{
 const defaults={name:'Guerrero'};
 let source;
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
  // Aim the original bone chains in model/world axes, preserving local bind rotations.
  const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o;});
  const get=n=>bones[n],V=(x,y,z)=>new T.Vector3(x,y,z);
  const links=[['LeftArm_013','LeftForeArm_014'],['RightArm_017','RightForeArm_018'],['LeftForeArm_014','LeftHand_015'],['RightForeArm_018','RightHand_019'],['LeftUpLeg_01','LeftLeg_02'],['RightUpLeg_05','RightLeg_06'],['LeftLeg_02','LeftFoot_03'],['RightLeg_06','RightFoot_07'],['LeftFoot_03','LeftToeBase_04'],['RightFoot_07','RightToeBase_08']];
  const rest=new Map();model.traverse(o=>{if(o.isBone)rest.set(o,o.quaternion.clone());});
  model.updateMatrixWorld(true);
  const hip=get('Hips_00'),head=get('Head_021'),left=get('LeftArm_013'),right=get('RightArm_017');
  const side=left&&right?left.getWorldPosition(V(0,0,0)).sub(right.getWorldPosition(V(0,0,0))).normalize():V(-1,0,0);
  side.y=0;side.normalize();const up=V(0,1,0),forward=new T.Vector3().crossVectors(up,side).normalize();
  const toe=get('LeftToeBase_04'),foot=get('LeftFoot_03');if(toe&&foot&&toe.getWorldPosition(V(0,0,0)).sub(foot.getWorldPosition(V(0,0,0))).dot(forward)<0)forward.negate();
  // Store axes in the holder's coordinate frame so player and preview rotation do not affect poses.
  const inv=holder.getWorldQuaternion(new T.Quaternion()).invert();side.applyQuaternion(inv);forward.applyQuaternion(inv);
  const aim=(i,x,y,z)=>{const [bn,cn]=links[i],bone=get(bn),child=get(cn);if(!bone||!child)return;
   bone.updateWorldMatrix(true,true);
   const from=child.getWorldPosition(V(0,0,0)).sub(bone.getWorldPosition(V(0,0,0))).normalize();
   const desired=side.clone().multiplyScalar(x).addScaledVector(up,y).addScaledVector(forward,z).normalize().applyQuaternion(holder.getWorldQuaternion(new T.Quaternion()));
   const delta=new T.Quaternion().setFromUnitVectors(from,desired),parent=bone.parent.getWorldQuaternion(new T.Quaternion());
   bone.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent));bone.updateWorldMatrix(false,true);
  };
  let phase=0,amount=0;const originalY=holder.position.y;
  function animate(dt,speed=0,gesture=0){
   amount=T.MathUtils.lerp(amount,Math.min(1,speed),1-Math.exp(-dt*10));phase+=dt*(amount>.75?9:6);
   rest.forEach((q,b)=>b.quaternion.copy(q));model.updateMatrixWorld(true);
   const w=Math.sin(phase),a=amount,breath=Math.sin(phase*.42)*.015;
   aim(0,.23,-1,-w*.35*a+breath);aim(1,-.23,-1,w*.35*a+breath);
   aim(2,.06,-1,.13-w*.20*a);aim(3,-.06,-1,.13+w*.20*a);
   aim(4,.13,-1,w*.48*a);aim(5,-.13,-1,-w*.48*a);
   aim(6,.03,-1,-Math.max(0,-w)*.64*a);aim(7,-.03,-1,-Math.max(0,w)*.64*a);
   aim(8,.03,-.35,1);aim(9,-.03,-.35,1);
   holder.position.y=originalY+.025*Math.abs(w)*a;
  }
  animate(0);
  function recolor(){} function dispose(){}
  return {root,animate,recolor,dispose,originalClips:g.animations};
 }
 return {defaults,create};
})();
