// Run from the project root with node tests/swing.mjs
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
const code=(await build({stdin:{contents:`
  import * as T from 'three'
  import {materials} from './src/graphics.js'
  import {launcher} from './src/weapon.js'
  import {Bike} from './src/bike.js'
  window.init=async()=>{
    const mats=await materials(),w=launcher(mats),scene=new T.Scene()
    const bike=new Bike(scene,w,{play(){}},mats)
    const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
    Object.assign(window,{w,bike,r,T})
  }
`,resolveDir:process.cwd()},bundle:true,write:false,minify:true,loader:{'.webp':'dataurl'}})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({offline:true})
  page.on('pageerror',e=>console.error(e))
  page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,400))})
  await page.setContent('<html><body></body></html>')
  await page.addScriptTag({content:code})
  const bg=await readFile('tests/campus-library.jpg').catch(()=>null)
  const {rows,worst,checks}=await page.evaluate(async bg=>{
    await init()
    const image=new Image()
    if(bg){image.src=bg;await image.decode()}
    const defaults={t:0,vertical:false,riding:false,force:1,tool:1,kick:0,walk:0,run:0,bob:0,swayX:0,swayY:0,breathe:0,zoom:0}
    const pose=params=>{
      const a={...defaults,aspect:Math.max(.48,Math.min(w.camera.aspect/1.65,1.16)),...params}
      w.pose(a)
      bike.bars.visible=a.riding
      bike.view({...a,player:{translation:()=>new T.Vector3(0,.9,0)},steer:0,drive:15,wheelSpeed:15,time:1},w.camera.aspect,a.zoom)
    }
    const rows={}
    function draw(name,params,cols=4,X=392,Y=220){
      w.camera.aspect=X/Y
      w.camera.fov=55+Math.max(0,1-X/Y)*30;w.camera.updateProjectionMatrix()
      r.setSize(X,Y)
      const sheet=document.createElement('canvas'),g=sheet.getContext('2d')
      sheet.width=X*cols;sheet.height=Math.ceil(params.length/cols)*Y
      for(const [i,a] of params.entries()){
        pose(a)
        r.render(w.scene,w.camera)
        const x=(i%cols)*X,y=Math.floor(i/cols)*Y
        if(bg)g.drawImage(image,x,y,X,Y)
        else {g.fillStyle='#a9b7be';g.fillRect(x,y,X,Y)}
        g.drawImage(r.domElement,x,y,X,Y)
        g.fillStyle='#1119';g.fillRect(x+4,y+4,59,20)
        g.fillStyle='white';g.font='14px monospace'
        g.fillText('t '+a.t.toFixed(2),x+8,y+19)
        g.fillStyle='#e4ff63'
        g.fillRect(x+X/2-6,y+Y/2-1,12,2);g.fillRect(x+X/2-1,y+Y/2-6,2,12)
      }
      rows[name]=sheet.toDataURL('image/jpeg',.91)
    }
    for(const vertical of [false,true]){
      const params=[3,1].flatMap(tool=>[0,.19,.305,.35,.39,.495,.58,.8].map(t=>({tool,vertical,t})))
      draw(vertical?'vertical':'side',params)
    }
    draw('bike',[0,1,2,3].flatMap(tool=>[1,.39].map(t=>({tool,riding:true,t}))),2,566,311)
    draw('portrait',[1,3].flatMap(tool=>[0,.19,.39,.58].map(t=>({tool,vertical:tool===3,t}))),4,242,406)
    let worst=0,checks=0
    for(const aspect of [.53,1,1.778,2.39])for(const tool of [1,3])for(const vertical of [false,true])
    for(const force of [.5,1,1.75])for(const riding of [false,true]){
      w.camera.aspect=aspect;w.camera.fov=55+Math.max(0,1-aspect)*30;w.camera.updateProjectionMatrix()
      pose({tool,t:.39,vertical,riding,force,swayX:.04,swayY:.034,run:1,bob:1.3,walk:1})
      const p=w.scene.getObjectByName('hammer').localToWorld(new T.Vector3(tool===3?-.197:-.139,0,0)).project(w.camera)
      worst=Math.max(worst,Math.hypot(p.x,p.y))
      checks++
    }
    return {rows,worst,checks}
  },bg?'data:image/jpeg;base64,'+bg.toString('base64'):null)
  for(const [name,raw] of Object.entries(rows))await writeFile('tests/swing-'+name+'.jpg',Buffer.from(raw.split(',')[1],'base64'))
  if(!(worst<.00001))throw new Error('Impact face off target by '+worst)
  console.log(checks,'contacts, worst projected error',worst)
}finally{await browser.close()}
