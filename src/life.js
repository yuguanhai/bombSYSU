import * as T from 'three'
import {V,Q,seeded,paint,weather} from './graphics.js'
import {poolRoof} from './aquatics.js'
import {findStair,gallery,flights} from './dorm-court.js'

// Shared surface details for the living quarter and sports campus.
import {arenaMaterials,arena} from './arena.js'
export function lifeMaterials(m){
  arenaMaterials(m)
  const coat=(map,opts={})=>new T.MeshStandardMaterial({map,roughness:.81,...opts})
  const random=seeded(810)
  const label=(title,sub,background,ink='#fbf3d4')=>coat(paint(1024,176,(g,w,h)=>{
    g.fillStyle=background;g.fillRect(0,0,w,h)
    g.lineWidth=2;g.strokeStyle=ink;g.strokeRect(9,9,w-18,h-18)
    g.textAlign='center';g.fillStyle=ink
    g.font='bold 84px Microsoft YaHei';g.fillText(title,512,103,942)
    g.font='bold 26px Arial';g.fillText(sub,512,148,940)
    weather(g,w,h,1400)
  }))
  m.lifeSouth=label('中 山 大 学　东 校 园','SUN YAT-SEN UNIVERSITY    /    EAST CAMPUS','#15423e')
  m.lifeNorth=label('学一食堂　学二食堂','明德园 11 号楼　　北餐厅','#225448')
  m.lifeCanteen=label('学三食堂　学四食堂','至善园 11 号楼　　南餐厅','#225448')
  m.lifeMenu=coat(paint(640,448,(g,w,h)=>{
    g.fillStyle='#f5f2df';g.fillRect(0,0,w,h)
    g.fillStyle='#286450';g.fillRect(0,0,w,87)
    g.fillStyle='#f7f5ed';g.font='bold 47px Microsoft YaHei';g.fillText('食 堂 供 餐 时 间',118,61)
    g.fillStyle='#225747';g.font='bold 38px Microsoft YaHei'
    for(const [i,v] of ['早餐　 07:00 – 09:30','午餐　 11:00 – 13:00','晚餐　 17:00 – 19:00'].entries())g.fillText(v,114,155+i*86)
    g.fillStyle='#d6e1d6';g.fillRect(14,365,612,68);g.fillStyle='#245845'
    g.font='bold 32px Microsoft YaHei';g.fillText('珍 惜 粮 食　光 盘 行 动',107,410)
  }))
  m.lifeCentre=label('学 生 活 动 服 务 中 心','STUDENT ACTIVITY CENTRE','#804a31')
  m.lifeHall=label('中 山 大 学　体 育 馆','GYMNASIUM    /    EAST CAMPUS','#304344')
  m.poolTitle=label('游　泳　馆','SWIMMING   HALL','#12566a')
  m.lifeStand=label('东 校 园　田 径 场','ATHLETICS STADIUM','#224d43')
  for(let i=0;i<2;i++){
    m['lifeRoom'+i]=coat(paint(512,352,(g,w,h)=>{
      g.fillStyle='#ecebe3';g.fillRect(0,0,w,h)
      const glass=g.createLinearGradient(0,0,0,h)
      for(const [p,c] of [[0,'#203636'],[.4,'#61787a'],[.63,'#43595f'],[1,'#1b262a']])glass.addColorStop(p,c)
      for(const [x,W] of [[6,137],[149,116],[271,116],[393,113]]){
        g.fillStyle='#27363b';g.fillRect(x,5,W,61);g.fillRect(x,71,W,275)
        const height=x===6?219:180
        g.fillStyle=glass;g.fillRect(x+3,8,W-5,56);g.fillRect(x+3,74,W-6,height)
        if(x===6){
          g.fillStyle='#e3e6df';g.fillRect(x+2,298,W-5,46);g.fillStyle='#373b39';g.fillRect(x+116,203,12,6)
        }else{
          for(let j=0;j<(i?W*.74:W*.27);j+=4){
            g.fillStyle=(i?'rgba(236,205,167,':'rgba(194,211,218,')+random(.23,.76)+')'
            g.fillRect(x+j+4,83,4,170)
          }
          g.fillStyle='#dcded5';g.fillRect(x,257,W,91);g.fillRect(x,193,W,4)
          g.fillStyle='#babab4';g.fillRect(x,258,W,9)
        }
      }
      weather(g,w,h,5100)
    }),{metalness:.11,roughness:.44,envMap:m.clouds,envMapIntensity:.36})
    m['lifeWash'+i]=coat(paint(480,240,(g,w,h)=>{
      g.lineWidth=4;g.strokeStyle='#c3beb1'
      for(let j=0;j<3;j++){
        g.save();g.translate(j*154+83,8)
        g.beginPath();g.arc(0,4,8,Math.PI,Math.PI*2.5);g.lineTo(-49,43);g.lineTo(49,43);g.lineTo(0,13);g.stroke()
        g.fillStyle=(i?['#d8d1bf','#385478','#85756a']:['#6d8f9f','#f2efe8','#3f434a'])[j]
        g.beginPath()
        for(const [x,y] of [[-23,25],[0,39],[23,25],[65,47],[78,93],[46,99],[42,79],[45,195-j*17],[-44,195-j*17],[-41,76],[-48,98],[-78,89],[-65,45]])g.lineTo(x,y)
        g.closePath();g.fill();g.clip()
        for(let x=-54;x<52;x+=3){g.fillStyle='rgba(24,33,39,'+random(.04,.21)+')';g.fillRect(x,25,3,176)}
        g.restore()
      }
    }),{alphaTest:.38,side:T.DoubleSide})
  }
  m.lifeBar=coat(paint(512,136,(g,w,h)=>{
    for(let j=0;j<6;j++){
      g.fillStyle='#36494c';g.fillRect(0,j*25,w,7)
      g.fillStyle='#cbd2c9';g.fillRect(0,j*25,w,4)
    }
    for(let x=1;x<w;x+=101){g.fillStyle='#b8c4be';g.fillRect(x,0,6,h)}
  }),{alphaTest:.32,side:T.DoubleSide})
  m.lifeInfo=coat(paint(512,400,(g,w,h)=>{
    g.fillStyle='#234734';g.fillRect(0,0,w,h)
    g.fillStyle='#f0ecce';g.font='bold 38px Microsoft YaHei';g.fillText('服 务 公 告',27,49)
    for(let i=0;i<3;i++){
      const x=24+i*157
      g.fillStyle=['#e4f0e9','#e2d5c0','#f8f1de'][i];g.fillRect(x,72,141,300-i*17)
      g.fillStyle='#833728';g.fillRect(x+23,94,95,9)
      g.fillStyle='#5f625e'
      for(let k=0;k<17-i;k++)g.fillRect(x+9,129+11*k,random(44,119),3)
    }
    weather(g,w,h,4500)
  }))
  // Silvered glass and aluminium window tracks. The frame texture is attached
  // to the separate glass collider. A broken pane leaves a real aperture.
  for(let i=0;i<4;i++){
    m['lifeWindow'+i]=coat(paint(512,320,(g,w,h)=>{
      const n=i===3?6:4
      g.fillStyle=i===2?'#284543':'#c8cfcb';g.fillRect(0,0,w,h)
      for(let j=0;j<n;j++){
        const x=j*w/n+4,W=w/n-7
        const f=g.createLinearGradient(0,0,0,h)
        for(const [p,c] of [[0,'#162b34'],[.12,'#3c565e'],[.37,'#738b93'],[.72,'#455d60'],[1,'#1b3135']])f.addColorStop(p,c)
        g.fillStyle=f;g.fillRect(x,6,W,h-14)
        if(i===1&&j===2||i===0&&j===0){
          g.fillStyle='#c5c4b595';g.fillRect(x,78,W,229)
          for(let k=0;k<W;k+=6){g.fillStyle='rgba(53,49,39,'+random(.017,.28)+')';g.fillRect(x+k,78,4,229)}
        }
        if(i===2){
          g.fillStyle='#c1dfd189';g.fillRect(x,202,W,18)
          g.fillStyle='#b2dbd07c';g.fillRect(x,224,W,3)
        }
        if(i===3&&j%2){
          g.fillStyle='#d1c7b277';g.fillRect(x,23,W,170)
          g.fillStyle='#6e6e5b';for(let k=22;k<193;k+=6)g.fillRect(x,k,W,2)
        }
        g.fillStyle='rgba(16,26,27,.59)';g.fillRect(x,7,4,h-17);g.fillRect(x,78,W,6)
      }
      g.fillStyle=i===2?'#1d3834':'#c7c8bc';g.fillRect(0,70,w,7)
      g.fillStyle='#1e2a29';g.fillRect(0,h-6,w,6)
      weather(g,w,h,7000)
    }),{metalness:.24,roughness:.31,envMap:m.clouds,envMapIntensity:.46})
  }
  m.lifeRails=coat(paint(512,136,(g,w,h)=>{
    for(let i=0;i<=26;i++){
      g.fillStyle='#363f41';g.fillRect(i*w/26-2,4,4,128)
      g.fillStyle='#c7cec9';g.fillRect(i*w/26,4,2,128)
    }
    for(const y of [3,116,129]){g.fillStyle='#abb8b5';g.fillRect(0,y,w,6);g.fillStyle='#344443';g.fillRect(0,y+4,w,2)}
  }),{alphaTest:.38,side:T.DoubleSide,metalness:.36})
  m.lifeClad=coat(paint(512,320,(g,w,h)=>{
    g.fillStyle='#bfc2be';g.fillRect(0,0,w,h)
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      g.fillStyle='rgba(255,249,222,'+random(.1,.22)+')';g.fillRect(i*w/5,j*h/4,w/5,h/4)
      g.strokeStyle='#56595075';g.lineWidth=1.7;g.strokeRect(i*w/5,j*h/4,w/5,h/4)
    }
    for(let n=0;n<85;n++){
      g.fillStyle='rgba(45,47,46,'+random(.012,.067)+')';g.fillRect(random(0,w),0,random(1,5),random(0,235))
    }
    weather(g,w,h,13500)
  }))
  m.lifeTile=coat(paint(256,256,(g,w,h)=>{
    g.fillStyle='#f2f0e9';g.fillRect(0,0,w,h)
    g.strokeStyle='#bbb9ad88';g.lineWidth=.5
    for(let i=0;i<18;i++)for(let j=0;j<15;j++)g.strokeRect(w*i/18,h*j/15,w/18,h/15)
    weather(g,w,h,2400)
  }))
}

