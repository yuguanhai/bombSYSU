import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,Q,seeded,shapes,paint} from './graphics.js'

const pi=Math.PI
const destinations=['图书馆','体育馆','公共教学楼','活动服务中心','北餐厅','南餐厅','学生宿舍','行政会议中心','校园巴士','田径场','超算中心','门诊部']
// A single shared atlas for the different messages. Each instance stores
// its atlas origin in the red and green components of its colour.
function panels(){
  const random=seeded(34932)
  const map=paint(2048,1536,g=>{
    for(let id=0;id<32;id++){
      g.save();g.translate((id%4)*512,Math.floor(id/4)*192)
      const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
      const type=(text,x,y,size,max=485,color='#f3ebd7')=>{
        g.textAlign='center';g.fillStyle=color
        g.font='bold '+size+'px "Microsoft YaHei",sans-serif'
        g.fillText(text,x,y,max)
      }
      const green='#154a42',paper='#f1e9c9',red='#973e2f'
      rect(0,0,512,192,green)
      if(id<12){
        rect(6,6,500,180,'#d7c18c');rect(9,9,494,174,green)
        type(destinations[id],256,125,83)
      }else if(id<16){
        const palette=[['#1e736a','#6cb8a0'],['#9f4d33','#e4a869'],['#255176','#65a8bc'],['#74466d','#b68895']]
        rect(0,0,512,192,'#d9d6c1')
        rect(0,0,512,32,green)
        type(['校 园 公 告 栏','社 团 资 讯','运 动 风 采','园 区 公 告'][id-12],113,24,21)
        type('中山大学  ·  东校园',435,22,13)
        for(let i=0;i<5;i++){
          const x=10+i*99,y=43+random(-3,4),[ink,light]=palette[(i+id)%4]
          rect(x+2,y+3,91,135,'#aaa99d')
          if((i+id)%3!==1){
            rect(x,y,91,135,'#fffdf2')
            type(['通知','活动安排','公告','报名须知','开放时间'][i],x+45,y+24,15,80,red)
            rect(x+7,y+30,76,1,red)
            for(let j=0;j<10;j++)rect(x+8,y+41+j*6,random(43,74),1.6,'#787770')
            rect(x+50,y+115,32,2,'#646456')
          }else{
            rect(x,y,91,135,ink)
            type(['读书节','社团招新','运动会','摄影展'][(i+id)%4],x+45,y+33,19,80)
            for(let k=0;k<3;k++){
              g.beginPath();g.arc(x+28+17*k,y+73,19,0,pi*2);g.fillStyle=k===1?paper:light;g.fill()
            }
            rect(x+10,y+110,70,2,paper);rect(x+20,y+116,50,2,paper)
          }
          rect(x+43,y+2,4,4,'#8f5335')
        }
      }else if(id===16){
        rect(0,0,512,192,paper);rect(0,0,512,42,green)
        type('校园巴士  /  CAMPUS SHUTTLE',256,31,25)
        for(let j=0;j<2;j++){
          const y=77+j*67
          rect(39,y,429,4,j?green:red)
          for(let i=0;i<5;i++){
            const x=40+i*107
            g.beginPath();g.arc(x,y+2,7,0,pi*2);g.fillStyle=green;g.fill()
            type(destinations[[1,0,2,7,10,9,3,4,5,6][j*5+i]],x,y+29,14,75,green)
          }
        }
      }else if(id===17){
        rect(0,0,512,192,'#174038')
        type('中 山 大 学    东 校 园',256,87,56)
        type('SUN YAT-SEN UNIVERSITY   /   EAST CAMPUS',256,147,20)
      }else if(id===18||id===19){
        type(id===18?'非机动车停放区':'校园巴士候车亭',256,98,66)
        type(id===18?'BICYCLE PARKING':'CAMPUS SHUTTLE',256,151,28,470,'#e1c084')
      }else if(id===20){
        rect(0,0,512,192,'#263538')
        for(const sign of [-1,1]){
          type(sign<0?'主 队':'客 队',256+sign*122,44,30)
          rect(154+sign*122,59,204,114,'#121f20')
          type('00',256+sign*122,152,101,200,'#edc173')
        }
      }else if(id===21||id===22){
        rect(0,0,512,192,id===21?'#276181':'#485457')
        type(id===21?'可回收物':'其他垃圾',256,116,73)
      }else if(id===23){
        type('P    非机动车',256,121,91)
      }else{
        const col=['#497686','#44764a','#cb7452','#7f4036'][id%4]
        rect(0,0,512,192,col)
        type(['阅读，让心灵旅行','爱护草木   文明校园','活力校园   青春飞扬','博学   审问   慎思   明辨   笃行'][id%4],256,100,50)
        type('中 山 大 学     东 校 园',256,159,23)
      }
      g.restore()
    }
  })
  const material=new T.MeshLambertMaterial({map})
  material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv = instanceColor.rg + (.98*vMapUv+.01)/vec2(4.,8.);')
      .replace('#include <color_vertex>','vColor=vec3(1.);')
  }
  return material
}
export const panelTint=id=>new T.Color().setRGB((id%4)/4,(7-Math.floor(id/4))/8,0)

