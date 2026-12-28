import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,key,aim})=>{
  p.on('crash',()=>console.log('crashed'))
  await key('b');await key('c')
  const targetList=await p.evaluate(()=>{
     const s=demo.sim
     return [39,102].flatMap(id=>s.plots[id].pieces.flatMap(o=>{
        const part=o.parts.find(a=>a.pool.mat.startsWith('cseName'))
        if(!part)return []
        const pt=o.p.clone().setFromMatrixPosition(part.local).applyQuaternion(o.q).add(o.p)
        const dir=o.p.clone().set(0,0,1).applyQuaternion(o.q)
        return [{id,mat:part.pool.mat,pt:pt.toArray(),dir:dir.toArray()}]
     }))
  })
  assert.equal(targetList.length,7)
  console.log('letters',targetList.map(t=>[t.mat,...t.pt.map(v=>v.toFixed(2))]))
  const before=process.argv.includes('--before')
  await snap(before?'letter-before':'letter-view')
  p.on('console',m=>{if(m.text().startsWith('error:'))console.error(m.text())})
  const smoke=process.argv.includes('--smoke')
  const rounds=smoke?[2]:process.argv.includes('--quick')?[2,5,0]:[2,0,4,1,3,5,6]
  const kinds=smoke?['strike']:process.argv.includes('--quick')?['standard','heavy','strike']:['standard','heavy','strike','scan']
  for(const kind of kinds)for(const index of rounds){
    if(!smoke&&process.env.HITS&&!process.env.HITS.split(' ').includes(kind+index))continue
    console.log('before',kind,index)
    const sign=targetList[index]
    const out=await p.evaluate(({kind,sign,index})=>{
      const {sim:s,strategy:c}=demo,{pt:[x,y,z],dir:[u,,v],id,mat}=sign
      const where=id===39&&kind!=='scan'?[168,-477]:[x+u*(kind==='scan'?21:8),z+v*(kind==='scan'?21:8)]
      let label='init'
      try{
        demo.reset(6)
        c.travel(['C',...where,x,y,z]);demo.tick(5)
        if(kind==='heavy')c.action('swap')
        if(kind==='strike')c.equip(4)
        if(kind==='scan')c.action('scan')
        demo.target(x,y,z)
        const hit=s.aim(demo.cam.position,demo.cam.getWorldDirection(s.vel.clone()))
        const actor=hit&&s.actors.get(hit.collider.handle)
        const focus=s.plots[id].pieces.find(o=>o.parts.some(a=>a.pool.mat===mat)&&o.home.distanceTo(s.vel.clone().set(x,y,z))<1.3)
        label='fire'
        demo.fire()
        let peak=0
        for(let j=0;j<28;j++){
          label='step '+j
          let start=performance.now()
          demo.tick(6);peak=Math.max(peak,Math.round(performance.now()-start))
        }
        const state=focus?.state,broken=c.contract.broken
        label='settle'
        demo.tick(236)
        const stale=[...s.batch.pools.values()].some(a=>a.slots.length!==a.mesh.count||a.slots.some((o,i)=>o.idx!==i))
        if(!Number.isFinite(s.player.translation().y)||stale||demo.renderer.getContext().isContextLost())throw Error('stale batch/physics')
        label='unload'
        c.travel(['out',-9,-103,-9,15,-19]);demo.tick(8)
        label='reload'
        c.travel(['back',...where,x,y,z]);demo.tick(12)
        return {aim:actor?.block,sign:actor===focus,state,broken,peak,time:s.time}
      }catch(e){return {error:label+' '+e.stack.slice(0,740)}}
    },{kind,sign,index})
    console.log(kind,index,JSON.stringify(out))
    assert.ok(!out.error,out.error);assert.ok(out.time>6);assert.equal(out.sign,true,'Ray must hit the actual sign at '+index);assert.ok(out.state!=='fixed'&&out.broken>0,'Sign remained at '+index)

  }
})