const pi=Math.PI,white=0xf7f5ee,bone=0xe3ddc7,green=0x215248,steel=0x334849,silver=0xb7bfba
const identity=Q()
function kit(s,b,tiles){
  const {H,id,levels}=b,R=seeded(419+id*13)
  const add=(o,m,c,x,y,z,w,h,d,q=identity,shape='box')=>s.batch.add(o,m,c,V(w,h,d),V(x,y,z),q,shape)
  const decal=(o,m,x,y,z,w,h)=>add(o,m,white,x,y,z,w,h,1,identity,'plane')
  const paintPiece=(o,m,c,w=o.s.x)=>{o.finish=m;add(o,m,c,0,0,0,w,o.s.y,o.s.z);return o}
  function contact(f,x,z){
    const dist=o=>(o.p.x-x)**2+(o.p.z-z)**2
    const row=tiles[f],top=row.reduce((a,o)=>dist(o)<dist(a)?o:a)
    return {top,base:top.below,corners:top.pillars.slice().sort((a,b)=>dist(a)-dist(b)).slice(0,2)}
  }
  // +Z in a local wall frame always faces outdoors, including inner courts.
  function bay(f,x,z,width,angle,edge=.075){
    const q=Q(0,angle),y=f*H,anchors=contact(f,x,z)
    function make(kind,lo,height,depth,offset=0,X=0,W=width,m=undefined,c=white){
      const p=V(X,y+lo+height/2,offset).applyQuaternion(q).add(V(x,0,z))
      const o=s.fixed(kind,f,p,V(Math.max(.08,W-edge),height,depth),q)
      Object.assign(o,anchors)
      if(m)paintPiece(o,m,c,W+.007)
      return o
    }
    // A tiled pier has its own contact and damage state below the lintel.
    function pier(X,z,w,d,h,material,tint,baseTint){
      const o=make('wall',.016,h-.042,d-.022,z,X,w+edge-.019)
      o.pier=true;o.finish=material
      add(o,material,tint,0,0,0,w,h,d)
      if(baseTint)add(o,'cast',baseTint,0,.385-h*.5,.004,w+.041,.771,d+.043)
      return o
    }
    return {f,x,z,w:width,a:angle,q,make,pier}
  }
  function ribbon(B,foot,cap,mat,color,glass,glassTint=white){
    const {w,make}=B
    const low=foot?make('wall',0,foot,.21,0,0,w,mat,color):null
    const high=make('wall',H-cap,cap,.22,0,0,w,mat,color);high.overhead=true
    const pane=make('window',foot,H-foot-cap,.082,0,0,w,glass,glassTint)
    pane.sill=low;pane.lintel=high
    return {low,high,pane}
  }
  function header(o,w,m='plaque'+id,canopy=1.45){
    const width=Math.min(4.26,w-.14),h=Math.min(.61,o.s.y*.75,width*.192)
    const z=canopy+.07
    add(o,'cast',bone,0,-o.s.y*.5+.037,canopy*.5,w+.035,.183,canopy+.12)
    add(o,'metal',green,0,-o.s.y*.5+.054,z,w+.08,.144,.073)
    add(o,'metal',green,0,.067,.141,width+.07,h+.05,.121)
    decal(o,m,0,.067,.208,width,h)
    add(o,'solid',0xfff2bf,0,-o.s.y*.5-.064,.58,width*.69,.032,.105)
  }
  function tube(o,m,c,x,y,z,r,h){add(o,m,c,x,y,z,r,h,r,identity,'cylinder')}
  function vent(o,w,x,y,z){
    const h=.58*w
    add(o,'metal',0xddd9cf,x,y,z,w,h,w*.4)
    decal(o,'cooler',x,y,z+w*.201,w,h)
  }
  return {s,b,id,levels,R,H,tiles,add,decal,paintPiece,contact,bay,ribbon,header,tube,vent}
}

