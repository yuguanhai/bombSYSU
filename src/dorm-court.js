import {V,Q} from './graphics.js'

const cream=0xf8fafb,plinth=0xbac0bb,metal=0x848d90,light=0xf2f5f6
const depth=1.455

// The east campus' narrow light wells are not uniform rectangles. Locate a
// clear cross-section between the two galleries, outside any surveyed returns.
export function findStair(b){
  if(!b.rings[1])return
  const toLocal=Q(0,b.angle),toWorld=Q(0,-b.angle)
  const ring=b.rings[1].map(([x,z])=>V(x,0,z).applyQuaternion(toLocal))
  const min=Math.min(...ring.map(p=>p.z)),max=Math.max(...ring.map(p=>p.z))
  const left=Math.min(...ring.map(p=>p.x)),right=Math.max(...ring.map(p=>p.x))
  const lanes=[]
  for(let x=left+2.65;x<right-2.65;x+=.1875){
    if(ring.some(p=>Math.abs(p.x-x)<2.2&&p.z>min+.32&&p.z<max-.32))continue
    if(b.cells.some(([l,t,r,d])=>x+2.22>l&&x-2.22<r&&d>min+.25&&t<max-.25))continue
    const z=[]
    for(let i=0;i<ring.length;i++){
      const a=ring[i],p=ring[(i+1)%ring.length]
      if((a.x<x)===(p.x<x))continue
      z.push(a.z+(p.z-a.z)*(x-a.x)/(p.x-a.x))
    }
    if(z.length!==2||Math.abs(z[1]-z[0])<6.95)continue
    lanes.push({x,north:Math.min(...z),south:Math.max(...z),toLocal,toWorld})
  }
  return lanes[Math.floor(lanes.length*.565)]
}

export function gallery(K,A,edge){
  const {H,decal,add,stair}=K
  const {x,z,f,w,make}=A
  const cap=.405
  const lintel=make('wall',H-cap,cap,.169,-.012,0,w,'lifeTile',cream)
  lintel.overhead=true
  const clip=edge.k===0?.56:edge.k===edge.n-1?-.56:0
  const deck=make('wall',H-.191,.187,depth-.14,(depth+.14)/2,clip*.5,w-Math.abs(clip))
  deck.overhead=true;deck.finish='cast'
  add(deck,'cast',cream,-clip*.5,0,-.509,w+.016,.193,depth+.89)
  add(deck,'metal',metal,-clip*.5,-.012,.665,w,.042,.039)
  add(deck,'lifeTile',light,-clip*.5,.09,-.513,w,.041,depth+.9)
  add(deck,'metal',metal,0,-.127,-.019,1.221,.064,.149)
  add(deck,'solid',0xfff3ce,0,-.163,-.019,1.123,.028,.083)
  if(!f){
    if(edge.k%2===0){
      A.pier(w/2-.183,.22,.322,.386,H-cap,'lifeTile',cream,plinth)
    }
    return
  }
  const local=V(x,0,z).applyQuaternion(stair.toLocal)
  const gap=Math.abs(local.x-stair.x)<w*.5+1.86
  const portal=gap||edge.k%3===1
  const doorW=Math.min(1.259,w*.368),front=w-doorW,clearH=H-cap
  const panel=make('wall',0,clearH,.165,-.01,doorW/2,front,'lifeTile',cream)
  add(panel,'lifeTile',plinth,0,.566-clearH/2,.092,front,1.127,.036)
  add(panel,'metal',metal,-front*.5+.012,0,.129,.101,clearH,.121)
  if(front>1.03){
    add(panel,'lifeWindow0',0xd6e0d6,.063,.39,.119,front*.726,1.086,.081)
    add(panel,'cast',cream,.063,-.178,.172,front*.735,.069,.20)
  }
  const u=-(w-doorW)*.5
  const transom=make('wall',2.214,clearH-2.214,.169,-.012,u,doorW,'lifeWindow1',0xc3cbc4)
  transom.overhead=true
  add(transom,'metal',metal,0,-transom.s.y/2,.102,doorW,.1,.109)
  add(transom,'metal',metal,-doorW*.5+.061,-clearH/2,.112,.106,2.24,.116)
  if(!portal){
    const door=make('wall',0,2.211,.086,-.015,u,doorW,'solid',edge.k%2?0x865335:0x9f7255)
    add(door,'lifeTile',0xa37b5c,0,.046,.05,doorW-.106,2.084,.044)
    add(door,'metal',light,doorW*.349,-.019,.083,.102,.253,.068)
    add(door,'metal',metal,doorW*.272,.014,.129,.234,.038,.059)
    add(door,'metal',0x25544a,0,.649,.081,.347,.178,.032)
  }
  // Leave only the landing clear, even if it straddles two bays.
  const side=Math.sign(Math.cos(A.a+K.b.angle)),mid=(stair.x-local.x)*side
  let left=-w/2+Math.max(0,clip),right=w/2+Math.min(0,clip)
  if(gap){
    if(mid>0)right=Math.min(right,mid-1.808)
    else left=Math.max(left,mid+1.808)
  }
  const rw=right-left
  if(rw<.285)return
  const rail=make('wall',0,1.03,.088,depth-.069,(left+right)*.5,rw)
  rail.finish='metal'
  decal(rail,'lifeBar',0,0,0,rw,.981)
  add(rail,'metal',metal,0,.487,0,rw,.064,.067)
  add(rail,'metal',metal,rw*.5-.039,0,0,.066,1.034,.067)
  add(rail,'cast',cream,0,-.445,0,rw,.151,.172)
}

export function flights(K){
  const {stair,H,levels,add,s,contact}=K
  if(!stair)return
  const {north,south,x,toWorld}=stair
  const run=south-north-2*depth,angle=Math.atan2(H,run),len=Math.hypot(run,H),steps=19
  for(let f=0;f<levels-1;f++){
    const dir=f%2?-1:1
    const p=V(x-.864*dir,H*(f+.5)-.119,(north+south)*.5).applyQuaternion(toWorld)
    const q=toWorld.clone().multiply(Q(-dir*angle))
    const o=s.fixed('wall',f,p,V(1.602,.198,len-.38),q)
    Object.assign(o,contact(f,p.x,p.z),{stair:true,finish:'cast',courtFlight:true})
    add(o,'cast',0xbcb3a3,0,0,0,1.602,.198,len)
    const level=Q(dir*angle)
    for(let j=0;j<steps;j++){
      const z=(j-(steps-1)*.5)*len/steps
      add(o,'cast',0xe4ddcd,0,.086,z,1.603,.181,run/steps+.018,level)
      if(j%3===0)for(const k of [-1,1])add(o,'metal',metal,k*.74,.553,z,.04,1.049,.04,level)
    }
    for(const k of [-1,1]){
      add(o,'metal',metal,k*.74,.972,0,.071,.072,len+.049)
      add(o,'metal',light,k*.74,.522,0,.043,.041,len)
    }
  }
}
