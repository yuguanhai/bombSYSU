import * as T from 'three'
import {V,Q,paint,seeded,weather} from './graphics.js'
import {facadeKit,cladding} from './library.js'
import {courtMaterials,administration,adminEntry,linkBase} from './axis-court.js'
const pi=Math.PI,white=0xe8e5d8,dark=0x294a4a,edge=0xb2b4ab

export function axisMaterials(m){
  courtMaterials(m)
  m.axisClay=cladding(0xda865f,3.05,14,30,0x3a211c)
  m.axisStone=cladding(0xe3d5ba,3.5,2,4,0x201d1a)
  m.axisSign=new T.MeshStandardMaterial({map:paint(1024,242,(g,w,h)=>{
    g.fillStyle='#ddccae';g.fillRect(0,0,w,h)
    g.strokeStyle='#a88052';g.lineWidth=8;g.strokeRect(10,9,w-20,h-18)
    g.strokeStyle='#efdeaf';g.lineWidth=6;g.strokeRect(15,14,w-31,h-28)
    g.textAlign='center';g.textBaseline='middle';g.font='bold 161px KaiTi,STKaiti,serif'
    g.shadowColor='#7f5c35';g.shadowBlur=6;g.shadowOffsetY=3
    const word='學大山中立國'
    for(let i=0;i<6;i++){
      g.save();g.translate((i+.5)*152+56,125);g.rotate(.061*Math.sin(5*i))
      g.fillStyle='#8d261b';g.fillText(word[i],0,0);g.restore()
    }
    weather(g,w,h,8600)
  }),roughness:.77})
  const lettering=(large,small)=>{
    const map=paint(768,252,(g,w,h)=>{
      g.textAlign='center';g.textBaseline='middle'
      g.font='bold 153px KaiTi,STKaiti,serif';g.fillStyle=small?'#114b3e':'#ffcf64'
      g.fillText(large,w/2,small?98:128,709)
      g.font='bold 41px Georgia';g.fillText(small,w/2,214,707)
    })
    return new T.MeshStandardMaterial({map,alphaTest:.36,roughness:.6,emissive:small?0x061414:0x392a0f})
  }
  m.axisLetters=lettering('中 山 大 学','SUN YAT-SEN UNIVERSITY')
  // The dial has black numerals outside the name and hands.
  m.axisClock=new T.MeshStandardMaterial({map:paint(512,512,g=>{
    g.translate(256,256)
    g.fillStyle='#edf2ec';g.strokeStyle='#163237';g.lineWidth=11
    g.beginPath();g.arc(0,0,249,0,2*pi);g.fill();g.stroke()
    g.lineWidth=3;g.beginPath();g.arc(0,0,153,0,2*pi);g.stroke()
    g.textBaseline='middle';g.textAlign='center';g.fillStyle='#172f35'
    g.font='bold 45px Georgia,serif'
    for(let k=0;k<60;k++){
      const a=k*pi/30
      g.save();g.rotate(a)
      if(k%5===0)g.fillRect(-4,-242,8,21)
      else g.fillRect(-2,-242,4,10)
      g.restore()
      if(k%5===0)g.fillText(String(k/5||12),192*Math.sin(a),-192*Math.cos(a))
    }
    g.font='bold 41px KaiTi,serif';g.fillText('中山大学',0,-81)
    g.font='bold 32px Georgia';g.fillText('1924',0,92)
    for(const [a,w,l] of [[-pi*.31,16,118],[pi*.3,10,171]]){
      g.save();g.rotate(a);g.fillRect(-w/2,-l,w,l+28);g.restore()
    }
    g.beginPath();g.arc(0,0,17,0,2*pi);g.fill()
  }),alphaTest:.5,roughness:.66,emissive:0x161919})
}