// South entrance. Follow the measured oblique footprint; the small returns
// in the survey are the pilasters, so the glazing sits behind their faces.
function gatehouse(K){
  const {b,H,bay,ribbon,add,decal,tube,vent,tiles}=K
  const rot=Q(0,-b.angle)
  const center=V(-132.81,0,269.505).applyQuaternion(rot)
  const span=11.35,depth=2.96,cap=1.02
  const roof=tiles[0][0],inv=roof.q.clone().invert()
  const r=center.clone().sub(roof.p).applyQuaternion(inv)
  // The surveyed structural slab stops at the inner column line.
  // Continue its cover to the window heads before returning the fascia.
  add(roof,'cast',0xb4ad99,r.x,r.y+H-.074,r.z,span+.06,.217,depth+.06)
  add(roof,'metal',0x566e63,r.x,r.y+H+.064,r.z,span+.097,.064,depth+.125)
  for(let k=-7;k<=7;k++)add(roof,'metal',0x40574e,r.x+k*.764,r.y+H+.121,r.z,.046,.058,depth+.116)
  for(const face of [0,1,2,3]){
    const a=face*pi/2,side=face%2===1,outer=Q(0,a-b.angle)
    const widths=side?[depth]:face===0?[2.66,3.73,2.16,2.8]:[3.6,4.15,3.6]
    let cursor=-(side?depth:span)/2
    for(const [i,w] of widths.entries()){
      const d=(side?span:depth)/2
      const p=V(cursor+w*.5,0,d).applyQuaternion(outer).add(center)
      cursor+=w
      const A=bay(0,p.x,p.z,w,a-b.angle,.22)
      let high,low,pane
      const door=(!face&&i===2)||(face===2&&i===1)
      if(face===1){
        high=A.make('wall',0,H,.218,0,0,w,'brick',0xefa788)
        add(high,'cast',0xa29b8d,0,-H/2+.242,.116,w,.48,.154)
        vent(high,1.28,.23,.25,.392)
        tube(high,'metal',silver,-.65,0,.202,.093,H)
      }else{
        const f=door?0:.968
        ;({low,high,pane}=ribbon(A,f,cap,'lifeTile',0xf2f0e3,'lifeWindow2',door?0xaec2b7:0xffffff))
        if(low){
          add(low,'brick',0xeeb492,0,.07,.11,w,.818,.062)
          add(low,'cast',0x857f76,0,-f*.5+.113,.146,w,.226,.12)
          add(low,'cast',white,0,f*.5-.055,.18,w,.11,.365)
          if(!face&&i===1){
            add(low,'metal',green,0,.55,.384,w-.38,.064,.57)
            for(const u of [-1,1])add(low,'iron',steel,u*(w*.5-.38),.324,.322,.045,.55,.051,Q(-.73))
          }
        }
        const mh=pane.s.y
        for(const u of [-1,1]){
          add(pane,'metal',green,u*(w/2-.124),0,.064,.074,mh,.092)
          add(pane,'metal',green,0,u*(mh/2-.027),.084,w,.054,.128)
        }
        add(pane,'metal',green,0,0,.072,.06,mh,.082)
        add(pane,'metal',green,0,mh*.26,.084,w,.046,.092)
        if(door){
          for(const u of [-1,1]){
            add(pane,'metal',green,u*(w*.5-.223),0,.065,.295,mh,.094)
            add(pane,'metal',silver,u*.116,-.234,.148,.036,.44,.069)
          }
          add(pane,'metal',green,0,-mh/2+.254,.073,w,.51,.083)
          add(pane,'metal',green,0,mh*.238,.071,w,.118,.115)
          add(pane,'cast',0xa59c8a,0,-mh/2+.056,.3,w-.36,.114,.59)
        }
      }
      const top=H-high.p.y
      add(high,'lifeTile',bone,-w/2,top-H/2,.068,.282,H,.359)
      add(high,'cast',0x928673,-w/2,top-H+.25,.074,.314,.5,.373)
      add(high,'cast',white,0,top-.173,.38,w+.032,.344,1.15)
      add(high,'metal',0x37594e,0,top+.046,.443,w+.037,.127,1.122)
      add(high,'metal',0x456456,0,top+.143,.395,w+.031,.058,1.244)
      add(high,'metal',0x52695b,0,top-.32,.976,w+.045,.048,.038)
      if(!face){
        add(high,'metal',green,0,top-.683,.174,w,.672,.15)
        add(high,'metal',0xc4a46a,0,top-.996,.263,w,.024,.031)
        if(i===1)decal(high,'lifeSouth',.21,top-.669,.269,3.67,.623)
        if(i===2){
          add(high,'metal',green,.18,top-.685,.256,1.8,.419,.04)
          decal(high,'plaque1',.135,top-.678,.29,1.81,.402)
          add(high,'metal',0x23413a,0,top-1.03,.719,2.04,.085,1.27,Q(.075))
          add(high,'solid',0xffdfa4,0,top-1.106,.624,1.22,.044,.125)
        }
        if(i===3){
          add(high,'metal',green,-1.39,top-1.84,.312,.429,.682,.128)
          decal(high,'gatePost',-1.39,top-1.84,.389,.403,.651)
          add(pane,'metal',0xb9bdad,.5,-.205,.127,1.01,.796,.066)
          decal(pane,'lifeInfo',.50,-.205,.164,.968,.755)
        }
        if(i===0){
          add(high,'metal',steel,-.73,top-.47,.762,.052,.34,.066)
          add(high,'metal',bone,-.73,top-.665,.831,.208,.159,.423,Q(.278,.57))
          add(high,'glass',0x132729,-.611,top-.72,.993,.142,.126,.056,Q(.278,.57))
        }
      }
    }
    // End returns close the mitres on the deep overhanging coping.
    for(const [y,col,h] of [[H-.173,white,.344],[H+.04,0x37594e,.132],[H+.143,0x456456,.058]]){
      const dx=(side?1:-1)*(face<2?1:-1),dz=face<2?1:-1
      const size=y<H?.953:1.012
      add(roof,y<H?'cast':'metal',col,r.x+dx*(span/2+.505),r.y+y,r.z+dz*(depth/2+.505),size,h,size)
    }
  }
}

