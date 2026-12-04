/* 3DRT - Fantasy Warrior, 3DRT.com, CC BY 4.0.
https://sketchfab.com/3d-models/3drt-fantasy-warrior-d39a0dee0f054c21b6751f7821aa7a8e
https://creativecommons.org/licenses/by/4.0/ — modified colors and integration. */
window.MirWarrior=(()=>{
 const defaults={name:'Guerrero',hairColor:'#ffffff',eyes:'#ffffff',skin:'#ffffff',armor:'#ffffff',cloth:'#ffffff'};
 let source;
 function load(T){return source||(source=new Promise((resolve,reject)=>new T.GLTFLoader().load('models/3drt_-_fantasy_warrior.glb',resolve,undefined,reject)).catch(e=>{source=null;throw e;}));}
 function inside(x,y,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
 async function create(T,cfg){
  const g=await load(T);if(!T.SkeletonUtils)throw Error('SkeletonUtils no disponible');
  const model=T.SkeletonUtils.clone(g.scene),root=new T.Group(),holder=new T.Group();root.add(holder);holder.add(model);
  // Determine bounds from actual skinned vertices, not unposed geometry bounding boxes.
  function posedBounds(){
   model.updateMatrixWorld(true);const bounds=new T.Box3(),v=new T.Vector3();
   model.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;
    if(o.isSkinnedMesh)o.skeleton.update();
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(o.isSkinnedMesh)o.boneTransform(i,v);v.applyMatrix4(o.matrixWorld);bounds.expandByPoint(v);}
   });return bounds;
  }
  // glTF is Y-up; preserve the authored root transform.
  const b=posedBounds(),s=b.getSize(new T.Vector3());
  if(!Number.isFinite(s.y)||s.y<.001)throw Error('Dimensiones inválidas');
  const center=b.getCenter(new T.Vector3()),scale=2.05/s.y;holder.scale.setScalar(scale);holder.position.set(-center.x*scale,-b.min.y*scale,-center.z*scale);
  let original;const materials=[];model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.material=o.material.clone();materials.push(o.material);if(!original&&o.material.map)original=o.material.map;}});
  let tex,ctx,base,mask;
  if(original?.image){
   const canvas=document.createElement('canvas');canvas.width=original.image.width;canvas.height=original.image.height;ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(original.image,0,0);base=ctx.getImageData(0,0,canvas.width,canvas.height);mask=new Uint8Array(canvas.width*canvas.height);
   const hair=[[550,550],[574,561],[590,639],[636,648],[655,617],[691,670],[729,690],[753,677],[752,767],[550,767]];
   const skin=[[[0,79],[103,75],[132,155],[130,248],[93,295],[35,281],[0,235]],[[129,82],[356,80],[355,166],[302,199],[260,168],[230,197],[130,187]],[[7,289],[65,302],[99,288],[174,288],[194,491],[136,514],[0,476]],[[458,0],[494,0],[542,92],[545,159],[513,194],[487,155],[451,71]],[[392,126],[483,126],[476,176],[392,175]],[[478,449],[542,450],[539,543],[488,541]],[[550,491],[575,387],[609,388],[625,436],[670,389],[700,432],[729,425],[754,447],[767,500],[755,677],[730,694],[690,668],[654,616],[636,648],[590,639],[574,561],[550,550]]];
   for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){const i=y*canvas.width+x,k=i*4,u=x*768/canvas.width,v=y*768/canvas.height,r=base.data[k],gg=base.data[k+1],bb=base.data[k+2];if((u-713)**2+(v-610)**2<20)mask[i]=2;else if((u>385&&u<548&&v>550)||inside(u,v,hair))mask[i]=1;else if(skin.some(p=>inside(u,v,p))&&r>gg*1.08&&gg>bb*.97)mask[i]=3;else if(r>gg*1.45&&r>bb*1.25&&r>25)mask[i]=5;else if(Math.max(r,gg,bb)>32)mask[i]=4;}
   tex=original.clone();tex.image=canvas;tex.needsUpdate=true;materials.forEach(m=>{if(m.map)m.map=tex;});
  }
  function recolor(config){if(!ctx)return;const colors=['#ffffff',config.hairColor,config.eyes,config.skin,config.armor,config.cloth].map(c=>{const n=parseInt((c||'#ffffff').slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255];});const out=ctx.createImageData(base.width,base.height);out.data.set(base.data);for(let i=0;i<mask.length;i++){const m=mask[i];if(!m)continue;const c=colors[m],k=i*4;if(c.every(v=>v===255))continue;const lum=.299*base.data[k]+.587*base.data[k+1]+.114*base.data[k+2];for(let j=0;j<3;j++)out.data[k+j]=Math.min(255,lum*(.30+.9*c[j]/255));}ctx.putImageData(out,0,0);tex.needsUpdate=true;}
  recolor(cfg);
  // Preserve original skeleton and source clip. Use bind-pose motion until clip ranges are verified.
  const bones={};model.traverse(o=>{if(o.isBone)bones[o.name.replace(/[^a-zA-Z0-9]/g,'').toLowerCase()]=o;});
  const find=n=>Object.entries(bones).find(([k])=>k.includes(n))?.[1];
  const joints=['lthigh','rthigh','lcalf','rcalf','lupperarm','rupperarm','spine1'].map(find);
  const rest=joints.map(j=>j?.quaternion.clone());let phase=0;
  function animate(dt,speed=0){} // Verify authored pose before enabling animation. 
  function dispose(){materials.forEach(m=>m.dispose());tex?.dispose();}
  return {root,animate,recolor,dispose,originalClips:g.animations};
 }
 return {defaults,create};
})();
