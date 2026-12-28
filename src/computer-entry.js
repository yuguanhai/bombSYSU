import * as T from 'three'
import {V,Q,paint,weather,seeded} from './graphics.js'
import {buildings} from './levels.js'

const cream=0xf3efe3,ivory=0xfffdf2,steel=0x3c555c,ink=0x1d343a
const front=buildings[39].rings[0].slice(3,13)
const run=[0]
for(let i=1;i<front.length;i++)run.push(run[i-1]+Math.hypot(front[i][0]-front[i-1][0],front[i][1]-front[i-1][1]))

// The college signs are cut into strips at the surveyed bends of the
// shared portico. When a panel comes away its letters leave with it.
export function computerMaterials(m){
  const rand=seeded(1102)
  const name=paint(2048,368,(g,w,h)=>{
    g.fillStyle='#164f9c';g.textAlign='center'
    g.shadowColor='#101d3199';g.shadowOffsetX=3;g.shadowOffsetY=6;g.shadowBlur=5
    g.font='bold 202px Microsoft YaHei'
    Array.from('计算机学院').forEach((c,i)=>g.fillText(c,112+i*456,207))
    g.font='bold 96px Arial'
    g.fillText('SCHOOL OF COMPUTER SCIENCE AND ENGINEERING',w/2,322,w-35)
  })
  const letters=map=>new T.MeshStandardMaterial({map,alphaTest:.38,roughness:.39,emissive:0x0c3771,emissiveIntensity:.79})
  m.cseName=letters(name)
  for(let i=1;i<=5;i++){
    const size=run[5]-1.72
    const u=(run[i-1]-.86)/size,v=(run[i]-.86)/size
    m['cseName'+i]=letters(paint(512,304,(g,w,h)=>g.drawImage(name.image,-w*u/(v-u),0,w/(v-u),h)))
  }
  const tiles=paint(512,512,(g,w,h)=>{
    g.fillStyle='#b7b3a8';g.fillRect(0,0,w,h)
    for(let i=0;i<24;i++)for(let j=0;j<24;j++){
      const x=i*w/24,y=j*h/24,c=rand(234,253)|0
      g.fillStyle='rgb('+c+','+c+','+(c-3)+')';g.fillRect(x+1,y+1,w/24-1,h/24-1)
    }
    weather(g,w,h,4800)
  })
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  m.cseTiles=new T.MeshStandardMaterial({map:tiles,roughness:.46})
  m.csePane=new T.MeshStandardMaterial({map:paint(512,384,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,18,h)
    for(const [t,c] of [[0,'#394e57'],[.13,'#688498'],[.4,'#b7ced1'],[.83,'#94b2bf'],[1,'#667883']])a.addColorStop(t,c)
    g.fillStyle=a;g.fillRect(0,0,w,h)
    for(let i=0;i<58;i++){
      g.fillStyle='rgba(238,237,224,'+rand(.016,.12)+')'
      g.fillRect(i*9,102,6,240)
    }
    weather(g,w,h,2900)
  }),roughness:.31,metalness:.16,envMap:m.clouds,envMapIntensity:.78,emissive:0x162938})
  m.cseTiles.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vec3 scaleCSE=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vMapUv=uv*(abs(normal.y)>.7?scaleCSE.xz:scaleCSE.xy)/1.6;`)
  }
  m.cseGuide=new T.MeshStandardMaterial({map:paint(768,112,(g,w,h)=>{
    g.fillStyle='#173651';g.fillRect(0,0,w,h)
    g.fillStyle='#477aa1';g.fillRect(0,0,142,h)
    g.textAlign='center';g.fillStyle='#f5f2db';g.font='bold 64px Arial'
    g.fillText('1F',71,79)
    g.font='bold 47px Microsoft YaHei';g.fillText('兰园 1 号楼    /    A 座',454,61)
    g.font='21px Arial';g.fillText('LANYUAN      1      ·      BLOCK    A',454,95)
  }),emissive:0x142533,roughness:.58})
  m.csePlate=new T.MeshStandardMaterial({map:paint(640,448,(g,w,h)=>{
    g.fillStyle='#e2dccb';g.fillRect(0,0,w,h)
    g.strokeStyle='#998969';g.lineWidth=7;g.strokeRect(11,11,w-22,h-22)
    g.textAlign='center';g.fillStyle='#414342';g.font='bold 89px KaiTi'
    g.fillText('中山大学',w/2,122)
    g.fillStyle='#2a4648';g.font='bold 131px Microsoft YaHei';g.fillText('兰园1号',w/2,278,w-44)
    g.font='bold 85px Microsoft YaHei';g.fillText('A  座',w/2,403)
  }),roughness:.47,metalness:.18})
  for(const [k,text] of ['中山大学计算机学院','人工智能与无人系统研究所'].entries()){
    m['cseBronze'+k]=new T.MeshStandardMaterial({map:paint(128,640,(g,w,h)=>{
      const a=g.createLinearGradient(0,0,w,h)
      for(const [p,c] of [[0,'#796442'],[.44,'#dcc089'],[1,'#9e8051']])a.addColorStop(p,c)
      g.fillStyle=a;g.fillRect(0,0,w,h);weather(g,w,h,3200)
      g.fillStyle='#252a23';g.textAlign='center';g.font='bold 48px SimSun'
      g.strokeStyle='#474233';g.lineWidth=3;g.strokeRect(5,5,118,630)
      g.beginPath();g.arc(64,53,35,0,Math.PI*2);g.stroke()
      g.fillText('中',64,69)
      Array.from(text).forEach((ch,j)=>g.fillText(ch,64,135+469*j/(text.length-1)))
    }),metalness:.24,roughness:.48})
  }
  m.cseStone=new T.MeshStandardMaterial({map:paint(512,512,(g,w,h)=>{
    g.fillStyle='#968a79';g.fillRect(0,0,w,h)
    for(let i=0;i<9;i++)for(let j=0;j<8;j++){
      const c=rand(207,231)|0
      g.fillStyle='rgb('+c+','+(c-14)+','+(c-36)+')';g.fillRect(i*w/9+1,j*h/8+1,w/9-1.5,h/8-1.5)
    }
    weather(g,w,h,36000)
  }),roughness:.83})
}
function support(o,tiles,f=0){
  let best=Infinity,i=0
  for(const [j,t] of tiles[f].entries()){
    const d=(o.p.x-t.p.x)**2+(o.p.z-t.p.z)**2
    if(d<best){best=d;i=j}
  }
  const top=tiles[f][i]
  const d=p=>(o.p.x-p.p.x)**2+(o.p.z-p.p.z)**2
  return Object.assign(o,{top,base:tiles[f-1]?.[i],corners:top.pillars.slice().sort((a,b)=>d(a)-d(b)).slice(0,2)})
}
export function computerCanopy(s,b,tiles,posts,add){
  const f=1,h=b.H*2
  for(const p of new Set(posts[f].values())){
    const r=p.p.z> -502?.89:.67
    p.finish='cast'
    add(p,'cseTiles',ivory,0,.05,0,r,p.s.y-.105,r,Q(),'cylinder')
    add(p,'cast',0x68635b,0,-p.s.y/2+.166,0,r+.058,.332,r+.058,Q(),'cylinder')
    for(const y of [-1.73,1.79])add(p,'iron',0x877c68,0,y,0,r+.022,.036,r+.022,Q(),'cylinder')
    add(p,'acStone',cream,0,p.s.y/2-.155,0,r+.216,.306,r+.216,Q(),'cylinder')
  }
  for(const t of tiles[f]){
    const w=t.s.x,d=t.s.z
    add(t,'cseTiles',cream,0,-.155,0,w-.02,.075,d-.02)
    for(let j of [-1,1]){
      add(t,'cast',cream,j*w*.25,-.216,0,.118,.168,d+.01)
      add(t,'cast',cream,0,-.216,j*d*.25,w+.01,.168,.118)
    }
    add(t,'iron',0x963f34,0,-.369,0,w+.008,.055,.056)
    add(t,'iron',0x963f34,.11,-.369,0,.055,.053,d+.017)
    for(const side of [-1,1]){
      add(t,'metal',steel,side*w*.34,-.218,.52,.82,.072,.265)
      add(t,'solid',0xfff7ce,side*w*.34,-.266,.52,.752,.034,.222)
    }
  }
  for(let i=1;i<front.length;i++){
    const [x,z]=front[i-1],[u,v]=front[i],L=run[i]-run[i-1]
    const a=-Math.atan2(v-z,u-x),q=Q(0,a)
    const o=s.fixed('wall',0,V((x+u)/2,h+1.34,(z+v)/2),V(L-.043,3.38,.27),q)
    support(o,tiles,f);o.overhead=true;o.finish='cast'
    add(o,'cseTiles',ivory,0,0,0,L+.048,3.38,.276)
    add(o,'metal',0x9e998c,0,1.7,0,L+.034,.053,.325)
    add(o,'cast',cream,0,-1.432,-1.13,L+.28,.51,2.32)
    // Fan-shaped return to the straight edge of the inner roof grid.
    const reach=4,offset=Math.abs(v-z)*.5+reach*.5
    add(o,'cseTiles',cream,Math.sin(a)*offset,-1.527,-Math.cos(a)*offset,u-x+.07,.137,reach+.27,Q(0,-a))
    add(o,'cast',0xb6ab98,0,-1.687,.055,L+.013,.037,.183)
    const n=Math.max(2,Math.round(L/1.25))
    for(let j=0;j<n;j++){
      const a=(j/n-.5)*L
      add(o,'metal',0x91887a,a,0,.143,.023,3.365,.019)
      if(i>5)for(const y of [-.526,.526]){
        add(o,'iron',0x7c7970,a+L/(2*n),y,.15,.485,.413,.06)
        add(o,'solid',0x273437,a+L/(2*n),y-.01,.183,.372,.324,.023)
      }
    }
    if(i<=5)add(o,'cseName'+i,0xffffff,0,.061,.203,L+.012,2.42,1,Q(),'plane')
  }
  // The west end abuts the brick gallery. Its return is on the wall
  // of block A so it cannot double up with the gallery window.
  for(const t of tiles[f]){
    const w=t.s.x,d=t.s.z,angle=Q(0,-b.angle)
    const o=s.fixed('wall',0,V(t.p.x,-.069,t.p.z),V(w-.062,.123,d-.062),angle)
    o.stair=true;o.corners=t.pillars;o.top=t;o.finish='cast'
    add(o,'cseStone',0xd4d0c9,0,.032,0,w-.012,.126,d-.012)
    add(o,'acStone',0x756861,0,.1,-d/2+.082,w,.015,.17)
    add(o,'acStone',0x756861,-w/2+.077,.1,0,.15,.015,d)
  }
}

export function computerEntry({s,b,edge,tiles,add,surface}){
  const {e,ux,uz,normal}=edge,{H,levels}=b
  if(e===24)return true
  const L=edge.L+(e===23?2.73:0)
  const main=e===26,door=main||e===11,stack=e===23,corner=e>=13&&e<=21
  if(!door&&!stack&&!corner&&e!==22)return false
  const q=Q(0,normal)
  const part=(f,x,y,z,w,h,d,kind='wall')=>{
    const t=L/2+x
    const p=V(edge.x+ux*t-uz*z,y+f*H,edge.z+uz*t+ux*z)
    const o=s.fixed(kind,f,p,V(w,h,d),q)
    return support(o,tiles,f)
  }
  const box=(o,m,c,x,y,z,w,h,d,r=Q(),shape='box')=>add(o,m,c,x,y,z,w,h,d,r,shape)
  const pane=(o,m,c,x,y,z,w,h,r=Q())=>box(o,m,c,x,y,z,w,h,1,r,'plane')
  const brickFace=o=>{surface(o,'brick',0xf4dbcd);return o}
  const wall=(f,x,y,z,w,h,d)=>brickFace(part(f,x,y,z,w,h,d))
  function glass(f,x,y,z,w,h,base,beam,lit=false){
    const obj=part(f,x,y,z,w,h,.084,'window')
    obj.sill=base;obj.lintel=beam
    surface(obj,lit?'acLit':'csePane',lit?ivory:0xe3efef)
    for(const side of [-1,1])box(obj,'metal',steel,side*(w/2-.036),0,.067,.064,h,.086)
    box(obj,'metal',steel,0,h*.264,.071,w,.064,.084)
    return obj
  }
  if(e===22){
    for(let f=0;f<levels;f++){
      const side=wall(f,0,H/2,.06,L-.056,H,.245)
      box(side,'brick',0xffe5d8,-L/2+.25,0,.075,.558,H,.362)
      if(f===levels-1)box(side,'acStone',cream,0,H*.5+.13,.035,L,.3,.35)
    }
    return true
  }
  if(stack||corner){
    // Four vertical bays of bare brick next to the curved window gallery.
    const bays=stack?4:1,len=L/bays
    for(let j=0;j<bays;j++)for(let f=0;f<levels;f++){
      const x=(j+.5)*len-L/2,last=f===levels-1
      if(stack&&j===bays-1&&f===2){
        const end=part(f,x,H*.5,.036,len-.058,H-.01,.205)
        surface(end,'cseTiles',ivory)
        box(end,'metal',0x9e998c,0,.966,.051,len,.053,.257)
        continue
      }
      const h=stack?.35:last?2.47:.51,foot=stack?.63:.83
      const cap=part(f,x,H-h*.5,.036,len-.055,h,.215)
      cap.overhead=true
      surface(cap,stack||last?'brick':'cseTiles',stack||last?0xf4dbcd:cream)
      if(last){
        box(cap,'acStone',cream,0,h*.5+.144,0,len+.026,.323,.378)
        if(corner){
          box(cap,'iron',ink,0,-.36,.128,.56,.38,.082)
          for(let z=0;z<3;z++)box(cap,'metal',0x939995,0,-.48+z*.12,.193,.604,.033,.081)
        }
      }
      const low=part(f,x,foot*.5,.036,len-.056,foot,.213)
      surface(low,'acGrille',stack?0x67564d:0x5f6869)
      const depth=stack?.13:.04
      const gl=glass(f,x,(H-h+foot)/2,.036,len-.064,H-h-foot-.036,low,cap)
      box(gl,'metal',steel,0,0,.071,.052,gl.s.y,.109)
      if(!stack)box(gl,'metal',steel,0,-gl.s.y*.161,.068,gl.s.x,.052,.088)
      box(cap,stack?'brick':'cseTiles',stack?0xffeadc:ivory,-len*.5+.09,-H*.5+h*.5,depth,stack?.43:.24,H,.412)
      if(stack&&j===bays-1)box(cap,'brick',0xffeadc,len*.5-.106,-H*.5+h*.5,depth,.428,H,.412)
      if(stack&&f&&f<4&&(j+f*2)%3===0){
        box(low,'metal',0xdddcd3,0,.015,.24,.82,.527,.354)
        pane(low,'cooler',cream,0,.015,.426,.804,.512)
      }
      if(!stack&&e%3===0){
        const r=f===0?.59:.461
        box(cap,'cseTiles',ivory,-len*.5,-H*.5+h*.5,.237,r,H,r,Q(),'cylinder')
      }
    }
    return true
  }

  // Two usable entrances. The east lobby is aligned to the free structural
  // bay between the two post grids, keeping the full-length approach open.
  const center=main?1.24:.46,left=center-3.54,right=center+3.54
  const head=part(0,center,3.693,.115,7.066,.711,.306)
  head.overhead=true;brickFace(head)
  box(head,'cseTiles',cream,0,.497,.053,7.064,.404,.241)
  pane(head,'cseName',ivory,main?.36:0,.221,.452,main?4.86:5.25,.927)
  box(head,'metal',0xa7a8a0,0,-.307,.233,7.09,.084,.164)
  // Suspended wayfinding, light strips and doorway reveal continue inside.
  // The overhead fittings fall with the header, not with a distant floor tile.
  const guide=part(0,center,2.876,-3.66,3.02,.473,.116)
  guide.overhead=true;guide.finish='metal'
  box(guide,'metal',steel,0,0,0,3.02,.473,.116)
  pane(guide,'cseGuide',0xffffff,0,0,.061,2.977,.433)
  for(const s of [-1,1]){
    box(guide,'metal',steel,s*1.12,.59,0,.027,.746,.027)
    box(head,'metal',steel,s*1.731,-2.076,-.536,.046,3.17,1.124)
    box(head,'metal',0xa68a68,s*1.696,-2.061,-.011,.063,3.152,.092)
    box(head,'solid',0xffedcf,s*1.389,-.364,-.873,.104,.03,1.592)
  }
  box(head,'acStone',cream,0,-.263,-.864,3.51,.165,1.823)
  const desk=part(0,center-2.98,.513,-2.94,2.18,1.026,.776)
  desk.finish='cast'
  box(desk,'acStone',0x676257,0,0,0,2.18,1.026,.776)
  for(let k=-9;k<=9;k++)box(desk,'metal',0xb59163,k*.111,-.054,.396,.024,.819,.044)
  box(desk,'cast',cream,0,.536,0,2.29,.071,.85)
  box(desk,'metal',ink,.37,.674,0,.053,.284,.073)
  box(desk,'metal',ink,.4,.872,0,.571,.345,.068)
  // Recessed folding doors, transom bars and a pair of lit side indicators.
  for(const side of [-1,1]){
    const x=center+side*2.631
    const light=glass(0,x,1.846,.115,1.778,2.921,null,head)
    for(const k of [-.21,.21]){
      box(light,'metal',ink,k,.163,.088,.054,.624,.082)
      box(light,'metal',0xb89c6f,k,.167,.154,.052,.612,.064)
    }
    box(light,'metal',0xb3ab9a,0,-.102,.081,1.76,.127,.065)
    box(light,'metal',0x586c69,0,-1.329,.081,1.753,.222,.059)
    box(light,'metal',steel,0,0,.089,.052,2.865,.071)
    box(head,'metal',0x58857d,side*1.69,-1.833,.058,.112,2.92,.171)
    box(head,'solid',0x40efa9,side*1.69,-2.034,.163,.089,.183,.052)
  }
  box(head,'metal',ink,0,-.441,0,3.51,.112,.275)
  for(const k of [-2,-1,0,1,2])box(head,'solid',0xfff6cc,k*1.375,-.376,.403,.72,.037,.139)
  for(const side of [-1,1]){
    const pier=wall(0,center+side*4.095,H/2,.12,1.064,H,.444)
    box(pier,'acStone',0xd6be9e,0,-1.762,.191,1.113,.511,.193)
    if(side<0){
      for(const k of [0,1]){
        box(pier,'metal',0x736246,-.223+.446*k,.106,.291,.399,1.552,.144)
        pane(pier,'cseBronze'+k,ivory,-.223+.446*k,.106,.371,.378,1.499)
      }
    }else{
      box(pier,'cast',0xd3c3af,0,.361,.276,.812,.621,.119)
      pane(pier,'csePlate',ivory,0,.361,.345,.796,.603)
    }
  }
  for(const [a,bx] of [[-L/2,left-1.113],[right+1.113,L/2]]){
    const n=Math.ceil((bx-a)/4.6),w=(bx-a)/n
    for(let j=0;j<n;j++){
      const x=a+(j+.5)*w
      const lower=wall(0,x,.265,.068,w-.046,.53,.176)
      const upper=wall(0,x,H-.362,.068,w-.046,.724,.186)
      upper.overhead=true
      const g=glass(0,x,1.917,.07,w-.05,2.731,lower,upper,j%2===0)
      box(g,'metal',ink,0,0,.077,.078,g.s.y,.088)
      box(upper,'brick',0xf5dfce,w*.5-.096,-1.661,.069,.225,H,.333)
    }
  }
  for(let f=1;f<levels;f++){
    const n=main?4:3,w=L/n
    for(let j=0;j<n;j++){
      const x=(j+.5)*w-L/2
      const upper=wall(f,x,H-.307,.062,w-.061,.614,.244)
      upper.overhead=true
      const low=part(f,x,.29,.062,w-.06,.58,.241)
      surface(low,'cseTiles',cream)
      const gl=glass(f,x,H*.493,-.205,w-.075,H-1.245,low,upper,(f+j)%6===0)
      for(let k=-2;k<3;k++)box(gl,'metal',steel,w*k/6,0,.075,.064,gl.s.y,.081)
      box(upper,'brick',0xfbe2ce,-w*.5+.239,f===1?-1.409:-1.717,.149,.478,f===1?H-.616:H,.604)
      for(const y of [.605,.823,1.055])box(low,'metal',steel,0,y-.29,.172,w,.042,.054)
      for(const k of [-1,0,1])box(low,'metal',steel,k*w/3,.513,.143,.04,.533,.045)
      if(f===levels-1)box(upper,'acStone',cream,0,.402,.069,w+.026,.21,.371)
    }
  }
  // Three separate shallow treads, landing and interior returns. Each is
  // supported by the nearest bay and has its own physical volume.
  const stair=(x,z,w,h,d)=>{
    const o=part(0,x,h/2,z,w,h,d)
    o.stair=true;surface(o,'cseStone',ivory)
    box(o,'metal',0x977d58,0,h/2-.028,d/2+.009,w,.043,.034)
    return o
  }
  stair(center,.858,6.92,.45,1.33)
  for(let j=0;j<3;j++){
    const h=.45-j*.15
    stair(center,1.747+j*.441,6.92,h,.423)
    stair(center,-.051-j*.43,3.28,h,.412)
  }
  for(const sign of [-1,1]){
    const x=center+sign*3.359
    const rail=part(0,x,.905,2.136,.081,.82,1.047)
    rail.stair=true;rail.finish='metal'
    for(const k of [-1,1])box(rail,'metal',0x948374,0,k<0?.019:-.108,k*.482,.073,.846,.073,Q(),'cylinder')
    box(rail,'metal',0xb09d83,0,.381,0,.089,.084,1.421,Q(.272))
  }
  if(!main){
    // A warm stone path joins the south doorway to the ring road.
    for(let i=0;i<3;i++){
      const deck=part(0,center,-.067,4.45+3.22*i,6.71,.18,3.19)
      deck.stair=true;surface(deck,'cseStone',0xe0ded7)
      for(const side of [-1,1])box(deck,'acStone',0x8d8069,side*3.224,.096,0,.112,.022,3.194)
    }
  }
  return true
}
