// Exercise the complete browser scene, including landscape furniture, streaming
// and bicycle parking. The test bundle is served from memory, never published.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [template,result]=await Promise.all([
  readFile('src/page.html','utf8'),
  build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,loader:{'.webp':'dataurl'},format:'iife',target:'es2022'})
])
const html=template.replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,330))})
  await p.route('http://localhost/**',r=>r.fulfill({status:200,contentType:'text/html',body:html}))
  await p.goto('http://localhost/?test&mode=free')
  await p.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'),undefined,{timeout:90000})
  assert.equal(await p.evaluate(()=>!!window.demo),true,errors.join('\n'))
  await p.evaluate(()=>{demo.paused=true;demo.tick(3)})
  const paths=[
    [[-263.4,668.3],[-290.69,638.81],[-301.58,623.22],[-312.61,596.77],[-321.7,580.14],[-329.72,570.87],[-355.2,544.1],[-380.67,517.33],[-387.17,508],[-390.12,496.87],[-390.18,355]],
    [[-395.33,355],[-395.33,493],[-393.42,505.93],[-388.07,516.57],[-384.51,520.75],[-359,547.56],[-333.49,574.37],[-325.91,583.12],[-317.34,598.79],[-306.17,625.57],[-294.53,642.23],[-265,674]],
    [[-316.24,483.32],[-387.96,552.13]],
    [[-383.12,569.02],[-370.5,556.91],[-296,485.4]]
  ]
  for(const [i,path]of paths.entries()){
    const result=await p.evaluate(({i,path})=>{
      const {sim:s,bike,strategy}=demo
      const [x,z]=path[0],v=demo.cam.position.clone()
      strategy.travel(['test',x,z,path[1][0],0,path[1][1]])
      bike.toggle(s,0,()=>{})
      let parked=null,min=1,steps=0
      if(!s.riding)throw Error('Could not mount')
      for(const [a,b] of path.slice(1)){
        let reached=false
        for(let j=0;j<1500;j++){
          const pos=s.player.translation(),d=Math.hypot(pos.x-a,pos.z-b)
          min=Math.min(pos.y,min)
          if(d<.57){reached=true;break}
          if(!parked&&i<2&&pos.y< -4&&pos.z>540&&pos.z<553){
            bike.toggle(s,0,()=>{})
            parked=bike.parked.position.y
            bike.toggle(s,0,()=>{})
            if(!s.riding)throw Error('Could not remount in underpass')
          }
          s.drive=Math.min(15,d*4)
          s.step(v.set(a-pos.x,0,b-pos.z).normalize(),false,false)
          steps++
        }
        if(!reached)throw Error('Blocked on route '+i+' at '+JSON.stringify(s.player.translation())+' towards '+a+', '+b)
      }
      return {i,steps,min,parked,end:s.player.translation().y}
    },{i,path})
    console.log(result)
    assert.ok(result.steps>120&&Math.abs(result.end-.9)<.15)
    assert.ok(i<2?result.min< -4&&result.parked< -4.7:result.min>.85)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
