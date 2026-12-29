import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:2})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(48000)
 await p.route('https://**/*',route=>{
   assert.equal(new URL(route.request().url()).hostname,'s1.hdslb.com')
   return route.fulfill({contentType:'text/javascript',body:`window.toy={isSupport:async k=>k==='onContainerChange',onContainerChange:f=>{window.fit=f;f({safeArea:{top:93,bottom:85,left:0,right:0}});return ()=>{}}}`})
 })
 await p.goto(pathToFileURL('toy/index.html').href)
 const tap=id=>p.locator('#'+id).tap()
 const snap=async name=>p.screenshot({path:'tests/toy-'+name+'.jpg',scale:'css',quality:90})
 await p.waitForSelector('#menuFree')
 assert.equal(await p.locator('a[href]').count(),0)
 await snap('cover')
 await tap('menuFree');await snap('campus');await tap('campusEast');await p.waitForSelector('#trigger')
 await snap('hud')
 assert((await p.locator('#pauseKey').boundingBox()).y>=93)
 await tap('pauseKey');await tap('homeKey');await tap('menuJobs');await tap('campusEast')
 await p.locator('.job').first().tap()
 await p.setViewportSize({width:844,height:390})
 await p.evaluate(()=>window.fit({safeArea:{top:49,bottom:35,left:40,right:40}}))
 await p.waitForTimeout(450)
 await snap('mission')
 assert((await p.locator('#pauseKey').boundingBox()).y>=49)
 await tap('trigger');await p.waitForFunction(()=>parseFloat(document.getElementById('percent').textContent)>0)
 await tap('pauseKey');await tap('homeKey')
 await p.waitForSelector('#returnGame')
 assert.deepEqual(errors,[])
 console.log('Toy presentation, simulated safe areas, gameplay and mission passed')
}finally{await b.close()}