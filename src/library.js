import {northCourtLevel} from './elevations.js'
import * as T from 'three'
import {V,Q,paint,seeded,weather} from './graphics.js'
import {southAndSides} from './library-shell.js'

// Expansion joints stay in metres across pieces, including the narrow jambs.
export function cladding(col,scale=1,rx=4,ry=4,emit=0){
  const map=paint(512,512,(g,w,h)=>{
    g.fillStyle='#ffffff';g.fillRect(0,0,w,h)
    const r=seeded(7123)
    for(let i=0;i<rx;i++)for(let j=0;j<ry;j++){
      const x=w*i/rx,y=h*j/ry
      g.fillStyle='rgba(32,27,26,'+r(0,.055)+')';g.fillRect(x,y,w/rx,h/ry)
      g.fillStyle='#4638326b';g.fillRect(x,y,w/rx,2);g.fillRect(x,y,1.5,h/ry)
      g.fillStyle='#584a4444';g.fillRect(x,y+2,w/rx,1)
    }
    weather(g,w,h,8800)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  const mat=new T.MeshStandardMaterial({map,color:col,roughness:.85,emissive:emit})
  mat.onBeforeCompile=s=>{
    s.uniforms.modulus={value:scale}
    s.vertexShader='uniform float modulus;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 ext=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec2 face=abs(normal.y)>.7?ext.xz:(abs(normal.x)>.7?ext.zy:ext.xy);
      vMapUv=uv*face/modulus;
    #endif`)
  }
  return mat
}

export function libraryMaterials(m){
  m.libRust=cladding(0xc58367,4.8,6,6,0x25140c)
  m.libStone=cladding(0xf9f7f1,5.2,4,5,0x313232)
  m.libStep=cladding(0xd8ccbf,3.4,3,2,0x201d18)
  m.libRoofGlass=new T.MeshStandardMaterial({color:0x99c4d8,roughness:.22,metalness:.175,
    envMap:m.clouds,envMapIntensity:.65,emissive:0x466879})
  m.libLetter=new T.MeshStandardMaterial({map:paint(1536,256,(g,w,h)=>{
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffebc1'
    g.font='bold 161px KaiTi,STKaiti,serif';g.fillText('中 山 大 学 图 书 馆',w/2,94,w-42)
    g.font='bold 42px Georgia';g.fillText('SUN YAT-SEN UNIVERSITY LIBRARY',w/2,214)
  }),alphaTest:.36,roughness:.38,emissive:0x44361c})
  m.libJade=new T.MeshStandardMaterial({
    roughness:.23,metalness:.28,envMap:m.clouds,envMapIntensity:.48,
    map:paint(512,512,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h)
      for(const [at,c] of [[0,'#264649'],[.19,'#36747b'],[.27,'#275e62'],[.76,'#1c393c'],[1,'#273c3e']])sky.addColorStop(at,c)
      g.fillStyle=sky;g.fillRect(0,0,w,h)
      const r=seeded(1998)
      for(let i=0;i<16;i++){
        g.fillStyle='rgba(210,244,232,'+r(.02,.125)+')';g.fillRect(i*32,0,30,510)
        g.fillStyle='#092d3344';g.fillRect(i*32,201,12,248)
        g.fillStyle='#ffecc997';if(r()<.82)g.fillRect(i*32+3,300,21,2.4)
      }
      for(let j=0;j<15;j++){g.fillStyle='rgba(221,233,230,'+r(.01,.065)+')';g.fillRect(0,j*27,w,3)}
      weather(g,512,512,3400)
    })
  })
  // A painted roundel on the centre spandrel is independent of the glass below.
  const roundel=paint(512,512,g=>{
    g.translate(256,256)
    const ink='#15463d',cream='#eeeada'
    function circle(n,c,fill=false){
      g.beginPath();g.arc(0,0,n,0,Math.PI*2)
      if(fill){g.fillStyle=c;g.fill()}else{g.strokeStyle=c;g.stroke()}
    }
    circle(251,cream,true);g.lineWidth=6;circle(246,ink);circle(232,ink)
    g.lineWidth=3;circle(158,ink)
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
    const ring=(str,font,from,step,y)=>{
      g.font=font
      for(let i=0;i<str.length;i++){
        g.save();g.rotate(from+i*step);g.fillText(str[i],0,y);g.restore()
      }
    }
    ring('中山大学','bold 62px KaiTi,serif',-1.02,.68,-194)
    ring('SUN YAT-SEN UNIVERSITY','bold 30px Georgia',1.55,-3.1/21,198)
    g.lineWidth=10
    g.beginPath();g.moveTo(-122,0);g.bezierCurveTo(-97,-67,-48,-26,-27,-99)
    g.lineTo(28,-99);g.bezierCurveTo(48,-26,97,-67,122,0)
    g.lineTo(122,47);g.lineTo(-122,47);g.closePath();g.stroke()
    g.fillRect(-29,-105,58,149);g.fillRect(-80,-31,161,51)
    g.fillStyle=cream
    for(let j=-3;j<=3;j++)g.fillRect(j*21-4,-19,8,26)
    g.fillStyle=ink;g.font='bold 53px Georgia';g.fillText('1924',0,94)
  })
  m.libRoundel=new T.MeshStandardMaterial({map:roundel,alphaTest:.45,roughness:.45,emissive:0x131412})
}