function canopy(K){
  const {tiles,b,add}=K
  const top=tiles[tiles.length-1][0]
  const r=top.q.clone().invert()
  // A short glazed wedge connecting the main canteen and curved wing.
  for(const loop of b.rings)for(let j=0;j<loop.length;j++){
    const [x,z]=loop[j],[a,c]=loop[(j+1)%loop.length]
    const t=V((x+a)*.5,top.p.y+.18,(z+c)*.5).sub(top.p).applyQuaternion(r)
    const q=r.clone().multiply(Q(0,-Math.atan2(c-z,a-x)))
    add(top,'metal',steel,t.x,t.y,t.z,Math.hypot(a-x,c-z),.25,.24,q)
  }
  const center=top.p.clone().applyQuaternion(r)
  for(let j=0;j<12;j++){
    const t=(j+.5)/12,x=-651.53+5.15*t-center.x
    const low=530.56+1.74*t,high=538.68-6.38*t,z=(low+high)/2-center.z
    add(top,'metal',0x657a7f,x,.27,z,.062,.13,high-low)
    add(top,'glass',0x759e9d,x,.215,z,.435,.09,high-low)
  }
}

// Merge sub-metre samples along the same bend but keep the edge of each
// courtyard, stairwell and change of direction.
function facades(K,fn){
  const {b,bay,id,levels}=K
  for(let r=0;r<b.rings.length;r++){
    const ring=b.rings[r].slice()
    for(let j=ring.length-1;j>=0&&ring.length>3;j--){
      const a=ring[(j+ring.length-1)%ring.length],p=ring[j],q=ring[(j+1)%ring.length]
      // Some surveyed edges double back over their own length.
      const u=p[0]-a[0],v=p[1]-a[1],dx=q[0]-p[0],dz=q[1]-p[1]
      const run=Math.hypot(dx,dz)
      if(run<.84||u*dx+v*dz<-.999*Math.hypot(u,v)*run)ring.splice(j,1)
    }
    const lengths=ring.map(([x,z],i)=>{
      const [a,c]=ring[(i+1)%ring.length];return Math.hypot(a-x,c-z)
    })
    const max=Math.max(...lengths)
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[a,c]=ring[(i+1)%ring.length],L=lengths[i]
      if(L<.3)continue
      const angle=-Math.atan2(c-z,a-x),dorm=b.kind==='dormitory'
      const cadence=dorm?4.06:id===11?4.8:id===12?6.4:5.21
      const n=Math.max(1,Math.round(L/cadence)),w=L/n
      for(let k=0;k<n;k++){
        const t=(k+.5)/n,px=x+(a-x)*t,pz=z+(c-z)*t
        const desc={i,k,n,L,t,inside:!!r,major:L>=.71*max,center:k===Math.floor(n/2)}
        for(let f=0;f<levels;f++){
          fn(K,bay(f,px,pz,w,angle,(k===0||k===n-1)?.21:.064),desc)
        }
      }
    }
  }
}
function dormitory(K,A,edge){
  const {id,H,levels,R,add,ribbon,header,tube,decal,vent}=K
  const {w,make,f}=A,{k,i,L,n,inside,center,major}=edge
  if(inside&&K.stair&&L>=9.5&&Math.abs(Math.cos(A.a+K.b.angle))>.95)return gallery(K,A,edge)
  const last=f===levels-1,ground=!f
  const group=id<8||K.b.osm===1387922834?0:id<81?1:id<91?2:3
  const trim=[0xd3aa91,0xe0c4ac,0xd7ab93,0xe0bca4][group]
  const tile=[0xf8fbff,0xfcfdff,0xfafcff,0xfffffe][group]
  const rail=[0x818a90,0x939999,0x848987,0x818d8c][group]
  const portal=!inside&&major&&center&&ground
  const wing=!inside&&(L>=19||(group===0&&L>10))
  const balcony=wing&&!ground
  const shaft=!inside&&L>=4.8&&L<10.1
  const end=wing&&(k===0||k===n-1)
  const depth=[1.16,1.23,1.18,1.27][group]
  const wall=shaft?trim:tile
  let head
  if(portal){
    head=make('wall',H-.84,.84,.24,0,0,w,'lifeTile',trim);head.overhead=true
    header(head,w)
    for(const sign of [-1,1]){
      const post=A.pier(sign*(w*.5-.189),.312,.296,.618,H-.84,'lifeTile',white)
      add(post,'metal',green,0,-.06,.353,.26,.944,.1)
    }
  }else if(ground&&wing&&!end&&group!==0){
    head=make('wall',H-.52,.52,.206,0,0,w,'lifeTile',tile);head.overhead=true
    const post=A.pier(w/2-.18,.335,.326,.73,H-.52,'lifeTile',tile,0x878e85)
    add(head,'cast',white,0,.131,depth*.5,w,.253,depth+.29)
    add(head,'solid',0xfff3ce,0,-.031,depth*.61,1.19,.066,.159)
    if(k%6===2){
      add(post,'metal',green,0,1.49-H/2,.404,.442,.77,.068)
      decal(post,'lifeInfo',0,1.49-H/2,.442,.406,.69)
    }
  }else if(!wing&&!inside&&(L<4.45||i%3===1)){
    head=make('wall',0,H,.22,0,0,w,'lifeTile',wall)
    if(w>2.5){
      add(head,'lifeWindow0',0xc1cecb,-w*.21,.33,.114,.88,1.06,.062)
      add(head,'cast',bone,-w*.21,-.22,.16,1,.081,.21)
    }
  }else{
    const foot=balcony?.24:inside?.96:shaft?1.14:.83
    const cap=balcony?.35:shaft?.63:.46
    const {low,high,pane}=ribbon(A,foot,cap,'lifeTile',wall,(balcony?'lifeRoom':'lifeWindow')+(R()>.51?1:0),R()>.17?0xe8efee:0xd9d9c6)
    head=high
    if(balcony){
      // Distinct balcony depth and window proportions for each garden.
      add(low,'cast',tile,0,-.011,depth*.5,w,.221,depth+.19)
      add(low,'lifeTile',tile,w/2-.094,H*.5-foot*.5,depth*.52,.196,H,depth)
      add(low,'metal',rail,0,1.034,depth,w,.05,.054)
      decal(low,group===0||group===2?'lifeBar':'lifeRails',0,.564,depth,w-.11,.94)
      if(group===1||group===2)add(low,'lifeTile',tile,0,.164,depth-.058,w,.317,.153)
      if(k===0)add(low,'lifeTile',white,-w/2+.08,H*.5-foot*.5,depth*.52,.17,H,depth)
      if((k+i+f)%5!==0){
        vent(high,.799,-w*.5+.61,-.51,.368)
        add(high,'metal',silver,-w*.5+.613,-.754,.341,.91,.046,.529)
      }
      if(R()<.347){
        add(high,'metal',silver,0,-.346,depth-.19,w,.036,.036)
        decal(high,'lifeWash'+(R()>.53?1:0),R(-.19,.22),-.794,depth-.19,1.924,.942)
      }
      if(end||k%3===1)tube(low,'metal',0xc3c3b9,k>0?w*.5-.108:-w*.5+.112,H/2-foot/2,depth+.058,.112,H)
      if(last){
        add(high,'lifeTile',tile,0,.083,depth*.606,w+.025,.197,depth*1.42)
        add(high,'metal',group===0?rail:bone,0,.04,depth*1.31,w+.028,.122,.089)
      }
    }else if(!inside){
      if(shaft){
        for(let k of [-1,1])add(pane,'lifeTile',trim,k*w*.4,0,.08,.21*w,pane.s.y,.18)
        add(high,'cast',white,0,-.28,.284,w*.72,.123,.657)
        if(f%2||group===2)vent(low,.77,w*.19,-.04,.319)
      }
      add(low,'cast',bone,0,foot/2-.036,.118,w,.073,.296)
      if(ground)add(low,'cast',0x8c8c7e,0,.17-foot/2,.106,w,.34,.18)
    }
  }
  if(!inside){
    add(head,'lifeTile',tile,0,H-head.p.y+f*H-.078,.115,w,.148,.148)
    if(last){
      const height=wing?.82:shaft?1.724:1.04
      const y=H*(f+1)-head.p.y
      add(head,'lifeTile',wall,0,y+height*.5,.064,w+.015,height,.31)
      add(head,'cast',bone,0,y+height+.036,.072,w+.061,.086,.464)
    }
  }
}
function dormRoofs(K){
  const {tiles,levels,add,tube}=K
  const roof=tiles[levels-1]
  for(let i=1;i<roof.length;i+=11){
    const o=roof[i]
    if(Math.min(o.s.x,o.s.z)<3.32)continue
    if(i%2){
      add(o,'lifeTile',white,0,1.025,0,2.85,1.95,2.66)
      add(o,'cast',0xb7b4a7,0,2.056,0,3.18,.155,2.89)
      add(o,'blind',0x9b9e90,0,.94,1.35,.94,1.62,.062)
    }else{
      tube(o,'metal',silver,0,.94,0,1.89,1.65)
      for(let j of [.32,1.018,1.663])tube(o,'metal',steel,0,j,0,1.94,.061)
      tube(o,'metal',silver,.218,1.857,0,.43,.221)
    }
  }
}
function services(K,A,edge){
  const {H,R,add,id,levels,ribbon,header,decal,tube}=K
  const {w,f,make}=A,{L,k,n,major,center,inside}=edge
  const hall=id===3||id===4,clinic=id===9,fitness=id===10,service=id===8
  const lobby=!inside&&(major||hall&&L>20||service&&L>18||clinic&&L>20)
  const entry=!f&&lobby&&center
  const apron=(hall||service)&&lobby&&Math.abs(k-Math.floor(n/2))<=1
  const trim=clinic?0xf2f2ed:fitness?0xeeeae3:id===4?0xefe5d1:0xdfa581
  const frame=id===3?0x9c5436:hall?0x35584e:service?0x4d4e48:0x547075
  const skin=fitness?'lifeClad':clinic||id===4?'lifeTile':'brick'
  let top
  if(entry){
    const cap=.96
    top=make('wall',H-cap,cap,.224,0,0,w,skin,trim);top.overhead=true
    if(!apron)header(top,w,'plaque'+id,fitness?2.9:1.95)
    for(let sign of [-1,1])add(top,'lifeTile',white,sign*(w/2-.12),-H*.5+cap*.5,.154,.247,H,.55)
    if(clinic){
      for(const [a,b] of [[.17,.73],[.73,.17]])add(top,'solid',0xca2927,-w*.5-.52,0,.384,a,b,.14)
    }
  }else if(L<2.2&&!hall||!hall&&n>6&&k%6===1){
    top=make('wall',0,H,.23,0,0,w,skin,trim)
    if(L>=2.2&&fitness){
      add(top,'metal',steel,0,.17,.136,w*.74,.77,.088)
      for(let i=-2;i<=2;i++)add(top,'metal',silver,0,.159+i*.15,.17,w*.76,.07,.18,Q(-.21))
    }
  }else{
    const foot=hall?(!f?.38:.74):clinic?1.018:service&&!f?.265:.895
    const cap=apron&&!f?.96:hall?.53:service?.59:.63
    const glass=clinic||hall&&f>1&&id===4?'lifeWindow3':hall||service&&!f?'lifeWindow2':'lifeWindow0'
    const {low,high,pane}=ribbon(A,foot,cap,skin,trim,glass,R()<.31?0xc4d1cc:white)
    top=high
    if(hall&&L<3.2){
      // The two canteens have swept end walls. Use continuous narrow glazing,
      // expressed ribs and a projecting sill along the curved survey lines.
      add(pane,'metal',frame,w/2-.037,0,.117,.084,pane.s.y,.22)
      add(low,'cast',white,0,foot*.5-.086,.216,w+.19,.15,.635)
    }
    if(hall&&!apron&&w>3.21&&f>0){
      if(id===3){
        add(high,'lifeTile',0xe8b08a,-w*.5+.273,cap*.5-H/2,.195,.47,H,.757)
        add(high,'lifeTile',white,-w*.5+.27,cap*.5-H/2,.586,.514,H,.092)
      }else{
        for(const x of [-1,1])add(pane,'metal',0xbac4b9,x*w*.257,0,.218,.085,pane.s.y,.412)
      }
    }
    add(low,'cast',bone,0,foot/2-.038,.149,w,.086,.34)
    if(service||clinic)add(pane,'lifeTile',trim,w*.444,0,.16,w*.112,pane.s.y,.355)
    if((hall||fitness)&&!(apron&&!f)){
      add(high,'metal',frame,0,-cap*.5+.048,.336,w+.04,.124,.604)
      if(w>2.3){
        add(high,'metal',silver,0,-cap*.5-.166,.298,w,.065,.429,Q(.13))
        add(high,'metal',frame,0,-cap*.5-.392,.268,w,.048,.354,Q(.18))
      }
      if(f===0)add(low,'cast',0x7f827b,0,-foot*.5+.146,.145,w,.29,.26)
    }
    if(service&&!f&&L>18&&!apron){
      const canopy=k%3===0?0xaa6342:k%3===1?0x536c5e:0xb5a47c
      add(high,'metal',canopy,0,-.38,.76,w-.025,.096,1.48,Q(.203))
      add(high,'metal',canopy,0,-.635,1.463,w-.025,.224,.05)
      add(high,'metal',bone,0,-.7,1.495,w-.025,.035,.019)
      if(k%3===2)decal(pane,'lifeInfo',.16,-.02,.08,1.04,.82)
    }
  }
  const h=H*(f+1)-top.p.y
  if(fitness&&f===1){
    add(top,'metal',0x3c7486,0,h-.22,.43,w+.017,.29,1.47)
    add(top,'lifeClad',0xe9efeb,0,h+.36,.42,w+.021,.89,1.49)
    add(top,'metal',0xf7f5ee,w/2-.117,h-H*.52,.553,.217,H-.23,.838)
    if(lobby&&center){
      add(top,'metal',0x12566a,0,h-.18,1.286,9.47,1.66,.221)
      decal(top,'poolTitle',0,h-.18,1.407,9.43,1.62)
    }
  }
  if(apron&&!f){
    const fascia=service?0x85432d:green
    const side=Math.sign(k-Math.floor(n/2))
    add(top,'cast',white,0,h-.879,1.444,w,.192,3.062)
    add(top,'metal',fascia,0,h-.522,2.958,w,.868,.186)
    add(top,'metal',bone,0,h-.11,2.971,w,.069,.245)
    add(top,'metal',bone,0,h-.931,2.989,w,.041,.21)
    for(let dx of [-1,1])add(top,'solid',0xfff3d2,dx*w*.237,h-.99,1.734,1.17,.037,.19)
    if(side){
      const px=side*(w*.5-.41)
      tube(top,'lifeTile',white,px,h-H*.5,2.57,.46,H-.12)
      tube(top,'cast',0xa49782,px,h-H+.31,2.57,.56,.62)
      add(top,'metal',fascia,px,h-H+1.435,2.57,.53,1.111,.27)
      for(let l of [-1,1])add(top,'metal',0xd8bf86,0,h-.522+l*.05,3.061,w,.023,.038)
      if(hall&&w>3.98){
        // Attach the notice case to the arcade column. Seat and slats share
        // one low impact body so the main door stays clear after a strike.
        const floor=h-H
        add(top,'metal',fascia,px-side*.56,floor+1.594,2.804,1.54,1.107,.132)
        add(top,'metal',silver,px-side*.56,floor+2.181,2.846,1.651,.112,.261)
        decal(top,side===1?'lifeMenu':'lifeInfo',px-side*.56,floor+1.594,2.878,1.449,1.011)
        const seat=make('wall',0,.491,.483,1.042,-side*.37,2.176)
        seat.finish='cast'
        for(const dir of [-1,1])add(seat,'cast',0xc0b6a2,dir*.823,-.026,0,.178,.439,.474)
        for(const dz of [-.173,0,.173])add(seat,'solid',0x965f39,0,.21,dz,2.21,.073,.145)
        for(const dir of [-1,1])add(seat,'metal',steel,dir*.823,.324,-.223,.058,.522,.068,Q(-.094))
        for(const dy of [.389,.555])add(seat,'solid',0xb07950,0,dy,-.212,2.21,.139,.067,Q(-.094))
      }
    }else{
      decal(top,service?'lifeCentre':id===3?'lifeCanteen':'lifeNorth',0,h-.515,3.067,w*.965,.742)
      add(top,'cast',0xb5ab98,0,h-H+.063,.802,w-.47,.126,1.796)
      for(let dx of [-1,1])add(top,'metal',steel,dx*(w*.5-.344),h-2.442,.136,.121,3.103,.258)
    }
  }else if(apron&&f>0&&hall){
    const side=Math.sign(k-Math.floor(n/2)),depth=id===4?1.423:1.137
    add(top,'lifeTile',white,w*.5-.116,h-H*.5,depth*.5,.259,H,depth)
    add(top,'cast',bone,0,h-.094,depth*.54,w,.21,depth*1.15)
    add(top,'metal',frame,0,h-.126,depth*1.14,w,.188,.091)
    if(side<0)add(top,'lifeTile',white,-w*.5+.116,h-H*.5,depth*.5,.259,H,depth)
    if(id===3&&side!==0){
      for(let j=-3;j<=3;j++)add(top,'lifeTile',0xe4af82,j*w/8,h-H*.5,depth*.689,.153,H-.22,.644,Q(0,.411))
    }else{
      add(top,'metal',frame,0,h-H+1.145,depth,w,.071,.079)
      decal(top,id===3?'lifeRails':'lifeBar',0,h-H+.655,depth,w,1.032)
      if(f===1)add(top,'cast',white,0,h-H+.063,depth*.5,w,.188,depth*1.074)
    }
  }
  add(top,'cast',white,0,h-.077,.154,w,.152,.38)
  if(w>2.3&&(!hall||L>4||k%2)){
    add(top,'lifeTile',clinic||service?white:bone,w*.5-.038,h-H*.5,.208,service?.304:.236,H,hall?.71:.401)
  }
  if(f===levels-1){
    const rise=hall?.75:fitness?.62:.94
    add(top,skin,trim,0,h+.5*rise,0,w,rise,.32)
    add(top,'metal',frame,0,h+rise,.067,w+.037,.138,.621)
    if(hall)add(top,'cast',bone,0,h-.068,.404,w,.11,1.112)
  }
}
function utilities(K){
  const {tiles,levels,id,add,tube}=K
  const roof=tiles[levels-1]
  for(let j=1;j<roof.length;j+=id<5?13:24){
    const o=roof[j]
    if(Math.min(o.s.x,o.s.z)<3.1)continue
    add(o,'metal',silver,0,.829,0,2.07,1.417,1.79)
    for(let sign of [-1,1])add(o,'blind',0x656e6b,0,.82,.907*sign,1.92,1.12,.041)
    if(id<5){
      tube(o,'metal',silver,.531,2.062,.115,.55,1.537)
      tube(o,'metal',steel,.531,2.875,.115,.741,.095)
      add(o,'metal',silver,-1.62,.425,0,1.244,.56,.91)
    }
  }
}

