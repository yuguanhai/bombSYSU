import assert from 'node:assert/strict'
import {lab,V,bankLevel} from './lab.mjs'

const s=lab()
s.reset(3)
const b=s.plots[33],base=b.ground||0
for(const [i,n] of [0,12,26,31,24,27,33,57,163,223].entries()){
  if(i===1)s.detonate(V(99,base+3.3,-75.21),V(0,0,1),true)
  if(i===3||i===4)for(let k=-1;k<=1;k++)s.detonate(V(99+k*7,base+(i===3?4.8:2.7),i===3?-77.1:-81.1),V(0,0,1),true)
  s.advance(n)
}
const fixed=b.pieces.filter(o=>o.state==='fixed')
const tears=fixed.flatMap(o=>o.parts.filter(r=>r.pool.shape.startsWith('torn')))
const resting=[...s.rubble.resting]
const buried=resting.filter(o=>o.p.y<bankLevel(o.p.x,o.p.z)-.07)
const detached=resting.filter(o=>!o.on&&o.p.y>bankLevel(o.p.x,o.p.z)+1.6)
const long=resting.filter(o=>o.s.x>2&&o.s.x/o.s.z>4)
console.log({base,tears:tears.length,resting:resting.length,buried:buried.length,detached:detached.length,long:long.length})
assert.ok(tears.length>9&&resting.length>100&&long.length<resting.length*.1)
assert.equal(buried.length+detached.length,0)
assert.equal(s.rubble.moving.size+s.dynamic.size+s.collapse.size,0)

// Synthetic support-loss case isolates the displacement animation from
// weapon effects, smoke and blast impulse. No changes to game balance.
s.reset(3)
const structure=s.plots[33].pieces
for(const o of structure)if(o.kind==='post'&&o.floor===0)s.release(o)
const history=[],tornFrames=new Set(),angles=new Set(),times=[]
let active=0,peak=0,slab=0
for(let i=0;i<420;i++){
  const start=performance.now(),n=s.collapse.size
  s.advance(1)
  times.push(performance.now()-start)
  if(n>s.collapse.size)tornFrames.add(i)
  peak=Math.max(peak,s.dynamic.size);active=Math.max(active,s.collapse.size)
  for(const o of s.dynamic)if(o.kind==='slab')slab++
  for(const g of s.collapse.groups)for(const {o} of g.items)if(o.kind==='slab'){
    angles.add(Math.round(1e3*o.q.x))
    assert.ok(Number.isFinite(o.p.y)&&o.p.y>base-.42)
  }
  if(i%15===0&&i<125)history.push([i,s.collapse.size,s.rubble.moving.size])
}
times.sort((a,b)=>a-b)
console.log({peak,active,slab,history,releaseFrames:tornFrames.size,poses:angles.size,p95:+times[399].toFixed(3),max:+times.at(-1).toFixed(3),residual:s.collapse.size})
assert.equal(slab,0)
assert.equal(s.collapse.size,0)
assert.ok(peak<=115&&active>70&&tornFrames.size>10&&angles.size>10)
