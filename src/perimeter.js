import * as T from 'three'
import {Q,paint,seeded} from './graphics.js'
import {terrain} from './levels.js'
import landscape from '../assets/landscape.json'
import edge from './perimeter-data.js'

function inside(ring,x,z){
  let yes=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes
  }
  return yes
}
// The public road between the two parcels is part of the playable route.
const inNeighbourhood=(x,z)=>x>269&&edge.protected.some(group=>inside(group[0],x,z))
export const insideCampus=(x,z)=>landscape.bounds.some(r=>inside(r,x,z))&&!inNeighbourhood(x,z)
export const insideParcel=(x,z)=>terrain.edges.some(r=>inside(r,x,z))

const pi=Math.PI,half=pi/2,chalk=0xe5ddc8,stone=0xc8beab,brick=0xb66d53,
      dark=0x304b48,brass=0xbd9d5e
function spans(chains,fn){
  for(const line of chains){
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[a,b]=line[i],L=Math.hypot(a-x,b-z)
      if(L>.24)fn(x,z,a,b,L,(a-x)/L,(b-z)/L,-Math.atan2(b-z,a-x))
    }
  }
}
function palisade(){
  const map=paint(512,256,(g,w,h)=>{
    for(let i=0;i<32;i++){
      const x=i*w/32
      g.fillStyle='#cdd0bd';g.fillRect(x-2,19,5,238)
      g.fillStyle='#555f56';g.fillRect(x,20,2,237)
      g.beginPath();g.moveTo(x-4,22);g.lineTo(x,3);g.lineTo(x+4,22);g.fill()
    }
    for(let y of [32,59,213,242]){
      g.fillStyle='#4c5752';g.fillRect(0,y,w,9)
      g.fillStyle='#cacdbf';g.fillRect(0,y,w,3)
    }
    for(let i=0;i<16;i++){
      g.beginPath();g.arc(32*i+8,48,11,0,pi*2)
      g.strokeStyle='#bcc6b9';g.lineWidth=3.8;g.stroke()
    }
  })
  map.wrapS=T.RepeatWrapping
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.35})
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv.x*=max(1.,floor(length(instanceMatrix[0].xyz)/4.83+.5));')
  }
  return material
}

// The mapped universities occupy two distinct street frontages. Ferrules,
// lintels and repeated ironwork share the district instancing pass.
function fence(m,box,block,chains,peer=false){
  const height=peer?2.08:2.14,base=peer?.62:.535
  const R=seeded(peer?8221:5532)
  const columns=new Set()
  spans(chains,(x,z,a,b,L,u,v,yaw)=>{
    const q=Q(0,yaw),X=(x+a)/2,Z=(z+b)/2
    const n=Math.max(1,Math.round(L/(peer?6.65:5.47)))
    const trim=peer?0xd8c6ab:chalk
    box('cast',peer?0xaba697:0xa59c8e,X,base/2-.031,Z,L+.058,base+.086,.319,q)
    box('solid',trim,X,base+.028,Z,L+.053,.096,.383,q)
    box('fenceSpan',peer?0x5a665f:0x344948,X,(base+height)*.5,Z,L+.016,height-base,1,q,'plane')
    box('metal',dark,X,height-.118,Z,L,.053,.063,q)
    if(!peer||insideCampus(X-u*.6,Z-v*.6)||insideCampus(X+u*.6,Z+v*.6)||landscape.bounds.some(r=>inside(r,X,Z))){
      block(X,height*.5,Z,L+.116,height,.331,yaw,peer?'districtEnd':'campusWall')
    }
    for(let i=0;i<=n;i++){
      const s=L*i/n,cx=x+s*u,cz=z+s*v,key=Math.round(cx*2)+':'+Math.round(cz*2)
      if(columns.has(key))continue
      columns.add(key)
      const broad=i===0||i===n||i%5===0
      const w=broad?.527:.354,h=height+(broad?.232:.034)
      box('solid',peer?0xb9a695:brick,cx,h*.5,cz,w,h,w,q)
      box('cast',trim,cx,h+.02,cz,w+.115,.128,w+.115,q)
      if(broad){
        box('solid',stone,cx,.218,cz,w+.065,.481,w+.066,q)
        box('solid',chalk,cx,h-.26,cz,w+.031,.075,w+.031,q)
      }
      if(peer&&i>0&&i<n&&R()>.25){
        const side=a<400&&cz<291?Math.sign(-v)||1:1
        const tx=cx-side*v*4.5,tz=cz+side*u*4.5
        const H=R(6,9)
        box('bark',0x9b7857,tx,H*.33,tz,.262,H*.7,.26,Q(),'cylinder')
        for(let j=0;j<6;j++){
          const angle=2.399*j
          box('leaf',new T.Color(0xb9ca7e).multiplyScalar(2.61),tx+Math.sin(angle)*.94,H*(j%2?.79:.955),tz+Math.cos(angle)*.94,5.57,4.77,1,Q(.22+.21*j,angle,-.22),'plane')
        }
      }
    }
  })
}

