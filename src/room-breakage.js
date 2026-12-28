import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {V,Q,shapes,clamp,seeded} from './graphics.js'
import {wide as plates} from './rupture.js'

const libraries=new Map(),v=V(),dir=V(),a=V(),b=V()
const books=[0xa55039,0xe2b753,0x487384,0x345b4e,0xd8c695,0x35618a]
// Break apart the actual authored mesh at its component joints. Preserve
// printed faces with their nearest solid and reuse the original UV buffers.
// Each submesh is generated only once per furniture design.
export function joints(name){
  if(libraries.has(name))return libraries.get(name)
  const g=shapes[name],starts=g.userData.components,source=g.getIndex().array
  const parts=starts.map((lo,i)=>{
    const hi=starts[i+1]??source.length,box=new T.Box3()
    for(let j=lo;j<hi;j++)box.expandByPoint(v.fromBufferAttribute(g.attributes.position,source[j]))
    const p=box.getCenter(V()),u=box.getSize(V())
    const weight=u.x*u.y*u.z+.036*(u.x*u.y+u.x*u.z+u.y*u.z)
    return {lo,hi,box,p,weight,card:hi-lo===6}
  })
  const seeds=[],limit=parts.length>45?6:5
  for(let k=0;k<limit;k++){
    let best=-1,winner
    for(const p of parts){
      if(p.card||p.seed)continue
      let d=.9
      for(const q of seeds)d=Math.min(d,p.p.distanceToSquared(q.p))
      const score=Math.pow(p.weight,.59)*(.009+d)
      if(score>best){best=score;winner=p}
    }
    if(!winner)break
    winner.seed=true;winner.idx=[];winner.bounds=new T.Box3()
    seeds.push(winner)
  }
  for(const part of parts){
    let keeper,score=Infinity
    for(const s of seeds){
      if(s===part){keeper=s;break}
      const dist=s.box.distanceToPoint(part.p)
      const cost=dist*dist+part.p.distanceToSquared(s.p)*(part.card?.012:.16)
      if(cost<score){score=cost;keeper=s}
    }
    keeper.idx.push(...source.subarray(part.lo,part.hi));keeper.bounds.union(part.box)
  }
  const groups=seeds.map(({idx,bounds},i)=>{
    const mesh=new T.BufferGeometry(),shape='loose'+name+i
    for(const key of Object.keys(g.attributes))mesh.setAttribute(key,g.attributes[key])
    mesh.setIndex(idx);mesh.boundingBox=bounds;shapes[shape]=mesh
    return {shape,p:bounds.getCenter(V()),size:bounds.getSize(V())}
  })
  libraries.set(name,groups)
  return groups
}
export function affected(o,a,cell){
  // Keep a blast from clearing a second storey through a sound floor.
  let rr=a.rr
  const below=a.p.y<cell.origin.y-.35,above=a.p.y>cell.tile.home.y+.32
  if((below&&cell.base?.state==='fixed')||(above&&cell.tile.state==='fixed'))rr*=rr>160?.57:.19
  return o.distanceToSquared(a.p)<rr
}
const folio=/bookStack|studyPair|facultyDesk|files|classPair|classRows|dormLoft|wardrobe/
const glass=/scopeBench|supplyShelf|labCabinet|cafeteria|foodCounter|serverPair/

