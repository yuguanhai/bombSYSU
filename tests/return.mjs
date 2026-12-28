import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,key})=>{
  const state=()=>p.evaluate(()=>{
    const {sim,strategy}=demo,b=sim.plots[100]
    return {broken:strategy.contract.broken,cached:!!b.snapshot,live:b.pieces.length,
       removed:b.snapshot?.broken??b.pieces.filter(o=>o.state!=='fixed').length,
       slabs:sim.slabs,damage:b.damage,marks:b.pieces.reduce((n,o)=>n+(o.state==='fixed'&&o.scars||0),0),
       members:b.pieces.map(o=>o.state==='fixed'?[o.hp,o.parts.length,o.cracked??false,o.parts.slice(o.originalParts).map(a=>[a.pool.mat,a.pool.shape,...a.local.elements,...a.pool.mesh.instanceColor.array.slice(a.idx*3,a.idx*3+3)])]:null)}
  })
  await p.evaluate(()=>{demo.reset(6);demo.tick(3)})
  const base=await state()
  await key('q')
  await p.keyboard.down('Enter');await tick(32);await p.keyboard.up('Enter')
  await tick(1120)
  const damaged=await state()
  assert.ok(damaged.broken>0&&damaged.marks>0)
  const visit=async id=>{await key('b');await key(String(id));await tick(6)}
  for(const route of [9,2]){
    await visit(route)
    const far=await state()
    assert.ok(far.cached&&!far.live)
    assert.equal(far.removed,damaged.removed)
    assert.equal(far.broken,damaged.broken)
    await p.evaluate(()=>demo.from(-9,1.8,-143,-9,10,-19))
    await snap('frozen'+route)
    await visit(5)
    const restored=await state()
    assert.deepEqual(restored,damaged)
  }
  await key('r');await tick(4)
  assert.deepEqual(await state(),base)

  console.log('two roundtrips,',damaged.live,'members,',damaged.removed,'broken,',damaged.marks,'marks restored, reset OK')
},{free:false})