// Walls share the nearest game bay's support references. The exact same panel
// recipe is used by the distance renderer and the interactive version.
export function facadeKit(s,b,tiles){
  const add=(o,m,c,x,y,z,w,h,d,q=Q(),shape='box')=>s.batch.add(o,m,c,V(w,h,d),V(x,y,z),q,shape)
  const fill=(o,m,c=0xffffff)=>{
    o.finish=m;add(o,m,c,0,0,0,o.s.x,o.s.y,o.s.z);return o
  }
  function fixed(kind,f,p,dim,q){
    const o=s.fixed(kind,f,p,dim,q),list=tiles[f]
    const dist=t=>(t.p.x-p.x)**2+(t.p.z-p.z)**2
    let index=0,minimum=Infinity
    for(let i=0;i<list.length;i++){
      const d=dist(list[i])
      if(d<minimum){minimum=d;index=i}
    }
    const top=list[index]
    return Object.assign(o,{top,base:tiles[f-1]?.[index],corners:top.pillars.slice().sort((a,b)=>dist(a)-dist(b)).slice(0,2)})
  }
  // The local +Z axis points outwards. Recessing each face keeps shared
  // boundaries, especially between adjoining wings, free from intersections.
  function strip(f,ax,az,bx,bz,inset=.165,widthTrim=.16){
    const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx)
    const w=Math.max(.08,L-widthTrim)
    return {w,L,section:(kind,y,h,d=.23,shift=0)=>{
      const p=V((ax+bx)*.5,y,(az+bz)*.5).add(V(0,0,shift-inset).applyQuaternion(Q(0,yaw)))
      return fixed(kind,f,p,V(w,h,d),Q(0,yaw))
    }}
  }
  return {fixed,strip,add,fill}
}

