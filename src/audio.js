import {rnd} from './graphics.js'
export class Sound{
  muted=false
  sources=new Set()
  layers=[['crack',14000,.147],['strain',2800,.77],['slip',95000,.39],['crush',1980000,.39]]
    .map(([kind,scale,gap])=>({kind,scale,gap,sum:0,peak:0,next:0,last:0}))
  bands=Object.fromEntries(this.layers.map(b=>[b.kind,b]))
  start(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return}
    if(!window.AudioContext)return
    const a=this.ctx=new AudioContext()
    const comp=a.createDynamicsCompressor()
    this.master=a.createGain();this.master.gain.value=this.muted?0:.63
    comp.connect(this.master);this.master.connect(a.destination);this.output=comp
    this.noise=a.createBuffer(1,3*a.sampleRate,a.sampleRate)
    const v=this.noise.getChannelData(0)
    let last=0
    for(let i=0;i<v.length;i++)v[i]=last=.26*last+rnd(-1,1)*.74
    const wind=a.createBufferSource();wind.buffer=this.noise;wind.loop=true
    const lp=a.createBiquadFilter();lp.frequency.value=360
    const level=a.createGain();level.gain.value=.038
    wind.connect(lp);lp.connect(level);level.connect(this.output);wind.start()
  }
  toggle(){
    this.muted=!this.muted
    if(this.muted)this.clearStructure()
    if(this.ctx)this.master.gain.setTargetAtTime(this.muted?0:.63,this.ctx.currentTime,.015)
    return this.muted
  }
  play(hz,end,gain,duration,delay=0,noise=true,sink=null){
    if(!this.ctx||this.muted)return
    if(sink&&this.sources.size>=64)return
    const a=this.ctx,t=a.currentTime+delay
    const vol=a.createGain(),node=noise?a.createBufferSource():a.createOscillator()
    let tone=node
    if(noise){
      tone=a.createBiquadFilter();tone.type='lowpass'
      node.buffer=this.noise;node.connect(tone)
    }
    tone.frequency.setValueAtTime(hz,t);tone.frequency.exponentialRampToValueAtTime(end,t+duration*.8)
    vol.gain.setValueAtTime(.0001,t)
    if(sink&&noise&&duration>.6){
      // Long low bands hang in the air as the load rolls through the frame.
      const swell=duration>1.2
      vol.gain.linearRampToValueAtTime(gain*.77,t+(swell?.078:.018))
      vol.gain.linearRampToValueAtTime(gain,t+duration*.14)
      vol.gain.exponentialRampToValueAtTime(gain*.37,t+duration*.45)
      vol.gain.exponentialRampToValueAtTime(gain*.044,t+duration*.82)
    }else vol.gain.linearRampToValueAtTime(gain,t+.007)
    vol.gain.exponentialRampToValueAtTime(.0001,t+duration)
    tone.connect(vol);vol.connect(sink||this.output)
    if(sink){
      this.sources.add(node);node.level=vol
      node.onended=()=>{this.sources.delete(node);vol.disconnect()}
    }
    if(noise)node.start(t,rnd(0,.4));else node.start(t)
    node.stop(t+duration+.01)
  }
  // A salvo can produce many contacts in one audio buffer. Play one
  // transient for each cluster, without delaying any physics events.
  audible(channel,period){
    if(!this.ctx||this.muted||this.ctx.currentTime<this[channel])return false
    this[channel]=this.ctx.currentTime+period
    return true
  }
  hammer(material,force){
    if(!this.ctx||this.muted)return
    const metal=material==='metal',wood=material==='wood',glass=material==='glass'
    const k=1.1*Math.sqrt(force),tune=rnd(.95,1.06)*.85
    // Short leading crack, low body impulse, then the material response.
    this.play(wood?2180:7100,450,.94*k,.065)
    this.play((wood?229:167)*tune,33,1.34*k,.29,.003,false)
    this.play(440*tune,86,1.88*k,.42,.014)
    if(metal){
      for(const f of [785,1610,2744])this.play(f*tune,f*tune*.92,.123*k,.43,.007,false)
    }else if(wood){
      this.play(1690,517,.61*k,.121,.032)
      this.play(408*tune,196,.26*k,.119,.009,false)
    }else if(!glass){
      this.play(3160,217,.96*k,.31,.024)
      for(let i=0;i<5;i++)this.play(rnd(1350,4800),518,.29*k,.095,.052+i*.034)
    }
    this.play(226,64,.71*k,.37,.079)
  }
  shot(){
    if(!this.audible('nextShot',.068))return
    this.play(4000,205,.94,.42);this.play(135,32,.78,.44,0,false)
    this.play(590,109,1.76,.97,.025);this.play(2100,350,.29,.8,.062)
  }
  blast(factor){
    if(!this.audible('nextBlast',.059))return
    this.play(112,23,.94*factor,1.12,0,false)
    this.play(5700,116,1.47*factor,.75)
    this.play(540,60,3.1*factor,2.23,.04);this.play(210,47,2.3*factor,1.96,.28)
    const rapid=this.ctx&&this.ctx.currentTime<this.fading
    if(this.ctx)this.fading=this.ctx.currentTime+.33
    for(let i=0;i<(rapid?3:11);i++)this.play(rnd(1200,6500),240,rnd(.08,.23)*factor,.18,rnd(.06,.78))
  }
  roomEcho(gain){
    if(!this.ctx||this.muted||this.ctx.currentTime<this.nextEcho)return
    this.nextEcho=this.ctx.currentTime+.46
    this.play(3210,742,.55*gain,.25,.033)
    this.play(1900,435,.34*gain,.34,.079)
    this.play(670,117,.69*gain,.59,.156)
    for(let i=0;i<4;i++){
      const t=.24+i*.097+rnd(0,.06),pitch=rnd(684,1590)
      this.play(pitch*3.7,485,.16*gain,.105,t)
      this.play(pitch,pitch*.963,.039*gain,.23,t,false)
    }
  }
  // Aggregate by physical event, never allocate an audio node per fragment.
  // Each bucket lives only until the next rendered frame. During a cooldown
  // weak events are discarded, not replayed after the building has settled.
  structure(kind,p,mass,speed=1){
    if(!this.ctx||this.muted||!(mass>0))return
    const b=this.bands[kind],dx=p.x-this.x,dy=p.y-this.y,dz=p.z-this.z
    const d2=dx*dx+dy*dy+dz*dz
    if(!(d2<320*320))return
    const energy=mass*speed*speed/(1+d2/3200)
    b.sum+=energy
    if(energy>b.peak){
      b.peak=energy;b.distance=Math.sqrt(d2)
      b.pan=.76*(dx*this.rx+dz*this.rz)/Math.max(3,b.distance)
    }
  }
  listen(eye,yaw){
    this.x=eye.x;this.y=eye.y;this.z=eye.z
    this.rx=Math.cos(yaw);this.rz=-Math.sin(yaw)
  }
  clearStructure(){
    for(const b of this.layers)b.sum=b.peak=b.next=b.last=0
    this.hushUntil=this.nextFall=0
    if(!this.ctx)return
    const now=this.ctx.currentTime
    for(const source of this.sources){
      source.level.gain.cancelAndHoldAtTime(now)
      source.level.gain.linearRampToValueAtTime(0,now+.018)
      source.stop(now+.02)
    }
    this.sources.clear()
  }
  mixStructure(){
    if(!this.ctx||this.muted)return
    const now=this.ctx.currentTime
    for(const b of this.layers){
      if(!b.sum)continue
      const weight=Math.min(1,Math.sqrt(b.sum/b.scale))
      b.sum=b.peak=0
      if(weight<.055||now<b.next&&weight<b.last*2)continue
      const volume=(.2+.8*Math.sqrt(weight))/(1+b.distance/88)
      if(volume<.06||this.sources.size>(b.kind==='crush'?60:49))continue
      b.next=now+b.gap*rnd(.72,1.31);b.last=weight
      const pan=this.ctx.createStereoPanner(),sink=this.ctx.createBiquadFilter()
      pan.pan.value=b.pan;pan.connect(this.output)
      sink.frequency.value=13800/(1+b.distance*.023)
      sink.connect(pan)
      this.layer(b.kind,weight,volume,sink,b.distance)
    }
  }
  layer(kind,w,v,sink,distance){
    const scale=rnd(.82,1.23)*(1.11-.25*w)
    const delay=Math.min(.16,distance/380)
    const hit=(start,end,level,time,offset=0,noise=true)=>
      this.play(start*scale,end*scale,v*level,time,delay+offset,noise,sink)
    if(kind==='strain'){
      // A short stressed joint, heard once when its load crosses the limit.
      const f=rnd(164,211)
      hit(f,f*.62,.118,.66,0,false)
      hit(f*2.08,f*1.33,.042,.42,.047,false)
      hit(930,237,1.01,.58)
      hit(2450,430,.39,.17,.125)
    }else if(kind==='crack'){
      // Offset the bite of the fracture from the initial weapon transient.
      const t=rnd(.032,.073)
      hit(6500,510,1.25,.084,t)
      hit(890,132,1.57,.41,t+.006)
      hit(171,62,.34,.24,t+.009,false)
      for(let i=0;i<2+Math.floor(w*3);i++)
        hit(rnd(1750,4600),357,rnd(.3,.57),rnd(.09,.22),t+.038+i*.049+rnd(0,.039))
    }else if(kind==='slip'){
      // Growing series of overlapping collapses as support is lost.
      hit(398,85,1.22,.99)
      hit(1700,330,.76,.44,.056)
      if(w>.23){
        hit(840,87,1.68,1.54,.15)
        hit(276,57,3.35,1.81,.26)
        hit(3850,205,.45,.44,.32)
      }
    }else{
      // The initial impulse follows contact. The debris tail scales with
      // kinetic energy and stays out of the way of the next hard impact.
      this.hushUntil=this.ctx.currentTime+.55
      hit(rnd(76,110),30,.09+.66*w,.69+w*.64,0,false)
      hit(rnd(1860,3600),119,.44+.57*w,rnd(.24,.47))
      hit(535,61,.95+1.84*w,.72+1.5*w,.018)
      if(w>.24){
        hit(306,68,2.18,1.24+1.4*w,.13)
        hit(rnd(1040,1720),136,.84,rnd(.88,1.23),rnd(.06,.24))
        hit(193,52,1.74,1.34+1.25*w,.38)
        // Fine debris rolls on a separate, uneven envelope above the low bed.
        hit(rnd(3900,6400),1160,.26,rnd(.76,1.45),rnd(.08,.28))
        for(let i=0;i<4;i++)
          hit(rnd(1770,5540),424,.59-i*.078,rnd(.074,.27),.11+i*.188+rnd(0,.17))
      }
    }
  }
  fall(gain=.38){
    if(gain<.085||this.ctx?.currentTime<this.hushUntil||!this.audible('nextFall',rnd(.41,.82)))return
    this.play(rnd(340,570),63,.75*gain,.56);this.play(rnd(870,2130),180,.39*gain,.35)
  }
  glass(){
    for(let i=0;i<8;i++){
      const pitch=rnd(2300,7400),delay=rnd(.02,.47)
      this.play(pitch,pitch*.88,.034,.21,delay,false)
      this.play(pitch*1.4,pitch,.075,.094,delay)
    }
  }
  click(){this.play(5200,250,.39,.145);this.play(790,145,.21,.12,.09);this.play(340,76,.071,.129,.093,false)}
  walk(){this.play(350,102,.32,.23);this.play(1300,420,.117,.21,.035)}
}
