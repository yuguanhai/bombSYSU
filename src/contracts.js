import {levels,sandbox,finalStage} from './levels.js'
import {useTool} from './equipment.js'
export {levels as contracts,sandbox,finalStage}
const repair={post:2600,slab:4200,wall:1250,window:480,jamb:640}
export class Contract{
  constructor(sim){
    this.sim=sim;this.spec=sim.level;this.id=this.spec.id
    this.free=!!this.spec.free;this.city=!this.free
    this.tool=0;this.heavy=false;this.strength=[0,100,0,100]
    this.result=null;this.settling=false;this.plots=sim.plots
    this.targets=this.spec.targets.map(id=>this.plots[id])
    this.neighbors=this.plots.filter(b=>b.protected)
    this.ammo=0;this.normalRounds=0;this.heavyRounds=0
    this.revision=-1;this.refresh()
  }
  get pending(){return this.sim.fuse||this.sim.rockets.length}
  get canShoot(){return !this.settling&&!this.result}
  get price(){return this.free?0:this.heavy?650:180}
  get force(){return (this.strength[this.tool]||100)/100}
  shoot(eye,dir,muzzle){
    if(!this.canShoot||this.tool===4&&!this.free||this.sim.vehicle&&this.tool!==0&&this.tool!==4)return false
    this.feedback=''
    const origin=this.sim.vehicle?this.sim.player.translation():eye
    if(this.sim.permitted&&!this.sim.permitted(origin)){this.feedback='已离开作业区 · 这里禁止开火';return true}
    if(this.tool===4){
      this.feedback=this.sim.callStrike(eye,dir)
      return true
    }
    if(this.tool)this.feedback=useTool(this.sim,this.tool,eye,dir,muzzle,this.force)
    else{
      this.ammo+=this.price
      if(this.heavy)this.heavyRounds++;else this.normalRounds++
      this.sim.launch(eye,dir,muzzle,this.heavy)
    }
    return true
  }
  refresh(){
    const s=this.sim
    if(this.revision===s.revision&&this.spent===this.ammo)return
    this.revision=s.revision;this.spent=this.ammo
    let completed=0
    this.fine=0;this.breach=null;this.broken=0
    for(const b of this.plots){
      if(b.snapshot){this.broken+=b.snapshot.broken;continue}
      if(!b.pieces.length)continue
      let standing=0,high=0,tallest
      b.fine=0
      for(const o of b.pieces){
        if(o.state==='fixed'){
          standing+=o.weight
          const height=Math.max(0,o.topHeight-(b.ground||0))
          if(height>high){high=height;tallest=o}
        }else this.broken++
        if(b.protected&&b.damaged){
          const fraction=o.state==='fixed'?Math.min(1,Math.max(0,1-o.hp/o.maxHp)):1
          b.fine+=Math.floor(fraction*repair[o.kind])
        }
      }
      this.fine+=b.fine
      const lost=Math.max(0,100*(1-standing/b.total))
      b.damage=lost>1e-6&&lost<1?Math.max(.1,Math.floor(lost*10)/10):Math.floor(lost+1e-7)
      b.height=Math.ceil(high*10-1e-6)/10;b.peak=tallest
      b.pass=!b.protected&&(b.damage>=this.spec.damage||b.height<=this.spec.height)
      if(b.protected&&b.damage>=this.spec.limit)this.breach=b
      if(!b.protected&&b.pass)completed++
    }
    this.height=Math.max(0,...this.targets.map(b=>b.height))
    this.net=(this.spec.fee||0)-this.fine-this.ammo
    this.failed=!this.free&&(!!this.breach||this.net<=0)
    this.count=completed
    const avg=this.targets.reduce((n,b)=>n+b.damage,0)/(this.targets.length||1)
    this.value=this.free?this.broken:avg>0&&avg<1?Math.max(.1,Math.floor(avg*10)/10):Math.floor(avg)
    this.done=!this.free&&completed===this.targets.length&&!this.failed
  }
  step(){
    this.refresh()
    if(this.free||this.result)return
    const s=this.sim
    this.settling=this.done&&!this.pending
    if(!this.failed){
      if(!this.settling)return
      const quiet=s.time-Math.max(s.lastBreak,s.lastImpactTime)
      if(quiet<1.9||s.collapse?.size||Number.isFinite(s.nextCheck)||quiet<5&&[...s.dynamic].some(o=>o.p.y>1.35&&!o.body.isSleeping()&&o.body.linvel().y<-.95))return
    }
    const stars=this.failed?0:1+Number(this.net>=this.spec.fee*.65)+Number(this.net>=this.spec.fee*.9)
    this.result={failed:this.failed,stars,net:this.net,fine:this.fine,ammo:this.ammo,shots:s.shots,value:this.value,height:this.height,count:this.count}
    this.settling=false
  }
}