// The inscription reads right-to-left from the northern approach.
function arch(s,b){
  const stone=0xfcf6ea,shade=0xdfcfb3,bright=0xfffaeb
  const posts=[[],[]],xs=[-12.03,-8.31,-3.36,3.36,8.31,12.03]
  const add=(o,m,c,x,y,z,w,h,d,q=Q(),shape='box')=>s.batch.add(o,m,c,V(w,h,d),V(x,y,z),q,shape)
  for(let row=0;row<2;row++){
    const sign=row?1:-1,z=b.cz+sign*.995
    for(const [i,x] of xs.entries()){
      const rank=Math.min(i,5-i),h=[9.13,9.97,10.7][rank],w=[.83,.94,1.09][rank]
      const o=s.fixed('post',0,V(b.cx+x,h/2,z),V(w,h,.96),Q())
      o.bases=[];o.finish='cast';posts[row].push(o)
      const box=(c,X,Y,Z,W,H,D,q=Q(),shape='box')=>add(o,'axisStone',c,X,Y-h/2,sign*Z,W,H,D,q,shape)
      box(stone,0,h/2,0,w,h,.97)
      box(shade,0,.2,.17,w+.31,.4,1.5)
      box(stone,0,1.02,.79,w*.78,1.9,.74)
      box(stone,0,1.27,1.079,w*.665,1.85,.42,Q(-.285*sign))
      box(bright,0,2.09,.74,w*.79,.14,.7)
      for(let j=0;j<3;j++){
        const x=(j%2?1:-1)*w*.082,dy=.47*(j-1)
        box(shade,x,1.34+dy,1.306-.293*dy,w*.392,.105,.395,Q(sign*(pi/2-.285)),'cylinder')
        box(bright,x,1.355+dy,1.345-.293*dy,w*.275,.104,.281,Q(sign*(pi/2-.285)),'cylinder')
      }
      for(const k of [-1,1]){
        box(shade,w*k*.315,1.1,1.14,.058,1.5,.09,Q(-.196*sign))
        for(let j=0;j<6;j++){
          const a=.23*j
          box(stone,k*(w/2+.065+j*.065),h-1.38+.6*(1-Math.cos(a)),0,.18,.19,.76,Q(0,0,a*k))
        }
        box(shade,k*(w/2+.448),h-1.025,0,.206,.28,.78,Q(0,0,-.38*k))
      }
      for(const y of [2.4,5.79,h-1.17,h-.38])box(shade,0,y,0,w+.031,.03,.981)
      box(bright,0,h-.615,0,w+.16,.48,1.132)
      for(let d=-2;d<=2;d++)box(shade,d*w*.183,h-.62,.57,.087,.247,.037,Q(0,0,.87))
      box(shade,0,h-.32,0,w+.238,.12,1.193)
      box(stone,0,h-.162,0,w+.092,.224,1.052)
      box(shade,0,h+.035,0,w*.705,.134,.791)
      box(stone,0,h+.233,0,w*.615,.284,.654,Q(),'cylinder')
      box(stone,0,h+.42,0,w*.76,.24,.78,Q(pi),'cone')
      box(bright,0,h+.686,0,w*.765,.362,.78,Q(),'cone')
    }
    for(let i=0;i<5;i++){
      const a=posts[row][i],p=posts[row][i+1],y=[6.85,7.21,7.56,7.21,6.85][i],w=xs[i+1]-xs[i]-(a.s.x+p.s.x)/2-.026
      const o=s.fixed('wall',0,V(b.cx+xs[i]+a.s.x/2+w/2+.013,y,z),V(w,2.08,.715),Q())
      o.corners=[a,p];o.overhead=true;o.finish='cast'
      add(o,'axisStone',stone,0,0,0,w,2.08,.715)
      for(let dy of [-1,1]){
        add(o,'axisStone',bright,0,dy*.923,0,w,.203,.927)
        add(o,'axisStone',shade,0,dy*.805,sign*.377,w,.064,.064)
        add(o,'axisStone',shade,dy*(w*.5-.126),0,sign*.374,.067,1.55,.039)
        for(let k=0;k<5;k++)add(o,'axisStone',k%2?shade:stone,dy*(w*.5-.14-.136*k),-1.42+.074*k,0,.275,.83-.14*k,.58)
      }
      if(i===2)add(o,'axisSign',0xffffff,0,0,.385*sign,w-.119,1.48,1,Q(0,sign===1?0:pi),'plane')
    }
  }
  for(let i=0;i<6;i++){
    const a=posts[0][i],p=posts[1][i]
    const o=s.fixed('wall',0,V(a.p.x,[6.83,7.23,7.55,7.55,7.23,6.83][i],b.cz),V(.94,1.71,.717),Q(0,pi/2))
    o.corners=[a,p];o.overhead=true;o.finish='cast'
    add(o,'axisStone',shade,0,0,0,1.054,1.71,.717)
  }
}

