import {build} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const code=(await build({stdin:{contents:`
export {furnishings,roomLayout} from './src/furnish.js'
export {shapes} from './src/graphics.js'
export {joints} from './src/room-breakage.js'
export {buildings} from './src/levels.js'
`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'empty'},platform:'node',format:'cjs'})).outputFiles[0].text
const mod={}
new Function('module','require',code)(mod,createRequire(import.meta.url))
const {furnishings,roomLayout,shapes,buildings}=mod.exports
const m={},before=new Set(Object.keys(shapes));furnishings(m)
const stock=Object.entries(shapes).filter(([key])=>!before.has(key))
for(const [key,g] of stock){
  const triangles=g.index.count/3
  console.log(key,triangles)
  assert(triangles<=900)
  const groups=mod.exports.joints(key)
  assert.ok(groups.length>=2&&groups.length<=6)
  assert.ok(groups.every(v=>v.size.x>0&&v.size.y>0&&v.size.z>0))
  const index=groups.flatMap(v=>Array.from(shapes[v.shape].index.array))
  assert.deepEqual(index.sort((a,b)=>a-b),Array.from(g.index.array).sort((a,b)=>a-b),key+' losing geometry')
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),key)
  assert(g.attributes.position.count===g.attributes.color.count)
  const b=g.boundingBox
  assert(Math.max(Math.abs(b.min.x+.5),Math.abs(b.min.z+.5),Math.abs(b.min.y),Math.abs(b.max.y-1))<.00001)
}
const used=new Set()
let bays=0,items=0,max=0,n=0
for(const b of buildings)for(let f=0;f<b.levels;f++)for(const [l,t,r,z] of b.cells){
  const args=[b,f,r-l,z-t,++n],a=roomLayout(...args)
  assert.deepEqual(a,roomLayout(...args))
  if(a.length)bays++
  items+=a.length;max=Math.max(max,a.length)
  if(['roof','gatehouse','bridge','grandstand'].includes(b.kind))assert.equal(a.length,0)
  const occupied=new Set()
  for(const v of a){
    assert(shapes[v.shape])
    const sideways=Math.abs(Math.sin(v.yaw))>.5
    const w=sideways?v.d:v.w,d=sideways?v.w:v.d
    assert(Math.abs(v.x)-w/2>.75&&Math.abs(v.z)-d/2>.75)
    assert(Math.abs(v.x)+w/2<(r-l)/2-.4&&Math.abs(v.z)+d/2<(z-t)/2-.4)
    const slot=Math.sign(v.x)*2+Math.sign(v.z)
    assert(!occupied.has(slot));occupied.add(slot)
    used.add(v.shape)
    assert(v.h<b.H-.24)
  }
}
console.log({variants:used.size,bays,items,max})
assert.equal(stock.length,used.size)
