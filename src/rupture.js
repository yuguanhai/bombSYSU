import * as T from 'three'
import {V,Q,seeded,shapes,clamp} from './graphics.js'

// Cut a rectangle into non-uniform convex cells. The same perimeter drives
// both the visible rough edge and the inset contact hull. Cache by pattern,
// not by building or impact, so shards can share one instanced draw.
const pi=Math.PI, R=seeded(3219)
function clip(poly,p,n){
  const points=[]
  const side=([a,b])=>(a-p[0])*n[0]+(b-p[1])*n[1]
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],u=side(a),v=side(b)
    if(u<=0)points.push(a)
    if((u<=0)!==(v<=0)){
      const f=u/(u-v)
      points.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])
    }
  }
  return points
}
function cut(seeds,aspect,tag){
  return seeds.map((p,index)=>{
    let poly=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
    for(const b of seeds)if(b!==p)poly=clip(poly,[(p[0]+b[0])/2,(p[1]+b[1])/2],[(b[0]-p[0])*aspect,b[1]-p[1]])
    const xs=poly.map(a=>a[0]),zs=poly.map(a=>a[1])
    const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
    const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs)
    const ring=poly.map(([a,b])=>[(a-x)/w,(b-z)/d])
    // The centre of a highly skewed cell's bounds can lie outside the
    // polygon. Fan the caps around a point guaranteed to be inside it.
    const cx=ring.reduce((n,a)=>n+a[0],0)/ring.length,cz=ring.reduce((n,a)=>n+a[1],0)/ring.length
    const position=[],uv=[],hull=[],name='split'+tag+index
    const emit=(a,b,c,cap=false)=>{
      for(const v of [a,b,c]){
        position.push(...v)
        uv.push(cap?v[0]+.5:v[0]+v[2],cap?v[2]+.5:v[1]+.5)
      }
    }
    const nodes=[]
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length]
      for(const sign of [-1,1])hull.push(a*.91,sign*.46,b*.91)
      const count=Math.max(2,Math.ceil(4.35*Math.hypot(u-a,v-b)))
      for(let j=0;j<count;j++){
        const X=a+(u-a)*j/count,Z=b+(v-b)*j/count
        const vert=(y,f)=>[cx+(X-cx)*f,y,cz+(Z-cz)*f]
        const notch=R()<.22?R(.625,.846):R(.891,.988)
        nodes.push([vert(R(-.537,-.36),notch*R(.896,1.03)),vert(R(-.31,.29),R(.925,1.04)),vert(R(.373,.54),notch)])
      }
    }
    for(let i=0;i<nodes.length;i++){
      const a=nodes[i],b=nodes[(i+1)%nodes.length]
      emit([cx,.503,cz],b[2],a[2],true)
      emit([cx,-.505,cz],a[0],b[0],true)
      for(let j=0;j<2;j++){
        emit(a[j],a[j+1],b[j])
        emit(a[j+1],b[j+1],b[j])
      }
    }
    const mesh=shapes[name]=new T.BufferGeometry()
    mesh.setAttribute('position',new T.Float32BufferAttribute(position,3))
    mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    mesh.computeVertexNormals()
    // At street distance keep the same cut outline without subdividing
    // every exposed face into aggregate and chips.
    position.length=uv.length=0
    for(let j=0;j<ring.length;j++){
      const [a,b]=ring[j],[u,v]=ring[(j+1)%ring.length]
      const lo=[a,-.46,b],hi=[a,.47,b],end=[u,.47,v],foot=[u,-.46,v]
      emit([cx,.5,cz],end,hi,true);emit([cx,-.5,cz],lo,foot,true)
      emit(lo,hi,foot);emit(hi,end,foot)
    }
    const proxy=shapes[name+'Low']=new T.BufferGeometry()
    proxy.setAttribute('position',new T.Float32BufferAttribute(position,3))
    proxy.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    proxy.computeVertexNormals()
    const area=.5*Math.abs(poly.reduce((sum,[x,z],i)=>{
      const [a,b]=poly[(i+1)%poly.length]
      return sum+x*b-a*z
    },0))
    return {x,z,w,d,name,area,hull:new Float32Array(hull)}
  })
}
export const wide=cut([[-.36,-.31],[.03,-.37],[.36,-.19],[-.09,-.059],[-.41,.19],[.06,.285],[.399,.368]],1,'w')
const long=cut([[-.37,.22],[-.18,-.34],[.139,.04],[.4,-.03]],3.9,'l')
const small=cut([[-.32,-.14],[.25,-.18],[.07,.285]],1,'s')
// Irregular, offset fault lines replace the identical long rectangular strips
// once shed by lintels and uprights. A separate pattern breaks wide spans.
const diagonal=cut([[-.39,-.38],[-.22,-.12],[-.08,-.33],[.22,-.29],[.435,-.105],[.13,-.064],[-.39,.12],[-.12,.239],[.328,.15],[-.366,.396],[.078,.426],[.39,.38]],1,'b')
const splinter=cut([[-.409,-.03],[-.284,.315],[-.13,-.34],[.047,.24],[.207,-.148],[.415,.235]],3.05,'r')
const ribs=cut([[-.428,.061],[-.284,-.174],[-.124,.169],[.018,-.144],[.236,-.051],[.426,.233]],9.76,'n')
// A direct strike has a crushed core and surviving outer wedges. Rotate
// this fracture field so the finest cells surround the actual contact.
const crushed=cut([[-.36,-.24],[-.12,.022],[-.339,.32],[.085,.31],[.06,-.338],[.252,.033],
  [.403,-.122],[.431,.07],[.374,.223],[.328,-.362],[.414,.433]],1,'c')
