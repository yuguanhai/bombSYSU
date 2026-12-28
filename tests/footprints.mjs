import {lab,audit,desc,stream,supported} from './lab.mjs'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const s=lab(),seen=new Set(),dupes=new Map(),orphans=[],report=[]
for(const b of s.plots){
  if(seen.has(b.id))continue
  stream(s,b.cx,b.cz,Math.max(37,Math.hypot(b.w,b.d)*.5+8))
  s.world.step()
  for(const a of s.plots)if(a.pieces.length&&!seen.has(a.id)){
    const off=a.pieces.filter(o=>Math.abs(o.p.x-a.cx)>a.w/2+18||Math.abs(o.p.z-a.cz)>a.d/2+18)
    const unsupported=a.pieces.filter(o=>!supported(o))
    if(unsupported.length||off.length)orphans.push([a.id,unsupported.length,off.length,desc(unsupported[0]||off[0])])
    report.push({id:a.id,name:a.name,members:a.pieces.length})
    seen.add(a.id)
  }
  const {pairs}=audit(s,true)
  for(const [a,b,depth]of pairs){
    if(depth>-.003)continue
    const key=[a,b].map(o=>o.block+'/'+desc(o)).sort().join(' ; ')
    dupes.set(key,+depth.toFixed(3))
  }
}
report.sort((a,b)=>a.id-b.id)
const hits=Object.fromEntries(dupes)
const counts={}
for(const k of dupes.keys()){
  const id=k.split(' ; ').map(t=>t.split('/')[0]).join('-')
  counts[id]=(counts[id]||0)+1
}
console.log('plots',seen.size,'parts',report.reduce((n,a)=>n+a.members,0),'faults',orphans,'intersections',dupes.size,counts)
await writeFile('tests/footprints.json',JSON.stringify({report,orphans,hits},null,2))
assert.equal(seen.size,s.plots.length)
assert.deepEqual(orphans,[])
assert.equal(dupes.size,0)
