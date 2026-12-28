import * as T from 'three'
import {V,Q,seeded,shapes,clamp} from './graphics.js'
import {grade} from './rubble.js'
import {masonry} from './rupture.js'
const noise=seeded(8345)
// The back of each reveal slots inside the surviving floor. The front is a
// torn outline in plan and in section, with exposed aggregate on its edge.
for(let k=0;k<4;k++){
  const v=[],uv=[],tri=(a,b,c)=>{for(const p of [a,b,c]){v.push(...p);uv.push(p[0]+.5,p[2]+p[1])}}
  let prev
  for(let j=0;j<=19;j++){
    const x=j/19-.5
    const z=(.548+.22*Math.cos(x*10+k*2)+noise(-.19,.227))*(j===0||j===19?.12:1)
    const lip=noise(-.28,.17)-z*.26
    const section=[[x,.46,-.09],[x,.411+lip,z*noise(.59,1.06)],[x,lip,z],[x,lip-.39,z*noise(.49,.93)],[x,-.47,-.09]]
    if(prev)for(let i=0;i<4;i++){
      tri(prev[i],section[i+1],section[i]);tri(prev[i],prev[i+1],section[i+1])
    }
    prev=section
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals();shapes['torn'+k]=g
}
const ink=new T.Color()
export function scorch(o){
  if(o.kind==='window'||o.burned||o.hp>.85*o.maxHp)return
  const ratio=Math.max(.21,.68*o.hp/o.maxHp+.105)
  o.burned=true
  for(const {idx,pool} of o.parts){
    if(pool.mat==='crack')continue
    const mesh=pool.mesh
    mesh.getColorAt(idx,ink)
    ink.multiplyScalar(ratio);ink.b*=.9
    mesh.setColorAt(idx,ink);mesh.instanceColor.needsUpdate=true
  }
}
const lookup=new WeakMap()
function neighbours(b,o){
  let map=lookup.get(b.pieces)
  const cell=p=>Math.floor(p/6)
  if(!map){
    map=new Map();lookup.set(b.pieces,map)
    for(const t of b.pieces)if(t.kind==='wall'||t.kind==='post'){
      const key=cell(t.home.x)*4096+cell(t.home.z)
      if(!map.has(key))map.set(key,[])
      map.get(key).push(t)
    }
  }
  const out=[]
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const row=map.get((cell(o.home.x)+i)*4096+cell(o.home.z)+j)
    if(row)for(const t of row)if(t.state==='fixed'&&Math.abs(o.home.y-t.home.y)<4.6)out.push(t)
  }
  return out
}
function rib(s,a,point,end,thick){
  const v=end.clone().sub(point)
  s.batch.add(a,'iron',0x5b4334,V(thick,v.length()+.022,thick),point.clone().lerp(end,.5),Q().setFromUnitVectors(V(0,1,0),v.normalize()),'cylinder')
}
function tear(s,anchor,edge,turn,len,thickness,rip,brick,steel){
  const r=s.rimRandom
  const at=(x,y,z)=>V(x,y,z).applyQuaternion(turn).add(edge)
  const id=Math.floor(r(0,4)),color=brick?0xc38b6c:r()<.42?0x94897b:0xc5b9a7
  s.batch.add(anchor,'cast',color,V(len,thickness,rip),edge,turn,'torn'+id)
  const n=Math.min(6,Math.ceil(len*1.34))
  for(let i=0;i<n;i++){
    const x=(i+r(.145,.85))/n-.5
    if(x<-.41||x>.41)continue
    const dim=V(r(.199,.461),thickness*r(.66,1.41),rip*r(.296,.639))
    const q=turn.clone().multiply(Q(r(-.42,.33),r(-.27,.27),r(-.34,.31)))
    s.batch.add(anchor,'cast',brick?i%2?0xc7835e:0xa16242:i%2?0xd7c8b1:0x978879,dim,
      at(x*len,r(-.1,.064),dim.z*.305),q,brick?'fracture'+i%4:'splits'+i%3)
  }
  if(!steel)return
  if(len>2.07&&rip>.51){
    const left=r(-.281,.281)*len
    const yaw=r(-.47,.43),sag=r(.26,.59),d=rip*r(.721,1.056)
    const q=turn.clone().multiply(Q(sag,yaw,r(-.21,.22)))
    const point=at(left,0,-.042).add(V(0,0,d*.293).applyQuaternion(q))
    const size=V(Math.min(len*.37,r(.627,1.294)),thickness*r(.871,1.426),d)
    s.batch.add(anchor,'cast',0xb7aca0,size,point,q,'splits'+Math.floor(r(0,3)))
  }
  // Crooked, anchored bars with a short kink where the cover gave way.
  for(let i=0;i<(len>3?4:2);i++){
    const x=r(-.423,.413)*len,l=r(.499,.99)*rip
    const p=at(x,-.018,-.039),mid=at(x+r(-.126,.123),r(-.18,.01),l)
    const tip=at(x+r(-.276,.236),r(-.793,-.303),l+r(.286,.696))
    const thick=r(.031,.054)
    rib(s,anchor,p,mid,thick);rib(s,anchor,mid,tip,thick*.93)
  }
}
function wallEdge(s,o){
  if(o.s.x<.57||o.stair||o.s.z>1.32||o.s.y<.28||!s.plots[o.block]?.pieces)return
  const b=s.plots[o.block],r=s.rimRandom
  if(b.rimTick!==s.round){b.rimTick=s.round;b.rimCount=0}
  if(b.rimCount++>12)return
  const m=masonry(o),w=o.s.x
  let sides=0
  for(const a of neighbours(b,o)){
    if(a===o||a.stair||a.s.z>.96||(a.scars||0)>=3||a.kind==='wall'&&Math.abs(o.q.dot(a.q))<.956)continue
    const v=o.home.clone().sub(a.home).applyQuaternion(a.q.clone().invert())
    if(Math.abs(v.z)>.58)continue
    const gap=Math.abs(v.x)-(a.s.x+w)*.5
    const lo=Math.max(-a.s.y*.5,v.y-o.s.y*.5),hi=Math.min(a.s.y*.5,v.y+o.s.y*.5)
    if(gap<-.36||gap>.62||hi-lo<.312)continue
    const sign=Math.sign(v.x)||1
    const edge=V(a.s.x*sign*.5,(hi+lo)*.5,clamp(v.z,-.12,.12))
    const turn=Q(0,sign*Math.PI*.5).multiply(Q(0,0,Math.PI*.5))
    tear(s,a,edge,turn,hi-lo,clamp(o.s.z,.137,.39),Math.min(w*.44,r(.68,1.47)),m,!m&&hi-lo>1.09)
    a.scars=(a.scars||0)+1
    if(++sides===2)break
  }
  // Broken spandrels often leave the slab above or below as the only
  // surviving neighbour. Dress the actual slab lip, inside its local bounds.
  for(const a of [o.top,o.base]){
    if(a?.state!=='fixed'||a.kind!=='slab'||(a.scars||0)>=6)continue
    const v=o.home.clone().sub(a.home).applyQuaternion(a.q.clone().invert())
    if(Math.abs(v.y)>o.s.y*.5+.61)continue
    const cross=Math.abs(v.x)/a.s.x>Math.abs(v.z)/a.s.z
    const along=cross?'z':'x',out=cross?'x':'z',dir=Math.sign(v[out])||1
    const len=Math.min(w,a.s[along])*.915
    if(Math.abs(v[out])>a.s[out]*.5+1.43||len<.89)continue
    const p=V();p[out]=dir*(a.s[out]*.5-.061)
    p[along]=clamp(v[along],(len-a.s[along])*.5,(a.s[along]-len)*.5)
    p.y=Math.sign(v.y)*a.s.y*.43
    const yaw=cross?dir*Math.PI*.5:dir<0?Math.PI:0
    const turn=Q(0,yaw).multiply(Q(-Math.sign(v.y)*1.22))
    tear(s,a,p,turn,len,.293,Math.min(o.s.y*1.51,r(.813,1.693)),m,!m&&r()<.807)
    a.scars=(a.scars||0)+1
  }
}
export function raggedEdge(s,o){
  if(o.kind==='wall')return wallEdge(s,o)
  if(o.kind!=='slab'||!o.joints)return
  const r=s.rimRandom
  for(const anchor of o.joints){
    if(anchor.state!=='fixed')continue
    const v=o.home.clone().sub(anchor.home).applyQuaternion(anchor.q.clone().invert())
    const horiz=Math.abs(v.x)>Math.abs(v.z),dim=horiz?'z':'x',out=horiz?'x':'z'
    const sign=v[out]<0?-1:1
    const a=horiz?sign*Math.PI*.5:sign<0?Math.PI:0,turn=Q(0,a).multiply(Q(r(.105,.416)))
    const len=Math.min(o.s[dim],anchor.s[dim])*.975
    const edge=V();edge[out]=sign*anchor.s[out]*.5
    const thickness=clamp(anchor.s.y,.19,.39)
    const rip=Math.min(o.s[out]*.43,r(1.21,2.731))
    tear(s,anchor,edge,turn,len,thickness,rip,false,true)
  }
}
// The height field stores crushed material. The scatter above it keeps the
// actual transforms of settled wreckage. Only the neighbourhood of the player
// needs GPU slots, so another district can never evict an earlier ruin.
const pitch=2.65,cell=x=>Math.floor(x/pitch),region=x=>Math.floor(x/24)
shapes.ballast=new T.OctahedronGeometry(.582,0)
const volume=o=>Math.abs(o.s.x*o.s.y*o.s.z)
const rubbleColors=[0xb3a795,0x988f84,0xd3c6b6,0x8d8276,0xc0b7aa]
for(let i=0;i<4;i++){
  const r=seeded(1129+i*179),pos=[],uv=[],n=11
  const ring=(radius,h,jitter)=>Array.from({length:n},(_,j)=>{
    const angle=(j+r(-.26,.26))*Math.PI*2/n,d=radius*r(.78,1.19)
    return [Math.cos(angle)*d,h+r(-jitter,jitter),Math.sin(angle)*d]
  })
  const outer=ring(1,-.12,.044),middle=ring(.66,.4,.24),inner=ring(.29,.79,.16)
  const tri=(a,b,c)=>{for(const p of [a,b,c]){pos.push(...p);uv.push(p[0],p[2])}}
  for(let j=0;j<n;j++){
    const k=(j+1)%n
    for(const [a,b] of [[outer,middle],[middle,inner]]){
      tri(a[j],b[j],a[k]);tri(a[k],b[j],b[k])
    }
    tri(inner[j],[.043,1,-.034],inner[k])
  }
  const g=shapes['scree'+i]=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
}
export class Spoil{
  constructor(s){
    this.s=s;this.piles=new Map();this.regions=new Map()
    this.above=new Set();this.archived=0;this.merged=0
  }
  key(p){return cell(p.x)*4096+cell(p.z)}
  zone(p){
    const x=region(p.x),z=region(p.z),id=x*4096+z
    let t=this.regions.get(id)
    if(!t)this.regions.set(id,t={x:x*24+12,z:z*24+12,lod:0,items:new Set(),layers:new Map()})
    return t
  }
  detail(o,lod){
    if(!lod&&!o.stored)return
    const batch=this.s.batch
    if(!o.stored)o.stored=batch.saveParts(o,0)
    batch.erase(o)
    if(!lod){batch.restoreParts(o,o.stored);o.stored=null;return}
    if(lod===3)return
    // Instanced coarse cut faces retain the footprint, orientation and
    // colour. Preserve the original records for close inspection and hits.
    for(const a of o.stored){
      if(lod===2&&!a.shape.startsWith('scree')&&!a.shape.startsWith('split')&&a!==o.stored[0])continue
      const shape=shapes[a.shape+'Low']?a.shape+'Low':a.shape==='rock'?'ballast':a.shape
      batch.add(o,a.mat,a.color,null,null,null,shape,a.local)
    }
  }
  tick(){
    if(this.s.round%12!==0)return
    const p=this.s.player.translation()
    for(const t of this.regions.values()){
      const d=(p.x-t.x)**2+(p.z-t.z)**2
      const lod=d>(t.lod===3?189:215)**2?3:d>(t.lod>=2?87:104)**2?2:
        d>(t.lod>=1?31:42)**2?1:0
      if(lod===t.lod)continue
      t.lod=lod
      for(const o of t.items)this.detail(o,lod)
    }
  }
  lift(p,y){
    let h=0
    const a=cell(p.x),b=cell(p.z)
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const g=this.piles.get(i*4096+j)
      if(!g||Math.abs(g.p.y-y)>.58)continue
      const d=Math.hypot(g.p.x-p.x,g.p.z-p.z)
      h=Math.max(h,g.height*(1-d/g.radius))
    }
    return h
  }
  land(o){
    if(o.on||o.savedFloor||o.deposited||o.furniture||o.trim||o.s.x*o.s.z<.034)return
    const s=this.s,y=grade(s,o.p,o.block)
    if(o.p.y<y-.12||o.p.y>y+1.8)return
    o.deposited=true
    const id=this.key(o.p),t=this.zone(o.p)
    let g=this.piles.get(id)
    if(!g){
      const p=o.p.clone().setY(y+.016)
      const x=(cell(p.x)+.5)*pitch,z=(cell(p.z)+.5)*pitch
      if(Math.abs(grade(s,{x,z},o.block)-y)<.22){
        p.x=x*.57+p.x*.43;p.z=z*.57+p.z*.43
        p.y=grade(s,p,o.block)+.016
      }
      g={p,q:Q(),parts:[],height:0,radius:0,volume:0,level:-1,brick:0}
      this.piles.set(id,g);t.items.add(g)
    }
    // Include the fines under large pieces but do not count a chunk again
    // when a subsequent pressure wave throws it across the same spot.
    const amount=clamp(o.bulk??volume(o)*.52,.009,4.5)
    g.volume+=amount
    if(o.masonry)g.brick+=amount
    const level=Math.min(8,Math.floor(Math.sqrt(g.volume)*2.26))
    if(g.level===level)return
    g.level=level;g.height=.087+level*.134;g.radius=.51+Math.sqrt(level)*.513
    const r=seeded(Math.imul(id,156113)+247109),brick=g.brick>g.volume*.38
    // Regenerate from the same seed as the heap grows. A region can also
    // receive debris from a distant hit while its geometry is asleep.
    if(g.stored)g.stored=null
    s.batch.erase(g)
    const tint=brick?0x936952:rubbleColors[Math.floor(r(0,5))]
    s.batch.add(g,'cast',tint,V(g.radius,g.height,g.radius*r(.85,1.09)),V(),Q(0,r(0,6.28)),'scree'+Math.floor(r(0,4)))
    const count=2+level*2
    for(let i=0;i<count;i++){
      const a=r(-3.14,3.14),f=r(.13,.98),rad=f*g.radius
      const size=r(.17,.54)*(i%4===0?1.5:1)*Math.min(1,g.radius*.77)
      const dim=V(size*r(.96,1.65),size*r(.35,.77),size*r(.71,1.36))
      const pos=V(Math.cos(a)*rad,0,Math.sin(a)*rad)
      const dy=grade(s,{x:g.p.x+pos.x,z:g.p.z+pos.z},o.block)-g.p.y
      if(Math.abs(dy)>.49)continue
      pos.y=Math.max(dy,(1-f)*g.height)+dim.y*.19
      const q=Q(r(-.46,.5),r(0,6.28),r(-.48,.51))
      const color=brick&&i%3?(i%2?0xbe805c:0xa05e40):rubbleColors[Math.floor(r(0,5))]
      s.batch.add(g,'cast',color,dim,pos,q,i%4===0?'splits'+i%3+'Low':'ballast')
    }
    // Disperse fines beyond the edge so the rubble does not end abruptly
    // on an otherwise clean paving texture.
    const radius=g.radius
    if(level>0){
      s.batch.add(g,'ao',0xffffff,V(radius*2.73,radius*2.53,1),V(0,.015,0),Q(-Math.PI/2), 'plane')
      for(let i=0;i<Math.min(7,level+2);i++){
        const a=r(-3.14,3.14),d=r(.94,2.35)*radius
        const pos=V(Math.cos(a)*d,.01,Math.sin(a)*d)
        const h=grade(s,{x:g.p.x+pos.x,z:g.p.z+pos.z},o.block)
        if(Math.abs(h-g.p.y)>.24)continue
        const size=r(.071,.29)
        pos.y=h-g.p.y+.17*size
        s.batch.add(g,'cast',brick?0xc7835e:0xbcb4a8,V(1.53*size,.64*size,size),pos,Q(.16,a,.22),'ballast')
      }
    }
    if(level<3){this.detail(g,t.lod);return}
    const yaw=r(-3.14,3.14),roll=r(.17,.69)
    if(brick){
      for(let i=0;i<6;i++){
        const a=r(0,6.28),f=r(.19,.76)
        s.batch.add(g,'cast',i%2?0xc77350:0xe5a177,V(.24,.099,.13),
          V(Math.cos(a)*f*g.radius,(1-f)*g.height+.061,Math.sin(a)*f*g.radius),Q(r(-.42,.42),a,roll))
      }
    }else{
      // A shear face on top, with a couple of reinforcing bars still
      // attached to it. Mount both in one local frame to avoid loose steel.
      const q=Q(0,yaw).multiply(Q(roll,0,r(-.34,.34)))
      const pos=V(r(-.19,.19),g.height*.84,r(-.17,.17))
      const width=g.radius*r(.62,1.19),depth=g.radius*r(.49,.93)
      s.batch.add(g,'cast',r()<.5?0xe5dbca:0xb4ab9c,V(width,.175,depth),pos,q,'splitw'+Math.floor(r(0,7)))
      if(r()<.65){
        for(const sign of [-1,1]){
          const start=V(sign*width*.11,0,.19*depth).applyQuaternion(q).add(pos)
          const joint=start.clone().add(V(.12,.025,.38*depth).applyQuaternion(q))
          const tip=joint.clone().add(V(.13*sign,r(.17,.61),.32).applyQuaternion(q))
          rib(s,g,start,joint,.036);rib(s,g,joint,tip,.032)
        }
      }
    }
    this.detail(g,t.lod)
  }
  // A full active set transfers ownership, keeping the mesh in the same
  // position. Compact only the smallest fragments in a *local* footprint.
  archive(o){
    const t=this.zone(o.p),up=!!(o.on||o.savedFloor)
    const id=this.key(o.p)*128+(up?1+Math.floor(o.p.y/2):0)
    let layer=t.layers.get(id)
    if(!layer)t.layers.set(id,layer=new Set())
    const limit=up?5:7
    o.importance=volume(o)+.038*(o.s.x+o.s.z)
    if(layer.size>=limit){
      let small=o
      for(const a of layer)if(a.importance<small.importance)small=a
      this.merged++
      if(small===o){this.s.batch.erase(o);return}
      this.drop(small)
      this.s.batch.erase(small)
    }
    o.stop=o.peel=null
    o.layer=layer;o.zone=t;layer.add(o);t.items.add(o);this.archived++
    if(up)this.above.add(o)
    this.detail(o,t.lod)
  }
  drop(o){
    o.layer.delete(o);o.zone.items.delete(o)
    this.above.delete(o);this.archived--
    o.layer=o.zone=null
  }
  wake(o){
    this.drop(o);this.detail(o,0)
  }
  scatter(p,radius,speed){
    // Re-activate a handful of real pieces, leaving the compacted base.
    let left=6
    const area=radius*radius*.73
    for(let i=region(p.x-radius);i<=region(p.x+radius);i++)
      for(let j=region(p.z-radius);j<=region(p.z+radius);j++){
        const t=this.regions.get(i*4096+j)
        if(!t||t.lod===3)continue
        for(const a of t.items){
          if(!a.layer||a.p.distanceToSquared(p)>area)continue
          const v=a.p.clone().sub(p)
          const k=speed*.61*(1-v.length()/radius)
          v.normalize();v.y=Math.max(.17,v.y)
          this.wake(a)
          this.s.rubble.throw(a,v.multiplyScalar(k),V(.81,.56,-1.14).multiplyScalar(k*.42))
          if(!--left)return
        }
      }
  }
}