function portals(m,box,block,label){
  m.gateNorth=label('中山大学　东校园')
  m.gateResidence=label('中山大学　东校园生活区')
  m.gatePeer=label('广东外语外贸大学')
  m.gateLane=label('校园通道')
  function pillar(x,z,q,yaw,large){
    const h=large?3.38:2.791,w=large?1.063:.72
    box('solid',brick,x,h*.5,z,w,h,w,q)
    box('cast',stone,x,.293,z,w+.223,.67,w+.224,q)
    box('cast',chalk,x,h-.29,z,w+.153,.113,w+.153,q)
    box('cast',chalk,x,h+.052,z,w+.316,.194,w+.316,q)
    box('metal',dark,x,h+.17,z,w+.227,.062,w+.227,q)
    box('solid',0xffe4a1,x,h+.353,z,w*.46,.351,w*.46,q)
    box('metal',dark,x,h+.557,z,w*.619,.067,w*.619,q)
    block(x,h/2,z,w+.073,h,w+.073,yaw,'campusWall')
  }
  function board(x,z,yaw,w,key,side){
    const q=Q(0,yaw),u=Math.cos(yaw),v=-Math.sin(yaw)
    const X=x+u*w*.5*side,Z=z+v*w*.5*side
    box('cast',0xb1a799,X,.42,Z,w,.941,.78,q)
    box('cast',chalk,X,1.573,Z,w,2.007,.612,q)
    box('metal',dark,X,2.598,Z,w+.063,.09,.764,q)
    for(const sign of [-1,1]){
      const dx=-v*sign,dz=u*sign
      box('metal',brass,X+.314*dx,1.597,Z+.314*dz,w-.81,1.13,.054,q)
      box(key,0xffffff,X+.347*dx,1.6,Z+.347*dz,w-.915,1.042,1,Q(0,yaw+(sign<0?pi:0)),'plane')
    }
  }
  function gate(x1,z1,x2,z2,key,large=false){
    const yaw=-Math.atan2(z2-z1,x2-x1),q=Q(0,yaw)
    for(const [x,z,side] of [[x1,z1,-1],[x2,z2,1]]){
      pillar(x,z,q,yaw,large)
      if(large||side===1)board(x,z,yaw,large?7.08:5.25,key,side)
      const dx=Math.cos(yaw)*side,dz=-Math.sin(yaw)*side
      for(let j=0;j<4;j++){
        const k=.67+j*.238,X=x-dx*k,Z=z-dz*k
        box('metal',j%2?0xd9ddcf:0x636f70,X,.663,Z,.119,1.261,.085,q)
        box('metal',0xe4a344,X,1.056,Z,.133,.102,.093,q)
      }
    }
  }
  gate(-45.7,-474.58,26.81,-474.97,'gateNorth',true)
  gate(-78.25,303.35,-45.1,292.46,'gateNorth',true)
  for(const [i,p] of edge.gates.entries())gate(...p[0],...p.at(-1),i?'gateResidence':'gateLane')
  gate(-151.04,402.17,-132.43,399.84,'gateResidence')
  const q=Q(0,1.389)
  board(280.6,12.01,1.389,9.1,'gatePeer',1)
  for(const [x,z] of [[280.6,12.01],[282.25,3.06]]){
    box('cast',stone,x,1.671,z,1.036,3.48,1.046,q)
    box('solid',chalk,x,3.492,z,1.21,.184,1.21,q)
  }
}

