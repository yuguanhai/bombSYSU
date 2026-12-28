import * as T from 'three'
import {Q,paint,seeded,weather} from './graphics.js'
import {terrain} from './levels.js'
import landscape from '../assets/landscape.json'
export const WATER=-2.5
const rivers=terrain.land.filter(([name])=>name==='water').map(([,ring])=>ring)

// The river is stored in two touching survey areas. Cancel the opposite
// edges at the join before triangulation, retaining the small central island.
function shorelines(){
  const edges=new Map()
  for(const ring of rivers)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    if(!edges.delete(b+'>'+a))edges.set(a+'>'+b,[a,b])
  }
  const next=new Map([...edges.values()].map(([a,b])=>[String(a),b])),loops=[]
  while(next.size){
    const ring=[]
    let p=next.values().next().value
    while(p&&next.has(String(p))){
      ring.push(p)
      const q=next.get(String(p))
      next.delete(String(p));p=q
    }
    if(ring.length>2)loops.push(ring)
  }
  return loops.sort((a,b)=>b.length-a.length)
}
import {holes} from './site-layout.js'
const [outer,...islands]=shorelines()
export const lawn=[[[[-1300,-1300],[1300,-1300],[1300,1300],[-1300,1300]],outer,...holes],...islands.map(r=>[r])]
// Leave the road-tunnel patch to its own local collision mesh. The river bed
// and vertical stonework are real surfaces for projectiles and loose pieces.
let floor
export function riverPhysics(world,R,patch){
  if(!floor){
    const pos=[],idx=[]
    function sheet(rings,y){
      const loops=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
      const offset=pos.length/3
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(loops[0],loops.slice(1)))
        idx.push(a+offset,c+offset,b+offset)
      for(const v of loops.flat())pos.push(v.x,y,v.y)
    }
    sheet([...lawn[0],patch],0)
    for(const r of islands)sheet([r],0)
    sheet([outer,...islands],WATER)
    for(const r of landscape.bridgeDecks)sheet(r,0)
    for(const ring of [outer,...islands])for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],k=pos.length/3
      pos.push(x,0,z,u,0,v,x,WATER,z,u,WATER,v)
      idx.push(k,k+1,k+2,k+2,k+1,k+3)
    }
    floor=[new Float32Array(pos),new Uint32Array(idx)]
  }
  world.createCollider(R.ColliderDesc.trimesh(...floor,R.TriMeshFlags.FIX_INTERNAL_EDGES).setFriction(.86))
}
export function river(m,box,ground,water){
  ground(rivers.map(r=>[r]),water,WATER)
  const rand=seeded(4362)
  const blocks=paint(768,512,(g,w,h)=>{
    g.fillStyle='#474c43';g.fillRect(0,0,w,h)
    for(let i=0;i<9;i++)for(let j=-1;j<6;j++){
      const x=(j+i%2*.5)*128,y=i*h/9,k=rand(0,24)|0
      g.fillStyle='rgb('+(130+k)+','+(126+k)+','+(112+k)+')';g.fillRect(x+1,y+1,125,h/9-3)
      g.fillStyle='#e8e3c74d';g.fillRect(x+2,y+1,124,3)
      g.fillStyle='#39413673';g.fillRect(x+1,y+h/9-5,125,3)
    }
    const tide=g.createLinearGradient(0,0,0,h)
    for(const [k,c] of [[0,'#1c211a99'],[.09,'#31382810'],[.56,'#5a603229'],[.79,'#40552d99'],[.91,'#233627e6'],[1,'#122b27']])tide.addColorStop(k,c)
    g.fillStyle=tide;g.fillRect(0,0,w,h);weather(g,w,h,46000)
  })
  blocks.wrapS=T.RepeatWrapping;blocks.anisotropy=4
  const pos=[],uv=[],idx=[]
  for(const ring of [outer,...islands]){
    let u=0
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length],len=Math.hypot(X-x,Z-z)
      const v=u+len/4.4,k=pos.length/3
      pos.push(x,-.041,z,X,-.041,Z,x,WATER-.22,z,X,WATER-.22,Z)
      uv.push(u,1,v,1,u,0,v,0);u=v
      idx.push(k,k+1,k+2,k+2,k+1,k+3)
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setIndex(idx);geom.computeVertexNormals()
  const bank=new T.Mesh(geom,new T.MeshStandardMaterial({map:blocks,side:T.DoubleSide,roughness:.94}))
  bank.castShadow=bank.receiveShadow=true
  // Ground is submitted by the site caller; return one wall mesh for all bends.
  ground(landscape.bridgeDecks,new T.MeshLambertMaterial({color:0x969488,side:T.DoubleSide}),-.07)
  for(const rings of landscape.bridgeDecks){
    for(const ring of rings)for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length],l=Math.hypot(X-x,Z-z)
      if(l<.03)continue
      const q=Q(0,-Math.atan2(Z-z,X-x)),a=(x+X)/2,b=(z+Z)/2
      box('cast',0x9e9d8f,a,-.219,b,l+.09,.42,.19,q)
      box('cast',0x71786d,a,-.457,b,l+.083,.086,.23,q)
      if(l>13)for(let j=0,n=Math.floor(l/13);j<n;j++){
        const f=(j+.5)/n,u=x+f*(X-x),v=z+f*(Z-z)
        box('cast',0x989686,u,-1.62,v,.63,2.39,.53,q)
        box('cast',0x757f72,u,-2.36,v,.81,.43,.71,q)
        box('cast',0xc3bfae,u,-.62,v,1.16,.29,.66,q)
      }
    }
  }
  return bank
}
