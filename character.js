/* Original procedural humanoid, no external models. Three.js r146. */
window.MirCharacter=(()=>{
 const defaults={name:'Guerrero',hair:'short',hairColor:'#392820',eyes:'#657b63',eyeShape:'normal',skin:'#bd987a',armor:'#414952',cloth:'#533035',trim:'#ae8a4d'};
 function create(T,config={}){
  const c={...defaults,...config},root=new T.Group(),pelvis=new T.Group(),torso=new T.Group();root.add(pelvis);pelvis.position.y=.99;pelvis.add(torso);torso.position.y=.09;
  const material=(color,roughness=.65,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const skin=material(c.skin,.83),hair=material(c.hairColor,.88),iris=material(c.eyes,.36),white=material(0xe4ded2,.5),pupil=material(0x171719,.4),lip=material(0x805047,.85),mail=material(0x25282b,.8,.45),armor=material(c.armor,.38,.72),trim=material(c.trim,.42,.68),cloth=material(c.cloth,.94),leather=material(0x342923,.85),steel=material(0x8c979e,.34,.8);
  function group(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function mesh(parent,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function ell(parent,mat,x,y,z,a,b,c){const m=mesh(parent,new T.SphereGeometry(1,24,16),mat,x,y,z);m.scale.set(a,b,c);return m;}
  function box(parent,mat,x,y,z,a,b,c){return mesh(parent,new T.BoxGeometry(a,b,c),mat,x,y,z);}
  function ringBody(parent,mat,rings,n=32){const p=[],idx=[];for(const [y,x,z] of rings)for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push(Math.sin(a)*x,y,Math.cos(a)*z);}for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return mesh(parent,g,mat);}
  function seam(parent,mat,points,r=.006){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,r,6,false),mat);}
  ringBody(pelvis,cloth,[[-.16,.19,.12],[-.04,.205,.135],[.08,.17,.12]]);
  ringBody(torso,mail,[[0,.17,.11],[.14,.18,.12],[.31,.24,.135],[.40,.23,.115],[.46,.09,.08]]);
  const chest=ringBody(torso,armor,[[.045,.18,.125],[.16,.19,.145],[.31,.245,.155],[.40,.23,.12],[.445,.11,.09]]);
  seam(torso,trim,[[-.20,.36,.08],[-.13,.30,.145],[0,.24,.16],[.13,.30,.145],[.20,.36,.08]]);
  seam(torso,trim,[[0,.24,.163],[0,.14,.151],[0,.055,.13]]);
  for(let j=0;j<3;j++){const y=.025+j*.038;ringBody(torso,armor,[[y,.18+j*.005,.13],[y+.045,.185+j*.005,.14]]);}
  ringBody(pelvis,leather,[[.02,.198,.14],[.085,.198,.14]]);box(pelvis,trim,0,.052,.145,.075,.05,.015);
  const neck=ell(torso,skin,0,.46,0,.072,.10,.067),head=group(torso,0,.575,.006);
  ell(head,skin,0,.035,0,.112,.145,.102);ell(head,skin,0,-.045,.025,.089,.082,.084);ell(head,skin,0,-.07,.041,.067,.046,.065);
  for(const side of [-1,1]){ell(head,skin,side*.109,.014,0,.026,.046,.023);const eyeY=.035,eyeX=side*.045,eyeZ=.088;ell(head,white,eyeX,eyeY,eyeZ,.032,c.eyeShape==='narrow'?.010:.015,.019);ell(head,iris,eyeX,eyeY,eyeZ+.016,.011,.012,.005);ell(head,pupil,eyeX,eyeY,eyeZ+.020,.0045,.006,.003);seam(head,hair,[[eyeX-.026,.059,.095],[eyeX,.063,.104],[eyeX+.026,.057,.095]],.005);}
  ell(head,skin,0,.002,.100,.021,.039,.025);ell(head,skin,0,-.023,.119,.024,.016,.018);seam(head,lip,[[-.035,-.054,.091],[0,-.058,.107],[.035,-.054,.091]],.004);
  if(c.hair!=='bald'){const cap=mesh(head,new T.SphereGeometry(1,32,20,0,Math.PI*2,0,Math.PI*.59),hair,0,.068,-.006);cap.scale.set(.118,.126,.108);if(c.hair==='long')for(const side of [-1,1])ell(head,hair,side*.086,-.035,-.045,.049,.15,.062);if(c.hair==='tied'){ell(head,hair,0,.065,-.115,.048,.052,.05);ell(head,hair,0,-.025,-.13,.035,.092,.035);}if(c.hair==='short')for(let k=0;k<8;k++){const a=-1.05+k*.3;const l=ell(head,hair,Math.sin(a)*.078,.14+Math.cos(a)*.015,.035,.027,.05,.067);l.rotation.z=-a*.35;}}
  const arms=[],elbows=[],legs=[],knees=[],feet=[],hands=[];
  for(const side of [-1,1]){
   const shoulder=group(torso,side*.245,.36,0);arms.push(shoulder);shoulder.rotation.z=side*.12;
   ell(shoulder,mail,0,-.105,0,.079,.17,.08);for(let j=0;j<3;j++){const plate=ell(shoulder,armor,side*.012,.025-j*.035,0,.125-j*.013,.075,.122-j*.009);plate.rotation.z=side*-.20;}
   seam(shoulder,trim,[[side*.10,.04,.055],[side*.07,.078,.09],[0,.091,.105],[-side*.065,.055,.083]]);
   const elbow=group(shoulder,0,-.265,0);elbows.push(elbow);ell(elbow,mail,0,-.02,0,.067,.075,.068);
   ringBody(elbow,armor,[[-.22,.047,.049],[-.17,.064,.061],[-.06,.076,.073],[-.028,.067,.065]]);
   const hand=group(elbow,0,-.245,0);hands.push(hand);ell(hand,leather,0,-.025,0,.05,.063,.036);for(let j=0;j<4;j++)ell(hand,leather,-.032+j*.021,-.058,.015,.013,.036,.014);
   const hip=group(pelvis,side*.105,-.07,0);legs.push(hip);ell(hip,mail,0,-.17,0,.09,.23,.09);ell(hip,armor,0,-.13,.028,.088,.16,.08);
   const skirt=ell(hip,cloth,side*.047,-.045,.075,.083,.15,.035);skirt.rotation.z=-side*.10;
   const knee=group(hip,0,-.40,0);knees.push(knee);ell(knee,armor,0,0,.04,.088,.092,.072);
   ringBody(knee,armor,[[-.33,.055,.06],[-.24,.068,.071],[-.06,.075,.07]]);seam(knee,trim,[[0,-.06,.075],[0,-.20,.073],[0,-.30,.063]],.004);
   const foot=group(knee,0,-.34,0);feet.push(foot);ell(foot,leather,0,-.065,.054,.072,.080,.15);ell(foot,armor,0,-.055,.115,.071,.055,.09);
  }
  // Individually configurable clothing and armor materials; equipment attaches to joint groups.
  const weaponSocket=group(hands[1],0,-.04,.015),shieldSocket=group(elbows[0],-.07,-.12,.025);
  const equipment={}; // reserved attachment slots for later inventory assets
  const cape=group(torso,0,.36,-.13);
  const cp=[],ci=[];for(let j=0;j<=16;j++)for(let i=0;i<=16;i++){const u=i/16,v=j/16;cp.push((u-.5)*(.36+.24*v),-.69*v,-.03-.11*v+.026*Math.cos(u*6*Math.PI)*v);}for(let j=0;j<16;j++)for(let i=0;i<16;i++){const a=j*17+i;ci.push(a,a+17,a+1,a+1,a+17,a+18);}const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cp,3));cg.setIndex(ci);cg.computeVertexNormals();const capeMat=cloth.clone();capeMat.side=T.DoubleSide;mesh(cape,cg,capeMat);
  let phase=0;function animate(dt,speed=0,gesture=0){phase+=dt*(speed>.75?10:6);const a=Math.min(1,speed),wave=Math.sin(phase),smooth=1-Math.exp(-dt*12);pelvis.position.y=.99+Math.abs(wave)*.025*a+Math.sin(phase*.35)*.005*(1-a);torso.rotation.y=T.MathUtils.lerp(torso.rotation.y,wave*.07*a,smooth);torso.rotation.x=T.MathUtils.lerp(torso.rotation.x,a*.07,smooth);cape.rotation.x=-.06-a*.15+Math.sin(phase)*.025;for(let j=0;j<2;j++){const sign=j?1:-1;legs[j].rotation.x=T.MathUtils.lerp(legs[j].rotation.x,sign*wave*.54*a,smooth);knees[j].rotation.x=T.MathUtils.lerp(knees[j].rotation.x,Math.max(0,-sign*wave)*.55*a,smooth);feet[j].rotation.x=-knees[j].rotation.x*.35;arms[j].rotation.x=T.MathUtils.lerp(arms[j].rotation.x,-sign*wave*.34*a,smooth);elbows[j].rotation.x=T.MathUtils.lerp(elbows[j].rotation.x,-.14-a*.12,smooth);}if(gesture>0){arms[1].rotation.x=-.65*Math.sin(Math.PI*Math.min(1,gesture));}}
  function dispose(){root.traverse(o=>{if(o.isMesh)o.geometry.dispose();});new Set([skin,hair,iris,white,pupil,lip,mail,armor,trim,cloth,leather,steel,capeMat]).forEach(m=>m.dispose());}
  return {root,animate,dispose,materials:{armor,cloth,trim,cape:capeMat},sockets:{hand:weaponSocket,offhand:shieldSocket},equipment};
 }
 return {defaults,create};
})();
