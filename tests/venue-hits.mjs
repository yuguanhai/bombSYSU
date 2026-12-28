import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,photo,key,aim})=>{
  await key('b');await key('e');await tick(9)
  const seats=await p.evaluate(()=>{
    const {sim:s}=demo,p=s.player.translation()
    const cell=[...s.rooms.cells.values()].find(cell=>cell.stuff.some(o=>o.tread&&Math.abs(o.p.x-p.x)<1&&o.p.distanceToSquared(p)<5))
    const step=cell.stuff.filter(o=>o.tread&&o.desks?.length===2).at(-2)
    const y=step.p.y+step.s.y*.5
    const v=step.p.clone().setY(y+.74),down=v.clone().set(0,-1,0)
    const hit=s.aim(v,down,2)
    if(hit.collider!==step.collider)throw Error('step not under aisle')
    s.rooms.direct(step.collider,v,true,.85)
    demo.tick(39)
    return [step.gone,step.desks.length,step.desks.every(o=>o.gone&&!o.collider)]
  })
  assert.deepEqual(seats,[true,2,true])
  await key('b');await key('a');await tick(4)
  const shell=await p.evaluate(()=>{
     const s=demo.sim,b=s.plots[11],v=demo.cam.position.clone(),d=v.clone().set(0,1,0)
     const roof=b.pieces.filter(o=>o.span),deck=b.pieces.filter(o=>o.kind==='slab'&&!o.floor)
     const center=v.set(-9,b.H+1,193)
     const t=s.aim(center,d,30)
     if(!roof.includes(s.actors.get(t.collider.handle)))throw Error('unexpected interior floor')
     s.detonate(center.addScaledVector(d,t.timeOfImpact),d.negate(),true)
     demo.tick(140)
     return [roof.length,roof.filter(o=>o.state!=='fixed').length,deck.filter(o=>o.state!=='fixed').length]
  })
  console.log('seats, roof total, open, floor loss',seats,shell)
  assert(shell[1]>0&&shell[1]<shell[0]&&shell[2]===0)
  await photo('arena-hit',-16,8,176,-9,20,193)
  await key('b');await key('i');await tick(4)
  await key('e');await tick(5)
  const reading=await p.evaluate(()=>{
    const {cam,strategy}=demo
    return [[-74.31,8.12,-194.25],[-74.31,18.38,-188.9],[-74.31,22.45,-188.9]].map(v=>{
      demo.target(...v,false)
      strategy.survey.updateAim(strategy.contract,cam,cam.getWorldDirection(cam.position.clone()))
      return document.getElementById('readout').textContent
    })
  })
  console.log('scan',reading)
  for(const [i,text] of ['架空区','4 层','5 层'].entries())assert(reading[i].includes(text))
  await key('e');await tick(4)
  const face=await p.evaluate(()=>{
     const {sim:s,cam}=demo
     const target=cam.position.clone().set(-74.29,18.38,-188.9)
     demo.target(...target.toArray())
     const v=cam.getWorldDirection(target)
     const g=s.sight(cam.position,v,60)
     if(!g)throw Error('no connecting deck under reticle')
     demo.fire();demo.tick(120)
     const o=s.plots[40].pieces.find(o=>o.kind==='slab'&&o.state!=='fixed')
     return [o?.block,o?.kind,o?.state]
  })
  console.log('link deck',face);assert.deepEqual(face,[40,'slab','gone'])
  await photo('admin-hit',-52,11.5,-186,-74,18.5,-188.9)
})
