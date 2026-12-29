import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const url=pathToFileURL(resolve('index.html')).href
for(const channel of (process.argv.length>2?process.argv.slice(2):['chrome','msedge'])){
  const browser=await chromium.launch({channel,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
  try {
    const errors=[],net=[]
    const page=await browser.newPage({viewport:{width:1366,height:768},offline:true})
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());else if(msg.type()==='warning') console.log(msg.text().slice(0,180))})
    page.on('pageerror',e=>errors.push(e.stack))
    page.on('request',r=>{if(r.url().startsWith('http'))net.push(r.url())})
    await page.goto(url+'?mode=free')
    await page.waitForSelector('#load',{state:'hidden',timeout:45000})
    await page.mouse.move(683,384)
    await page.mouse.down({button:'right'})
    await page.waitForFunction(()=>parseFloat(document.getElementById('aim').style.width)<30)
    console.log(channel,'aimed, pointer lock',await page.evaluate(()=>!!document.pointerLockElement))
    await page.mouse.down({button:'left'})
    await page.waitForFunction(()=>parseFloat(document.getElementById('reload').style.width)<99)
    await page.mouse.up({button:'left'})
    await page.mouse.up({button:'right'})
    await page.waitForFunction(()=>Number(document.getElementById('percent').textContent)>0)
    assert.equal(await page.locator('#ammo').textContent(),'∞')
    await page.keyboard.press('KeyR')
    await page.waitForFunction(()=>document.getElementById('percent').textContent==='0')
    await page.evaluate(()=>document.exitPointerLock())
    await page.locator('#quality').click()
    assert.equal(await page.locator('#qualityName').textContent(),'流畅')
    await page.locator('#quality').click()
    assert.equal(await page.locator('#qualityName').textContent(),'高画质')
    await page.locator('#slow').click()
    assert.equal(await page.locator('#rate').textContent(),'0.25×')
    await page.locator('#sound').click()
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
    await page.locator('#reset').click()
    assert.deepEqual(net,[])
    assert.deepEqual(errors,[])
    console.log(channel,'offline game passed')
  } finally {await browser.close()}
}
