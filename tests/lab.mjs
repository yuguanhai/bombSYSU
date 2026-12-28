import {build} from 'esbuild'
import {createRequire} from 'node:module'
const code=(await build({stdin:{contents:`
export {default as R} from '@dimforge/rapier3d-compat'
export {frame,stream} from './src/campus.js'
export {bankLevel,terracePhysics} from './src/terraces.js'
export {Simulation} from './src/physics.js'
export {Contract} from './src/contracts.js'
export {V,seeded} from './src/graphics.js'
export {gravityLoads,supported} from './src/building.js'
export * as T from 'three'`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'empty'},format:'cjs',platform:'node'})).outputFiles[0].text
const box={};new Function('module','require',code)(box,createRequire(import.meta.url))
export const {frame,stream,Simulation,V,T,R,gravityLoads,supported,seeded,Contract,bankLevel,terracePhysics}=box.exports
await R.init()
const noop=()=>{}
const quiet=new Proxy({launch(){return {position:V(),quaternion:new T.Quaternion()}}},{get:(o,k)=>o[k]||noop})
const mat=new T.MeshBasicMaterial()
export function lab(){
  const site=[]
  site.spawnY=(x,z)=>bankLevel(x,z)+.9
  site.groundPhysics=(world,R)=>{
    world.createCollider(R.ColliderDesc.cuboid(1550,.5,1550).setTranslation(0,-.5,0).setFriction(.86))
    terracePhysics(world,R)
  }
  const sim=new Simulation(new T.Scene(),new Proxy({},{get:()=>mat}),site,quiet)
  const dir=V()
  sim.advance=(n=60)=>{for(let i=0;i<n;i++)sim.step(dir,false,false)}
  sim.strike=(x,y,z=5.52)=>sim.detonate(V(x,y,z),V(0,0,1))
  return sim
}
export function audit(sim,initial=false){
  const seen=new Set(),pairs=[]
  let stuck=[],elevated=0
  for(const o of initial?sim.structure:sim.dynamic){
    const c=o.collider
    sim.world.intersectionsWithShape(c.translation(),c.rotation(),c.shape,other=>{
      const b=sim.actors.get(other.handle)
      if(!b||o===b||seen.has(b))return true
      const contact=c.contactCollider(other,0)
      if(contact?.distance<(initial?-.0001:-.005))pairs.push([o,b,contact.distance])
      return true
    })
    if(!initial&&o.p.y>2.3&&o.kind!=='chunk'&&sim.time-o.born>3){
      elevated++
      if(o.body.isSleeping()||o.body.linvel().y**2<.04)stuck.push(o)
    }
    seen.add(o)
  }
  return {pairs,stuck,elevated}
}
export const desc=o=>o.kind+(o.stair?' stair':o.hall?' hall':'')+' '+o.p.toArray().map(x=>x.toFixed(2)).join(',')+' / '+o.s.toArray().map(x=>x.toFixed(2)).join(',')
