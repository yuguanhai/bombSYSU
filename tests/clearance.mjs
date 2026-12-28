import {lab,Contract,V,supported,audit} from './lab.mjs'
import assert from 'node:assert/strict'
const s=lab()
for(let id=0;id<=10;id++){
  if(process.argv[2]&&!process.argv.includes(String(id)))continue
  s.reset(id)
  const c=new Contract(s)
  assert.equal(c.value,0)
  assert.equal(audit(s,true).pairs.length,0)
  assert.equal(s.structure.filter(o=>!supported(o)).length,0)
  console.log('start',id,c.spec.name,s.structure.length,c.height,s.posts.filter(p=>!p.floor).length)
  const tick=n=>{for(let i=0;i<n&&!c.result;i++){s.advance(1);c.step()}}
  c.precision=true
  for(const plot of c.targets){
    const ground=plot.pieces.filter(p=>p.kind==='post'&&!p.floor)
    const targets=ground.sort((a,b)=>b.p.z-a.p.z||a.p.x-b.p.x)
    for(const post of targets){
      if(c.result||plot.pass)break
      if(post.state!=='fixed')continue
      const p=post.p
      const origin=V(p.x+2.4,1.65,p.z+7.55)
      const dir=p.clone().sub(origin).normalize()
      const hit=s.aim(origin,dir,160,true)
      if(!hit||s.actors.get(hit.collider.handle)!==post)continue
      c.tool=0
      c.shoot(origin,dir,origin.clone().addScaledVector(dir,.55))
      tick(c.tool?140:96)
      if(s.shots%6===0)console.log(id,s.shots,plot.damage,plot.height)
    }
    tick(420)
    console.log('block',id,plot.name,s.shots,plot.damage,plot.height,plot.pass)
  }
  tick(490)
  console.log('invoice',id,c.fine,c.breach?.name);assert.ok(c.done&&c.result&&!c.result.failed)
  assert.ok(c.targets.every(b=>b.height<=c.spec.height||b.damage>=c.spec.damage))
  console.log('end',id,c.result,s.slabs,s.dynamic.size)
}