function slit(kit,panel,at,level){
  const {add}=kit,H=panel.s.y,w=level===0?1.76:1.03,z=panel.s.z/2
  for(const k of [-1,1]){
    add(panel,'libStone',white,at+k*w,0,z+.083,.22,H,.2)
    add(panel,'libStone',white,at,1.26*k,z+.075,w*2,.229,.2)
  }
  add(panel,'glass',0x83979b,at,0,z+.042,w*2-.12,2.36,.04)
  add(panel,'metal',dark,at,.677,z+.076,w*2,.118,.101)
  add(panel,'metal',dark,at,0,z+.076,.071,2.36,.093)
}

function tower(kit,b){
  const {add,fixed,fill}=kit,x=-133.64,z=-165.965,h=b.H*b.levels,f=b.levels-1
  const plates=[],shafts=[],arches=[]
  const stem=(X,Y,Z,W,H,D,q=Q())=>{
    const o=fixed('wall',f,V(x+X,h+Y,z+Z),V(W,H,D),q)
    o.overhead=true;o.finish='cast';return o
  }
  // Keep the tower's upper sections attached to their actual bearings.
  function rests(o,p,q=p){
    o.top=p;o.corners=[q];return o
  }
  const offset=b.H+1.05
  for(let i=0;i<4;i++){
    const a=pi*.5*i,sin=Math.sin(a),cos=Math.cos(a)
    const base=stem(sin*4.46,b.H/2,cos*4.46,8.76,b.H,.38,Q(0,a))
    fill(base,'axisClay');slit(kit,base,0,6)
    add(base,'libStone',white,0,b.H/2-.12,.21,9.43,.21,.128)
    for(const side of [-1,1])add(base,'libStone',white,side*1.063,-.03,.221,.161,b.H,.153)
    const front=rests(stem(sin*4.464,b.H+2.235,cos*4.464,8.76,4.47,.38,Q(0,a)),base)
    fill(front,'axisClay')
    plates.push(front)
    add(front,'axisLetters',0xffffff,0,.56,.214,6.42,2.476,1,Q(),'plane')
    const head=stem(sin*4.46,offset+11.39,cos*4.46,8.75,.88,.38,Q(0,a))
    fill(head,'axisClay')
    arches.push(head)
    add(head,'libStone',white,0,-.456,.122,9.37,.092,.26)
    const p=stem(Math.sign(Math.sin(a+.785))*3.95,offset+7.15,Math.sign(Math.cos(a+.785))*3.95,1.373,7.51,1.373)
    fill(p,'axisClay');shafts.push(p)
    const g=rests(stem(sin*3.75,offset+5.42,cos*3.75,6.379,3.97,.24,Q(0,a)),front,p)
    fill(g,'libJade')
    add(g,'libStone',white,0,2.03,0,6.61,.749,1.42)
    add(g,'libStone',white,0,-1.91,0,6.61,.315,1.42)
    for(let j=-4;j<=4;j++)add(g,'metal',edge,j*.711,0,.164,.061,3.73,.11)
    for(const y of [-.68,.65])add(g,'metal',edge,0,y,.162,6.61,.081,.108)
    for(const side of [-1,1])add(g,'libStone',white,side*2.67,2.198,.13,.125,1.68,.14)
    add(g,'metal',0x30494c,0,.19,.827,4.15,.16,4.15,Q(pi/2),'cylinder')
    add(g,'axisClock',0xffffff,0,.19,.921,4.1,4.1,1,Q(),'plane')
  }
  for(let i=0;i<4;i++){
    rests(shafts[i],plates[i],plates[(i+1)%4])
    rests(arches[i],shafts[i],shafts[(i+3)%4])
  }
  let drum
  for(let i=0;i<3;i++){
    const low=[7.63,11.72,14.16][i],high=[11.72,14.16,16.59][i]
    const r=[2.76,2.77,1.884][i],d=high-low,p=stem(0,offset+low+d/2,0,r*1.41,d,r*1.41)
    drum=rests(p,drum||plates[0],drum||plates[2])
    add(p,'libJade',0xc4cddb,0,0,0,r*2,d,r*2,Q(),'cylinder')
    for(let j=0;j<28;j++){
      const a=j*pi/14
      add(p,'metal',0xd3c4ad,r*Math.sin(a),0,r*Math.cos(a),.091,d,.078,Q(0,a))
    }
    for(let j=0;j<6;j++)add(p,'metal',0xe8e7de,0,d*(j/5-.5),0,r*2+.16,.088,r*2+.16,Q(),'cylinder')
  }
}

