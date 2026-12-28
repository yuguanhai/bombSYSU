import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,key,aim})=>{
  const read=()=>p.evaluate(()=>{
    const {sim:s,strategy:{contract:c},fx}=demo
    return {step:s.round,shots:s.shots,rockets:s.rockets.length,drawn:fx.casings.count,
      mode:s.vehicle||(s.riding?'bike':'foot'),ammo:c.ammo,tool:c.tool,marked:s.strikes.length}
  })
  const reset=async id=>p.evaluate(id=>{demo.reset(id);demo.tick(3)},id)
  for(const [mode,k] of [['foot',null],['bike','x'],['heli','6']]){
    await reset(6)
    if(k)await key(k)
    await key('1')
    await aim(-9,65,-19)
    assert.equal((await read()).mode,mode)
    await p.keyboard.down('Enter')
    await tick(12)
    const a=await read()
    assert.equal(a.shots,12,'continuous fire '+mode)
    assert.equal(a.rockets,a.drawn)
    assert.equal(a.ammo,0)
    await p.keyboard.up('Enter');await tick(8)
    assert.equal((await read()).shots,a.shots)
    await p.keyboard.press('Enter');await p.keyboard.press('Enter')
    assert.equal((await read()).shots,a.shots+2)
    await tick(200)
    const cleared=await read()
    assert.equal(cleared.rockets+cleared.drawn,0)
    console.log(mode,a.shots,'held shots + 2 clicks, release and clearance OK')
  }
  await reset(6)
  await key('5');await aim(-9,14,-19)
  await p.keyboard.down('Enter');await tick(5)
  assert.equal((await read()).marked,3)
  await p.keyboard.up('Enter')
  await reset(0)
  await p.keyboard.down('Enter');await tick(55)
  assert.deepEqual([(await read()).shots,(await read()).ammo],[1,180])
  await tick(30)
  await p.keyboard.up('Enter')
  const m=await read()
  assert.deepEqual([m.shots,m.ammo],[2,360])

  console.log('Continuous and manual fire, strike capacity, mission cooldown and costs OK')
})
