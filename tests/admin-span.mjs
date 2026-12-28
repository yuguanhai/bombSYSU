import assert from 'node:assert/strict'
import {lab,stream,V,supported} from './lab.mjs'
const s=lab(),start=V(-65,7.26,-188.91)
s.player.setTranslation(start,true);s.player.setNextKinematicTranslation(start)
stream(s,start.x,start.z,65)
s.advance(4)
const span=s.plots[40],{ground,H,pieces}=span
assert.deepEqual([span.osm,span.kind,span.minLevel,span.levels],[1388410635,'bridge',3,5])
const deck=pieces.filter(o=>o.kind==='slab'),piers=pieces.filter(o=>o.kind==='post'&&!o.floor)
assert.deepEqual([...new Set(deck.map(o=>Math.round((o.home.y+o.s.y/2-ground)/H)))],[3,4,5])
assert(piers.length>4&&pieces.every(o=>supported(o)))
for(const o of pieces){
  if(!piers.includes(o))assert(o.home.y-o.s.y/2>ground+3*H-.3)
}
for(const offset of [-3,0,3])for(const height of [.5,1.7,4,8,11]){
  const eye=V(-66,ground+height,-188.91+offset)
  assert(!s.aim(eye,V(-1,0,-.009),38),'Unexpected obstruction under link')
}
for(const p of piers){
  const at=p.home.clone().setY(ground+1.53)
  assert([V(1,0,0),V(-1,0,0),V(0,0,-1),V(0,0,1)].some(n=>{
    const hit=s.aim(at.clone().addScaledVector(n,.84),n.clone().negate(),.99)
    return hit?.collider===p.collider
  }),'Pier cannot be targeted '+at.toArray())
}
const damaged=()=>deck.filter(o=>o.state!=='fixed').length
s.detonate(V(-74.3,18.41,-188.91),V(1,0,0))
s.advance(190)
const first=damaged()
assert(first>0&&first<deck.length*.4)
assert([41,72].every(id=>s.plots[id].pieces.length&&s.plots[id].pieces.every(o=>o.state==='fixed')))
for(let i=0;i<24;i++){
  s.detonate(V(-74.31-(i%4)*6.57,18.4+((i>>2)%3)*H,-188.9+Math.sin(i)*6.7),V(1,0,0),true)
  s.advance(7)
}
s.advance(1200)
const report={first,deck:deck.length,piers:piers.length,after:damaged(),hits:s.hits,live:s.dynamic.size,resting:s.rubble.resting.size,quiet:s.time-s.lastThud}
console.log(report)
assert(report.after>first&&report.hits===25&&report.live<22&&report.resting>0&&report.quiet>1)
