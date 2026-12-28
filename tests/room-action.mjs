import {play} from './browser.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

await play(async({p,tick,key,aim})=>{
  const capture=async name=>{
    const raw=await p.evaluate(()=>{demo.render(false);return demo.renderer.domElement.toDataURL('image/jpeg',.95)})
    await writeFile('tests/'+name+'.jpg',Buffer.from(raw.split(',')[1],'base64'))
  }
  for(const k of ['k','j','t','u','g','f']){
    await p.evaluate(()=>{demo.reset(6);demo.tick(2)})
    await key('b');await key(k);await tick(27)
    const initial=await p.evaluate(()=>{
      const {sim:s,cam}=demo
      const ray=cam.getWorldDirection(cam.position.clone()),hit=s.aim(cam.position,ray,15)
      const o=hit&&s.rooms.colliders.get(hit.collider.handle)
      const cell=[...s.rooms.cells.values()].find(cell=>cell.stuff.includes(o))
      const near=[...s.rooms.cells.values()].sort((a,b)=>a.origin.distanceToSquared(cam.position)-b.origin.distanceToSquared(cam.position))[0]
      window.eye=cam.position.clone();window.focus=eye.clone().addScaledVector(ray,3.7)
      return [o?.shape,near.tile.block,near.tile.bay,near.stuff.map(o=>o.shape).join('/'),near.ceiling?.lamps.length,cell===near,s.rooms.colliders.size]
    })
    console.log(k,initial.join(' '))
    await capture('room-'+k)
    await p.evaluate(()=>demo.fire());await tick(14)
    const gather=()=>p.evaluate(()=>{
      const {sim:s}=demo
      const all=[...s.rubble.moving,...s.rubble.resting]
      return [s.hits,all.filter(o=>o.trim).length,all.filter(o=>o.parts[0]?.pool.shape.startsWith('loose')).length,s.rooms.ceilings.off,s.rubble.moving.size,s.rooms.ceilings.flying.size,s.dynamic.size,s.rooms.cells.size,s.batch.pools.size]
    })
    const progress=await gather()
    assert.ok(progress[0]>0&&progress[1]>0&&progress[2]>0,'Rocket should cause furniture breakup at '+k+': '+progress)
    await tick(31)
    await capture('flying-'+k)
    await tick(155)
    await capture('wrecked-'+k)
    await tick(380)
    const after=await gather()
    console.log(k,'in motion',progress.join(','),'rest',after.join(','))
    assert.ok(!after[4]&&!after[5]&&after[7]<=106)
  }
})
