import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,key,tick,snap})=>{
  let conflicts=0
  const click=async id=>{await p.locator('#'+id).click();await tick(1)}
  const status=()=>p.evaluate(()=>[demo.strategy.contract.id,demo.strategy.contract.tool,demo.sim.shots])
  const unlock=async()=>{await p.evaluate(()=>document.exitPointerLock());await p.waitForFunction(()=>!document.pointerLockElement)}
  await key('2');await key('=');await key('Enter');await tick(18)
  const state=await status()
  assert.deepEqual(state,[6,1,1])
  await click('guideHud')
  assert(await p.locator('#manual').isVisible())
  await key('Escape');assert.deepEqual(await status(),state)
  await key('/');await click('guideBack');await unlock()
  await click('homeKey')
  assert(await p.locator('#returnGame').isVisible())
  await click('menuMap')
  assert(await p.evaluate(()=>demo.strategy.survey.large))
  await snap('hud-map')
  await click('mapToggle')
  assert.deepEqual(await status(),state)
  await click('mapToggle');await key('Escape')
  await snap('hud-hammer')
  await key('4')
  assert.deepEqual(await status(),[6,3,1])
  await key('5')
  assert.deepEqual(await status(),[6,3,1])
  await key('1');await key('6');await tick(80);await key('4');await snap('hud-heli')
  await key('v');await snap('hud-cockpit')
  await key('Tab');await key('1');await tick(4);await key('4')
  assert.deepEqual(await status(),[0,0,0])
  await key('b');await snap('hud-task-map');await key('b')
  await key('e');await snap('hud-job')
  await key('Home');await click('menuMap');await key('b')
  assert.deepEqual(await status(),[0,0,0])
  await key('Home');await click('menuFree');await click('campusEast');await unlock()
  for(const [width,height] of [[1536,864],[1080,610],[844,390],[740,360],[390,844],[320,568]]){
    await p.setViewportSize({width,height})
    await tick(3)
    for(const code of ['1','2','3','4','6']){
      await key(code);await tick(3)
      if(['1','2','6'].includes(code))await snap('hud-'+width+'-'+code)
      const issues=await p.evaluate(()=>{
        const a=[...document.querySelectorAll('#ui button,#status,#weapon,#keys')].filter(b=>b.offsetWidth&&b.offsetHeight)
        const errors=[]
        for(const [i,b] of a.entries()){
          const r=b.getBoundingClientRect(),label=b.id||b.textContent
          if(r.left<0||r.right>innerWidth+1||r.bottom>innerHeight||r.top<0)errors.push(label+' outside')
          for(const other of a.slice(i+1)){
            const q=other.getBoundingClientRect()
            if(r.left<q.right-1&&r.right>q.left+1&&r.top<q.bottom-1&&r.bottom>q.top+1)errors.push(label+' + '+(other.id||other.textContent))
          }
        }
        return errors
      })
      if(issues.length)console.log({width,height,code,issues})
      conflicts+=issues.length
    }
    await key('r')
  }
  assert.equal(conflicts,0)
  console.log('Menu, map, guide, sandbox, mission, flight and six viewport sizes passed')
})
