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
  // Preserve the original pose until compatible retargeted clips are available.
  function animate(){}
  function recolor(){} function dispose(){}
  return {root,animate,recolor,dispose,originalClips:g.animations};
 }
 return {defaults,create};
})();
