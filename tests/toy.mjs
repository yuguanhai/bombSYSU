import {chromium} from 'playwright-core'
import {resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const web=process.argv.includes('--web')
 const p=await b.newPage({hasTouch:!web,isMobile:!web,viewport:web?{width:375,height:732}:{width:390,height:844},deviceScaleFactor:2})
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
 await snap('cover')
 await tap('menuFree');await snap('campus');await tap('campusEast');await p.waitForSelector('#trigger')
 await snap('hud')
 assert((await p.locator('#pauseKey').boundingBox()).y>=93)
 await tap('pauseKey');await tap('homeKey');await tap('menuJobs');await tap('campusEast')
 await hit(p.locator('.job').first())
 if(!web){
   await p.setViewportSize({width:844,height:390})
   await p.evaluate(()=>window.fit({safeArea:{top:49,bottom:35,left:40,right:40}}))
 }else{
   const dock=await p.locator('#kit').boundingBox()
   assert(dock.y+dock.height<=732-85)
 }
 await p.waitForTimeout(450)
 await snap('mission')
 assert((await p.locator('#pauseKey').boundingBox()).y>=(web?93:49))
 await tap('trigger');await p.waitForFunction(()=>parseFloat(document.getElementById('percent').textContent)>0)
 await tap('pauseKey');await tap('homeKey')
 await p.waitForSelector('#returnGame')
 assert.deepEqual(errors,[])
 console.log('Toy presentation, simulated safe areas, gameplay and mission passed')
}finally{await b.close()}