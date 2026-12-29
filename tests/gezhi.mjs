import assert from 'node:assert/strict'
import {play} from './browser.mjs'

await play(async({p})=>{
  const result=await p.evaluate(()=>{
    const {sim:s,strategy,cam}=demo
    const group=s.plots.filter(b=>b.name.startsWith('格致园'))
    const wings=group.filter(b=>b.name.startsWith('格致园3号楼'))
    const angle=wings[0].angle,c=Math.cos(angle),t=Math.sin(angle)
    const point=(u,h,v)=>cam.position.clone().set(c*u-t*v,h,t*u+c*v)
    function go(pos){
      strategy.travel(['格致园',pos.x,pos.z,pos.x+1,1.6,pos.z+3])
      demo.tick(5)
    }
    const down=point(0,-1,0)
    const report=[]
    go(point(-440,0,116))
    for(const b of group){
      const [l,a,r,d]=b.cells[Math.floor(b.cells.length/2)]
      const eye=point((l+r)/2,62,(a+d)/2)
      const far=s.site.distantHit(eye,down,78)
      go(eye)
      const floors=b.pieces.filter(o=>o.kind==='slab')
      const hit=s.aim(eye,down,80)
      const top=s.actors.get(hit.collider.handle)
      report.push({name:b.name,levels:b.levels,model:b.h,far:far?.plot===b.id?eye.y-far.timeOfImpact:null,
        actual:eye.y-hit.timeOfImpact,roof:top?.kind==='slab'&&top.block===b.id&&top.floor===b.levels-1,
        floored:floors.length===b.cells.length*b.levels&&floors.every(o=>Math.abs(o.topHeight-(o.floor+1)*b.H)<.02),
        isolated:floors.every(o=>o.pillars.every(a=>a.block===b.id)&&o.joints.every(a=>a.block===b.id))})
      go(point(-440,0,116))
    }
    go(point(-750.7,0,298.4))
    const loaded=wings.every(b=>b.pieces.length)
    const blocked=[]
    for(const [u,v,U,V] of [[-750.7,250,-750.7,345],[-823,298.4,-677,298.4]]){
      for(const h of [1.4,5,12,18.9,20.6]){
        const eye=point(u,h,v),dir=point(U,h,V).sub(eye),len=dir.length()
        const hit=s.aim(eye,dir.normalize(),len)
        if(hit)blocked.push([h,s.actors.get(hit.collider.handle)?.block,hit.timeOfImpact])
      }
    }
    const b=wings[0],other=wings.slice(1)
    const center=point(-714,0,274)
    const roof=b.pieces.filter(o=>o.kind==='slab'&&o.floor===5).sort((a,b)=>a.p.distanceTo(center)-b.p.distanceTo(center))[0]
    const q=roof.p.clone();q.y=54
    s.launch(q,down,q.clone())
    demo.tick(210)
    const damage=wings.map(w=>w.pieces.filter(o=>o.state!=='fixed').length)
    return {report,loaded,blocked,damage,shots:s.shots,hits:s.hits,untouched:other.every(w=>!w.damaged)}
  })
  console.log(result)
  assert.equal(result.report.length,6)
  for(const b of result.report){
    const floors=b.name.startsWith('格致园3号楼')?6:10
    assert.equal(b.levels,floors)
    assert(b.roof&&b.floored&&b.isolated)
    assert(Math.abs(b.model-3.28*floors)<.01)
    assert(Math.abs(b.actual-b.model)<.02&&Math.abs(b.far-b.model)<.02)
  }
  assert(result.loaded)
  assert.deepEqual(result.blocked,[])
  assert(result.hits===1&&result.damage[0]>0&&result.untouched)
  assert.deepEqual(result.damage.slice(1),[0,0,0])
})
