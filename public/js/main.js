import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { group, clamp, vec, ease, shade } from './blocks.js';
import { BENCH, PIER, FIELD, GROUND, landscape } from './world.js';
import { createSky } from './sky.js';
import { makeRiver } from './river.js';
import { orchard } from './orchard.js';
import { garden } from './garden.js';
import { countryside } from './weather.js';
import { study } from './study.js';
import { scholar } from './scholar.js';

export function createWorld(state, api) {
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.clippingPlanes=[new THREE.Plane(vec(0,1,0),99)];
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','江南河畔与书斋，使用探索与设置可选择场景中的物件');
  document.getElementById('app').append(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);api.fail();});
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(32,1,0.06,260);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.enableDamping=!state.reduce;
  controls.dampingFactor=0.12;
  controls.rotateSpeed=0.42;
  controls.zoomSpeed=0.72;
  controls.minPolarAngle=0.21;
  controls.maxPolarAngle=Math.PI*0.497;
  controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_ROTATE};
  const sky=createSky(scene);
  const land=landscape(scene);
  let room;
  const water=makeRiver(scene);
  const tree=orchard(scene);
  const weather=countryside(scene);
  const field=garden(scene);
  const person=scholar(scene);
  const contact=shade(scene,0,0,0,1.16,0.72,0.44);
  const outdoor=[...land.targets,field.hit,person.hit,water.boat.hit,tree.body,tree.crown];
  const bobber=new THREE.Vector3();
  const pointer=new THREE.Vector2(), ray=new THREE.Raycaster();
  const seen=new Set();
  let transition=null, active='river', currentSeason='', lastMode='', shadowTime=0, oldHour=-1;
  let lastTime=0,t=0,low=false,sample=0,frames=0,opening=0;
  let gardenStamp=0, realWidth=0, realHeight=0, pointerStart=null;
  const changed=()=>{
    renderer.shadowMap.needsUpdate=true;
    water.invalidate();
  };
  function quality(mode) {
    low=mode==='low';
    const rate=low?1:mode==='high'?2:1.55;
    renderer.setPixelRatio(Math.min(devicePixelRatio,rate));
    renderer.setSize(innerWidth,innerHeight);
    const resolution=low?1024:2048;
    if(sky.sun.shadow.mapSize.x!==resolution){
      sky.sun.shadow.mapSize.set(resolution,resolution);
      sky.sun.shadow.map?.dispose();
      sky.sun.shadow.map=null;
    }
    sample=frames=0;
    changed();
  }
  function frameFor(view) {
    const a=camera.aspect;
    const narrow=a<0.82;
    if(view==='room')return {at:vec(-0.017,narrow?1.523:1.624,-0.476),eye:vec(0,1.974,narrow?6.381:7.53),
      fov:clamp(2*Math.atan(0.433/Math.max(a,0.698))*180/Math.PI,31.7,63.7)};
    if(view==='garden') {
      const shift=innerWidth>850?0.88:0;
      return {at:vec(FIELD.x+shift,narrow?0.183:1.066,FIELD.z+(narrow?1.065:0.024)),
        eye:vec(0.635+shift,narrow?4.995:4.358,-0.839),fov:narrow?Math.min(92,2*Math.atan(0.395/a)*180/Math.PI):Math.max(45,52/a)};
    }
    if(view==='fishing')return {at:vec(-0.23,0.85,0.74),eye:vec(1.26,2.293,5.854),fov:narrow?64:32};
    const fov=Math.max(32.2,2*Math.atan((narrow?0.392:0.47)/a)*180/Math.PI);
    return {at:vec(-0.043,narrow?1.18:2.126,-1.969),eye:vec(0,narrow?4.85:2.664,10.5),fov:Math.min(94,fov)};
  }
  function frameCamera(view) {
    const f=frameFor(view);
    camera.position.copy(f.eye);
    controls.target.copy(f.at);
    controls.minDistance=view==='room'?4.5:view==='garden'?3.2:view==='fishing'?3.5:7.32;
    controls.maxDistance=view==='room'?8.65:view==='garden'?7.22:view==='fishing'?8:20;
    controls.minAzimuthAngle=view==='room'?-0.211:-Infinity;
    controls.maxAzimuthAngle=view==='room'?0.211:Infinity;
    controls.minPolarAngle=view==='room'?1.331:view==='garden'?0.18:0.108;
    controls.maxPolarAngle=view==='garden'?1.23:1.559;
    camera.fov=f.fov;
    camera.updateProjectionMatrix();
    controls.update();
    controls.saveState();
    changed();
  }
  function fit() {
    const w=innerWidth,h=innerHeight;
    if(w===realWidth&&h===realHeight)return;
    const change=!realWidth||Math.abs(w-realWidth)>60||((w<h)!==(realWidth<realHeight));
    realWidth=w;realHeight=h;
    camera.aspect=w/h;
    renderer.setSize(w,h);
    if(change)frameCamera(active);
    else {camera.fov=frameFor(active).fov;camera.updateProjectionMatrix();}
  }
  function goTo(view) {
    active=view;
    lastMode='';
    api.tip(null);
    controls.enabled=true;
    frameCamera(view);
    updateGarden();
  }
  function navigate(view) {
    if(view==='room'&&!room)room=study();
    const throughDoor=(view==='room'||active==='room');
    transition=null;
    opening=0;
    canvas.style.opacity='';
    if(!throughDoor||state.reduce){goTo(view);return;}
    transition={to:view,start:performance.now(),swapped:false};
    controls.enabled=false;
    api.tip(null);
  }
  function crossing(now) {
    const f=clamp((now-transition.start)/710,0,1);
    if(!transition.swapped && f>=0.52) {
      transition.swapped=true;
      goTo(transition.to);
      controls.enabled=false;
    }
    const progress=ease(clamp(f<0.52?f/0.52:(1-f)/0.48,0,1));
    opening=progress;
    canvas.style.opacity=String(1-Math.pow(progress,2));
    camera.fov=frameFor(active).fov*(1-progress*0.115);
    camera.updateProjectionMatrix();
    changed();
    if(f>=1){
      transition=null;
      controls.enabled=true;
      canvas.style.opacity='';
    }
  }
  function updateGarden() {
    field.update(state.garden,Date.now(),state.season==='winter');
    gardenStamp=t;
    changed();
  }
  function setSeason(){
    currentSeason=state.season;
    land.season(currentSeason);
    tree.season(currentSeason);
    updateGarden();
    changed();
  }
  function positionScholar() {
    const mode=active==='fishing'?'fish':state.rain?'porch':state.season==='winter'?'snow':
      state.hour>=12&&state.hour<17?'read':state.hour>=18||state.hour<6?'porch':'fish';
    if(mode===lastMode)return;
    lastMode=mode;
    if(mode==='fish')person.place(mode,PIER.x,GROUND+0.139,PIER.z+0.076,0.611);
    if(mode==='read')person.place(mode,BENCH.x,GROUND+0.486,BENCH.z,0.26);
    if(mode==='porch')person.place('stand',-3.34,GROUND+0.856,-3.352,0.256);
    if(mode==='snow')person.place('snow',PIER.x,GROUND+0.516,PIER.z-0.681,0.427);
    const {x,y,z}=person.root.position;
    contact.position.set(x,mode==='fish'||mode==='read'?y-0.012:y-0.509,z);
    changed();
  }
  const targetsAt=()=>{
    if(active==='room')return room.targets;
    if(active==='garden')return field.targets;
    if(active==='fishing')return [person.rod.hit,person.hit];
    return outdoor;
  };
  function hit(x,y) {
    pointer.set(2*x/realWidth-1,1-2*y/realHeight);
    ray.setFromCamera(pointer,camera);
    const closest=meshes=>ray.intersectObjects(meshes,false)[0]?.object;
    const obj=(active==='river'&&closest(tree.fruitHits()))||closest(targetsAt());
    if(obj)return obj.userData;
    return null;
  }
  canvas.addEventListener('pointerdown',e=>{
    seen.add(e.pointerId);
    pointerStart=seen.size===1&&e.button===0?{x:e.clientX,y:e.clientY,t:performance.now()}:null;
    api.tip(null);
  });
  function clearPointer(e){seen.delete(e.pointerId);pointerStart=null;}
  canvas.addEventListener('pointercancel',clearPointer);
  canvas.addEventListener('pointerup',e=>{
    const p=pointerStart;
    clearPointer(e);
    if(transition||!p||performance.now()-p.t>640||Math.hypot(e.clientX-p.x,e.clientY-p.y)>7)return;
    const item=hit(e.clientX,e.clientY);
    api.act(item?.id||'',item);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||e.buttons)return;
    const obj=hit(e.clientX,e.clientY);
    canvas.style.cursor=obj?'pointer':'grab';
    api.tip(obj?.label,e.clientX,e.clientY);
  });
  canvas.addEventListener('pointerleave',()=>{api.tip(null);});
  function handle(id,item) {
    switch(id){
      case 'natume':(active==='room'?room.artist:person).greet();api.toast('你好，我是 Natume。欢迎来河边坐坐。');return;
      case 'tree':api.toast(tree.shakeTree(state.season,state.reduce));changed();return;
      case 'fruit':if(tree.collect(item?.date??tree.fruitHits()[0]?.userData.date))api.collect();else api.toast('先摇一摇枣树，等枣子落地。');return;
      case 'boat':if(water.tap(t,state.season==='winter'))api.latest();else api.toast('再点一次纸船，读最新日记。');return;
    }
  }
  function frame(now){
    const raw=lastTime?Math.max(0,(now-lastTime)/1000):0;
    const dt=Math.min(raw,0.074);
    lastTime=now;
    if(state.quality==='auto'&&!low&&raw>0){
      sample+=Math.min(raw,0.25);frames++;
      if(sample>7) {
        if(frames/sample<27)quality('low');
        sample=frames=0;
      }
    }
    t+=dt;
    api.tick(now);
    if(transition)crossing(now);
    if(currentSeason!==state.season)setSeason();
    if(active==='room'){
      controls.update();
      camera.updateMatrixWorld();
      room.update(state,camera,state.reduce?0:t,dt);
      if(t-shadowTime>0.42){renderer.shadowMap.needsUpdate=true;shadowTime=t;}
      renderer.render(room.scene,camera);
      return;
    }
    const night=sky.update(state,state.reduce?0:t);
    if(Math.abs(oldHour-state.hour)>0.06) {
      oldHour=state.hour;
      changed();
    }
    if(t-gardenStamp>0.8&&state.garden.beds.some(b=>b?.watered&&Date.now()-b.watered<33500))updateGarden();
    positionScholar();
    weather(state,state.reduce?0:t,night);
    person.update(t,dt,state.reduce);
    person.cast(active==='fishing'?state.fishing:null,t,state.reduce);
    land.hut.update(state,night,opening);
    tree.update(t,dt,state.reduce);
    person.rod.float.getWorldPosition(bobber);
    water.update(state,state.reduce?0:t,state.reduce?0:dt,night,bobber);
    controls.enableDamping=!state.reduce;
    controls.update();
    camera.updateMatrixWorld();
    sky.dome.position.copy(camera.position);
    if(t-shadowTime>(low?0.48:0.133)){
      renderer.shadowMap.needsUpdate=true;
      shadowTime=t;
    }
    water.reflect(renderer,camera,sky,dt,low);
    renderer.render(scene,camera);
  }
  function reset(){
    controls.reset();
    frameCamera(active);
  }
  function capture(){
    frame(performance.now());
    canvas.toBlob(blob=>{
      if(!blob){api.toast('画面保存失败，请重试。');return;}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='Natume-'+active+'-'+Date.now()+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),5000);
    });
  }
  quality(state.quality);
  fit();
  addEventListener('resize',fit);
  document.addEventListener('visibilitychange',()=>{
    lastTime=0;
    renderer.setAnimationLoop(document.hidden?null:frame);
    if(!document.hidden)updateGarden();
  });
  frame(performance.now());
  renderer.setAnimationLoop(frame);
  return {navigate,handle,reset,updateGarden,quality,capture,changed};
}
