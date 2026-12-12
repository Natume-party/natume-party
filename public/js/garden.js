import * as THREE from '../vendor/three.module.js';
import { Blocks, group, pick, random, tint, target, shade, TAU, vec } from './blocks.js';
import { GROUND, FIELD } from './world.js';

export const CROPS=['小白菜','胡萝卜','番茄'];
export const GROW_MS=30000;
export const GARDEN_KEY='natume.garden.v1';
export function newGarden(){
  return {basket:[0,0,0], beds:[0,1,2,2,0,null].map((crop,i)=>crop===null?null:{crop,watered:i===4?null:0})};
}
export function loadGarden(value) {
  if(!value)return newGarden();
  const data=JSON.parse(value);
  if(!Array.isArray(data?.beds)||data.beds.length!==6||!Array.isArray(data.basket)||data.basket.length!==3
    ||!data.basket.every(n=>Number.isSafeInteger(n)&&n>=0)
    ||!data.beds.every(b=>b===null||(Number.isInteger(b?.crop)&&CROPS[b.crop]&&
      (b.watered===null||(Number.isSafeInteger(b.watered)&&b.watered>=0)))))throw Error('菜园存档无法读取');
  return data;
}
export function stage(bed,now){
  if(bed===null)return 'soil';
  if(bed.watered===null)return 'dry';
  return now-bed.watered>=GROW_MS?'ripe':'growing';
}
export function tend(data,i,action,now) {
  const bed=data.beds[i], phase=stage(bed,now);
  if(phase==='soil'&&Number.isInteger(action)&&CROPS[action]) {
    data.beds[i]={crop:action,watered:null};
    return '种下了'+CROPS[action]+'。';
  }
  if(phase==='dry'&&action==='water'){
    bed.watered=now;
    return '浇好水了，半分钟后可以收菜。';
  }
  if(phase==='ripe'&&action==='pick'){
    data.basket[bed.crop]++;
    data.beds[i]=null;
    return CROPS[bed.crop]+'已放进菜篮。';
  }
  return '';
}

function cropBlocks(kind,rng) {
  const b=new Blocks();
  for(const x of [-0.156,0.156])for(const z of [-0.161,0.161]) {
    if(kind===2){
      b.add(x,0.268,z,0.025,0.514,0.025,0x49723a);
      for(let i=0;i<6;i++) {
        const angle=i*2.43;
        b.add(x+0.069*Math.cos(angle),0.177+i*0.058,z+Math.sin(angle)*0.068,0.127,0.044,0.076,
          pick(rng,[0x549137,0x659736,0x437535]),0.23,-angle,0.43);
        if(i%2===0) {
          const px=x+0.064*Math.cos(angle),py=0.135+i*0.061,pz=z+Math.sin(angle)*0.064;
          b.add(px,py,pz,0.096,0.097,0.094,0xd84427);
          b.add(px,py+0.058,pz,0.044,0.023,0.062,0x4a7d29);
        }
      }
      continue;
    }
    if(kind===1)b.add(x,0.015,z,0.12,0.132,0.126,0xee7f27,0.07);
    for(let i=0;i<8;i++) {
      const a=i*TAU/8,r=kind===1?0.03:0.082;
      const h=kind===1?0.23+rng()*0.209:0.16+rng()*0.123;
      b.add(x+Math.cos(a)*r,h/2+0.011,z+Math.sin(a)*r,kind===1?0.051:0.094,h,
        kind===1?0.049:0.096,kind===1?pick(rng,[0x538930,0x819e35,0x6eaa44]):pick(rng,[0x80b338,0x69a347,0x9ecb4f]),
        0,-a,-0.558);
    }
    if(!kind)b.add(x,0.151,z,0.126,0.18,0.126,0xd2dc7b);
  }
  return b;
}

