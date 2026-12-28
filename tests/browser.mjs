import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

// Run the actual game offline with a deterministic simulation clock.
export async function play(check,options={}){
  const {width=1280,height=720,free=true,file='index.html'}=options
  const browser=await chromium.launch({
    channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']
  })
  try{
    const p=await browser.newPage({viewport:{width,height},offline:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.stack))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const source=process.argv.includes('--source')
    const url=pathToFileURL(resolve(source?'src/page.html':file))
    url.search=free?'?test&mode=free':'?test'
    await p.goto(url.href)
    if(source){
      const js=await build({
        entryPoints:['src/game.js'],bundle:true,write:false,minify:true,
        loader:{'.webp':'dataurl'},target:'es2022'
      })
      await p.addScriptTag({content:js.outputFiles[0].text})
    }
    await p.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'))
    if(!await p.evaluate(()=>!!window.demo)){
      throw Error(await p.locator('#loading').textContent()+errors.join().slice(0,300))
    }
    await p.evaluate(()=>{demo.paused=true;demo.tick(3)})
    const tick=n=>p.evaluate(n=>demo.tick(n),n)
    const snap=name=>p.screenshot({path:'tests/'+name+'.jpg',quality:91})
    const photo=async(name,...v)=>{
      const raw=await p.evaluate(v=>{
        demo.from(...v)
        return demo.renderer.domElement.toDataURL('image/jpeg',.94)
      },v)
      await writeFile('tests/'+name+'.jpg',Buffer.from(raw.split(',')[1],'base64'))
    }
    const key=async k=>{await p.keyboard.press(k);await tick(1)}
    const aim=(...xyz)=>p.evaluate(v=>demo.target(...v),xyz)
    await check({p,tick,snap,photo,key,aim,errors})
    assert.deepEqual(errors,[])
  }finally{
    await browser.close()
  }
}