// One tiled four-bay façade per use. Distant windows are baked into the
// material, allowing an entire block to be culled or drawn with one call.
function streetFront(kind){
  const R=seeded(8900+kind)
  const map=paint(768,384,(g,w,h)=>{
    const rect=(x,y,a,b,t)=>{g.fillStyle=t;g.fillRect(x,y,a,b)}
    const retail=kind===3,sport=kind===4,college=kind===1
    rect(0,0,w,h,['#cabeab','#cf8f71','#b5816e','#cbb8a1','#baafa0'][kind])
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const x=i*192,y=j*192
      rect(x,y,192,13,'#e3dccb');rect(x,y+13,192,6,'#6d665a')
      const margin=sport?6:college?20:retail?4:30
      const left=x+margin,width=192-margin*2
      const blue=g.createLinearGradient(0,y+22,0,y+148)
      blue.addColorStop(0,'#1e333b');blue.addColorStop(.3,'#80969e');blue.addColorStop(1,'#34454a')
      rect(left,y+30,width,111,blue)
      rect(left,y+34,width,12,'#14282f70')
      if(R()<.56)rect(left+width*.4,y+55,width*.29,82,'#dfd1b690')
      for(let p=0;p<5;p++)rect(left+p*width*.25-1,y+30,3,111,'#c3beb3')
      rect(left,y+54,width,4,'#a9ada7')
      rect(left-3,y+140,width+6,7,'#deddd2')
      rect(left-3,y+147,width+6,4,'#5b574b88')
      if(!sport){
        rect(x,y,8,192,'#ebdecc')
        if(!retail&&i%2===0){
          rect(x+132,y+150,50,30,'#978e7888');rect(x+129,y+147,49,28,'#e5e0d2')
          g.beginPath();g.arc(x+143,y+161,11,0,2*pi);g.fillStyle='#76776f';g.fill()
        }
      }
      if(retail&&j===1){
        rect(x+1,y+3,190,52,['#6b3d33','#305853','#ac553d','#436677'][i])
        g.fillStyle='#f5eed4';g.font='bold 25px Microsoft YaHei';g.textAlign='center'
        g.fillText(['咖 啡','便 利 店','书 店','文 化 用 品'][i],x+96,y+40,172)
      }
      if(college&&j===1||kind===0){
        for(let n=0;n<17;n++)rect(x+12+10.4*n,y+106,2,42,'#38474a')
        rect(x+8,y+103,178,4,'#394648');rect(x+8,y+146,178,11,'#e6dac4')
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
}

function neighbourGround(box){
  const R=seeded(5327)
  const sizes={basketball:[15,28],badminton:[9,18],tennis:[13,26],volleyball:[11,24],soccer:[104,184]}
  for(const [kind,x,z,yaw] of edge.fields){
    const [w,h]=sizes[kind],q=Q(0,yaw)
    box(kind+'Floor',0xffffff,x,-.018,z,w,h,1,q.clone().multiply(Q(-half)),'plane')
    for(let sign of [-1,1]){
      if(kind==='basketball'){
        const dx=Math.sin(yaw)*13.91*sign,dz=Math.cos(yaw)*13.91*sign
        box('solid',dark,x+dx,1.576,z+dz,.14,3.19,.14,q)
        box('solid',chalk,x+dx,3.37,z+dz,1.81,1.12,.157,q)
        box('solid',0xb3482c,x+dx*.979,3.071,z+dz*.979,.47,.094,.412,q)
      }
      if(sign>0&&(kind==='tennis'||kind==='badminton')){
        const height=kind==='tennis'?1:1.51
        box('courtNet',0x434f47,x,height-.433,z,w-.71,.91,1,q,'plane')
        box('solid',chalk,x,height,z,w-.57,.057,.048,q)
      }
    }
  }
  // The tree-lined approach, side paths and planting are decorative.
  const paths=[[[395,6],[395,168],[436,148]],[[296,-4],[366,-4],[459,-4]],
    [[405,179],[409,284]],[[282,48],[282,167]],
    [[464,-138],[465,-23]],[[412,170],[427,49],[464,30]],
    [[320,386],[339,440],[357,553],[387,691]]]
  spans(paths,(x,z,a,b,L,u,v,yaw)=>{
    box('solid',0xacada4,(x+a)*.5,-.042,(z+b)*.5,L,.055,4.4,Q(0,yaw))
    for(let k=6;k<L;k+=12){
      const X=x+k*u+v*3.37,Z=z+k*v-u*3.37,H=R(6.5,11)
      if(edge.fields.some(([kind,cx,cz])=>Math.abs(X-cx)<sizes[kind][0]/2+1.2&&Math.abs(Z-cz)<sizes[kind][1]/2+1.2))continue
      box('bark',0x847157,X,H*.37,Z,.3,H*.75,.3,Q(),'cylinder')
      for(let n=0;n<5;n++){
        const t=n*2.39
        box('leaf',new T.Color(0xb0c580).multiplyScalar(R(1.92,3.37)),X+Math.cos(t),H*(n%2?.73:.91),Z+Math.sin(t),6.37,5.56,1,Q(.33+.17*n,t,-.41),'plane')
      }
      if(k%4===2)box('hedge',0x799359,X,.44,Z,3.22,1.08,2.19,Q(0,yaw),'rock')
    }
  })
}
function neighbours(scene){
  const groups=new Map(),mats=Array.from({length:5},(_,i)=>streetFront(i))
  mats.push(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  const R=seeded(9305),colour=new T.Color()
  for(const [,type,levels,rings] of edge.outside){
    const [x,z]=rings[0][0],key=Math.floor(x/276)+':'+Math.floor(z/276)
    const h=levels*(type===1?3.93:3.46),lightness=R(.76,1.04)
    function bucket(i){
      const k=key+':'+i
      if(!groups.has(k))groups.set(k,{p:[],c:[],uv:[],idx:[],i})
      return groups.get(k)
    }
    function vertex(g,x,y,z,u,v){
      g.p.push(x,y,z);g.uv.push(u,v);g.c.push(colour.r,colour.g,colour.b)
    }
    const shell=bucket(type),rim=bucket(5)
    const vectors=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
    const tris=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1))
    const start=rim.p.length/3
    colour.setHex(type===4?0x999e9c:0xb5b3a8).multiplyScalar(lightness)
    for(const p of vectors.flat())vertex(rim,p.x,h+.26,p.y,0,0)
    for(const [a,b,d] of tris)rim.idx.push(start+a,start+d,start+b)
    for(const ring of rings)for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[a,b]=ring[(i+1)%ring.length]
      const length=Math.hypot(x-a,z-b)
      if(length<.02)continue
      function section(g,lo,hi,shade,tile=false){
        const base=g.p.length/3
        colour.setHex(shade).multiplyScalar(lightness)
        const count=tile?Math.max(1,Math.round(length/3.58))*.25:1
        const rows=tile?Math.max(.5,Math.round((hi-lo)/3.68)*.5):1
        vertex(g,x,lo,z,0,0);vertex(g,a,lo,b,count,0)
        vertex(g,a,hi,b,count,rows);vertex(g,x,hi,z,0,rows)
        g.idx.push(base,base+1,base+2,base,base+2,base+3)
      }
      section(rim,-.19,.45,0x77776e)
      if(type===3){
        section(shell,.45,4.55,0xffffff,true)
        section(rim,4.55,5.1,0x6c7f77)
        section(bucket(2),5.1,h-.46,0xe4ded0,true)
      }else section(shell,.45,h-.46,0xffffff,true)
      section(rim,h-.46,h+.26,0xe4ddce)
      if(length>15&&levels>2){
        const count=Math.floor(length/(type===4?6:11))
        for(let n=0;n<=count;n++){
          const t=(n+.5)/(count+1)
          const dx=(a-x)/length,dz=(b-z)/length
          const X=x+t*(a-x),Z=z+t*(b-z),width=type===4?.64:.29
          const offset=.213
          const index=rim.p.length/3
          colour.setHex(0xd9d0bb)
          for(const [sign,y] of [[-1,.15],[1,.15],[1,h],[-1,h]]){
            vertex(rim,X+dx*width*sign-dz*offset,y,Z+dz*width*sign+dx*offset,0,0)
          }
          rim.idx.push(index,index+1,index+2,index,index+2,index+3)
        }
      }
    }
  }
  for(const {p,c,uv,idx,i} of groups.values()){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,mats[i])
    mesh.name='Campus backdrop'
    mesh.raycast=()=>{}
    scene.add(mesh)
  }
}

export function perimeter(m,box,block,ground,label,scene){
  m.fenceSpan=palisade()
  fence(m,box,block,edge.walls)
  fence(m,box,block,edge.peer,true)
  portals(m,box,block,label)
  // The invisible edge stays beyond the municipal road. Only campus
  // fences, roadside gates and the distant district are visible.
  spans(landscape.bounds,(x,z,a,b,L,u,v,yaw)=>block((x+a)/2,4.8,(z+b)/2,L+.62,10,.392,yaw,'districtEnd'))
  ground(edge.streets,m.road,-.025)
  neighbourGround(box)
  if(scene)neighbours(scene)
}
