// Offline regression on the actual construction routines and character motor.
// Only the texture painter and drawing target are stubbed in this Node test.
import {build} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {ShapeUtils,Vector2} from 'three'
const source=await build({stdin:{contents:`
  export * from './src/tunnels.js'
  export {default as R} from '@dimforge/rapier3d-compat'
  export {Simulation} from './src/physics.js'
  export {V,Q} from './src/graphics.js'
  export {terrain} from './src/levels.js'
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'cjs',write:false,loader:{'.webp':'empty'}})
const bundle={}
new Function('module','require',source.outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {R,V,Q,terrain,tunnelPhysics,tunnels,tunnelMinY,cutTunnelGround,Simulation}=bundle.exports
await R.init()
const brush=new Proxy({},{get:()=>()=>({addColorStop(){}})})
globalThis.document={createElement:()=>({getContext:()=>brush})}
const world=new R.World({x:0,y:-9.81,z:0})
world.timestep=1/60
tunnelPhysics(world,R)
const block=(x,y,z,w,h,d,yaw=0)=>world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setRotation(Q(0,yaw)))
tunnels({add(){}},{},()=>{},block,()=>({}))
const sim=Object.create(Simulation.prototype)
sim.site={minHeight:tunnelMinY};sim.vel=V();sim.grounded=true
sim.player=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,.9,0))
sim.capsule=world.createCollider(R.ColliderDesc.capsule(.56,.315),sim.player)
sim.controller=world.createCharacterController(.023)
sim.controller.enableAutostep(.34,.25,false)
sim.controller.enableSnapToGround(.26)
sim.controller.setMaxSlopeClimbAngle(.77)
sim.controller.setMinSlopeSlideAngle(.86)
const way=id=>terrain.roads[terrain.roadInfo.findIndex(meta=>meta.osm===id)][1]
const sidewalk=side=>{
  const pair=(first,second)=>way(first).map(([x,z],j)=>{
    const [a,b]=way(second).at(-j-1)
    return [(x+a)/2,(z+b)/2]
  })
  const axis=[[-392.75,355],...pair(1387922840,1387922841),...pair(1387922845,1387922844),[-263.4,672]]
  const route=axis.map(([x,z],i)=>{
    const [a,b]=axis[Math.max(i-1,0)],[X,Z]=axis[Math.min(axis.length-1,i+1)]
    const t=side*6.26/Math.hypot(X-a,Z-b)
    return [x-(Z-b)*t,z+(X-a)*t]
  })
  return side>0?route:route.reverse()
}
const routes=[
  [[-395.31,354],[-395.33,486],...way(1387922840).slice(1),...way(1387922839),...way(1387922845),[-265,674]],
  [[-263.4,668.3],...way(1387922844),...way(1387922842),...way(1387922841).slice(0,-1),[-390.18,355]],
  [[-316.24,483.32],[-387.96,552.13]],
  [[-383.12,569.02],[-370.5,556.91],[-296,485.4]],
  sidewalk(1),sidewalk(-1)
]
for(const [i,path] of routes.entries())for(const ride of [false,true]){
  if(i>=4&&ride)continue
  const [x,z]=path[0]
  const pos=V(x,.903,z)
  sim.vel.set(0,0,0);sim.grounded=true
  sim.player.setTranslation(pos,true)
  sim.player.setNextKinematicTranslation(pos)
  world.step()
  sim.riding=ride
  let y=1,frames=0
  for(const [X,Z]of path.slice(1)){
    let reached=false
    for(let j=0;j<4000;j++){
      const p=sim.player.translation(),d=Math.hypot(X-p.x,Z-p.z)
      y=Math.min(y,p.y)
      if(d<.55){reached=true;break}
      sim.drive=Math.min(15,d*4)
      sim.move(V(X-p.x,0,Z-p.z).normalize(),false,false)
      world.step();frames++
    }
    assert.ok(reached,'stuck at '+JSON.stringify(sim.player.translation())+' toward '+X+','+Z)
  }
  console.log(i,ride?'ride':'walk','minimum y',y.toFixed(2),'arrival y',sim.player.translation().y.toFixed(2),'frames',frames)
  assert.ok(i<2?y< -3.95&&y> -4.15:i<4?y>.88:y< -3.85&&y> -4.03)
  assert.ok(Math.abs(sim.player.translation().y-.9)<.1)
}
// A visible surface must not bridge across either open trench. The covered
// portion keeps the dual carriageway above it and has no ghost paths.
const grass=[[[[-1300,-1300],[1300,-1300],[1300,1300],[-1300,1300]]]]
for(const [polys,y] of [[terrain.drive,.006],[terrain.pave,-.012],[grass,-.055]]){
  const pos=[],uv=[],idx=[]
  for(const rings of polys){
    const n=pos.length/3
    const loops=rings.map(ring=>ring.map(v=>new Vector2(...v)))
    const tris=ShapeUtils.triangulateShape(loops[0],loops.slice(1))
    for(const {x,y:z}of loops.flat()){pos.push(x,y,z);uv.push(x/6,z/6)}
    for(const [a,b,c]of tris)idx.push(n+a,n+c,n+b)
  }
  cutTunnelGround(pos,uv,idx)
  assert.ok(pos.every(Number.isFinite)&&uv.every(Number.isFinite)&&idx.every(i=>i<pos.length/3))
  const covers=(x,z)=>{
    const cross=(i,j)=>(pos[i*3]-x)*(pos[j*3+2]-z)-(pos[i*3+2]-z)*(pos[j*3]-x)
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2]
      if(cross(a,b)<=0&&cross(b,c)<=0&&cross(c,a)<=0)return true
    }
    return false
  }
  assert.ok(!covers(-394,477)&&!covers(-316.6,593.2))
  if(y===.006)assert.ok(covers(-369,533.9)&&covers(-359,545.9))
  if(y===-.012)assert.ok(!covers(-345.6,561.64))
}
world.free()
