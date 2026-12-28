import * as T from 'three'
import plan from '../assets/approaches.json'
import {paint,seeded,weather,Q} from './graphics.js'
import {bankLevel} from './terraces.js'


// Clearance applies to the complete tree, including its hit shape.
export const atDoor=(x,z)=>{
  if(x>=-74&&x<=-60&&z>=-201&&z<=-177)return true
  if(x>=120&&x<=128&&z<=-455&&z>=-470)return true
  if(x>=185&&x<=214&&z<=-491&&z>=-504)return true
  if(x>=160&&x<=177&&z<=-472&&z>=-497)return true
  for(const [,cx,cz,u,v,,d] of plan.doors){
    const dx=x-cx,dz=z-cz,out=dz*u-dx*v
    if(out>-.53&&out<d+3&&Math.abs(dx*u+dz*v)<2.9)return true
  }
  return false
}
export function approaches(m,box,ground){
  const granite=paint(768,768,(g,w,h)=>{
    const r=seeded(2215)
    g.fillStyle='#797972';g.fillRect(0,0,w,h)
    for(let i=0;i<12;i++)for(let j=0;j<6;j++){
      const p=Math.round(r(173,192))
      g.fillStyle='rgb('+p+','+(p-4)+','+(p-11)+')'
      g.fillRect(i*64,j*128,63,127)
      g.fillStyle='#e8e1cf';g.fillRect(i*64,j*128,63,1)
    }
    weather(g,w,h,28000)
  })
  granite.wrapS=granite.wrapT=T.RepeatWrapping
  granite.anisotropy=6
  ground(plan.stone,new T.MeshStandardMaterial({map:granite,roughness:.86,side:T.DoubleSide}),.028)
  for(const [id,cx,cz,u,v,width] of plan.doors){
    const yaw=-Math.atan2(v,u),q=Q(0,yaw)
    const stone=(c,lateral,out,w,d,h=.019,offset=.037)=>{
      const x=cx+u*lateral-v*out,z=cz+v*lateral+u*out
      box('cast',c,x,bankLevel(x,z)+offset,z,w,h,d,q)
    }
    // Inlaid stone thresholds and a stainless trench grate at the landing.
    const width2=Math.min(width-.24,6.45)
    if(width2>1.2){
      for(const sign of [-1,1])stone(0x68655d,sign*(width2/2-.09),1.12,.172,2.08)
      stone(0x81786b,0,2.1,width2,.188)
      stone(0x464442,0,2.35,width2,.12,.017,.04)
      for(let i=0;i<3;i++)stone(0x9c9b92,0,2.31+i*.044,width2,.017,.01,.055)
      if(id!==38&&id!==101){
        stone(0x515049,0,1.079,Math.min(width2-.54,2.61),1.15)
        for(let j=0;j<4;j++)stone(0x69665e,0,.606+j*.297,Math.min(width2-.54,2.6),.028,.011,.05)
      }
    }
  }
}
// The masonry stays with the lintel. Doors owns the glazing and hardware.
export function entranceTrim(b,step,owner,section){
  if(step<2.46)return
  const h=b.H-.835
  const gap=Math.min(1.02,step*.26),width=step*.5-gap-.19
  const frame=b.id<=33?0x546364:b.id%2?0x484942:0x6b6054
  const add=(mat,c,x,y,z,w,H,d)=>section(owner,mat,c,x,y,z,w,H,d)
  for(const sign of [-1,1]){
    const x=sign*gap
    add('metal',frame,x,h*.5,.126,.088,h,.135)
    if(width>.17)add('metal',frame,sign*(gap+width),h*.5,.129,.076,h,.14)
  }
  add('metal',frame,0,h*.88,.15,step-.17,.134,.21)
  add('glass',0x536665,0,h*.942,.073,step-.29,h*.093,.046)
  add('metal',frame,0,h*.94,.12,.053,h*.12,.069)
  add('metal',0x373b3b,gap+.097,1.217,.202,.16,.291,.092)
  add('solid',0x87dbb9,gap+.097,1.283,.255,.105,.048,.012)
}
