import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,key})=>{
  await key('q')
  let totals=await p.evaluate(()=>[0])
  for(const k of ['j','k','t','u','g','f']){
    await key('b');await key(k);await tick(16)
    const info=await p.evaluate(()=>{
      const s=demo.sim,rooms=s.rooms
      const nearest=[...rooms.cells.values()].sort((a,b)=>a.origin.distanceToSquared(demo.cam.position)-b.origin.distanceToSquared(demo.cam.position))[0]
      const fixture=nearest.stuff[0]
      if(!fixture)throw Error('no fixtures')
      window.fixtures??=[]
      fixtures.push([nearest.tile.block,fixture.key])
      return [nearest.tile.block,fixture.shape,nearest.stuff.length]
    })
    await p.keyboard.down('Enter')
    const stats=await p.evaluate(()=>{
      const s=demo.sim,room=s.rooms,eye=demo.cam.position.clone(),ref=demo.cam.quaternion.clone()
      let peak=0,glass=0,air=0,small=0,lamps=0
      for(let i=0;i<28;i++){
        const tgt=eye.clone().set(2*Math.sin(i*.33),1.22*Math.sin(i*.61),-3).applyQuaternion(ref).add(eye)
        demo.target(tgt.x,tgt.y,tgt.z,false)
        demo.tick(7)
        peak=Math.max(peak,s.dynamic.size);air=Math.max(air,s.rubble.moving.size)
        glass=Math.max(glass,s.doors.broken);small=Math.max(small,room.ceilings.flying.size)
        lamps=Math.max(lamps,room.ceilings.colliders.size)
        if(!Number.isFinite(s.player.translation().y))throw Error('Invalid position')
      }
      const [id]=fixtures.at(-1)
      return [peak,air,small,lamps,room.ceilings.off,s.shots,s.hits,glass,s.plots[id].empty?.size||0]
    })
    await p.keyboard.up('Enter')
    console.log('burst',k,info.join(' '),stats.join('/'))
    assert.ok(stats[0]<=115&&stats[1]<=370&&stats[2]<=48&&stats[3]<=12&&stats[8]>0)
    totals=stats
    await tick(180)
  }
  assert.ok(totals[5]>150&&totals[4]>8)
  await tick(1100)
  const settled=await p.evaluate(()=>{
    const s=demo.sim
    return [s.dynamic.size,s.rubble.moving.size,s.rooms.ceilings.flying.size,s.rooms.ceilings.animated.size,s.rubble.resting.size,s.rooms.ceilings.landed.size,s.time-s.lastThud]
  })
  console.log('settled',settled)
  assert.deepEqual(settled.slice(0,4),[0,0,0,0]);assert.ok(settled[4]<=510&&settled[5]<=36&&settled[6]>.9)
  await key('r');await tick(8)
  assert.ok(await p.evaluate(()=>demo.sim.plots.every(b=>!b.empty?.size&&!b.ceilingDamage?.size)))
  await key('b');await key('k');await tick(12)
  const memory=await p.evaluate(()=>{
    const {sim:s}=demo
    const cell=[...s.rooms.cells.values()].find(c=>c.tile.block===41&&c.tile.bay===17)
    const o=cell.stuff[0]
    const ok=s.rooms.direct(o.collider,demo.cam.position,true);demo.tick(120)
    demo.strategy.travel(['',-521,-9,0,1,0,66,'scopeBench']);demo.tick(17)
    const asleep=!s.plots[41].pieces.length
    demo.strategy.travel(['',cell.origin.x,cell.origin.z,0,1,0]);demo.tick(18)
    const current=[...s.rooms.cells.values()].find(c=>c.tile.block===41&&c.tile.bay===17)
    return [ok,asleep,!!current,!current?.stuff.some(a=>a.key===o.key&&!a.gone),s.plots[41].empty.has(o.key)]
  })
  console.log('furniture memory',memory)
  assert.ok(memory.every(Boolean))
})
