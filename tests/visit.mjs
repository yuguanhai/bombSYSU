import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap,key})=>{
  await p.evaluate(()=>{demo.reset(6);demo.tick(4)})
  for(const k of ['0','l','p','j','k','u','i','c','y','g','t','f','n','s','h','a','e','o']){
    await key('b');if(k==='0')await snap('visit-map')
    await key(k);await tick(12)
    const state=await p.evaluate(()=>[demo.state.pos,demo.strategy.survey.large,document.getElementById('notice')?.textContent])
    console.log(k,state);assert.ok(!state[1]);await snap('visit-'+k)
  }
  for(const [width,height] of [[1280,720],[844,390],[320,568],[390,844]]){
    await p.setViewportSize({width,height});await tick(3);await key('b')
    const links=await p.evaluate(()=>demo.strategy.survey.links)
    assert.equal(links.length,27)
    for(const a of links)for(const b of links){
      if(a.i>=b.i)continue
      assert.ok(Math.abs(a.x-b.x)>=a.w+b.w||Math.abs(a.y-b.y)>=28,'Overlap '+width+' '+a.i+' and '+b.i)
    }
    if(width===390)await snap('visit-mobile')
    await key('b')
  }
  const names=['北牌坊','超算中心','钟楼','公共教学楼','图书馆','体育场','工学院','明德园','至善园','中环隧道','图书馆南门','东坡道','实验室','办公室','学生宿舍','行政楼','计算机学院','药学院','阅览室','教室','北餐厅','北实验楼','南实验楼','游泳馆','体育馆','阶梯教室','宿舍工地']
  for(const [i,name] of names.entries()){
    await key('b')
    const tap=await p.evaluate(i=>demo.strategy.survey.links[i],i)
    await p.mouse.click(tap.x,tap.y);await tick(5)
    assert.ok((await p.locator('#notice').textContent()).includes(name),'Failed to tap '+name)
  }
  console.log('27 narrow-screen destinations passed')
},{free:false})