// There is one merged mesh per vehicle type. Components whose vertex
// colour is white take the frame paint of the individual parked vehicle.
function cycle(electric){
  const list=[],black=0x202629,dark=0x393e40,silver=0xbcc1bc,painted=0xffffff
  const unit=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,5,1,true)
  function part(geo,c,p,q=Q(),size=V(1,1,1)){
    const g=geo.index?geo.toNonIndexed():geo.clone()
    g.applyMatrix4(new T.Matrix4().compose(p,q,size))
    const n=g.getAttribute('position').count,color=new T.Color(c),data=new Float32Array(n*3)
    for(let i=0;i<n;i++)color.toArray(data,i*3)
    g.setAttribute('color',new T.BufferAttribute(data,3))
    list.push(g)
  }
  const box=(c,x,y,z,w,h,d,q)=>part(unit,c,V(x,y,z),q,V(w,h,d))
  const bar=(c,x,y,z,a,b,f,d)=>{
    const p=V(x,y,z),v=V(a,b,f).sub(p),length=v.length()
    part(tube,c,p.addScaledVector(v,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()),V(d,length,d))
  }
  const r=electric?.23:.311,b=electric?.55:.515
  for(let k of [-1,1]){
    const z=b*k,width=electric?.045:.022
    part(new T.TorusGeometry(r-width,width,4,14),black,V(0,r,z),Q(0,pi/2))
    if(electric){
      bar(silver,-.051,r,z,.051,r,z,.30)
      box(dark,0,r,z,.107,.147,.152)
      box(painted,0,.485,z,.153,.062,.425)
    }else{
      for(let i=0;i<5;i++){
        const a=i*pi/5,y=Math.sin(a)*r,t=Math.cos(a)*r
        bar(silver,0,r-y,z-t,0,r+y,z+t,.009)
      }
      bar(dark,-.057,r,z,.057,r,z,.086)
    }
  }
  if(electric){
    box(dark,0,.212,.01,.34,.109,1.041)
    box(painted,0,.463,.401,.395,.419,.614)
    box(painted,0,.568,-.401,.393,.647,.16,Q(.232))
    box(black,0,.737,.369,.427,.139,.675)
    box(0xbc4033,0,.561,.726,.296,.073,.05)
    box(0xf8d575,0,.411,.714,.193,.09,.032)
    box(painted,0,.97,-.321,.327,.15,.21)
    box(0xe9e6c4,0,.963,-.44,.193,.082,.026)
    bar(dark,0,.23,-b,0,1,-.329,.059)
    for(const k of [-1,1]){
      bar(dark,.19*k,1,-.32,.28*k,1.142,-.33,.012)
      box(dark,.28*k,1.156,-.333,.108,.065,.034)
    }
  }else{
    bar(painted,0,r,b,0,.276,.085,.052)
    bar(painted,0,.276,.085,0,.747,-.411,.067)
    bar(painted,0,.312,.082,0,.871,.208,.054)
    bar(painted,0,r,b,0,.786,.188,.027)
    bar(painted,0,.688,.174,0,.749,-.407,.038)
    bar(silver,0,r,-b,0,1.037,-.353,.041)
    bar(dark,0,r,-b,0,.619,-.448,.054)
    box(black,0,.92,.226,.168,.071,.27)
    box(dark,0,.664,.475,.153,.036,.24)
    box(0xe34935,0,.648,.608,.121,.045,.027)
    box(black,0,.267,.12,.302,.031,.13)
    bar(dark,0,.265,.111,0,.002,.301,.021)
  }
  const y=electric?.989:1.044,z=electric?-.327:-.355
  bar(dark,-.301,y,z,.301,y,z,.039)
  box(dark,0,y-.265,-.558,.316,.031,.265)
  for(let k of [-1,1]){
    box(dark,k*.148,y-.181,-.558,.019,.172,.242)
    box(dark,0,y-.107,-.558+k*.122,.317,.023,.023)
    for(let i=-2;i<=2;i++)box(dark,i*.064,y-.181,-.558+k*.122,.012,.157,.014)
  }
  return mergeGeometries(list)
}
export function streetMaterials(m){
  shapes.cityBike??=cycle(false)
  shapes.cityScooter??=cycle(true)
  m.streetCycle=new T.MeshLambertMaterial({vertexColors:true})
  m.streetCycle.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <color_vertex>','vColor = max(instanceColor.r,max(instanceColor.g,instanceColor.b))<.025 ? instanceColor*(.35+.65*color.g) : (color.g>.99 ? instanceColor : color);')
  }
  m.streetPanel=panels()
  m.streetLite=new T.MeshLambertMaterial({color:0xb5d5d5,transparent:true,opacity:.41,depthWrite:false})
}
