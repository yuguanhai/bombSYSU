import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true,deviceScaleFactor:2})
  const errors=[]
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.setDefaultTimeout(7500);p.setDefaultNavigationTimeout(50000)
  const cdp=await p.context().newCDPSession(p)
  await p.goto(pathToFileURL(resolve('index.html')).href+'?test&mode=free&cover')
  await p.waitForSelector('#titleScreen',{timeout:45000})
  const tick=n=>p.evaluate(n=>demo.tick(n),n)
  await p.evaluate(()=>{demo.paused=true})
  const shot=name=>p.screenshot({path:'tests/phone-'+name+'.jpg',scale:'css',quality:91,animations:'disabled'})
  const tap=async id=>{await p.locator('#'+id).tap();await tick(2)}
  const choose=async n=>{await p.locator('#kit button').nth(n-1).tap();await tick(2)}
  const rect=id=>p.locator('#'+id).boundingBox()
  const resize=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(100);await tick(3)}
  const state=()=>p.evaluate(()=>{const {sim:s,cam,strategy:a}=demo;return {tool:a.contract.tool,id:a.contract.id,shots:s.shots,zoom:cam.fov,angle:cam.rotation.y,xyz:demo.state.pos,vehicle:s.vehicle,bike:!!s.riding,speed:s.wheelSpeed,large:a.survey.large,slow:document.getElementById('rate').textContent}})
  const points=new Map()
  const down=async(id,key)=>{
    const r=await rect(id);assert(r,id)
    points.set(key,{id:key,x:r.x+r.width/2,y:r.y+r.height/2})
    await send('touchStart')
  }
  const move=async(key,x,y)=>{const pt=points.get(key);pt.x+=x;pt.y+=y;await send('touchMove')}
  const up=async key=>{const released=points.get(key);points.delete(key);await send('touchEnd',[released])}
  const send=async (type,touchPoints=[...points.values()])=>{await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});await p.waitForTimeout(28)}
  await shot('title')
  await tap('guideKey');await shot('help');await tap('guideBack')
  await tap('menuJobs');await shot('campuses')
  assert.equal(await p.locator('.campusGrid button:disabled').count(),4)
  await tap('campusEast');await p.waitForSelector('#jobs');await tap('backHome')
  await tap('menuMap');await tap('campusEast');await tick(5);await shot('map')
  await down('places',1)
  await move(1,0,-50);await move(1,0,-60);await up(1)
  assert(await p.locator('#places').evaluate(el=>el.scrollTop>0))
  await tap('mapToggle')
  await tick(150);await shot('foot')
  await tap('pauseKey');await shot('menu')
  await tap('quality')
  assert.equal(await p.locator('#qualityName').textContent(),'高画质')
  await tap('quality')
  assert.equal(await p.locator('#qualityName').textContent(),'流畅')
  await tap('slow');assert.equal((await state()).slow,'0.25×');await tap('slow')
  await tap('returnField')
  await tap('fleet');await shot('fleet');await tap('ride')
  assert((await state()).bike)
  await down('stick',1);await move(1,0,-38);await tick(30);await up(1)
  assert((await state()).speed>0)
  await shot('bike')
  await tap('fleet');await tap('ride');await tick(4)
  assert(!(await state()).bike)
  const footY=(await state()).xyz.y
  await tap('leap');await tick(7);assert((await state()).xyz.y>footY+.14)
  await tick(88)
  const initial=await state()
  await tap('focusAim');await tick(18);assert((await state()).zoom<initial.zoom-20)
  await tap('focusAim')
  await down('stick',1);await move(1,0,-43)
  await down('game',2);await move(2,43,15);await tick(10)
  await down('trigger',3);await tick(1)
  const mid=await state()
  assert(Math.abs(mid.angle-initial.angle)>.1&&Math.abs(mid.xyz.z-initial.xyz.z)>.35)
  await up(2);await p.waitForTimeout(220);await tick(4)
  const held=await state()
  assert(held.shots>mid.shots)
  await move(3,-54,-19);await tick(1)
  assert(Math.abs((await state()).angle-mid.angle)>.1)
  await up(3);await up(1)
  const end=await state();await tick(42);assert.equal((await state()).shots,end.shots)
  await tap('pauseKey');await tap('reset');assert((await state()).shots>0);await tap('reset');assert.equal((await state()).shots,0)
  await tap('swap');assert(await p.evaluate(()=>demo.strategy.contract.heavy))
  await tap('pair');assert(await p.evaluate(()=>demo.sim.pairNext))
  await tap('pair');await tap('swap');await tap('scan')
  assert(await p.locator('#listen').isVisible())
  await tap('scan')
  await choose(4);await tap('trigger');await tick(9);assert.equal((await state()).shots,1)
  await tick(195)
  await choose(2);await tap('more');assert.equal(await p.locator('#strength').textContent(),'125%')
  await tap('downstrike');await tick(37);assert.equal((await state()).shots,2)
  await choose(3);await tap('trigger');await tick(16);assert.equal((await state()).shots,3)
  console.log('Touch movement, jump, zoom, simultaneous fire, hammer, missile and hook passed')
  await tap('mapToggle');assert((await state()).large)
  await p.locator('#places button').last().tap()
  await tick(5);assert(!(await state()).large);assert((await state()).xyz.z>720)
  await tap('pauseKey');await tap('guideHud');await tap('guideBack')
  await tap('pauseKey');await tap('homeKey');await tap('returnGame')
  assert((await state()).xyz.z>720)
  await tap('pauseKey');await tap('boardKey');await shot('jobs')
  await p.locator('.job').first().tap();await tick(6)
  assert.equal((await state()).id,0)
  assert(await p.locator('#kit button').last().isHidden())
  await tap('status');await shot('job')
  await tap('mapToggle');await shot('jobmap');await tap('mapToggle')
  await tap('pauseKey');await tap('homeKey');await tap('menuFree');await tap('campusBack');await tap('menuFree')
  for(const [width,height] of [[568,265],[844,390],[320,500],[390,844]]){
    await resize(width,height);await shot(width+'-campus')
    const bad=await p.evaluate(()=>[...document.querySelectorAll('#campuses button')].some(b=>{
      const r=b.getBoundingClientRect()
      return r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }))
    assert((await p.locator('#campusEast').boundingBox()).height>=120)
    assert(!bad,'campus choices at '+width)
  }
  await tap('campusEast')
  for(const [w,h] of [[844,390],[740,360],[568,320],[320,568],[393,852],[1024,768]]){
    await resize(w,h)
    await choose(1);await tick(151);await shot(w+'-foot')
    if(w===844){
      await down('stick',1);await down('trigger',2);await tick(2)
      await send('touchCancel',[]);points.clear()
      const shots=(await state()).shots
      await p.waitForTimeout(230);await tick(10)
      assert.equal((await state()).shots,shots)
      assert.equal(await p.locator('.pressing').count(),0)
      await tap('pauseKey');await tap('reset');await tap('reset')
    }
    await tap('mapToggle');await tick(4);await shot(w+'-map')
    const sizes=await p.evaluate(()=>[document.querySelectorAll('#places button').length,document.querySelector('#places button').offsetHeight])
    assert(sizes[0]===27&&sizes[1]>=40)
    await tap('mapToggle');await choose(2);await shot(w+'-hammer')
    await tap('fleet');await tap('heli');await tick(90)
    assert.equal((await state()).vehicle,'heli')
    await shot(w+'-heli')
    const misses=await p.evaluate(()=>[...document.querySelectorAll('#ui button')].filter(b=>b.offsetHeight).filter(b=>{
      const r=b.getBoundingClientRect()
      return r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }).map(b=>b.id||b.innerText))
    assert.deepEqual(misses,[],'unreachable buttons '+w+' '+misses.join(','))
    if(w===844){
      const prev=(await state()).xyz.y
      await down('rise',1);await tick(50);await up(1);assert((await state()).xyz.y>prev)
      await tap('fleet');await tap('camera')
      await choose(4);await tap('trigger');await tick(4);assert.equal((await state()).shots,1)
      await tap('pauseKey');await shot('wide-menu');await tap('returnField')
    }
    await tap('pauseKey');await tap('reset');await tap('reset')
    assert(!(await state()).vehicle)
    console.log('passed',w,h)
  }
  assert.deepEqual(errors,[])
  console.log('All touch flows passed')
}finally{await browser.close()}
