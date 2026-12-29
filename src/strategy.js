import {Contract,contracts,sandbox,finalStage} from './contracts.js'
import {hammer} from './equipment.js'
import {equipment} from './equipment.js'
import {stops,stopKeys} from './journey.js'
import {stream} from './campus.js'
import {Survey} from './scan.js'
import previews from './previews.js'

const $=id=>document.getElementById(id)
const put=(id,value)=>{const el=$(id);if(el.textContent!==String(value))el.textContent=value}
const rank=n=>'★'.repeat(n)+'☆'.repeat(3-n)
const num=m=>String(m.number).padStart(2,'0')
const price=n=>'¥'+n.toLocaleString('zh-CN')
const storageKey='campus.score.v1'
const label=m=>'任务 '+num(m)
export class Strategy{
  constructor(sim,notice,restart,pause){
    this.sim=sim;this.notice=notice;this.restart=restart;this.pause=pause
    this.survey=new Survey()
    this.mobile=matchMedia('(pointer:coarse)').matches
    this.best={}
    try{this.best=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
    for(const [id,cmd] of Object.entries({boardKey:'menu',jobsKey:'menu',resume:'menu',retry:'retry',next:'next',keep:'keep',scan:'scan',swap:'swap',pair:'pair'})){
      $(id).onclick=e=>{e.currentTarget.blur();this.action(cmd)}
    }
    $('cityTab').onclick=()=>this.choose()
    $('scaleTab').onclick=()=>this.restart(sandbox)
    $('less').onclick=()=>this.power(-1);$('more').onclick=()=>this.power(1)
    $('mapToggle').onclick=e=>{e.currentTarget.blur();this.map(!this.survey.large)}
    $('survey').onpointerdown=e=>{
      if(!this.survey.large||this.modal)return
      const dst=this.survey.links?.find(a=>Math.abs(a.x-e.clientX)<=a.w&&Math.abs(a.y-e.clientY)<=14)
      if(this.mobile&&!dst)return
      this.map(false)
      if(dst&&this.contract.free)this.travel?.(stops[dst.i])
    }
    equipment.forEach((item,i)=>{
      const el=document.createElement('button')
      el.title=item.hint
      el.innerHTML='<kbd>'+(i+1)+'</kbd>'+item.name
      el.onclick=()=>{el.blur();this.equip(i)}
      $('kit').append(el)
    })
    this.reset(sim.level.id)
  }
  reset(id){
    const c=this.contract=new Contract(this.sim,id)
    this.modal='';this.survey.enabled=false;this.map(false);this.survey.last=0;this.cached=''
    this.close()
    const {spec,free,targets}=c
    $('kit').children[3].hidden=$('kit').children[3].disabled=!free
    put('section',(free?'∞':label(spec))+'　/　'+spec.name)
    put('counter',c.city?'目标损毁率':'已拆构件');put('goal',free?' 件':'%')
    $('brief').hidden=free
    put('objective',free?'无限弹药 · 无赔款':spec.task)
    $('progress').parentElement.hidden=free
    $('buildings').hidden=free||!c.city&&targets.length===1
    $('account').hidden=!c.city
    $('buildings').replaceChildren(...targets.map(b=>{
      const row=document.createElement('div')
      row.innerHTML='<span>'+(c.city?'拆 · ':'')+b.name+'</span><b></b>'
      return row
    }))
    document.body.classList.toggle('missionRun',!free)
    if(!this.mobile)put('prompt',free?'点击进入 · 按住左键连发':'点击接管视角 · 拆黄色目标，保护蓝色邻楼')
    $('notice').hidden=true
  }
  map(open){
    this.survey.large=open
    if(open){this.pause();$('notice').hidden=true}
    document.body.classList.toggle('mapping',open)
    this.touchMap?.(open)
    this.survey.mapDirty=true
    put('mapLabel',open?'返回':'地图')
    $('mapToggle').setAttribute('aria-expanded',String(open))
  }
  close(){
    this.modal='';$('sheet').hidden=true;$('ui').hidden=false
  }
  choose(){
    const jobs=$('jobs');jobs.replaceChildren()
    this.options=contracts.slice(0,sandbox)
    let score=0
    for(const spec of this.options){
      const el=document.createElement('button'),i=spec.id,best=this.best[i]
      el.className='job'+(this.contract.id===i?' active':'')
      el.dataset.mode=i;score+=best?.net||0
      const cover=previews[i]
      el.innerHTML='<div class="photo">'+(cover?'<img src="'+cover+'" alt="">':'')+'<em>'+num(spec)+'</em></div>'+
        '<div class="description"><b>'+spec.name+'</b><span>拆除　'+spec.type+'</span><span>'+spec.task+'</span></div><i>'+
        (best?rank(best.stars)+' · '+best.net+' 分':'工程款 '+price(spec.fee))+'</i>'
      el.onclick=()=>this.restart(i);jobs.append(el)
    }
    put('mapCount','东校园　/　已完工 '+this.bestCount+' / '+sandbox+'　　最佳总分 '+score.toLocaleString())
    put('mapHelp','工程款扣除弹药费和赔款后就是得分，保留 90% 可获三星。蓝色邻楼损毁达到 15% 或资金用完即停工。按 6 或 7 驾驶直升机，任务中火箭弹按发计费。自由模式可在机内按 4 切换对地导弹，按住左键连发，按 1 切回。邻校为保护区。')
    if(this.mobile)put('mapHelp','点任务卡开始。拆黄色目标，保护蓝色邻楼。扣除弹药费和赔偿后的余额为本关得分，邻楼损毁达到 15% 或资金耗尽时停工。')
    put('resume',(this.contract.result?'返回结算':'返回现场')+(this.mobile?'':' · Tab'))
    this.open('board')
  }
  power(step){
    const c=this.contract
    if(!hammer(c.tool)||this.modal)return
    c.strength[c.tool]=Math.max(50,Math.min(175,c.strength[c.tool]+step*25))
    this.cached=''
  }
  syncReach(){
    const s=this.sim
    const wide=this.survey.enabled||this.contract.tool===2
    if(wide===s.wideReach)return
    s.wideReach=wide
    if(wide&&s.level.free){
      const {x,z}=s.player.translation()
      stream(s,x,z)
    }
  }
  equip(id){
    const c=this.contract
    if(this.modal||this.survey.large||!equipment[id])return
    if(id!==c.tool)this.cancelTrigger?.()
    if(this.sim.vehicle){
      if(id===3&&!c.free){this.notice('任务模式仅可使用机载火箭弹');return}
      if(id!==0&&id!==3){this.notice('请按 X 降落离机后再换手持工具');return}
      if(c.tool!==id){
        c.tool=id;this.survey.last=0;this.cached=''
        this.switchFlightTool(id)
      }
      if(!this.mobile)this.notice(id===3?'对地导弹 · 左键召唤 · 按 1 切回火箭弹':'机载火箭弹 · 按 Q 切换普通弹和高爆弹',2.1)
      return
    }
    if(id===c.tool||equipment[id].freeOnly&&!c.free)return
    c.tool=id;this.survey.last=0
    this.syncReach()
    if(id)this.sim.pairNext=false
    if(!this.mobile)this.notice(equipment[id].hint+(this.sim.fuse?' · C 起爆挂弹':''),1.96)
  }
  action(cmd){
    const c=this.contract,s=this.sim
    if(cmd==='menu'){
      if(this.modal!=='board')this.choose()
      else if(c.result&&!c.after)this.finish()
      else{this.close();this.notice('现场已恢复',1.05)}
      return
    }
    if(cmd==='retry')return this.restart(c.id)
    if(cmd==='next'&&c.result&&!c.result.failed){
      if(c.id===finalStage)return this.choose()
      return this.restart(c.id+1)
    }
    if(cmd==='keep'&&c.result&&!c.city){
      c.after=true;this.close();this.cached=''
      this.notice('本关成绩已保存，可继续拆除',2);return
    }
    if(this.modal)return
    if(cmd==='scan'){
      this.survey.enabled=!this.survey.enabled;this.survey.last=0
      this.syncReach()
      if(this.survey.enabled)this.notice('青线为目标残高 · 菱形标记剩余高点',2.35)
    }
    if(cmd==='swap'&&!c.tool){
      c.heavy=!c.heavy
      this.notice(c.heavy?'高爆弹 · 大范围冲击，注意飞溅':'普通弹 · 集中爆破')
    }
    if(cmd==='pair'&&s.vehicle&&!s.fuse)return
    if(cmd==='pair'){
      if(s.fuse){s.trigger();this.notice('已手动起爆');return}
      if(c.tool)return
      if(s.rockets.some(b=>b.delay))return this.notice('等待挂弹命中')
      s.pairNext=!s.pairNext
      this.notice(s.pairNext?(this.mobile?'下一发挂弹 · 命中后点起爆':'下一发挂弹 · 再次命中或按 C 起爆'):'恢复命中即爆',2.25)
    }
  }
  open(name){
    this.map(false);this.modal=name;this.pause()
    $('sheet').hidden=false;$('ui').hidden=true;$('board').hidden=name!=='board'
    $('results').hidden=name!=='results';$('sheet').scrollTop=0
  }
  finish(){
    const c=this.contract,r=c.result,m=c.spec,prev=this.best[c.id]
    if(!r.failed&&(!prev||(c.city?r.net>prev.net:r.shots<prev.shots))){
      this.best[c.id]={stars:r.stars,shots:r.shots,net:r.net}
      try{localStorage.setItem(storageKey,JSON.stringify(this.best))}catch{}
    }
    put('jobName',label(m)+'　/　'+m.name)
    const last=c.id===finalStage
    put('verdict',r.failed?'工程停工':this.bestCount===sandbox?'全部关卡已完成':c.city?'街区验收通过':'清拆达标')
    put('stars',r.failed?'':rank(r.stars))
    const items=['工程款 '+price(m.fee),'弹药 −'+price(r.ammo),'赔偿 −'+price(r.fine),'得分 '+(r.failed?0:r.net)]
    $('summary').replaceChildren(...items.map(text=>{const el=document.createElement('span');el.textContent=text;return el}))
    const why=c.targets.length>1?'所有目标均已达标。':r.height<=m.height?'残高达到要求。':'损毁率达到要求。'
    const receipt=c.neighbors.filter(b=>b.fine).map(b=>b.name+' '+price(b.fine)).join('，')
    const detail=receipt?'维修明细　'+receipt+'。':'邻楼完好。'
    put('advice',(r.failed?(c.breach?c.breach.name+' 损毁 '+c.breach.damage+'%，工程停工。':'资金已用完。'):why)+
      '普通弹 '+c.normalRounds+' 发，高爆弹 '+c.heavyRounds+' 发。'+detail+(r.failed?'试试猛锤和引力钩。':'本关最佳 '+this.best[c.id].net+' 分。'))
    put('next',(last?'选择任务':'下一关')+(this.mobile?'':' N'))
    $('keep').hidden=true;$('next').hidden=!!r.failed
    $('retry').classList.toggle('selected',!!r.failed)
    this.open('results')
  }
  get bestCount(){return contracts.filter(m=>!m.free&&this.best[m.id]).length}
  key(code){
    if(code==='Tab'||code==='Escape'&&this.modal==='board'){this.action('menu');return true}
    if(this.modal==='board'){
      if(code==='Digit0')this.restart(sandbox)
      if(/^Digit[1-8]$/.test(code)){
        const m=this.options[Number(code.slice(-1))-1];if(m)this.restart(m.id)
      }
      return true
    }
    if(code==='KeyN'&&this.contract.result){this.action('next');return true}
    if(this.modal==='results'&&code==='KeyV'){this.action('keep');return true}
    if(this.modal)return code!=='KeyR'
    if(code==='KeyB'){this.map(!this.survey.large);return true}
    if(this.survey.large){
      const stop=stops[stopKeys.indexOf(code.replace(/^(Digit|Key)/,''))]
      if(code==='Escape')this.map(false)
      if(this.contract.free&&stop){this.map(false);this.travel?.(stop)}
      return true
    }
    if(code==='Equal'||code==='Minus'||code==='NumpadAdd'||code==='NumpadSubtract'){this.power(code==='Equal'||code==='NumpadAdd'?1:-1);return true}
    if(/^Digit[1-4]$/.test(code)){this.equip(Number(code.slice(-1))-1);return true}
    const cmd={KeyQ:'swap',KeyC:'pair',KeyE:'scan'}[code]
    if(cmd)this.action(cmd)
    return !!cmd
  }
  step(){
    const c=this.contract,before=c.fine
    c.step()
    if(c.fine>before)this.notice('邻楼维修费　−'+price(c.fine-before),1.65)
    if(c.result&&!c.after&&!this.modal)this.finish()
  }
  draw(cam,dir){
    const c=this.contract,s=this.sim,{spec}=c
    const incoming=s.rockets.some(b=>b.delay)
    // Count each fixture once on impact, even when no building changed.
    const count=c.free?c.value+(s.scenery?.broken.size??0):c.value
    const key=[s.vehicle,s.riding,s.revision,count,s.shots,c.tool,c.heavy,c.settling,this.survey.enabled,!!s.fuse,s.pairNext,incoming,s.pilot?.land,s.pilot?.chase,s.strikes.length].join('/')
    if(this.cached!==key){
      this.cached=key
      put('percent',count);$('progress').style.width=c.value+'%'
      put('reserve','∞')
      $('reserve').hidden=c.free
      $('weapon').querySelector('i').hidden=c.free
      const pilot=!!s.vehicle,missile=pilot&&c.tool===3
      document.body.classList.toggle('mounted',pilot)
      document.body.classList.toggle('inCabin',pilot&&!s.pilot.chase)
      $('camera').hidden=!pilot
      $('heli').hidden=pilot||s.riding
      $('rise').hidden=$('descend').hidden=!pilot
      $('speed').hidden=!s.riding&&!pilot;document.body.classList.toggle('riding',s.riding)
      if(this.mobile){
        $('leap').hidden=pilot||s.riding
        $('focusAim').hidden=hammer(c.tool)
        put('fireLabel',['开火','横挥','拉取','召唤'][c.tool])
        $('trigger').setAttribute('aria-label',$('fireLabel').textContent)
      }
      $('downstrike').hidden=!hammer(c.tool)
      $('adjust').hidden=!hammer(c.tool)
      put('strength',c.strength[c.tool]+'%')
      put('roundName',(c.heavy?'高爆弹':'普通弹')+(c.free?'':' '+price(c.price)))
      put('rideName',pilot?(s.pilot.land?'取消降落':'降落离机'):s.riding?'下车':'骑车')
      put('cameraName',s.pilot?.chase?'驾驶舱':'跟随视角')
      put('objective',!c.free?spec.task:pilot?'武装直升机 · 无限弹药':'无限弹药 · 无赔款')
      $('callBike').hidden=pilot||s.riding
      put('linkName',this.mobile?(s.fuse?'起爆':incoming?'挂弹中':s.pairNext?'取消挂弹':'挂弹'):s.fuse?'立即起爆':incoming?'挂弹中':s.pairNext?'取消挂弹':'联动起爆')
      const mode={scan:this.survey.enabled,swap:c.heavy,pair:!!s.fuse||s.pairNext||incoming}
      for(const [id,on] of Object.entries(mode)){
        $(id).classList.toggle('selected',on);$(id).setAttribute('aria-pressed',String(on))
      }
      $('pair').classList.toggle('armed',!!s.fuse)
      $('swap').hidden=!!c.tool;$('pair').hidden=(pilot||!!c.tool)&&!s.fuse&&!incoming
      $('rocket').style.visibility=c.tool?'hidden':''
      put('toolHint',hammer(c.tool)?'左键横挥 · 右键下砸 · 滚轮调力度':c.tool===2?'左键拉取 · 右键瞄准 · 45 米':c.tool===3?'左键召唤 · 长按连发 · 右键瞄准':'左键发射 · 右键瞄准'+(c.free?' · 长按连发':''))
      put('alternate',hammer(c.tool)?'Enter 横挥 · Shift + Enter 下砸':'Enter 使用')
      for(const [i,b] of [...$('kit').children].entries()){
        b.hidden=b.disabled=!!(equipment[i].freeOnly&&!c.free||pilot&&i!==0&&i!==3)
        if(i===0){
          b.lastChild.textContent=pilot?'火箭弹':equipment[0].name
          b.title=pilot?'机载火箭弹 · Q 切换弹种':equipment[0].hint
        }
        b.classList.toggle('selected',i===c.tool);b.setAttribute('aria-pressed',String(i===c.tool))
      }
      const linked=s.fuse?'已挂弹 · C 起爆':s.pairNext?'下一发命中后等待起爆':''
      if(!c.free)put('brief','残高 '+c.height.toFixed(1)+' 米'+(c.targets.length>1?'　·　达标 '+c.count+' / '+c.targets.length:''))
      if(c.city){
        put('balance','得分 '+Math.max(0,c.net).toLocaleString());put('bill','赔款 '+price(c.fine));put('spent','弹药 '+price(c.ammo))
        $('bill').classList.toggle('loss',!!c.fine)
      }
      const flightHint=missile?(s.strikes.length?'导弹在途 '+s.strikes.length+' 枚':'左键召唤导弹')+' · 1 切回火箭弹':c.free?'左键火箭弹 · 4 切换对地导弹':'空格上升 · Shift 下降 · 每发 '+price(c.price)
      if(this.mobile)put('supply',s.fuse?'已挂弹 · 点起爆':c.settling?'等待坍塌稳定…':c.city?'邻楼损毁 15% 停工':'')
      else put('supply',linked||(pilot?flightHint:s.riding?'骑行中 · 可开火 · X 下车':(c.settling?'等待坍塌稳定…':c.city?'邻楼损毁 15% 停工':'打开地图，点地名快速传送')))
      for(const [i,b] of c.targets.entries()){
        const row=$('buildings').children[i]
        row.classList.toggle('pass',b.pass)
        row.lastElementChild.textContent=b.pass?'✓ 已达标':b.height.toFixed(1)+' m  /  '+b.damage+'%'
      }
    }
    this.survey.draw(c,cam,dir)
  }
}
