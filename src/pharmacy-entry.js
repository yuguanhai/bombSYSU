import * as T from 'three'
import {V,Q,paint,seeded,weather} from './graphics.js'

// School of Pharmaceutical Sciences, block B. The school's homepage banner
// shows the silver vertical lettering and the slit between the two brick fins.
// The 2000s relocation photo on /history shows the narrow windows & drum.
const clay=0xc98368,ivory=0xf4f0df,frame=0x32434a,grey=0xb8b7b0
const dark=0x475355,cream=0xede9de,steel=0xcdd4d1,white=0xffffff
const flat=Q(-Math.PI/2)
export function pharmacyMaterials(m){
  const words='SCHOOL OF PHARMACEUTICAL SCIENCES'
  for(const [i,word] of [...'药学院'].entries()){
    // Each sign segment stays on its own storey, including the shadow and
    // the part of the English inscription on that level.
    const map=paint(448,512,(g,w,h)=>{
      const metal=g.createLinearGradient(0,0,240,h)
      for(const [p,c] of [[0,'#fffffc'],[.43,'#b8c0c4'],[.53,'#f3f6f7'],[1,'#a3afba']])metal.addColorStop(p,c)
      g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
      g.font='bold 313px "Microsoft YaHei",sans-serif'
      g.shadowColor='#41241d';g.shadowOffsetX=5;g.shadowOffsetY=10;g.shadowBlur=7
      g.fillStyle='#4a4c50';g.fillText(word,181,267)
      g.shadowBlur=0;g.shadowOffsetX=0;g.shadowOffsetY=0
      g.fillStyle=metal;g.strokeStyle='#fefefe';g.lineWidth=2
      g.strokeText(word,178,257);g.fillText(word,178,257)
      g.translate(401,256);g.rotate(Math.PI/2)
      g.font='bold 54px Arial';g.translate(512*(1-i),0);g.scale(1478/g.measureText(words).width,1)
      g.fillStyle='#39434a';g.fillText(words,5,5)
      g.fillStyle='#ebeeec';g.fillText(words,0,0)
    })
    m['phLetter'+i]=new T.MeshStandardMaterial({map,roughness:.43,metalness:.2,alphaTest:.29,envMap:m.clouds,envMapIntensity:.45})
  }
  const plate=(w,h,fn)=>new T.MeshStandardMaterial({map:paint(w,h,(g,w,h)=>{
    const t=g.createLinearGradient(0,0,w,h)
    for(const [p,c] of [[0,'#b29d69'],[.2,'#e6d4a3'],[.57,'#fff3c6'],[1,'#b1935c']])t.addColorStop(p,c)
    g.fillStyle=t;g.fillRect(0,0,w,h)
    g.strokeStyle='#8d794c';g.lineWidth=3;g.strokeRect(8,8,w-16,h-16)
    g.textAlign='center';g.fillStyle='#133736';fn(g,w,h)
    weather(g,w,h,2400)
  }),roughness:.49,metalness:.22})
  m.phPlaque=plate(1152,192,(g,w)=>{
    g.font='bold 105px "KaiTi","SimSun",serif'
    g.fillText('中山大学  药学院',w/2,115,w-60)
    g.font='bold 33px Arial';g.fillText('SCHOOL OF PHARMACEUTICAL SCIENCES',w/2,165,w-75)
  })
  m.phAddress=plate(384,200,(g,w)=>{
    g.font='bold 66px "Microsoft YaHei",sans-serif';g.fillText('兰园1号',w/2,89)
    g.font='bold 61px "Microsoft YaHei",sans-serif';g.fillText('B 座',w/2,163)
  })
  m.phGuide=new T.MeshLambertMaterial({map:paint(800,124,(g,w,h)=>{
    g.fillStyle='#0c423d';g.fillRect(0,0,w,h)
    g.textAlign='center';g.fillStyle='#fdfdf7';g.font='bold 51px "Microsoft YaHei"'
    g.fillText('↑  中  庭',195,66);g.fillText('接 待 处  →',588,66)
    g.font='24px Arial';g.fillText('Courtyard',197,106);g.fillText('Reception',573,106)
    g.fillStyle='#d1ceb6';g.fillRect(390,15,2,h-30)
  })})
  m.phGlass=new T.MeshStandardMaterial({map:paint(300,512,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h)
    for(const [p,c] of [[0,'#223037'],[.09,'#a2bbc3'],[.41,'#87a6af'],[.81,'#49646b'],[1,'#1c3939']])a.addColorStop(p,c)
    g.fillStyle=a;g.fillRect(0,0,w,h)
    g.fillStyle='#cdd1c029';g.fillRect(4,118,142,303)
    for(let i=118;i<423;i+=9){g.fillStyle='#132f392e';g.fillRect(4,i,142,3)}
    for(const [color,offset] of [['#b2c1c2',3],['#162d32',0]]){
      g.fillStyle=color
      for(const x of [0,146,293])g.fillRect(x+offset,0,8,h)
      for(const y of [0,103,418,502])g.fillRect(0,y+offset,w,11)
    }
    weather(g,w,h,2400)
  }),roughness:.26,metalness:.26,envMap:m.clouds,envMapIntensity:.76})
}

