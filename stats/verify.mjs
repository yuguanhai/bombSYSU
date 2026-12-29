import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {randomBytes,randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import {local} from './local.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const out=resolve(root,'tests/stats-check')
mkdirSync(out,{recursive:true})
const origin='https://yuguanhai.github.io',target='https://stats.test'
const source=resolve(out,'index.html')
execFileSync(process.execPath,['build.mjs','--pages','--check'],{cwd:root})
const password=randomBytes(24).toString('hex')
const app=await local({password})
const endpoint=app.url+'/api/stats'
const call=(payload,site=origin)=>fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain',origin:site},body:JSON.stringify(payload)})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const errors=[]
  const page=await browser.newPage({viewport:{width:1366,height:790}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(app.url)
  await page.locator('#password').waitFor()
  await page.screenshot({path:out+'/login.jpg',quality:94})
  assert.equal((await fetch(endpoint)).status,401)
  assert.equal((await call({})).status,400)
  assert.equal((await call({},'https://example.org')).status,403)
  const login=async pass=>{await page.fill('#password',pass);await page.click('#submit')}
  await login('invalid')
  await page.waitForFunction(()=>document.querySelector('#error').textContent.includes('密码不正确'))
  await login(password)
  await page.locator('#kpis article').first().waitFor()
  const report=async()=>page.evaluate(async()=>{const r=await fetch('/api/stats?days=7');return r.json()})
  assert.equal((await report()).pv,0)
  const context=await browser.newContext({viewport:{width:1536,height:864},deviceScaleFactor:1.25})
  const demo=await context.newPage()
  demo.setDefaultTimeout(45000)
  demo.on('pageerror',e=>errors.push(e.message))
  const payloads=[]
  await demo.route('**/*',async route=>{
    const req=route.request()
    if(req.url().startsWith(origin+'/bombSYSU/'))return route.fulfill({path:source})
    if(req.url()===target+'/api/stats'){
      assert.equal(req.headers().origin,origin)
      assert.equal(req.headers().referer,undefined)
      const data=req.postDataJSON()
      payloads.push(data)
      const result=await call(data)
      assert.equal(result.status,204)
      return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':origin}})
    }
    await route.abort()
  })
  await demo.goto(origin+'/bombSYSU/?utm_source=test-privacy')
  await demo.locator('#menuFree').waitFor()
  await demo.screenshot({path:out+'/menu.jpg',scale:'css',quality:90})
  await demo.waitForLoadState('networkidle')
  assert.equal(await demo.locator('#visitAsk,#visitChoice,#visitDialog').count(),0)
  const next=()=>demo.waitForResponse(r=>r.url().endsWith('/api/stats'))
  let sent
  assert.equal((await report()).pv,1)
  assert(!JSON.stringify(payloads).includes('test-privacy'))
  await demo.click('#menuFree')
  sent=next()
  await demo.click('#campusEast')
  await sent
  await demo.keyboard.press('Home')
  await demo.click('#menuJobs');await demo.click('#campusEast')
  sent=next()
  await demo.locator('.job').first().click()
  await sent
  await demo.keyboard.press('Home')
  const after=await report()
  assert.equal(after.pv,1)
  assert.equal(after.players,1)
  assert.equal(after.modes[0].starts,1)
  assert.equal(after.modes[1].starts,1)
  await call(payloads[0]);await call(payloads.at(-1))
  assert.equal((await report()).modes[1].starts,1)
  await demo.reload()
  await demo.locator('#menuFree').waitFor()
  await demo.waitForLoadState('networkidle')
  const before=payloads.length
  const exclude=await demo.context().newPage()
  await exclude.route('**/*',route=>route.request().url()===origin+'/bombSYSU/exclude.html'?
    route.fulfill({path:resolve(out,'exclude.html')}):route.abort())
  await exclude.goto(origin+'/bombSYSU/exclude.html')
  assert.equal(await exclude.locator('#status').textContent(),'已排除当前浏览器')
  await demo.waitForFunction(()=>JSON.parse(localStorage.getItem('bombsysu.metrics.v1')).owner)
  await demo.click('#menuFree');await demo.click('#campusEast')
  await demo.reload()
  await demo.locator('#menuFree').waitFor()
  await demo.click('#menuFree');await demo.click('#campusEast')
  await demo.waitForLoadState('networkidle')
  assert.equal(await demo.locator('#visitAsk,#visitChoice').count(),0)
  assert.equal(payloads.length,before)
  await demo.close();await exclude.close()
  assert.equal((await report()).pv,2)
  assert.equal((await report()).uv,1)
  for(let i=0;i<19;i++){
    const starts=[i%2,1,i%3?1:0,0,0,0,0],wins=[0,i%3?1:0,i%5&&i%3?1:0,0,0,0,0]
    const item={...payloads[0],n:1,page:randomUUID(),device:randomUUID(),source:['github','bili','search','direct'][i%4],
      state:'ready',starts,wins,screen:i%3?'desktop':'small',seconds:78+13*i}
    assert.equal((await call(item)).status,204)
    await app.pg.query("UPDATE game_visits SET arrived=now()-$1::int*interval '1 day',updated=now()-$1::int*interval '1 day' WHERE page=$2",[i%5?i%7:5,item.page])
  }
  const values=await report()
  assert.equal(values.pv,21);assert.equal(values.uv,20)
  assert.equal(values.daily.reduce((n,t)=>n+t.pv,0),21)
  assert.equal(values.modes[1].starts,20)
  assert.equal(values.modes[1].wins,12)
  assert(!JSON.stringify(values).includes(payloads[0].device))
  await page.click('#refresh')
  await page.waitForFunction(()=>document.querySelector('#kpis strong').textContent==='21')
  await page.screenshot({path:out+'/report.jpg',fullPage:true,quality:94})
  await page.setViewportSize({width:390,height:844})
  await page.locator('#group').selectOption('os')
  await page.screenshot({path:out+'/phone.jpg',fullPage:true,quality:92})
  assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  for(const days of [1,30,90]){
    await page.click('[data-d="'+days+'"]')
    await page.waitForFunction(d=>document.querySelector('#ranges .chosen').dataset.d===String(d),days)
  }
  const dl=page.waitForEvent('download');await page.click('#csv')
  assert((await dl).suggestedFilename().endsWith('.csv'))
  await page.click('#logout');await page.locator('#login').waitFor()
  assert.equal(await page.evaluate(async()=>(await fetch('/api/stats')).status),401)
  const phone=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
  phone.on('pageerror',e=>errors.push(e.message))
  let uploads=0
  await phone.route('**/*',route=>{
    if(route.request().url()===origin+'/bombSYSU/')return route.fulfill({path:source})
    if(route.request().url()===target+'/api/stats')uploads++
    return route.abort()
  })
  await phone.goto(origin+'/bombSYSU/')
  await phone.locator('#menuFree').waitFor()
  for(const [width,height] of [[390,844],[844,390]]){
    await phone.setViewportSize({width,height})
    await phone.screenshot({path:out+'/menu-'+width+'.jpg',quality:87})
    assert.equal(await phone.locator('#visitAsk,#visitChoice,#visitDialog').count(),0)
  }
  await phone.waitForLoadState('networkidle')
  assert(uploads>0)
  const count=uploads
  await phone.evaluate(()=>localStorage.setItem('bombsysu.metrics.v1','{"off":true}'))
  await phone.reload()
  await phone.locator('#menuFree').waitFor()
  await phone.waitForLoadState('networkidle')
  assert.equal(uploads,count)
  await phone.evaluate(()=>localStorage.removeItem('bombsysu.metrics.v1'))
  await phone.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}))
  await phone.reload()
  await phone.locator('#menuFree').waitFor()
  await phone.waitForLoadState('networkidle')
  assert.equal(uploads,count)
  await phone.close()
  assert.deepEqual(errors,[])
  console.log('Verified login, owner exclusion, opt-out, GPC, game events, repeated uploads, UV, ranges, phone layout, CSV and logout')
}finally{await browser.close();await app.close()}
