import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,key,aim})=>{
  const stat=()=>p.evaluate(()=>{
    const c=demo.strategy.contract,s=demo.sim
    return {id:c.id,modal:demo.strategy.modal,shots:s.shots,hits:s.hits,pos:demo.state.pos,ride:s.riding,
     fee:c.ammo,net:c.net,fine:c.fine,power:c.force,tool:c.tool,he:c.heavy,pair:!!s.fuse,broken:c.broken,
     result:c.result,plots:c.targets.map(b=>b.damage)}
  })
  const move=(x,z)=>p.evaluate(([x,z])=>{
    const s=demo.sim,v={x,y:.9,z};s.player.setTranslation(v,true);s.player.setNextKinematicTranslation(v);demo.tick(3)
  },[x,z])
  const fire=async ticks=>{await p.keyboard.press('Enter');await tick(ticks)}
  const reset=async i=>{await p.evaluate(i=>{demo.reset(i);demo.tick(4)},i)}
  await key('Tab')
  assert.equal(await p.locator('.job').count(),6)
  await key('0')
  assert.equal((await stat()).id,6)
  await key('x');assert.ok((await stat()).ride)
  await p.keyboard.down('w');await tick(110);await p.keyboard.up('w')
  const ride=await stat();console.log('ride',ride.pos)
  assert.ok(ride.pos.z>-95)
  await snap('campusRide')
  await fire(2);assert.equal((await stat()).shots,1)
  await key('x');assert.ok(!(await stat()).ride)
  await key('h');await key('b');await snap('campusMap')
  assert.equal(await p.evaluate(()=>demo.strategy.survey.large),true)
  await key('b');await aim(-9,15,-19);await key('e');await snap('scanCampus');await key('e')
  await key('q');assert.ok((await stat()).he)
  await p.keyboard.down('Enter');await tick(27);await p.keyboard.up('Enter')
  assert.ok((await stat()).shots>=4)
  await tick(73);const free=await stat()
  console.log('free fire',free.shots,free.hits,free.broken)
  assert.ok(free.hits>0&&free.broken>0&&!free.fee&&!free.fine)
  await snap('campusVolley')
  await key('r');assert.equal((await stat()).broken,0)
  await reset(0)
  await aim(-61.2,1.72,294);await key('c');await fire(35)
  assert.ok((await stat()).pair);assert.equal((await stat()).fee,180)
  await key('c');await tick(56)
  const first=await stat()
  console.log('ordinary',first.plots,first.hits)
  assert.ok(!first.pair&&first.broken&&first.hits===1&&first.net===12320)
  for(let i=0;i<6;i++){
    const last=await stat()
    if(last.result)break
    const a=await p.evaluate(()=>{
      const b=demo.strategy.contract.targets[0]
      const p=b.pieces.filter(o=>o.state==='fixed').sort((a,b)=>b.weight-a.weight)[0]
      return p?.p.toArray()
    })
    if(a){await aim(...a);await fire(102)}else await tick(180)
  }
  await tick(330)
  const won=await stat()
  console.log('win',won.result)
  assert.ok(won.result&&!won.result.failed&&won.result.net===12500-won.fee)
  await snap('campusWin')
  await key('n')
  assert.equal((await stat()).id,1)
  // Check that a protected wall is in sight first. New trees, terrace
  // furniture and entry trim can occlude a fixed world coordinate.
  const protectedWall=await p.evaluate(()=>{
    const s=demo.sim,eye=demo.cam.position
    const ray=(d)=>s.actors.get(s.aim(eye,d.clone().sub(eye).normalize())?.collider.handle)?.block
    const candidates=s.plots.filter(b=>b.protected).flatMap(b=>b.pieces)
      .filter(o=>o.kind==='wall'&&o.floor>=2&&o.floor<=3&&o.s.x>1.7&&o.p.distanceTo(eye)<92)
      .sort((a,b)=>a.p.distanceToSquared(eye)-b.p.distanceToSquared(eye))
    for(const o of candidates){
      if([0,-.36,.36].every(x=>ray(o.p.clone().addScalar(x))===o.block))return [o.block,o.p.toArray()]
    }
  })
  assert.ok(protectedWall,'no visible protected building at the start of job 2')
  console.log('protected building',...protectedWall)
  await aim(...protectedWall[1]);await key('q');await fire(150)
  const wrong=await stat()
  console.log('protected',wrong.fine,wrong.fee,wrong.result)
  assert.ok(wrong.fine>0&&wrong.fee===650)
  for(const tool of [1,3,2]){
    await reset(0);await move(-60.5,298.2)
    await aim(-61,1.8,294)
    await key(String(tool+1));assert.equal((await stat()).tool,tool)
    if(tool!==2){await key('=');assert.equal((await stat()).power,1.25)}
    await snap('tool'+tool)
    await fire(3)
    if(tool!==2)assert.equal((await stat()).hits,0)
    await tick(tool===3?16:8)
    await snap('toolSwing'+tool)
    await tick(28)
    const a=await stat();console.log('tool',tool,a.shots,a.hits,a.broken,a.fee)
    assert.ok(a.hits&&a.broken&&!a.fee)
  }
  await key('Tab');await p.locator('#scaleTab').click();await tick(4)
  assert.equal((await stat()).id,6)
  for(let i=1;i<=9;i++){
    await key('b');await key(String(i));await tick(6)
    assert.ok(!await p.evaluate(()=>demo.strategy.survey.large))
    const xyz=(await stat()).pos
    const surface=await p.evaluate(()=>{const s=demo.sim,p=s.player.translation();return s.site.spawnY(p.x,p.z)})
    assert.ok(Math.abs(xyz.y-surface)<.13)
    await snap('stop'+i)
  }
  await key('b')
  const click=await p.evaluate(()=>demo.strategy.survey.links[4])
  await p.mouse.click(click.x,click.y);await tick(3)
  assert.ok(Math.abs((await stat()).pos.z+103)<.4)
  await p.setViewportSize({width:390,height:844});await tick(2);await snap('campusNarrow')

  console.log('offline WebGL, contract, vehicle, tools, pricing, score and mode checks passed')
},{free:false})