export function garden(scene) {
  const rng=random(396);
  const root=group(scene,FIELD.x,GROUND,FIELD.z);
  const b=new Blocks(),snow=new Blocks(), straw=group(root,1.072,0,-0.901);
  const fence=0x9a714a;
  b.add(0,0.005,0,2.899,0.044,2.23,0xb9a585);
  for (const s of [-1,1]) {
    for(let i=0;i<=5;i++) {
      b.add(1.394*s,0.31,-1.056+i*0.422,0.065,0.648,0.072,tint(fence,rng()*0.44+0.68));
      if(i===5)continue;
      b.add(-1.155+i*0.567,0.331,1.078*s,0.068,0.694,0.079,fence);
    }
    for(const y of [0.184,0.409]) {
      b.add(1.419*s,y,0,0.038,0.063,2.248,fence);
      b.add(s*0.95,y,1.091,1.031,0.068,0.049,fence);
    }
  }
  for(const y of [0.184,0.409]) b.add(0,y,-1.09,2.843,0.067,0.05,fence);
  const doll=new Blocks();
  doll.add(0,0.681,0,0.068,1.382,0.057,0x74512f);
  doll.add(0,0.94,0,0.812,0.034,0.053,0x5f4834);
  doll.add(0,0.855,0,0.276,0.423,0.18,0x536f79);
  doll.add(0,0.691,0,0.288,0.083,0.19,0x907242);
  doll.add(0,1.141,0,0.235,0.24,0.227,0xe2bd7c);
  for(const s of [-1,1]) {
    doll.add(s*0.188,0.923,0,0.219,0.175,0.162,0x4a6766,0,0,-s*0.093);
    doll.add(s*0.051,1.149,0.114,0.024,0.029,0.019,0x362d22);
  }
  for(let k=0;k<4;k++)doll.add(0,1.273+0.048*k,0,0.443-0.088*k,0.057,0.446-0.087*k,0xc99d59);
  doll.add(0,1.033,0,0.279,0.068,0.221,0xac4934);
  doll.build(straw);
  const crops=CROPS.map((_,id)=>cropBlocks(id,rng));
  const beds=Array.from({length:6},(_,i)=>{
    const x=((i%3)-1)*0.836,z=(i<3?-1:1)*0.483;
    const plant=group(root,x,0.16,z);
    const frames=crops.map(c=>c.build(plant));
    b.add(x,0.069,z,0.748,0.105,0.786,0x755337);
    for(let k=0;k<6;k++)b.add(x,0.128,z-0.313+k*0.124,0.741,0.067,0.101,tint(0x97603b,0.82+rng()*0.35));
    const hit=target(root,'bed:'+i,'',x,0.252,z,0.801,0.564,0.841);
    const snowcap=new Blocks();
    snowcap.add(x,0.155,z,0.75,0.03,0.787,0xecf1f4);
    snow.add(x,0.053,z+0.418,0.801,0.047,0.056,0xf1f4fb);
    return {hit,plant,frames,cap:snowcap.build(root,undefined,false)};
  });
  b.build(root);
  shade(root,0,0,0,3.873,2.88,0.19);
  const frost=snow.build(root,undefined,false);
  const hit=target(root,'garden','照看小菜园',0,0.47,0,2.97,1.084,2.3);
  function update(data,now,winter) {
    frost.visible=winter;
    beds.forEach(({plant,frames,hit,cap},i)=>{
      const bed=data.beds[i], phase=stage(bed,now);
      cap.visible=winter&&phase==='soil';
      plant.visible=!!bed;
      hit.userData.label='第 '+(i+1)+' 畦 · '+(bed?CROPS[bed.crop]:'播种');
      if(!bed)return;
      frames.forEach((f,j)=>{f.visible=j===bed.crop;});
      const growth=phase==='ripe'?1:phase==='growing'?0.42+Math.max(0,(now-bed.watered)/GROW_MS)*0.56:0.354;
      plant.scale.setScalar(growth);
    });
  }
  return {hit,targets:beds.map(b=>b.hit),beds,update};
}