// Sloped collider follows the stair nosings. Each flight is its own loose
// panel so the terrace and handrails fall away with their local support.
function steps(K,x,z,y,q,w,run,rise,n,top,rail,bleachers=false){
  const {s,add}=K
  const length=Math.hypot(run,rise),a=Math.atan2(rise,run),half=.112
  const p=V(0,y+rise/2-half-.033,.57+run/2).applyQuaternion(q).add(V(x,0,z))
  const o=s.fixed('wall',0,p,V(w-.056,2*half,length),q.clone().multiply(Q(a)))
  o.top=top;o.corners=top.pillars.slice(0,2);o.stair=true;o.finish='cast'
  add(o,'cast',0xc2b7a1,0,0,0,w,.222,length)
  const dt=run/n,dh=rise/n
  for(let j=0;j<n;j++){
    const pos=(j+.5)*length/n-length/2
    add(o,'cast',bleachers?0x969182:0xc7c6be,0,.135,pos,w,dh+.034,dt+.016,Q(-a))
    if(bleachers&&n>5){
      const tint=j<3?0xe8bb77:j<7?0xde7942:0xa95e4c
      add(o,'solid',tint,0,.442,pos,w-.48,.13,.42,Q(-a))
      add(o,'solid',tint,0,.644,pos-.225,w-.48,.414,.086,Q(-a))
    }
  }
  if(!rail)return
  const dx=rail===2?0:rail*(w*.5-.173)
  add(o,'lifeClad',0xe3a78b,dx,.098,0,.345,.65,length)
  add(o,'metal',silver,dx,1.285,0,.074,.076,length)
  add(o,'metal',silver,dx,.745,0,.045,.055,length)
  for(let j=0;j<=8;j++)add(o,'metal',steel,dx,.795,length*(j/8-.5),.057,1.002,.056)
}
function gym(K,A,edge){
  const {H,b,levels,add,ribbon}=K
  const {w,x,z,q,f,make}=A,{L,k,t,n}=edge
  const main=L>62&&z<170
  const flank=(L<19||t<.122||t>.878)
  const entry=main&&Math.abs(x-b.cx)<w*.56
  let top
  if(f===0){
    if(flank||k%3===0){
      top=make('wall',0,H,.274,0,0,w,'lifeClad',0xe0a280)
    }else{
      const kit=ribbon(A,.32,1.09,'lifeClad',0xe0a280,'lifeWindow2',0x596d69)
      top=kit.high
    }
    add(top,'lifeClad',0xce8a6a,0,H-top.p.y-.324,.267,w,.642,.695)
    add(top,'cast',0xa49982,w*.5-.155,H*.5-top.p.y,.21,.314,H,.493)
    if(main&&Math.abs(x-b.cx)<13.4){
      const rail=Math.abs(x-b.cx)>w*1.72?Math.sign(b.cx-x):entry?2:0
      steps(K,x,z,0,q,w,11.32,H,26,top.top,rail)
      add(top,'cast',0xc2b7a1,0,H-top.p.y-.103,.358,w,.207,.768)
    }else if(main&&Math.abs(x-b.cx)<18.1){
      add(top,'lifeClad',0xd59072,0,H-top.p.y-.648,1.345,w,1.304,2.816)
      add(top,'metal',silver,0,H-top.p.y+.779,2.65,w,.095,.095)
      for(let h=-2;h<=2;h++)add(top,'metal',steel,w*h/4.23,H-top.p.y+.359,2.65,.064,.786,.068)
    }
    return
  }
  if(f===1){
    if(entry){
      top=make('wall',H-.86,.86,.204,0,0,w,'metal',steel);top.overhead=true
      add(top,'metal',steel,0,-.305,.914,w,.157,2.14)
      add(top,'metal',steel,0,.038,1.925,w,.714,.137)
      K.decal(top,'lifeHall',0,.038,2.003,w*.962,.67)
    }else{
      const kit=ribbon(A,.39,.47,'metal',steel,'lifeWindow2',0xe2f3f4);top=kit.high
      add(kit.pane,'glass',0xb4cacc,0,0,.321,w,.911*H,.046,Q(-.128))
      for(let j of [-1,0,1])add(kit.pane,'metal',silver,w*j*.492,0,.368,.089,H-.16,.092,Q(-.128))
      add(kit.pane,'metal',silver,0,.93,.285,w,.079,.162)
    }
    return
  }
  if(!flank&&(k===2||k===n-3)&&L>37){
    const kit=ribbon(A,.25,.26,'metal',steel,'lifeWindow2',0xaabdc0)
    top=kit.high
    for(let j of [-1,1])add(kit.pane,'metal',silver,0,j*.85,.164,w,.066,.282,Q(-.29))
  }else{
    top=make('wall',0,H,.246,0,0,w,'lifeClad',0xc5c2b7)
    const d=flank?2.97:2.79
    add(top,'lifeClad',flank?0xc3c3bd:0xcac8bf,0,0,d*.5,w+.011,H,d)
    if(!flank&&f===2){
      const ht=H*(1.04+1.244*Math.sin(pi*t))
      add(top,'lifeClad',0xb7b5ae,0,ht*.5-H*.5,d+.38,.69,ht,.88)
      add(top,'metal',0x676861,0,-H*.5+.05,d*.5,.75,.084,d+.88)
      for(let j=0;j<3;j++)add(top,'metal',0x898981,0,ht-H*.5-.16-.217*j,d+.831,.705,.055,.067)
    }
    if(f===levels-1){
      add(top,'metal',0x626660,0,H*.5-1.53,d+.016,w+.026,.115,.053)
      add(top,'cast',0xb5b3a8,0,H*.5+.51,d*.5,w+.01,1.03,d)
      add(top,'metal',0x7e8078,0,H*.5+1.035,d*.5,w+.042,.084,d+.176)
    }
  }
}
function stadium(K,A,edge){
  const {b,H,add,decal}=K
  const {w,x,z,make}=A
  const back=x<103,portal=back&&Math.abs(z-b.cz)<4
  if(portal){
    const o=make('wall',H-.779,.779,.221,0,0,w,'brick',0xe2a181)
    o.overhead=true;decal(o,'lifeStand',0,0,.132,Math.min(4.1,w*.83),.58)
  }else{
    const o=make('wall',0,H,.209,0,0,w,'brick',0xd49378)
    add(o,'cast',bone,0,H*.5-.103,.18,w,.206,.58)
    if(back&&w>3){
      add(o,'blind',steel,0,.45,.141,w*.7,1.34,.118)
      add(o,'cast',bone,w*.5-.17,0,.129,.34,H,.529)
    }
  }
}
function seating(K){
  const {add,contact,H}=K
  const n=20,w=5.7
  for(let j=0;j<n;j++){
    const z=106.1+w*(j+.5),x=105.6,A=contact(0,x,z),aisle=j%5===0
    const q=Q(0,pi*.5)
    steps(K,x,z,H+.29,q,w,16.91,6.42,aisle?34:14,A.top,aisle?1:0,!aisle)
    const o=K.s.fixed('wall',0,V(104.74,H+4.33,z),V(w-.12,8.66,.318),q)
    Object.assign(o,A)
    K.paintPiece(o,'lifeClad',0xf0eee4,w)
    add(o,'cast',white,-w*.5,1.05,-.19,.43,10.67,.57,Q(-.122))
    add(o,'metal',0x9a9f98,0,5.941,7.462,w+.02,.249,18.631,Q(-.078))
    add(o,'metal',steel,w*.5-.144,5.56,7.41,.16,.341,18.66,Q(-.078))
    add(o,'metal',steel,w*.5-.14,4.6,3.136,.128,.169,7.38,Q(-.344))
    add(o,'metal',green,0,6.52,16.715,w+.034,.537,.16)
    if(j%2===1)for(let n=-2;n<=2;n++)add(o,'solid',0xfffadc,n*.48,6.102,16.43,.39,.284,.37,Q(.55))
  }
}

export function life(s,b,tiles,posts){
  const K=kit(s,b,tiles)
  if(b.id===1)return gatehouse(K)
  if(b.id===2)return canopy(K)
  if(b.id===11){facades(K,gym);arena(K);return}
  if(b.id===12){facades(K,stadium);seating(K);return}
  if(b.kind==='dormitory'){K.stair=findStair(b);facades(K,dormitory);flights(K);dormRoofs(K);return}
  facades(K,services)
  if(b.id===10)poolRoof(K)
  else utilities(K)
}
