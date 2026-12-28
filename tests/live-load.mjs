// Use the real clock and UI, including auto render scaling, sound, input and pointer lock.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const errors=[],width=1920,height=1080
  const page=await browser.newPage({viewport:{width,height},offline:true})
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve('index.html')).href+'?mode=free')
  await page.waitForSelector('#load',{state:'hidden',timeout:45000})
  await page.mouse.click(width/2,height/2)
  const college=process.argv.includes('--college')
  if(college){await page.keyboard.press('b');await page.keyboard.press('c');await page.mouse.click(width/2,height/2)}
  await page.keyboard.press('q')
  await page.waitForTimeout(1200)
  await page.evaluate(()=>{
    const canvas=document.getElementById('game'),score=document.getElementById('percent')
    window.framesLogged=[]
    function log(t){
      window.framesLogged.push([Math.round(t),canvas.width,Number(score.textContent)])
      requestAnimationFrame(log)
    }
    requestAnimationFrame(log)
  })
  await page.mouse.down()
  for(let i=0;i<20;i++){
    await page.waitForTimeout(570)
    await page.mouse.move(width*.5+130*Math.sin(i*.92),height*.5+60*Math.sin(i*1.86))
  }
  await page.mouse.up()
  const raw=await page.evaluate(()=>window.framesLogged)
  const count=raw.length,elapsed=raw.at(-1)[0]-raw[0][0]
  const times=raw.slice(1).map(([t],i)=>t-raw[i][0]).sort((a,b)=>a-b)
  const info={width,height,elapsed,count,fps:Math.round((count-1)*10000/elapsed)/10,
    frameTimeMedian:times[Math.floor(times.length/2)],frameTime95:times[Math.floor(times.length*.95)],
    worst:times.at(-1),over100:times.filter(t=>t>100).length,over250:times.filter(t=>t>250).length,
    broken:raw.at(-1)[2],resolutions:[...new Set(raw.map(a=>a[1]))]}
  await writeFile(college?'tests/live-college.json':'tests/live-load.json',JSON.stringify({info,raw},null,1))
  console.log(info)
  assert.equal(errors.length,0,errors.join().slice(0,250))
  assert.ok(count>60&&info.broken>0)
  await page.keyboard.press('r')
  await page.waitForFunction(()=>document.getElementById('percent').textContent==='0')
}finally{await browser.close()}