// Extend the flagstone forecourt to the north kerb of Guhe South Road.
// The planted beds leave an open path between both entrances.
export function pharmacyGround(m,box,block){
  const R=seeded(10307)
  m.phPaving=new T.MeshStandardMaterial({map:paint(640,640,(g,w,h)=>{
    const greys=['#bcb9ae','#cac7bd','#cccac0','#c3c2b9','#bfbbb2']
    for(let j=0;j<8;j++)for(let i=0;i<6;i++){
      g.fillStyle=greys[Math.floor(R(0,5))];g.fillRect(i*w/6,j*h/8,108,81)
      g.strokeStyle='#918e86';g.lineWidth=2;g.strokeRect(i*w/6,j*h/8,w/6,h/8)
      g.strokeStyle='#d7d6cd';g.lineWidth=1;g.strokeRect(i*w/6+2,j*h/8+2,w/6-4,h/8-4)
    }
    weather(g,w,h,34000)
  }),roughness:.92})
  for(let i=0;i<6;i++)for(let j=0;j<2;j++)
    box('phPaving',white,188.08+i*5.4,.029,-500.04+j*6.16,5.4,6.16,1,flat,'plane')
  for(const x of [195.82,211.97]){
    box('cast',dark,x,.035,-496.88,.26,.026,11.97)
    box('cast',grey,x+.29,.04,-496.88,.21,.023,11.97)
  }
  for(const z of [-496.52,-491.8])box('cast',dark,203.89,.042,z,15.9,.024,.23)
  for(const x of [192.02,215.35]){
    block(x,.285,-495.34,3.8,.57,2.13)
    box('cast',dark,x,.247,-495.34,3.67,.46,2.04)
    box('cast',grey,x,.495,-495.34,3.83,.13,2.16)
    box('solid',0x574435,x,.576,-495.34,3.51,.059,1.86)
    for(let i=-2;i<=2;i++)for(let j of [-1,1]){
      const a=x+i*.679,z=-495.34+j*.412
      box('hedge',j<0?0x718c41:0x849752,a,R(.69,.79),z,.92,R(.52,.68),.97,Q(0,R(-.4,.4)),'rock')
      if(j>0)for(let v of [-1,1])box('solid',i%2?0xc65065:0xf2bea0,a+v*.138,.942,z+.156,.19,.17,.21,Q(),'rock')
    }
  }
}

