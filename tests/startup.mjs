import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const channel=process.argv[2]||'chrome'
const browser=await chromium.launch({channel,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1536,height:864},offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text().slice(0,240))}})
 p.setDefaultTimeout(24000);p.setDefaultNavigationTimeout(55000)
 await p.goto(pathToFileURL(resolve('index.html')).href)
 await p.waitForSelector('#titleScreen',{timeout:48000})
 const press=k=>p.keyboard.press(k)
 const click=id=>p.locator('#'+id).click()
 const show=id=>p.locator('#'+id).waitFor({state:'visible'})
 const shot=id=>p.screenshot({path:'tests/'+id+'.jpg',quality:95,animations:'disabled'})
 await p.waitForFunction(()=>document.getElementById('titleArt').naturalWidth>1100)
 assert.ok(!await p.locator('#ui').isVisible())
 const checkCredit=async()=>{
   assert.equal(await p.locator('.author').textContent(),'榆关海制作')
   assert.equal(await p.locator('h1').textContent(),'我把中山大学拆了')
   assert.equal(await p.locator('.repo').getAttribute('href'),'https://github.com/yuguanhai/bombSYSU')
   assert.equal(await p.locator('#kit button').count(),4)
   const visible=await p.evaluate(()=>{
     const img=document.querySelector('.author img')
     const a=document.querySelector('.titleCredits').getBoundingClientRect()
     return img.src.startsWith('data:image/png;base64,')&&img.naturalWidth>=96&&
       a.bottom<=innerHeight&&a.right<=innerWidth&&a.left>=0&&
       [...document.querySelectorAll('#mainMenu button:not([hidden])')].every(b=>{
         const r=b.getBoundingClientRect()
         return r.right<=a.left||r.bottom<=a.top
       })
   })
   assert(visible,'Author avatar must be embedded and clear of the menu')
 }
 await checkCredit()
 assert.equal(await p.locator('#loading').textContent(),'正在载入中')
 await shot('home')
 await press('0');await show('campuses')
 assert.equal(await p.locator('#campusMode').textContent(),'自由模式')
 assert.deepEqual(await p.locator('#campuses button:disabled strong').allTextContents(),['南校园','北校园','珠海校区','深圳校区'])
 assert.equal(await p.locator('.campusGrid button:enabled').count(),1)
 await p.locator('#campusView').evaluate(img=>img.decode())
 assert((await p.locator('#campusEast').boundingBox()).height>=220)
 await shot('campuses')
 await press('1');await press('b');await show('campuses')
 await click('campusBack');await show('menuFree')
 await press('1');await show('campuses');await press('Escape');await show('menuJobs')
 await click('audioChoice');assert.equal(await p.locator('#audioChoice').getAttribute('aria-pressed'),'true')
 await click('audioChoice');await click('guideKey');await show('manual');await shot('home-help')
 await press('Escape');await click('menuJobs');await show('campuses');assert.equal(await p.locator('#campusMode').textContent(),'任务模式');await click('campusEast');await show('jobs');assert.equal(await p.locator('.job').count(),6)
 await shot('home-jobs')
 await press('Escape');await show('menuFree')
 for(const [width,height] of [[1361,913],[3440,1440],[320,568],[390,844],[844,390],[740,360]]){
   await p.setViewportSize({width,height})
   const ok=await p.evaluate(()=>[...document.querySelectorAll('#mainMenu button:not([hidden]),#mainMenu h1')].every(b=>{
     const a=b.getBoundingClientRect();return a.top>=0&&a.left>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&a.width>20&&b.scrollWidth<=b.clientWidth+2
   }))
   if(width!==3440)await shot('home-'+width)
   assert.ok(ok,'menu size '+width)
   await checkCredit()
 }
 await p.setViewportSize({width:1366,height:768})
 await press('Enter');await show('campuses');await press('Enter')
 await show('ui')
 await p.waitForTimeout(340)
 await press('b');await press('c')
 await p.waitForTimeout(560);await show('ui')
 await shot('play-at-college')
 await press('4');await p.keyboard.down('Enter');await p.waitForTimeout(2450);await p.keyboard.up('Enter')
 await p.waitForFunction(()=>+document.getElementById('percent').textContent>0)
 await shot('play-in-motion')
 const lost=await p.locator('#percent').textContent()
 console.log('direct launch + sign strike',lost)
 await press('x');await p.waitForFunction(()=>document.body.classList.contains('riding'))
 await press('Tab');await show('board');await click('backHome');await show('returnGame')
 await shot('home-continue')
 await click('returnGame');await show('ui');await p.waitForTimeout(300)
 const resumed=Number(await p.locator('#percent').textContent())
 console.log('continued',resumed)
 assert.ok(resumed>=Number(lost))
 await press('Home');await click('menuJobs');await show('campuses');assert.equal(await p.locator('#campusMode').textContent(),'任务模式');await click('campusEast');await show('jobs')
 await p.locator('.job').first().click();await show('ui')
 assert.ok((await p.locator('#section').textContent()).includes('01'))
 assert.ok(await p.locator('#kit button').nth(3).isHidden())
 await press('Tab');await click('backHome');await click('menuFree');await click('campusEast');await show('ui')
 assert.ok(await p.locator('#kit button').nth(3).isVisible())
 assert.equal(await p.locator('#percent').textContent(),'0')
 await press('6');await p.waitForFunction(()=>document.body.classList.contains('mounted'))
 await press('4');await press('Enter');await p.waitForTimeout(1700)
 await press('1');await press('Enter')
 await press('r')
 await p.waitForFunction(()=>!document.body.classList.contains('mounted'))
 assert.deepEqual(errors,[])
 console.log(channel+' startup, help, resume, switching modes, bike, sign explosion, helicopter and reset passed')
}finally{await browser.close()}
