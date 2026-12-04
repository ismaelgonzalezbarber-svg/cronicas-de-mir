/* Native female character trial; shared model, independent animation mixers. */
window.MirWarrior=(()=>{
 const defaults={name:'Guerrera',armor:'#ffffff'};
 let source;
 function load(T){return source||(source=new Promise((ok,fail)=>new T.GLTFLoader().load('models/female%20warrior.glb',ok,undefined,fail)).catch(e=>{source=null;throw e;}));}
 async function create(T,cfg){
  const g=await load(T),model=T.SkeletonUtils.clone(g.scene),root=new T.Group(),pivot=new T.Group();root.add(pivot);pivot.add(model);
  const plane=model.getObjectByName('Plane');if(plane)plane.removeFromParent();
  const materials=new Map();
  model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;
   const clone=m=>{const c=m.clone();materials.set(c,c.color?.clone());return c;};o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
  });
  model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model),sz=box.getSize(new T.Vector3()),c=box.getCenter(new T.Vector3());if(!Number.isFinite(sz.y)||sz.y<.001)throw Error('Invalid character dimensions');const f=2.05/sz.y;pivot.scale.setScalar(f);pivot.position.set(-c.x*f,-box.min.y*f,-c.z*f);
  const hand=model.getObjectByName('RightHand'),socket=new T.Group();socket.name='EquipmentSocket';if(hand)hand.add(socket);
  const mixer=new T.AnimationMixer(model),actions={};
  for(const clip of g.animations){if(!clip.duration)continue;const copy=clip.clone();for(const tr of copy.tracks){if(/^Hips\.position$/.test(tr.name)){const v=tr.values;for(let i=0;i<v.length;i+=3){v[i]=v[0];v[i+2]=v[2];}}}actions[clip.name]=mixer.clipAction(copy);}
  const idle='SwordAndShieldIdle',walk='SwordAndShieldWalk',run='RunningWithASwordInTheRightHand',gestures=['SwordAndShieldHighAttack','SwordAndShieldLowAttack','SwordAndShieldCrossSlash'],skills=['OneHandedSwordComboAttack','GreatSwordSpellCasting','SwordAndShieldBlockIdle','SwordAndShieldPoweringUp'];
  let current='',remaining=0,last=0,seq=0;
  function play(name,once=false){const a=actions[name]||actions.StandingIdleUnarmed;if(!a||(!once&&current===name))return;const old=actions[current];if(old&&old!==a)old.stop();a.reset();a.setEffectiveWeight(1);a.setEffectiveTimeScale(once?Math.max(1,a.getClip().duration/.65):1);a.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.play();current=name;}
  function animate(dt,speed=0,gesture=0,skill=-1){if(gesture>0&&(last<=0||gesture>last+.1)){play(skill>=0?skills[skill%skills.length]:gestures[seq++%gestures.length],true);remaining=.65;}last=gesture;remaining=Math.max(0,remaining-dt);if(!remaining)play(speed>.75?run:speed>.08?walk:idle);mixer.update(dt);}
  function recolor(config){for(const [m,c] of materials){if(c&&/^(Armor|leg_armor|Arm_Armor|cuirass)$/i.test(m.name))m.color.copy(c).multiply(new T.Color(config.armor||'#ffffff'));}}
  recolor(cfg);play(idle);function dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);for(const m of materials.keys())m.dispose();}
  return {root,animate,recolor,dispose,socket,originalClips:g.animations};
 }
 return {defaults,create};
})();