export function pharmacyEntry({s,b,edge,tiles,add,columns}){
  const {e,ri,normal,L,ux,uz}=edge,{levels,H}=b
  if(ri||!(e===2||e>=6&&e<=24||e===36))return false
  const south=e===13,side=e===2,tower=e===7||e===11,slot=e===9
  const narrow=e===14||e===36,round=e>=15&&e<=24
  const count=south||side?5:e===6?6:e===14?15:e===36?23:1
  const w=L/count,q=Q(0,normal),last=levels-1
  const point=(u,y,d)=>V(edge.x+ux*u-uz*d,y,edge.z+uz*u+ux*d)
  // Derive all support links from the nearest real slab. Both near and far
  // construction follow the same order, including the entrance steps.
  function member(kind,f,u,y,d,width,height,depth){
    const p=point(u,f*H+y,d)
    const distance=o=>(o.p.x-p.x)**2+(o.p.z-p.z)**2
    const i=tiles[f].reduce((a,t,i)=>distance(t)<distance(tiles[f][a])?i:a,0)
    const top=tiles[f][i],base=tiles[f-1]?.[i]
    const corners=top.pillars.slice().sort((a,b)=>distance(a)-distance(b)).slice(0,2)
    return Object.assign(s.fixed(kind,f,p,V(width,height,depth),q),{top,base,corners})
  }
  if(south){
    // Recessed lobby, with a ceiling-mounted directory, a reception counter
    // on the right and an unobstructed line through to the inner court.
    const guide=member('wall',0,L/2,2.81,-3.02,3.28,.504,.132)
    guide.finish='cast';guide.overhead=true
    add(guide,'metal',dark,0,0,0,3.33,.545,.133)
    add(guide,'phGuide',white,0,0,.072,3.28,.504,1,Q(),'plane')
    for(const t of [-1,1])add(guide,'metal',grey,t*1.32,.603,0,.041,.808,.041)
    for(const tile of tiles[0]){
      const {x,z}=tile.p
      if(x<195||x>214||z> -504||z< -519)continue
      for(const t of [-1,1]){
        add(tile,'metal',grey,0,-.158,t*1.65,2.14,.077,.419)
        add(tile,'solid',0xfff8dc,0,-.204,t*1.65,2.09,.024,.367)
      }
    }
    const desk=member('wall',0,L/2+3.029,.526,-4.66,2.61,1.052,.804)
    desk.finish='cast'
    add(desk,'acStone',dark,0,0,0,2.61,1.052,.804)
    add(desk,'metal',0xb89155,0,.28,.406,2.615,.074,.032)
    add(desk,'acStone',ivory,0,.526,0,2.72,.113,.923)
    add(desk,'phPlaque',white,0,0,.413,1.91,.324,1,Q(),'plane')
    add(desk,'metal',frame,.24,.74,0,.061,.328,.078)
    add(desk,'metal',dark,.24,.936,0,.661,.375,.074)
    for(const t of [-1,1]){
      const pot=member('wall',0,L/2+t*1.98,.297,-1.07,.48,.594,.48)
      pot.finish='cast'
      add(pot,'cast',0x985b3e,0,0,0,.53,.594,.53,Q(),'cylinder')
      add(pot,'acStone',0xc98368,0,.257,0,.593,.089,.593,Q(),'cylinder')
      add(pot,'solid',0x40342a,0,.309,0,.517,.026,.517,Q(),'cylinder')
      for(let j=0;j<9;j++){
        const a=6.283*j/9
        add(pot,'hedge',j%2?0x608340:0x435f30,.203*Math.sin(a),.72+.05*(j%3),.203*Math.cos(a),
          .221,.844,.261,Q(.524*Math.cos(a),0,-.524*Math.sin(a)),'rock')
      }
    }
  }
  for(let k=0;k<count;k++){
    const u=w*(k+.5),p=point(u,0,0)
    let depth=.005
    for(const post of columns){
      const dx=post.x-p.x,dz=post.z-p.z,offset=ux*dz-uz*dx
      if(offset>-.35&&offset<.46&&Math.abs(dx*ux+dz*uz)<w/2+.15)depth=Math.max(depth,offset+.34)
    }
    const seam=(k===0||k===count-1)?.46:.035
    for(let f=0;f<levels;f++){
      const wall=(lo,h)=>member('wall',f,u,lo+h/2,depth,w-seam,h,.19)
      const part=(o,mat,c,x,y,d,W,h,D,rot=Q(),shape='box')=>
        add(o,mat,c,x,f*H+y-o.p.y,d,W,h,D,rot,shape)
      const band=(o,c,y,h,d=.006,D=.25,W=w+.01)=>part(o,'acStone',c,0,y,d,W,h,D)
      const pier=(o,c,x,W,d,D)=>part(o,'acStone',c,x,H/2,d,W,H,D)
      const plane=(o,mat,c,x,y,z,W,h)=>part(o,mat,c,x,y,z,W,h,1,Q(),'plane')
      const window=(sill,lintel,lo,h,tint=0xa8bbc0,mat='phGlass')=>{
        const o=member('window',f,u,lo+h*.5,depth,w-seam,h,.075)
        o.sill=sill;o.lintel=lintel;o.finish='glass'
        add(o,mat,tint,0,0,0,w-.059,h,.079)
        return o
      }
      if(tower||e===8||e===10||e===12){
        const o=wall(0,H);o.finish='brick'
        band(o,clay,H/2,H,.011,.28,w+.027)
        if(!f)band(o,dark,.247,.494,.116,.247)
        if(f===last){
          band(o,clay,H+.481,.962,.011,.31)
          band(o,ivory,H+1.17,.418,.045,.43)
        }
        if(e===7&&f>=last-2)plane(o,'phLetter'+(last-f),white,0,H*.52,.267,w-.24,H-.036)
        if(e===11&&!f){
          part(o,'metal',dark,0,1.73,.21,1.25,.714,.16)
          plane(o,'phAddress',white,0,1.73,.299,1.19,.64)
        }
        continue
      }
      const door=(south||side)&&!f&&k===2
      const grid=narrow&&k%8!==7&&f>0&&f<4
      const crown=narrow||round
      const low=door?0:slot?.13:south&&!f?.41:south||side?.29:grid?.34:e===6?.83:crown&&f===last?.81:.69
      const high=door?.96:south&&f===last?1.97:slot?.11:grid?.51:crown&&f===last?.66:.37
      const h=H-low-high
      const head=wall(H-high,high);head.overhead=true;head.finish='cast'
      const tint=slot?frame:grid||e===6||f===last||side?clay:cream
      band(head,tint,H-high*.5,high,.012,.23)
      if(!door){
        const foot=wall(0,low);foot.finish='cast'
        band(foot,tint,low*.5,low)
        const lit=f===0&&k%3===1&&!slot&&!south
        const glass=window(foot,head,low,h,lit?0xe2d7b5:[0xcad3d0,0xafc5c8,0xd9e1dc,0xb6c4c0][(f+3*k)%4],
          lit?'acLit':'phGlass')
        if(south||side||slot){
          pier(head,frame,-w*.5,.085,.08,.132)
          part(glass,'metal',frame,0,low+h*.5,.058,.056,h,.091)
          part(glass,'metal',dark,0,low+h*.792,.063,w,.075,.081)
          if(south&&!f){
            part(glass,'metal',steel,0,1.48,.082,w,.091,.034)
            for(const x of [-1,1])part(glass,'metal',steel,x*.18,1.62,.138,.049,.79,.128)
          }
        }
        if(slot&&f===last)band(head,grey,H+.42,.84,-.05,.23)
        if(grid){
          // The red window frames are deep reveals, in groups of seven.
          const border=k%8===0||k%8===6
          for(const t of [-1,1]){
            const W=border&&((k%8===0)===(t===-1))?.87:.51
            pier(head,clay,t*(w-W)*.5,W,.254,.69)
          }
          band(head,clay,H-.227,.454,.365,.49)
          band(foot,clay,.17,.34,.365,.49)
        }else if(crown&&f===last){
          const W=w*.373
          for(const t of [-1,1])pier(head,clay,t*(w-W)*.5,W,.452,.99)
          band(head,clay,H-high/2,high,.47,1)
          band(foot,clay,low/2,low,.47,1)
          band(foot,ivory,.084,.17,.53,1.13)
        }else if(crown){
          if((round&&(e===16||e===20))||(!round&&k%2===0)){
            part(head,'acStone',cream,-w/2,H/2,.343,.44,H,.44,Q(),'cylinder')
          }
          band(foot,grey,.087,.17,.16,.42)
        }else if(e===6){
          pier(head,clay,-w/2,.67,.178,.57)
          part(foot,'acGrille',0xa5a7a4,0,.409,.146,w-.73,.674,.097)
        }
      }
      if(f===last){
        const D=crown?1.16:.48
        band(head,ivory,H+.202,.403,D*.5-.09,D)
      }
      if(!south&&!side)continue
      if(!f){
        // The paired sensor leaves run on a separate track in doors.js.
        if(door){
          for(const t of [-1,1]){
            const x=t*(w/2-.081)
            part(head,'metal',frame,x,1.55,.117,.14,3.11,.189)
          }
          part(head,'metal',frame,0,3.073,.04,w,.115,.28)
        }
        if(south&&k>0&&k<4){
          const landing=member('wall',0,u,.175,1.754,w-.028,.35,3.049)
          landing.stair=true;landing.finish='cast'
          add(landing,'acStone',grey,0,0,0,w,.35,3.049)
          for(let i=0;i<2;i++){
            const height=.247-.108*i
            const step=member('wall',0,u,height/2,3.49+.396*i,w-.028,height,.389)
            step.stair=true;step.finish='cast'
            add(step,'acStone',grey,0,0,0,w,height,.39)
            add(step,'metal',dark,0,height*.5+.005,.163,w,.011,.032)
          }
        }
        if(south||k>0&&k<4){
          const depth=south?3.63:1.96
          const canopy=member('wall',0,u,3.53,.221+depth*.5,w-(k?.06:.26),.35,depth)
          canopy.overhead=true;canopy.finish='cast'
          add(canopy,'acStone',ivory,0,0,0,w,.35,depth)
          add(canopy,'metal',dark,0,.143,depth/2,w,.098,.12)
          for(const v of [-1,1]){
            add(canopy,'solid',0xffedbe,v*w*.25,-.189,.19,.26,.032,.26,Q(),'cylinder')
            add(canopy,'metal',grey,v*w*.25,-.189,.19,.37,.019,.37,Q(),'cylinder')
          }
          if(k===2){
            add(canopy,'metal',0x423e35,0,.066,depth*.5+.11,4.36,.814,.151)
            add(canopy,'phPlaque',white,0,.066,depth*.5+.193,4.23,.729,1,Q(),'plane')
          }
        }
      }
      if(!south)continue
      if(f===last){
        band(head,clay,H-1.02,2.03,1.24,2.73)
        band(head,ivory,H+.199,.405,1.47,2.77)
        const beam=member('wall',f,u,.246,1.53,w-(k?.06:.26),.48,2.59)
        beam.overhead=true;beam.finish='cast'
        add(beam,'acStone',cream,0,0,0,w,.48,2.61)
        add(beam,'acStone',clay,0,-.515,1.025,w,.57,.55)
        add(beam,'cast',ivory,0,-.867,.943,w,.133,.78)
        continue
      }
      if(k!==2){
        // Four continuous round columns in front of the recessed glass hall.
        // Each section has its own collision proxy and local support pair.
        const x=k<2?.96+k*4.917:L-.96-(4-k)*4.917
        const y0=f?0:k===1||k===3?.352:0,y1=f===last-1?H-.726:!f?3.34:H
        const d=2.268
        const col=member('wall',f,x,(y0+y1)/2,d,.644,y1-y0,.644)
        col.finish='cast'
        add(col,'acStone',ivory,0,0,0,.729,y1-y0,.729,Q(),'cylinder')
        if(f&&f<last-1){
          // Tie the projecting column back to the floor it is supported by.
          add(col,'acStone',cream,0,H*.5-.16,-1.154,.46,.319,2.246)
        }
        if(!f){
          add(col,'acStone',dark,0,-(y1-y0)/2+.218,0,.815,.436,.815,Q(),'cylinder')
          add(col,'cast',grey,0,-(y1-y0)/2+.466,0,.844,.066,.844,Q(),'cylinder')
          add(col,'acStone',ivory,0,H-.17-(y0+y1)/2,0,.729,.348,.729,Q(),'cylinder')
        }
      }
    }
  }
  return true
}