const up=V(0,1,0)
const masonrySkin=new Set(['brick','axisClay','libRust','terracotta','clay','redTile'])
export const masonry=o=>masonrySkin.has(o.finish)||o.finish==='lime'&&!o.stair

// A slab held by the neighbouring edge should first curl away from a
// local tear. The lag, pivot and speed are per fragment, in world metres.
function hinge(piece,delta,normal,velocity,dist,r,plate){
  const arm=delta.clone().addScaledVector(normal,-delta.dot(normal))
  if(arm.lengthSq()<.003)return null
  const len=Math.min(piece.s.x,piece.s.z)
  arm.normalize().multiplyScalar(-len*r(.32,.67))
  const axis=arm.clone().cross(plate?up:normal)
  if(axis.lengthSq()<.0001)return null
  axis.normalize()
  const delay=clamp(dist*(plate?.061:.049)*r(.66,1.46),.034,.354)
  const turn=(plate?-1:1)*r(.48,1.26)*delay
  return {arm,axis,turn,delay,pin:piece.p.clone().sub(arm),q:piece.q.clone(),carry:velocity.clone()}
}
export function splitSurface(sim,o,origin,power,velocity,joint=null,coarse=false){
  const {s,q,p}=o,plate=o.kind==='slab'
  // Choose a local plane even on vertical masonry and rotated return walls.
  let w=s.x,height=s.y,d=s.z
  const frame=q.clone()
  if(s.z<Math.min(s.x,s.y)){height=s.z;d=s.y;frame.multiply(Q(pi/2))}
  else if(s.x<Math.min(s.y,s.z)){w=s.y;height=s.x;frame.multiply(Q(0,0,pi/2))}
  if(w<d){[w,d]=[d,w];frame.multiply(Q(0,pi/2))}
  const rng=sim.detailRandom,stone=masonry(o),column=o.kind==='post'
  const contact=origin.clone().sub(p).applyQuaternion(frame.clone().invert())
  const side=Math.abs(contact.z/d)>Math.abs(contact.x/w)&&w/d<1.72
  const crushedEdge=o.reason==='blast'&&w*d>6&&w/d<1.94&&power>.34&&
    Math.max(Math.abs(contact.x/w),Math.abs(contact.z/d))>.17
  const rotation=crushedEdge?(side?(contact.z>0?-pi/2:pi/2):contact.x>0?0:pi):
    (rng()<.5?0:pi)+(rng()<.5&&w/d<1.42?pi/2:0)
  if(rotation%pi){[w,d]=[d,w]}
  frame.multiply(Q(0,rotation))
  const dense=coarse||sim.rubble.moving.size>320
  const pieces=dense?(w/d>2?long:w*d>44?diagonal:w*d>16?wide:small):
    crushedEdge?crushed:w/d>5.2&&w>3.21?ribs:w/d>2?(w>4||rng()<.32?splinter:long):w*d<5?small:w*d>23||stone&&w*d>13?diagonal:wide
  // Use a monotonic displacement along long spandrels. The same cached
  // geometry produces different fracture spacing in neighbouring bays.
  const hitX=origin.clone().sub(p).applyQuaternion(frame.clone().invert()).x/w
  const bias=o.reason==='blast'?clamp(hitX*1.16,-.54,.54):rng(-.51,.51),bend=rng(-.032,.032)
  const distort=x=>x+bias*(.25-x*x)+bend*Math.sin(x*2*pi)
  const normal=up.clone().applyQuaternion(frame)
  if(normal.dot(p.clone().sub(origin))<0)normal.negate()
  const folded=plate&&!o.landed&&o.reason==='support'&&joint
  const loose=folded?up.clone().cross(joint.bend).negate().normalize():null
  const slabSpan=folded?Math.max(.2,Math.abs(V(w,0,0).applyQuaternion(frame).dot(loose))+
    Math.abs(V(0,0,d).applyQuaternion(frame).dot(loose))):1
  const peeling=sim.rubble.moving.size<274&&w>1.65&&!o.landed&&!folded
  const wake=sim.rubble.moving.size<272&&power>.38
  const fragments=[]
  for(const cell of pieces){
    let x=cell.x,span=cell.w
    if(pieces===ribs||pieces===splinter||pieces===long){
      const u=distort(x-span*.5),v=distort(x+span*.5)
      x=(u+v)*.5;span=v-u
    }
    const delta=V(x*w,0,cell.z*d).applyQuaternion(frame)
    const dim=V(span*w,height,cell.d*d),pos=p.clone().add(delta)
    const dir=pos.clone().sub(origin)
    const dist=dir.length()
    const v=velocity.clone()
    const intensity=power*rng(.7,1.29)
    const bulk=Math.max(.25,dim.x*dim.z*height)
    const push=Math.min(17.6,intensity*(plate?5.7:stone?9.3:7.8)/(.82+dist*.37)*clamp(Math.pow(.58/bulk,.31),.44,1.24))
    const spin=V(rng(-1,1),rng(-1,1),rng(-1,1)).multiplyScalar(.64+push*.37)
    // Motion is continuous across the tear. The unsupported corner drops
    // first, while the back edge rolls off the last bearing under its own load.
    const sag=folded?clamp(.5+delta.dot(loose)/slabSpan):0
    if(folded){
      const omega=(.35+1.95*sag)*joint.flex/Math.sqrt(Math.max(.92,dim.x*.51))
      spin.multiplyScalar(.54).addScaledVector(joint.bend,omega)
      v.y-=Math.min(3.2,sag*(.83+.41*slabSpan)*joint.flex)
      v.addScaledVector(loose,.46*sag).addScaledVector(joint.bend,rng(-.26,.26))
    }
    if(push>0){
      v.addScaledVector(dir.normalize().addScaledVector(up,.086),push)
      v.addScaledVector(normal,push*rng(.071,.264))
    }
    if(column)v.y-=rng(.14,.68)
    const piece={p:pos,q:frame.clone(),s:dim,bulk:w*d*height*cell.area,breakable:dim.x*dim.z>(stone?1.1:1.67)||dim.x>1.93,masonry:stone,kind:'chunk',state:'free',block:o.block,parts:[],born:sim.time,plate}
    const tint=sim.concrete.clone().multiplyScalar(rng(.73,1.03))
    const mat=stone&&pieces!==diagonal&&pieces!==ribs?'brick':'cast'
    sim.batch.add(piece,mat,stone&&mat==='cast'?0xc88866:tint,dim,V(),Q(),cell.name)
    if((plate&&rng()<.39||column&&rng()<.33)&&sim.dynamic.size<102){
      for(let i=-1;i<=1;i+=2){
        const length=rng(.28,.78),at=plate?V(i*dim.x*.11,0,dim.z*.33):V(dim.x*.37,0,dim.z*.18*i)
        sim.batch.add(piece,'iron',0x674f3a,V(.022,length,.022),at,plate?Q(1.54+rng(-.22,.22),0,i*.16):Q(.02,.09,-1.46+rng(-.17,.17)),'cylinder')
      }
    }
    if(wake&&stone&&rng()<.49){
      const bit=V(rng(-.32,.32)*dim.x,height*.433,rng(-.37,.37)*dim.z)
      sim.batch.add(piece,'cast',rng()>.52?0xc78d69:0xdcad8e,V(.23,.119,.142),bit,Q(.064,rng(-.62,.62),.149),'rock')
    }
    let peel=peeling&&dist>1.02&&rng()<(plate?.88:.63)?hinge(piece,delta,normal,velocity,dist,rng,plate):null
    if(folded&&joint.held&&sag<.62&&!dense){
      const arm=loose.clone().multiplyScalar(Math.min(.46*dim.x,.39*dim.z))
      const delay=(.68-sag)*.25+.04
      peel={arm,pin:pos.clone().sub(arm),q:frame.clone(),axis:joint.bend,delay,turn:delay*1.31,
        carry:velocity.clone().multiplyScalar(.33)}
    }
    fragments.push({piece,v,spin,cell,peel})
  }
  // Keep the largest fragments physical first when debris density peaks.
  fragments.sort((a,b)=>b.piece.s.x*b.piece.s.z-a.piece.s.x*a.piece.s.z)
  for(let i=0;i<fragments.length;i++){
    const {piece,v,spin,cell,peel}=fragments[i]
    const high=coarse?0:plate?(sim.dynamic.size>65?1:2):1
    if(i<high&&!(folded&&peel)&&sim.roomForDebris(plate)){
      const hull=cell.hull.slice(),dim=piece.s
      for(let j=0;j<hull.length;j+=3){hull[j]*=dim.x;hull[j+1]*=dim.y;hull[j+2]*=dim.z}
      sim.addBody(piece,true,hull)
      sim.dynamic.add(piece)
      piece.body.setLinvel(v,true);piece.body.setAngvel(spin,true)
      if(v.lengthSq()>100)piece.body.enableCcd(true)
    }else sim.rubble.throw(piece,v,spin,peel)
  }
}
