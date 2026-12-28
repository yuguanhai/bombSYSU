import {rnd} from './graphics.js'
export class Sound{
  muted=false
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
    if(this.ctx)this.master.gain.setTargetAtTime(this.muted?0:.63,this.ctx.currentTime,.015)
    return this.muted
  }
  play(hz,end,gain,duration,delay=0,noise=true){
    if(!this.ctx||this.muted)return
    const a=this.ctx,t=a.currentTime+delay
    const vol=a.createGain(),node=noise?a.createBufferSource():a.createOscillator()
    let tone=node
    if(noise){
      tone=a.createBiquadFilter();tone.type='lowpass'
      node.buffer=this.noise;node.connect(tone)
    }
    tone.frequency.setValueAtTime(hz,t);tone.frequency.exponentialRampToValueAtTime(end,t+duration*.8)
    vol.gain.setValueAtTime(.0001,t);vol.gain.linearRampToValueAtTime(gain,t+.007);vol.gain.exponentialRampToValueAtTime(.0001,t+duration)
    tone.connect(vol);vol.connect(this.output)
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
  hammer(material,heavy,force){
    if(!this.ctx||this.muted)return
    const metal=material==='metal',wood=material==='wood',glass=material==='glass'
    const k=(heavy?1.1:.76)*Math.sqrt(force),tune=rnd(.95,1.06)*(heavy?.85:1.14)
    // Short leading crack, low body impulse, then the material response.
    this.play(wood?2180:7100,450,.94*k,.065)
    this.play((wood?229:167)*tune,heavy?33:61,1.34*k,heavy?.29:.17,.003,false)
    this.play(440*tune,86,1.88*k,heavy?.42:.218,.014)
    if(metal){
      for(const f of [785,1610,2744])this.play(f*tune,f*tune*.92,.123*k,.43,.007,false)
    }else if(wood){
      this.play(1690,517,.61*k,.121,.032)
      this.play(408*tune,196,.26*k,.119,.009,false)
    }else if(!glass){
      this.play(3160,217,.96*k,.31,.024)
      for(let i=0;i<(heavy?5:3);i++)this.play(rnd(1350,4800),518,.29*k,.095,.052+i*.034)
    }
    if(heavy)this.play(226,64,.71*k,.37,.079)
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
  fall(gain=.38){
    if(!this.ctx||this.muted||gain<.05||this.ctx.currentTime<this.nextFall)return
    this.nextFall=this.ctx.currentTime+(gain>.5?.21:.38)
    this.play(340,65,1.41*gain,.82);this.play(1270,180,.44*gain,.35)
    this.play(69,24,gain*.27,.5,0,false)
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
