import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true}),errors=[]
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(pathToFileURL(resolve('index.html')).href+'?test')
 await p.waitForFunction(()=>!!window.demo)
 await p.evaluate(()=>{demo.paused=true;demo.tick(3)})
 const tick=n=>p.evaluate(n=>demo.tick(n),n)
 const snap=name=>p.screenshot({path:'tests/'+name+'.jpg',quality:90})
 const key=async k=>{await p.keyboard.press(k);await tick(1)}
 const aim=(...xyz)=>p.evaluate(v=>demo.target(...v),xyz)
 const read=()=>p.evaluate(()=>{let c=demo.strategy.contract,s=demo.sim;return {id:c.id,value:c.value,fine:c.fine,net:c.net,shots:s.shots,hits:s.hits,tool:c.tool,result:c.result,done:c.done,modal:demo.strategy.modal,pin:!!s.fuse,heights:c.targets.map(b=>b.height)}})
 const reset=async i=>{await p.evaluate(i=>{demo.reset(i);demo.tick(3)},i)}

 // A poor shot carries a cost with no progress. The same wall can't be invoiced twice.
 await aim(7,1.5,7);await key('Enter');await tick(115)
 let state=await read()
 assert.ok(state.fine>0&&state.net>0&&state.value===0)
 console.log('accidental damage',state);await snap('bill')
 await reset(7)
 await key('4');await aim(-6,1.5,6);await key('Enter');await tick(210)
 state=await read()
 assert.ok(state.result.failed&&state.modal==='results');await snap('failed')
 assert.ok(await p.locator('#next').isHidden())
 await key('n');assert.equal((await read()).id,7)
 await key('r');assert.equal((await read()).fine,0)
 await key('q')
 for(const [x,z] of [[-3.15,5.9],[0,5.9],[3.15,5.9],[-3.15,2.1],[0,2.1],[3.15,2.1]]){
    if((await read()).done)break
    await aim(x,1.5,z);await key('Enter');await tick(104)
 }
 await tick(380);state=await read()
 console.log('city clearance',state)
 assert.ok(state.done&&state.result.stars===3&&state.modal==='results')
 assert.ok(await p.locator('#keep').isHidden());await snap('won')
 await key('n');assert.equal((await read()).id,8)
 await key('Tab');assert.match(await p.locator('[data-mode="7"] i').textContent(),/★★★/)
 await key('ArrowRight');await key('1')
 await key('4');await aim(0,1.5,1.9);await key('Enter');await tick(300)
 assert.ok((await read()).result.stars===3)
 await key('v');assert.equal((await read()).modal,'')
 await key('n');assert.equal((await read()).id,1)
 await p.reload();await p.waitForFunction(()=>!!window.demo)
 assert.equal(await p.evaluate(()=>demo.strategy.bestCount),2)
 assert.deepEqual(errors,[])
 console.log('invoice, failure, retry, win, continue and persistence passed')
}finally{await browser.close()}

// Isolate the two acceptance criteria from motion, and check for double billing.
const {lab,Contract}=await import('./lab.mjs')
const s=lab()
s.reset(4)
let c=new Contract(s)
for(const o of s.structure)if(o.floor)o.state='gone'
s.revision++;c.refresh()
assert.ok(c.height<=3.1&&c.plots[0].damage<94&&c.done)
s.reset(7);c=new Contract(s)
const o=c.neighbors[0].pieces.find(o=>o.kind==='window')
o.hp=o.maxHp*.5;s.revision++;c.refresh()
assert.equal(c.fine,240)
o.state='gone';s.revision++;c.refresh()
assert.equal(c.fine,480)
s.revision++;c.refresh();assert.equal(c.fine,480)
for(const part of c.targets[0].pieces)if(part.kind!=='post')part.state='gone'
s.revision++;c.refresh()
assert.ok(c.height>1.2&&c.value>=83&&c.done)
s.reset(9);c=new Contract(s)
for(const part of c.targets[0].pieces)part.state='gone'
s.revision++;c.refresh()
assert.ok(c.count===1&&!c.done)
console.log('height only, damage only, per-building checks and repair cap passed')