export function axis(s,b,tiles){
  if(!b.id)return arch(s,b)
  const kit=facadeKit(s,b,tiles)
  const {add,strip}=kit
  if(b.id===40)return administration(kit,b,tiles)
  function cover(o,m,c=0xffffff){
    o.finish=m
    add(o,m,c,0,0,0,o.s.x+.309,o.s.y,o.s.z)
  }
  const {id,levels,H}=b,R=seeded(1007+id)
  if(id===41)tower(kit,b)
  for(const ring of b.rings)for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz)
    if(L<.62)continue
    const court=ring!==b.rings[0]
    const shaft=id===41&&!court&&i>=25&&i<=27
    const cuts=shaft?i===25?[0,4.24,L-9.42,L]:i===27?[0,9.42,L]:[0,L]:null
    const n=cuts?cuts.length-1:Math.max(1,Math.round(L/(court?3.9:4.52)))
    for(let k=0;k<n;k++){
      const t=cuts?cuts[k]/L:k/n,u=cuts?cuts[k+1]/L:(k+1)/n
      const x0=x+dx*t,z0=z+dz*t,x1=x+dx*u,z1=z+dz*u,px=(x0+x1)*.5
      const stem=shaft&&px<-128.65
      const curve=id===41&&!court&&i>=28&&i<=36
      const garden=px>-75
      for(let f=0;f<levels;f++){
        const y=f*H,roof=f===levels-1
        const {w,section}=strip(f,x0,z0,x1,z1,.147,.334)
        const upperGate=i===9&&f>=linkBase
        const lowerGate=!f&&(id===72&&i===25&&k===2||id===41&&i===23&&k===1)
        if(!court&&(upperGate||lowerGate)){
          if(!(upperGate&&id===72&&k))adminEntry(kit,b,f,x0,z0,upperGate?X:x1,upperGate?Z:z1,upperGate)
          continue
        }
        const meetsLink=!court&&f>=linkBase-1&&(id===41?i>=6&&i<=22:i<=9||i>=26)
        const threshold=meetsLink ? .248 : 0
        if(stem||w<1.73||!curve&&!court&&(i===12||i===16)&&!garden){
          const panel=section('wall',y+(H-threshold)/2,H-threshold)
          cover(panel,'axisClay')
          if(stem)slit(kit,panel,0,f)
          if(stem?roof:f%2===0||roof)add(panel,'libStone',white,0,H/2-.087,.138,w+.32,.175,.118)
          continue
        }
        const portico=!court&&(id===72&&i===10||id===41&&i===3)
        if(portico){
          const end=k===0||id===72&&k===n-1
          const height=H-(roof?1.84:0)
          const col=strip(f,x0,z0,x1,z1,.147,end?.334:L*(u-t)-.55).section('wall',y+height/2,height-.028,end?2.45:.522,end?1.62:2.048)
          col.finish=end?'axisClay':'libStone'
          if(end){
            add(col,'axisClay',0xfffaee,0,0,0,w+.13,height,2.96)
            add(col,'libJade',0xa9b6b7,0,0,1.496,1.37,height,.073)
            for(const side of [-1,1])add(col,'libStone',white,side*.71,0,1.53,.14,height,.116)
          }else{
            add(col,'libStone',0xfffdf1,0,0,0,.63,height,.63,Q(),'cylinder')
            if(!f)add(col,'cast',edge,0,-1.79,0,.82,.46,.82,Q(),'cylinder')
          }
          if(roof){
            const beam=section('wall',y+H-.598,2.43,2.48,1.604)
            beam.overhead=true;cover(beam,'axisClay')
            add(beam,'libStone',white,0,1.235,0,w+.36,.144,2.944)
            for(let j=-1;j<=1;j++)add(beam,'metal',0x4f4237,j*.89,.027,1.39,.394,.42,.062)
          }
        }
        const lounge=curve&&!f&&i===32&&k===Math.floor(n/2)
        const gate=lounge||!f&&!court&&(id===72&&i===15||id===41&&i===3)&&k===Math.floor(n/2)
        const arcade=gate
        const pale=portico||curve&&f>0||court
        const foot=curve&&pale?.77:pale?.97:1.08,cap=arcade?.72:roof?.61:curve&&pale?.63:.81
        const head=section('wall',y+H-(cap+threshold)/2,cap-threshold);head.overhead=true
        cover(head,'axisClay')
        const crown=roof?white:pale?0xe9e6dc:0xd8c4a9
        add(head,'libStone',crown,0,cap/2-.13,.134,w+.28,.263,.211)
        if(roof){
          add(head,'libStone',white,0,cap/2+.097,.19,w+.283,.344,curve?1.45:.78)
          for(let j=-1;j<=1;j++)add(head,'metal',edge,w*j/3,cap/2+.74,-.17,.056,1.03,.052)
          for(const h of [.62,1.28])add(head,'metal',edge,0,cap/2+h,-.17,w+.269,.063,.063)
          if(curve){
            // Screened plant and the continuous recessed clerestory over
            // the curved gallery sit behind the pale projecting cornice.
            add(head,'libStone',white,0,cap*.5+.286,-.945,w+.34,.37,3.32)
            if(i===29||i===34||i===36){
              add(head,'axisClay',0xffffff,0,cap*.5+1.44,-3.69,w*.77,2.9,4.6)
              add(head,'libStone',white,0,cap*.5+2.957,-3.69,w*.77+.17,.124,4.85)
              add(head,'blind',0x7d8687,0,cap*.5+1.2,-1.37,w*.57,1.26,.076)
            }
          }
        }
        if(pale||!f&&!curve){
          add(head,'libStone',pale?white:0xc9b99e,w/2+.06,(cap-H)*.5,.24,pale?.51:.35,H,pale?.65:.427)
          if(curve){
            add(head,'libStone',white,-w/2+.383,(cap-H)*.5,.385,.52,H,.903)
            add(head,'libStone',white,0,(cap-H)*.5,.34,.426,H,.86)
            add(head,'libStone',white,-.397,(cap-H)*.5,.34,.23,H,.86)
            add(head,'libStone',white,w/2+.06,(cap-H)*.5,.56,.521,H,.573)
            if(roof)add(head,'libStone',white,0,cap*.5-.51,.34,w+.32,.15,.69)
          }
        }else if(f&&!curve){
          add(head,'axisClay',0xffffff,w/2+.165,(cap-H)*.5,.129,.386,H,.147)
        }
        if(arcade){
          if(gate){
            add(head,'metal',dark,0,-cap/2,1.34,w+.34,.183,2.85)
            if(k===Math.floor(n/2))add(head,lounge?'lakesideDining':'plaque'+id,0xffffff,0,.02,.19,w,.61,1,Q(),'plane')
          }
          continue
        }
        const sill=section('wall',y+foot/2,foot)
        cover(sill,'axisClay',court?0xe4c6b3:0xffffff)
        add(sill,'libStone',crown,0,foot/2-.087,.166,w,.173,.278)
        const h=H-cap-foot,g=section('window',y+foot+h/2,h,.086)
        g.sill=sill;g.lintel=head
        cover(g,'libJade',R()<.63?0xd0dbe0:0x9ca5a7)
        if(!pale)for(const sign of [-1,1]){
          add(g,'axisClay',0xffffff,(w*.5-.39)*sign,0,.114,.845,h,.184)
          add(g,'libStone',white,(w*.5-.802)*sign,0,.16,.113,h,.187)
        }
        const ww=pale?w:w-1.64
        for(let j=-2;j<=2;j++)add(g,'metal',dark,j*ww/4,0,.086,.058,h,.076)
        add(g,'metal',edge,0,h*.196,.085,ww,.045,.09)
        if(curve){
          for(let j=0;j<9;j++)add(sill,'metal',edge,(j/9-.5)*w,foot/2+.154,.433,.026,.57,.031)
          add(sill,'metal',edge,0,foot/2+.44,.43,w,.06,.07)
        }
      }
    }
  }
}
