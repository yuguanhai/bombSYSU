import {grove} from './relief.js'
import {inWorks} from './site-layout.js'
import {bankLevel} from './terraces.js'
import {atDoor} from './approaches.js'
import {inTunnelCut} from './tunnels.js'
import {river} from './river.js'
import * as T from 'three'
import {paint,V,Q,seeded,shapes} from './graphics.js'
import {terrain} from './levels.js'
import landscape from '../assets/landscape.json'
import {courts} from './courts.js'
export const roadsideTrees=landscape.trees.concat(grove()).filter(([x,z])=>!inWorks(x,z,3.5)&&!atDoor(x,z)&&!inTunnelCut(x,z,1.25)&&!(z>64&&z<114&&x>=-17&&x<=-1)&&!(z>=17&&z<=28&&(Math.abs(x+63)<8||Math.abs(x-45)<8))&&!(x>=225&&x<=238&&z>=-360&&z<=-315||x>=158&&x<=202&&Math.abs(z+107-(x-201)*.31)<7))
const pi=Math.PI,flat=Q(-pi/2)
export function lawngrass(grass,m){
  const mat=new T.MeshLambertMaterial({map:grass,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:m.photo.crumbling}
    shader.fragmentShader='uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float patchy=texture2D(grain,vMapUv*.101).r+texture2D(grain,vMapUv*.362).r*.35;
      float mowing=sin(vMapUv.x*4.5)*.024;
      diffuseColor.rgb*=vec3(.55,.72,.87)+patchy*vec3(1.12,.56,.26)+mowing;
    `)
  }
  return mat
}
export function gardens(m,box,block,ground,label,scene,register){
  const R=seeded(87212)
  ground(landscape.links,m.road,.002)
  courts(m,box,block,terrain.land)
  const normal=paint(512,512,(g,w,h)=>{
    g.fillStyle='#8080ff';g.fillRect(0,0,w,h)
    for(let i=0;i<16000;i++){
      g.fillStyle=R()<.5?'#6282f2b0':'#7c63f8bf';g.fillRect(R(0,512),R(0,512),R(3,39),R(.4,2.6))
    }
  })
  normal.colorSpace=T.NoColorSpace;normal.wrapS=normal.wrapT=T.RepeatWrapping
  const lake=new T.MeshStandardMaterial({color:0x336962,roughness:.27,metalness:.21,normalMap:normal,normalScale:new T.Vector2(.22,.58),envMap:m.clouds,envMapIntensity:.75,side:T.DoubleSide})
  scene.add(river(m,box,ground,lake))
  function segments(lines,fn){
    for(const line of lines)for(let j=1;j<line.length;j++){
      const [x,z]=line[j-1],[a,b]=line[j],l=Math.hypot(a-x,b-z)
      if(l>.01)fn((x+a)/2,(z+b)/2,l,-Math.atan2(b-z,a-x))
    }
  }
  segments(landscape.banks,(x,z,l,yaw)=>{
    box('cast',0xb2ad99,x,.106,z,l+.2,.27,.42,Q(0,yaw))
    box('cast',0x8e8b79,x,.021,z,l+.26,.14,.56,Q(0,yaw))
    block(x,.46,z,l,.92,.36,yaw,'bank')
  })
  segments(landscape.rails,(x,z,l,yaw)=>{
    const q=Q(0,yaw)
    block(x,.55,z,l,1.1,.22,yaw,'rail')
    box('cast',0xb9bcb1,x,.103,z,l+.11,.25,.41,q)
    for(let y of [.4,.66,1.06])box('iron',0x455b58,x,y,z,l+.09,.072,.082,q)
    for(let j=-l/2;j<l/2;j+=2.4)box('cast',0xdbcdb4,x+Math.cos(yaw)*j,.58,z-Math.sin(yaw)*j,.23,1.16,.29,q)
  })
  // A feathered contact patch keeps planting and furniture grounded outside the shadow frustum.
  m.ao=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,(g,w,h)=>{
    const ramp=g.createRadialGradient(64,64,0,64,64,64)
    ramp.addColorStop(0,'#181a0fb3');ramp.addColorStop(.37,'#131b1266');ramp.addColorStop(1,'#0f160500')
    g.fillStyle=ramp;g.fillRect(0,0,w,h)
  })})
  const shade=(x,z,w,d,y=-.041)=>box('ao',0xffffff,x,y,z,w,d,1,flat,'plane')
  m.hedge=new T.MeshLambertMaterial({map:paint(192,192,(g,w,h)=>{
    g.fillStyle='#475c1e';g.fillRect(0,0,w,h)
    const palette=['#5e7428','#87a042','#344c19','#506922','#6b8038','#b8ba60']
    for(let j=0;j<3900;j++){
      g.fillStyle=palette[Math.floor(R(0,6))]
      g.beginPath();g.ellipse(R(0,w),R(0,h),R(1,4),R(1,2.3),R(-pi,pi),0,pi*2);g.fill()
    }
  })})
  function shrub(x,z,scale=1,tidy=false){
    const w=R(1.15,1.66)*scale,h=R(.69,1.14)*scale
    const q=Q(.05,R(-pi,pi),R(-.12,.12))
    box('hedge',R()<.4?0x99bf71:0xa6ce8d,x,.36*h,z,w,h,w*.9,q,'rock')
    for(let k=0;k<(tidy?6:3);k++){
      const a=k*2.32,side=w*.25
      const color=new T.Color(0x9ebd50).multiplyScalar(R(2.2,3.4))
      box('leaf',color,x+Math.sin(a)*side,.61*h,z+Math.cos(a)*side,w,h*1.33,1,Q(0,a).multiply(Q(.78)),'plane')
    }
  }
  for(const [x,z] of roadsideTrees)shade(x,z,3.1,3.1)
  for(const [x,z] of landscape.bushes){
    if(inWorks(x,z,1.8)||atDoor(x,z)||inTunnelCut(x,z,1.85)||z>64&&z<114&&x>=-17&&x<=-1||z>=17&&z<=28&&(Math.abs(x+63)<8||Math.abs(x-45)<8))continue
    shrub(x+.54,z-.29,1.34)
    shrub(x-.59,z+.47,.86)
  }
  // Drooping willow sprays at the water line.
  for(const [x,z,h] of landscape.willows)for(let j=0;j<14;j++){
    const a=j*2.399,r=R(1.17,2.38)
    box('leaf',new T.Color(0xc5c75a).multiplyScalar(2.52),x+Math.sin(a)*r,h*R(.4,.65),z+Math.cos(a)*r,R(.69,1.53),h*R(.46,.76),1,Q(0,a).multiply(Q(pi+.17)),'plane')
  }
  const frond=shapes.palmFrond=new T.PlaneGeometry(1,1,2,10)
  const pos=frond.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const t=pos.getY(i)+.5
    pos.setZ(i,.19*Math.sin(t*pi)-.028*Math.abs(pos.getX(i)))
  }
  frond.computeVertexNormals()
  m.palm=new T.MeshLambertMaterial({map:paint(256,512,(g,w,h)=>{
    g.lineCap='round'
    for(let j=0;j<54;j++){
      const v=40+j*8.1,l=116*Math.pow(Math.sin(j/54*pi),.71)
      for(let s of [-1,1]){
        g.strokeStyle=R()<.5?'#789d3c':'#59862a';g.lineWidth=R(2.9,5.2)
        g.beginPath();g.moveTo(128,v);g.quadraticCurveTo(128+s*l*.8,v-17,128+s*l,v-50);g.stroke()
      }
    }
    g.strokeStyle='#9eb34b';g.lineWidth=5;g.beginPath();g.moveTo(128,505);g.lineTo(128,15);g.stroke()
  }),alphaTest:.4,side:T.DoubleSide})
  function palm(x,z,h){
    const tall=h>4
    box('bark',0xb9b686,x,h/2,z,.39,h,.38,Q(),'cylinder')
    for(let j=0;j<15;j++){
      const a=j*2.399,l=R(1.55,2.65)*(tall?2.14:1),angle=.46+j*(tall?.123:.103)
      const q=Q(0,a).multiply(Q(angle)),p=V(0,l*.48,0).applyQuaternion(q)
      box('palm',j<10?0xb7d26b:0x84a14d,x+p.x,h+p.y,z+p.z,tall?1.82:.93,l,1,q,'palmFrond')
    }
  }
  function seat(x,z){
    const parts=[],piece=(...args)=>parts.push(box(...args))
    shade(x,z,2.9,1.7)
    for(let a of [-.73,.73])piece('cast',0xb4ad98,x+a,.18,z,.161,.47,.56)
    for(let k=-2;k<=2;k++)piece('wood',0xba7547,x,.446,z+k*.11,1.98,.069,.095)
    register?.('bench',x,z,0,1.98,.49,.56,parts)
  }
  for(const side of [-1,1]){
    const xs=-9+side*30.2,z=-29.25
    const tilt=Math.atan2(bankLevel(xs+12,z)-bankLevel(xs-12,z),24)
    box('cast',0xe0d6c6,xs,.091,z,24.2,.451,5.8,Q(0,0,tilt))
    box('solid',0x555128,xs,.3,z,23.6,.066,5.26,Q(0,0,tilt))
    for(let k=-9;k<=9;k++){
      shrub(xs+1.2*k,z-1.71,.96,true)
      shrub(xs+1.2*k,z+1.71,.87,true)
    }
    for(let j=-2;j<=2;j++){
      palm(xs+j*4.6,z,R(1.06,1.94))
      if(j*side>=0){
        palm(xs+j*4.6,z+1,R(7.7,9.6))
        block(xs+j*4.6,4,z+1,.32,8,.32)
      }
    }
    for(let j=0;j<12;j++){
      const x=-9+side*28,z=-39-j*.82
      shrub(x,z,.8,true)
    }
    for(let z of [-80,-114,-149,-204,-242,-278,-311]){
      const x=-9+side*28.8
      seat(x,z)
      for(let j of [-2,2])shrub(x+j,z+.1,.88,true)
    }
    for(let j=0;j<9;j++){
      const x=-9+side*(14+j*1.6)
      box('metal',0x7b857a,x,.37,-36,.156,.76,.156,Q(),'cylinder')
      box('solid',0xffcc65,x,.6,-36,.16,.095,.16,Q(),'cylinder')
    }
  }
  // Preserve the sightline down the centre of the broad Yixian Avenue
  // bridge. The slim beds sit between the two mapped one-way lanes.
  for(const x of [-18.72,-1.82]){
    for(const z of [-398,-381,-364,-347]){
      box('cast',0xc3bcaa,x,.137,z,2.65,.289,15.42)
      box('solid',0x554432,x,.284,z,2.37,.061,15.07)
      for(const dz of [-6.35,-4.28,-2.14,0,2.14,4.28,6.35])shrub(x,z+dz,1.15,true)
      for(const dx of [-1.27,1.27])box('cast',0xd5cfbb,x+dx,.277,z,.119,.16,15.51)
    }
    for(const z of [-403,-387,-370,-353,-338]){
      box('metal',0x536158,x,1.95,z,.109,3.89,.109,Q(),'cylinder')
      box('metal',0x465653,x,3.93,z,.59,.1,.59)
      box('solid',0xffebc5,x,3.66,z,.44,.39,.44)
    }
  }
  m.sysuBridge=label('中大人行天桥')
  const [,p,q]=landscape.overpass[1],yaw=-Math.atan2(q[1]-p[1],q[0]-p[0])
  for(const s of [-1,1]){
    const x=(p[0]+q[0])/2+Math.sin(yaw)*5.016*s,z=(p[1]+q[1])/2+Math.cos(yaw)*5.016*s
    box('sysuBridge',0xffffff,x,5.34,z,4.76,.693,1,Q(0,yaw+(s<0?pi:0)),'plane')
  }
  function sign(x,z,text,angle=pi){
    const parts=[],piece=(...args)=>parts.push(box(...args))
    const mat='way'+text
    m[mat]??=label(text)
    const a=Q(0,angle)
    piece('iron',0x234741,x,1.39,z,.15,2.78,.15,a)
    piece('metal',0x31534d,x,2.54,z,3.23,.64,.12,a)
    for(let s of [-1,1]){
      const q=Q(0,angle+(s===1?0:pi))
      const v=V(0,0,.068).applyQuaternion(q)
      piece(mat,0xffffff,x+v.x,2.54,z+v.z,3.17,.6,1,q,'plane')
    }
    piece('cast',0x8b9281,x,.24,z,.36,.56,.36,a)
    register?.('guide',x,z,angle,3.23,2.87,.18,parts)
  }
  sign(-32,-42,'东校园图书馆')
  sign(21,-61,'公共教学楼',0)
  sign(-55,271,'中山大学　东校园',0)
  sign(-38,-319,'逸仙大道')
  sign(25,127,'体育中心')
  sign(-93,401,'学生生活区')
  sign(-98,659,'北餐厅')
  sign(210,-317,'超算中心',0)
  // Marked crossings at walking routes. Keep the central lawn open.
  const stripes=[]
  for(const z of [-53.08,-188.93,-260.5])for(const x of [-33.63,16.2])for(let j=-3;j<=3;j++){
    const a=z+j*.684
    stripes.push([[[x-1.925,a-.195],[x+1.925,a-.195],[x+1.925,a+.195],[x-1.925,a+.195]]])
  }
  ground(stripes,new T.MeshLambertMaterial({color:0xfaf6dc,side:T.DoubleSide}),.044)
}