const pi=Math.PI,white=0xf7f6ea,dark=0x293e40,teal=0x36b6b0
export function library(s,b,tiles){
  const kit=facadeKit(s,b,tiles)
  const {add,fill,fixed,strip}=kit
  const {H,angle,levels}=b,top=H*levels
  const north=b.rings[0],origin=V((north[2][0]+north[3][0])/2,0,(north[2][1]+north[3][1])/2)
  const basis=Q(0,-angle),point=(x,y,z)=>V(x,y,z).applyQuaternion(basis).add(origin)
  const put=(f,x,y,z,w,h,d,q=Q(),kind='wall')=>fixed(kind,f,point(x,y,z),V(w,h,d),basis.clone().multiply(q))
  const face=(f,x1,z1,x2,z2,trim=.04)=>{
    const a=point(x1,0,z1),c=point(x2,0,z2)
    return strip(f,a.x,a.z,c.x,c.z,0,trim)
  }
  const whiteWing=(u)=>1.32+5.35*((38.6-u)/27.06)**2
  const glazing=(o,n=4,tint=0xffffff)=>{
    const {x:w,y:h,z:d}=o.s
    fill(o,'libJade',tint)
    for(let k=0;k<=n;k++)add(o,'metal',0x435b5a,(k/n-.5)*w,0,d/2+.04,.05,h,.076)
    for(let k of [-.46,.02,.46])add(o,'metal',dark,0,h*k,d/2+.04,w,.042,.08)
    return o
  }
  // Two tiled book ends, continuous deep roof reveal and an oval daylight well.
  for(let side of [-1,1]){
    for(let f=0;f<levels;f++){
      const high=f===levels-1?H-1.45:H,o=put(f,43.88*side,f*H+high/2,3.71,3.04,high,7.36)
      fill(o,'libRust')
      add(o,'metal',0x86604e,0,high/2-.035,-3.687,3.04,.04,.025)
      // Narrow return glazing, almost black in the recess behind the frame.
      const g=put(f,side*40.69,f*H+high/2,1.97,3.23,high,.19,Q(0,pi))
      glazing(g,3,0x8c999d)
      add(g,'libStone',white,1.56*side,0,.27,.36,high,.61)
      add(g,'iron',0x707271,0,high/2-.15,.15,3.34,.3,.16)
    }
  }
  const roof=[]
  const pitch=90.86/14
  for(let i=0;i<14;i++){
    const x=(i-6.5)*pitch,beam=put(5,x,top-.56,3.45,pitch-.018,1.78,7.96)
    beam.overhead=true;fill(beam,'libRust')
    add(beam,'metal',0x714d39,0,.89,-.05,pitch,.12,8.08)
    add(beam,'libRust',0x976858,0,-.903,.05,pitch,.054,7.77)
    roof.push(beam)
  }
  function soffit(m,c,x,y,z,w,h,d,q=Q()){
    const k=Math.floor(x/pitch+7)
    add(roof[k],m,c,x-(k-6.5)*pitch,y,z-3.45,w,h,d,q)
  }
  for(let k=0;k<24;k++){
    const x=(k-11.5)*.84,r=3.31*Math.sqrt(Math.max(0,1-(x/10.08)**2))
    soffit('libRoofGlass',0xffffff,x,-1.02,3.52,.84,.105,2*r)
    soffit('metal',dark,x-.412,-1.091,3.52,.045,.057,2*r)
  }
  for(let j=-2;j<=2;j++)soffit('metal',dark,0,-1.105,3.52+j,20.1*Math.sqrt(1-(j/3.31)**2),.058,.054)
  for(let k=0;k<52;k++){
    const a=k*2*pi/52,b=(k+1)*2*pi/52,dx=10.08*(Math.cos(b)-Math.cos(a)),dz=3.31*(Math.sin(b)-Math.sin(a))
    soffit('libRust',0xd2aa92,10.08*Math.cos(a)+dx/2,-1.1,3.52+3.31*Math.sin(a)+dz/2,Math.hypot(dx,dz)+.02,.48,.27,Q(0,-Math.atan2(dz,dx)))
  }
  for(const sign of [-1,1]){
    // Tapered capitals at the two edges of the glass curtain.
    for(let f=0;f<6;f++){
      const y=f*H,h=f===5?H-1.45:H
      const o=put(f,sign*10.85,y+h/2,3.55,1.27,h,1.27)
      o.finish='cast'
      add(o,'libStone',white,0,0,0,1.47,h,1.47,Q(),'cylinder')
      for(let i=0;i<3;i++)add(o,'metal',0xb6b7b3,0,(i/3-.5)*h,0,1.486,.033,1.486,Q(),'cylinder')
      if(f===5)for(let i=0;i<14;i++){
        const d=1.47+.077*i
        add(o,'libStone',white,0,h/2-1.33+i*.1,0,d,.102,d,Q(),'cylinder')
      }
    }
    // Double rows of deep square openings on curved white rainscreens.
    for(let j=0;j<8;j++){
      const left=11.54+j*3.12,right=j===7?39.28:left+3.12
      const x0=sign>0?right:-left,x1=sign>0?left:-right
      const z0=whiteWing(Math.abs(x0)),z1=whiteWing(Math.abs(x1))
      const base=face(0,x0,z0+.15,x1,z1+.15),w=base.L
      const skirt=base.section('wall',1.69,3.38,.24)
      fill(skirt,'libRust',0xc08871)
      add(skirt,'iron',0x5f443b,0,-.28,.127,w,1.56,.05)
      if(j%3===1)add(skirt,'libStone',white,0,-.25,.21,.91,2.64,.64,Q(),'cylinder')
      add(skirt,'libRust',0xffffff,0,1.01,.31,w,1.36,.58)
      const lower=base.section('wall',5.58,4.39,.23)
      glazing(lower,3,0x9caeae)
      add(lower,'libStone',white,0,1.96,.21,w,.51,.28)
      for(let i=0;i<6;i++)add(lower,'metal',dark,(i/6-.5)*w,-1.53,.42,.036,1.23,.056)
      add(lower,'metal',0x829691,0,-.92,.42,w,.064,.081)
      for(let k=0;k<4;k++){
        const y=7.8+k*5.05
        const {section}=face(k+1,x0,z0,x1,z1,.025)
        if(j===7){
          const o=section('wall',y+2.525,5.05,.39)
          fill(o,'libStone')
          continue
        }
        const sill=section('wall',y+.6,1.2,.36),lintel=section('wall',y+4.42,1.26,.36)
        lintel.overhead=true;fill(sill,'libStone');fill(lintel,'libStone')
        const g=section('window',y+2.495,2.59,.079,-.105)
        g.sill=sill;g.lintel=lintel;glazing(g,2,0x96a9ac)
        for(let i=-1;i<=1;i++){
          const offset=i===0?0:i*(w/2-.127)
          add(g,'libStone',white,offset,0,.2,i===0?.56:.27,2.59,.23)
        }
        add(g,'libStone',white,0,0,.206,w,.48,.246)
        for(const dy of [-1.205,1.205])add(g,'libStone',white,0,dy,.204,w,.18,.245)
      }
      const edge=face(4,x0,z0,x1,z1)
      const crown=edge.section('wall',28.51,1.025,.34)
      fill(crown,'libStone');add(crown,'metal',0xb8b1a5,0,.53,0,w,.081,.44)
      const shade=face(5,x0,7.04,x1,7.04).section('wall',31.16,4.2,.19)
      glazing(shade,2,0x54666d)
      if(j%3===0)add(shade,'cast',0x97978c,0,0,.36,.63,4.2,.64)
    }
  }
  // Recessed lobby, continuous blue-green spandrels and the central seal.
  const panelW=22.88/5
  for(let k=-2;k<=2;k++){
    const x=k*panelW
    const under=put(0,x,2.67,7.03,panelW-.039,5.34,.3,Q(0,pi))
    fill(under,'libRust',0xb79d8a)
    const head=put(1,x,8.23,7.01,panelW-.03,.96,.24,Q(0,pi))
    head.overhead=true;fill(head,'libStone')
    if(k){
      const door=put(1,x,6.773,7.06,panelW-.035,1.93,.086,Q(0,pi),'window')
      door.sill=under;door.lintel=head;glazing(door,4)
      for(let r of [-1,1])add(door,'metal',0xe0dccb,r*.16,-.12,.12,.043,.72,.055)
    }
    for(let f=1;f<=4;f++){
      const center=8.71+(f-1)*4.44
      const low=put(f,x,center+.54,7.03,panelW-.036,1.08,.28,Q(0,pi))
      fill(low,'libJade')
      add(low,'solid',teal,0,-.26,.18,panelW,.46,.13)
      const glass=put(f,x,center+2.76,7.03,panelW-.035,3.36,.12,Q(0,pi),'window')
      glass.sill=low;glass.lintel=low;glazing(glass,4)
      for(let i=-3;i<=3;i++)add(glass,'metal',0x91a4a1,i*panelW/7,-1.12,.074,.033,.88,.043)
      add(glass,'metal',0xa8b9b4,0,-.72,.087,panelW,.044,.057)
      if(Math.abs(k)===1)add(glass,'metal',0xc2c9c1,-.75*Math.sign(k),0,.109,.29,3.36,.119)
    }
    const cap=put(4,x,27.65,7.02,panelW-.028,2.34,.235,Q(0,pi))
    cap.overhead=true;fill(cap,'solid',0x3f7573)
    add(cap,'solid',teal,0,-.985,.164,panelW,.38,.13)
    if(!k)add(cap,'libRoundel',0xffffff,0,-.56,.245,2.76,2.76,1,Q(),'plane')
    const screen=put(5,x,31.07,7.02,panelW-.039,4.42,.17,Q(0,pi))
    fill(screen,'libJade',0x687e81)
    add(screen,'libRoofGlass',0xcce8ef,0,-1.75,.106,panelW,.91,.064)
    if(k%2)add(screen,'cast',0x7b7770,-.83*Math.sign(k),0,.25,.51,4.44,.48)
    // Top landing extends to the main slab. The front walk spans the entire forecourt.
    // The perimeter of the landing steps around the cylindrical columns.
    const notch=Math.abs(k)===2?1.31:0
    const landing=put(0,x-Math.sign(k)*notch/2,H-.165,4.21,panelW-.038-notch,.33,6.34)
    landing.stair=true;fill(landing,'cast',0xdac2ad)
    if(notch){
      for(let dir of [-1,1]){
        const offset=dir<0?-2.304:1.644,depth=dir<0?1.73:3.05
        const flank=put(0,x+Math.sign(k)*(panelW-notch)/2,H-.165,4.21+offset,notch-.025,.33,depth)
        flank.stair=true;fill(flank,'cast',0xdac2ad)
      }
    }
  }
  // The plateau meets the library at its upper entrance. Keep a level
  // centre aisle all the way from the plaza to the open middle door.
  const rise=H-northCourtLevel,step=rise/4,tread=.63
  const planter=seeded(2954)
  for(let k=-2;k<=2;k++){
    const x=k*panelW
    const threshold=put(0,x,H-.165,.145,panelW-.038,.33,1.748)
    threshold.stair=true;fill(threshold,'libStone',0xe3dbca)
    for(let i=0;i<4;i++){
      const z=-.75-tread*(3.5-i),h=(i+1)*step
      const stair=put(0,x,northCourtLevel+h*.5-.016,z,panelW-.034,h+.032,tread-.008)
      stair.stair=true;fill(stair,'libStep',0xebe6de)
      add(stair,'metal',0x8f8475,0,h*.5+.017,-.273,panelW-.028,.015,.033)
      if(Math.abs(k)===1){
        const s=Math.sign(k)
        if(i===0||i===3)add(stair,'metal',0x605750,s*.886,h*.5+.466,0,.054,.912,.054,Q(),'cylinder')
        add(stair,'metal',0xb1a089,s*.886,h*.5+.92,0,.073,.074,Math.hypot(tread,step)+.012,Q(-Math.atan2(step,tread)))
      }
    }
    if(Math.abs(k)===2){
      const edge=put(0,x,northCourtLevel+.385,-4.79,panelW-.08,.762,2.06)
      edge.stair=true;fill(edge,'libRust',0xcaa28b)
      add(edge,'libStone',0xeee7d8,0,.35,0,panelW,.135,2.14)
      add(edge,'lime',0x675b42,0,.429,0,panelW-.31,.035,1.76)
      for(let j=0;j<13;j++){
        const px=planter(-1.91,1.91),pz=planter(-.756,.756),h=planter(.37,.72)
        add(edge,'hedge',j%2?0x687537:0x8b924a,px,.415+h*.3,pz,.86,h,.841,Q(0,j*.78),'rock')
        for(let n=0;n<2;n++)add(edge,'leaf',0xa2bc78,px,.59+h*.4,pz,1,.89,1,Q(.17,j*1.1+n*1.5,n*.37),'plane')
      }
    }
  }
  southAndSides(b,kit,put,face,origin)
  // The planted light court has walk-through openings on the ground floor.
  for(const ring of b.rings.slice(1))for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[X,Z]=ring[(j+1)%ring.length]
    const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),spots=Math.max(1,Math.round(L/6.4))
    for(let k=0;k<spots;k++)for(let f=0;f<levels;f++){
      const {w,section}=strip(f,x+dx*k/spots,z+dz*k/spots,x+dx*(k+1)/spots,z+dz*(k+1)/spots,0,.21)
      const door=(!f&&k===Math.floor(spots/2)),y=f*H
      const skirt=door?0:1.41,cap=door?H-3.32:1.32
      const o=section('wall',y+H-cap/2,cap)
      o.overhead=true;fill(o,'libStone')
      add(o,'libStone',white,0,cap/2-.13,.16,w+.17,.26,.47)
      add(o,'libStone',white,w/2+.077,cap/2-H/2,.18,.42,H,.45)
      if(door){
        add(o,'libRust',white,0,-cap/2,.81,w,.25,1.93)
        continue
      }
      const low=section('wall',y+skirt/2,skirt)
      fill(low,'libRust')
      const h=H-cap-skirt
      const g=section('window',y+skirt+h/2,h,.089)
      g.sill=low;g.lintel=o;glazing(g,6)
    }
  }
}
