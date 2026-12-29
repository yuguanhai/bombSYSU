import {play} from './browser.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

// Render the actual Web Audio graph using the simulation clock. No speakers,
// OS volume changes, microphone access or network requests are needed.
await play(async({p,aim})=>{
  await aim(-9,14,-19)
  const result=await p.evaluate(async()=>{
    const {sim:s,fx,cam}=demo
    const rate=24000,length=9
    const offline=new OfflineAudioContext(2,rate*length,rate)
    const real=window.AudioContext,previous=fx.sound
    let clock=0,peakSources=0
    const sound=fx.sound=new previous.constructor()
    const tape=[],events={}
    const source=offline.createBufferSource.bind(offline),osc=offline.createOscillator.bind(offline)
    for(const [key,create] of [['createBufferSource',source],['createOscillator',osc]]){
      offline[key]=()=>{
        const n=create(),stop=n.stop.bind(n)
        n.stop=t=>{n.expireAt=t;stop(t)}
        return n
      }
    }
    const layer=sound.layer.bind(sound),structure=sound.structure.bind(sound)
    sound.layer=(...args)=>{tape.push([args[0],+clock.toFixed(2),+args[1].toFixed(2)]);layer(...args)}
    sound.structure=(...args)=>{events[args[0]]=(events[args[0]]||0)+1;structure(...args)}
    window.AudioContext=class {
      constructor(){
        return new Proxy(offline,{get(t,key){
          if(key==='currentTime')return clock
          const v=t[key]
          return typeof v==='function'?v.bind(t):v
        }})
      }
    }
    try{
      sound.start()
      sound.listen(cam.position,0)
      s.callStrike(cam.position,cam.getWorldDirection(cam.position.clone()))
      for(let frame=0;frame<length*60;frame++){
        clock=frame/60
        s.step(cam.position.clone().set(0,0,0),false,false)
        sound.mixStructure()
        peakSources=Math.max(peakSources,sound.sources.size)
        // OfflineAudioContext does not deliver ended callbacks until rendering.
        for(const n of sound.sources)if(n.expireAt<clock)sound.sources.delete(n)
      }
    }finally{window.AudioContext=real;fx.sound=previous}
    const rendered=await offline.startRendering()
    const pcm=new Int16Array(rendered.length*2),rms=[]
    let peak=0
    for(let i=0;i<rendered.length;i++)for(let c=0;c<2;c++){
      const v=rendered.getChannelData(c)[i],j=Math.floor(i*4/rate)
      rms[j]=(rms[j]||0)+v*v/(rate/2)
      peak=Math.max(peak,Math.abs(v));pcm[i*2+c]=v*32767
    }
    let raw=''
    const data=new Uint8Array(pcm.buffer)
    for(let k=0;k<data.length;k+=16384)raw+=String.fromCharCode(...data.subarray(k,k+16384))
    return {tape,events,peak,peakSources,hits:s.hits,fallen:s.collapse.merged,impacts:s.collapse.impacts,rms:rms.map(n=>+Math.sqrt(n).toFixed(4)),raw:btoa(raw)}
  })
  const {raw,...stats}=result
  console.log(JSON.stringify(stats))
  if(process.argv.includes('--listen'))await writeFile('tests/structure.pcm',Buffer.from(raw,'base64'))
  assert.equal(stats.hits,1)
  assert(stats.peak<1&&stats.peak>.05&&stats.peakSources<=64)
  assert(stats.tape.length>0&&stats.tape.length<48&&stats.tape.at(-1)[1]<7)
  assert(stats.events.crack>0)
  for(const kind of ['crack','slip','crush'])assert(stats.tape.some(a=>a[0]===kind),kind)
  const live=await p.evaluate(()=>{
    const sound=demo.fx.sound,q=demo.cam.position
    sound.start();sound.listen(q,0)
    const voices=[]
    const layer=sound.layer.bind(sound)
    sound.layer=(...args)=>{voices.push(args[0]);layer(...args)}
    for(let i=0;i<20000;i++){
      for(const kind of ['strain','slip','crack','crush'])sound.structure(kind,q,5500,12)
      if(i%50===0)sound.mixStructure()
    }
    sound.mixStructure()
    const peak=sound.sources.size
    sound.toggle()
    const muted=sound.sources.size
    sound.toggle();sound.mixStructure()
    return {voices,peak,muted,late:sound.sources.size}
  })
  console.log(JSON.stringify(live))
  assert.deepEqual(live.voices.sort(),['crack','crush','slip','strain'])
  assert(live.peak<=64&&!live.muted&&!live.late)
})
