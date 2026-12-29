import {chromium} from 'playwright-core'
import {resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const web=process.argv.includes('--web')
 // Desktop Toy can be initialized in a phone-sized frame before expanding.
 const p=await b.newPage({hasTouch:!web,isMobile:!web,viewport:web?{width:375,height:732}:{width:390,height:844},deviceScaleFactor:web?1.25:2})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(48000)
 await p.route('https://**/*',route=>{
   const {hostname,pathname}=new URL(route.request().url())
   if(hostname==='preview.test'&&pathname.startsWith('/toy/demo/')){
     const file=resolve('toy/game',pathname.slice('/toy/demo/'.length))
     assert(file.startsWith(resolve('toy/game')+sep))
     return route.fulfill({path:file})
   }
   assert.equal(hostname,'s1.hdslb.com')
   if(web)return route.fulfill({contentType:'text/javascript',body:'window.toy={isSupport:async()=>false}'})
   return route.fulfill({contentType:'text/javascript',body:`window.toy={isSupport:async k=>k==='onContainerChange',onContainerChange:f=>{window.fit=f;f({safeArea:{top:93,bottom:85,left:0,right:0}});return ()=>{}}}`})
 })
 await p.goto('https://preview.test/toy/demo/index.html')
 const hit=el=>web?el.click():el.tap()
 const tap=id=>hit(p.locator('#'+id))
 const snap=async name=>p.screenshot({path:'tests/toy-'+(web?'web-':'')+name+'.jpg',scale:'css',quality:90})
 await p.waitForSelector('#menuFree')
 assert.equal(await p.locator('a[href]').count(),0)
 assert.equal(await p.locator('body.touch').count(),web?0:1)
 const checkPC=async()=>{
   await p.waitForFunction(()=>{
     const game=document.getElementById('game')
     return game.width===Math.floor(innerWidth*devicePixelRatio)&&game.height===Math.floor(innerHeight*devicePixelRatio)
   })
   assert.equal(await p.locator('#qualityName').textContent(),'高画质')
   assert(await p.locator('#game').evaluate(canvas=>canvas.getContext('webgl2').getContextAttributes().antialias))
   assert.equal(await p.locator('#stick:visible,#focusAim:visible,#leap:visible,#trigger:visible,#pauseKey:visible').count(),0)
   assert(await p.locator('#kit kbd').first().isVisible())
 }
 await snap('cover')
 await tap('menuFree');await snap('campus');await tap('campusEast');await p.waitForSelector('#ui')
 if(web){
   await p.setViewportSize({width:1809,height:934})
   await checkPC()
   await p.keyboard.press('g')
   assert.equal(await p.locator('#qualityName').textContent(),'流畅')
   assert(await p.locator('#trigger').isHidden())
   await p.keyboard.press('g')
   await checkPC()
 }else{
   await p.waitForSelector('#trigger')
   assert((await p.locator('#pauseKey').boundingBox()).y>=93)
 }
 await snap('hud')
 const home=async()=>{
   if(web)await p.keyboard.press('Home')
   else{await tap('pauseKey');await tap('homeKey')}
 }
 await home();await tap('menuJobs');await tap('campusEast')
 await hit(p.locator('.job').first())
 if(!web){
   await p.setViewportSize({width:844,height:390})
   await p.evaluate(()=>window.fit({safeArea:{top:49,bottom:35,left:40,right:40}}))
 }else{
   await p.setViewportSize({width:1536,height:864})
   await checkPC()
 }
 await p.waitForTimeout(450)
 await snap('mission')
 if(web){
   await p.mouse.click(768,432)
 }else{
   assert((await p.locator('#pauseKey').boundingBox()).y>=49)
   await tap('trigger')
 }
 await p.waitForFunction(()=>parseFloat(document.getElementById('percent').textContent)>0)
 if(web)await checkPC()
 await home()
 await p.waitForSelector('#returnGame')
 assert.deepEqual(errors,[])
 console.log(web?'Toy desktop preview, full-size buffer, keyboard, mouse and mission passed':'Toy touch, simulated safe areas, gameplay and mission passed')
}finally{await b.close()}