export class Breakage{
  constructor(s){
    this.s=s;this.random=seeded(563491);this.count=0;this.extras=0
    this.path=new R.Ray(V(),V())
    this.barrier=c=>{
      const actor=s.actors.get(c.handle)
      return actor&&actor.kind!=='slab'&&!actor.stair
    }
  }
  reset(){this.count=0;this.extras=0}
  throw(piece,origin,power,scale,carry=null){
    const r=this.random,s=this.s
    const impulse=clamp(power,.13,1.91)*scale
    const push=piece.p.clone().sub(origin).normalize()
    push.y=clamp(push.y,-.64,.43)*.57
    push.multiplyScalar(impulse*r(2.12,4.96)).add(V(r(-.63,.63),r(.63,2.2),r(-.63,.63)).multiplyScalar(impulse))
    if(carry)push.addScaledVector(carry,.22)
    const spin=V(r(-1,1),r(-1,1),r(-1,1)).multiplyScalar(2.4+impulse*2.86)
    piece.trim=true
    if(!piece.paper&&push.lengthSq()>4&&this.extras<31){
      // One forward contact query per large piece, not one per frame.
      const ray=this.path
      ray.origin=piece.p;ray.dir.copy(push).setY(0)
      const hit=s.world.castRayAndGetNormal(ray,1.12,true,R.QueryFilterFlags.ONLY_FIXED,undefined,undefined,undefined,this.barrier)
      if(hit&&hit.timeOfImpact>.015)piece.stop={t:s.time+hit.timeOfImpact*.91,actor:s.actors.get(hit.collider.handle),n:V().copy(hit.normal)}
    }
    s.rubble.throw(piece,push,spin);this.extras++
  }
  node(o,local,size,turn=Q()){
    return {p:local.applyQuaternion(o.q).add(o.p),q:o.q.clone().multiply(turn),s:size,parts:[],block:o.block,kind:'chunk',state:'free'}
  }
  leaves(o,origin,power){
    const s=this.s,r=this.random
    for(let i=0;i<6&&this.extras<42;i++){
      const leaf=i>1||o.shape!=='bookStack',w=r(.148,.207)
      const part=this.node(o,V(r(-.33,.33),r(-.07,.38),r(-.36,.36)).multiply(o.s),V(w,leaf?.006:.034,w*1.42),Q(r(-.75,.75),r(-1,1)))
      part.paper=leaf
      s.batch.add(part,'solid',leaf?0xf3eedc:books[Math.floor(r(0,books.length))],part.s)
      if(!leaf)s.batch.add(part,'solid',0xe7e3cd,V(w,.025,w*1.4),V(.004,0,0))
      this.throw(part,origin,power,1.19)
    }
  }
  breakWall(o,origin,power){
    const s=this.s,r=this.random
    s.fx.dust(o.p,3,3.2,.47);s.fx.bitsAt(o.p,13,.7,.54)
    for(const c of plates){
      const {x:w,y:h,z:d}=o.s
      const piece=this.node(o,V(c.x*w,-c.z*h,0),V(c.w*w*.92,d,c.d*h*.9),Q(Math.PI/2))
      s.batch.add(piece,'cast',c.z>.27?0xbbc3b6:0xe9e4d4,piece.s,V(),Q(),c.name)
      this.throw(piece,origin,power,r(.55,.93))
    }
    for(const sign of [-1,1]){
      const rim=this.node(o,V(o.s.x*.46,o.s.y*sign*.224,0),V(.064,o.s.y*r(.28,.56),.119))
      s.batch.add(rim,'iron',0x53605b,rim.s)
      this.throw(rim,origin,power,.66)
    }
  }
  split(o,origin,power,carry){
    const s=this.s
    for(const group of joints(o.shape)){
      const delta=group.p.clone().sub(a.set(0,.5,0)).multiply(o.s)
      const piece=this.node(o,delta,group.size.clone().multiply(o.s).max(b.setScalar(.018)))
      s.batch.add(piece,'room',o.tint||0xffffff,o.s,group.p.clone().multiply(o.s).negate(),Q(),group.shape)
      this.throw(piece,origin,power,this.random(.56,1.06),carry)
    }
    if(folio.test(o.shape))this.leaves(o,origin,power)
  }
  release(o,origin,force){
    const s=this.s,r=this.random,dist=o.p.distanceToSquared(s.player.translation())
    const limit=s.rubble.moving.size>250?15:40
    if(dist>37*37||this.count++>=8||this.extras>=limit){s.batch.erase(o);return}
    if(o.shape==='partition'){
      s.batch.erase(o);this.breakWall(o,origin,force);return
    }
    const fragile=glass.test(o.shape)
    if(fragile&&dist<16*16&&force>.59)s.fx.glass(o.p,o.q)
    if(fragile)s.fx.bitsAt(o.p,13,.52,.63,true)
    if(force>.77||fragile&&force>.55){
      s.batch.erase(o);this.split(o,origin,force);return
    }
    // A glancing hit tips a whole unit onto its side. It separates on a
    // hard landing or stays toppled if it only slides off its feet.
    o.furniture=true;o.trim=true
    const velocity=o.p.clone().sub(origin).normalize()
    velocity.y=Math.abs(velocity.y)*.3+r(.24,.58)
    velocity.multiplyScalar(r(3.8,6.9)*force)
    const spin=dir.set(0,1,0).cross(velocity).multiplyScalar(.91).clone()
    spin.y=r(-1.1,1.1)
    s.rubble.throw(o,velocity,spin)
  }
  impact(o,v){
    const s=this.s;o.furniture=false
    if(v.y>-4.35||this.extras>28||s.rubble.moving.size>220)return false
    s.batch.erase(o);s.rubble.moving.delete(o)
    const from=o.p.clone().addScaledVector(v,.08)
    this.split(o,from,.46,v);s.fx.bitsAt(o.p,8,.51,.47)
    return true
  }
}
