import {stops} from './journey.js'

const $=id=>document.getElementById(id)
const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
const paths={
  fleet:'M3 16V9l2-5h14l2 5v7H3ZM3 10h18M6 13h2m8 0h2M5 16v3m14-3v3',
  mapToggle:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15',
  pauseKey:'M5 6h14M5 12h14M5 18h14',
  focusAim:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  leap:'M5 12l7-8 7 8m-7-7v12M5 20h14',
  downstrike:'M6 3h12v7H6zM12 10v7m-4-3 4 4 4-4M4 21h16',
  rise:'M5 17l7-7 7 7M5 11l7-7 7 7',
  descend:'M5 7l7 7 7-7M5 13l7 7 7-7',
  scan:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M2 12h20M7 9V7h10v2m0 6v2H7v-2',
  swap:'M3 8h17l-4-4m5 12H4l4 4'
}
const arms=[
  'M2 8h4l2 2h8l2-2h2l3 4-3 4h-2l-2-2H8v2H6v-2H2ZM10 14l-1 5h3l1-5M16 10v4',
  'M3 8l6-6 10 10-6 6zM9 14l-7 7h4l5-5m-6-10 10 10',
  'M7 4v9a5 5 0 0 0 10 0V4h4v9a9 9 0 0 1-18 0V4zm-4 5h4m10 0h4',
  'M6 14l9-10 6-1-1 6-10 9zM8 12H4l-2 5 5-2m5 1v4l-5 2 2-5m5-11 4 4M6 18l-3 3'
]

function panels(strategy){
  const dialog=$('pocket'),ui=$('ui'),fleet=$('transport'),menu=$('fieldMenu')
  const toolbar=ui.querySelector('.actions')
  const button=(id,label)=>{
    const b=document.createElement('button')
    b.id=id;b.textContent=label;toolbar.append(b)
    return b
  }
  $('mainActions').append($('homeKey'),$('boardKey'),$('guideHud'))
  menu.insertBefore(ui.querySelector('.preferences'),$('lookLabel'))
  $('guideHud').textContent='操作说明'
  $('boardKey').textContent='选择任务'
  $('full').hidden=!document.fullscreenEnabled
  $('backHome').textContent=$('resultHome').textContent='主菜单'
  $('jobsKey').textContent='选择任务'
  $('scaleTab').textContent='自由模式'
  $('retry').textContent='重试'
  $('guideKey').lastChild.textContent='触屏说明'
  $('manual').querySelector('h2').textContent='触屏说明'
  $('desktopHelp').hidden=true;$('touchHelp').hidden=false
  $('touch').append($('rise'),$('descend'))
  ui.append($('speed'))
  dialog.insertBefore(fleet,$('vehicleTip'))
  const vehicles=button('fleet','载具'),pause=button('pauseKey','菜单')
  let confirm=false
  function open(vehicle){
    if(strategy.survey.large||strategy.modal)return
    strategy.pause();strategy.modal='touch'
    $('panelTitle').textContent=vehicle?'载具':'游戏暂停'
    menu.hidden=vehicle;fleet.hidden=$('vehicleTip').hidden=!vehicle
    $('vehicleTip').textContent=strategy.sim.vehicle?'左侧摇杆平移，长按升降键控制高度。':
      strategy.sim.riding?'向前推加速，向后推刹车或倒车。':'走近电动车即可骑行，直升机需要空旷的起飞地点。'
    confirm=false;$('reset').lastChild.textContent='重建'
    $('reset').classList.remove('confirm')
    dialog.showModal();dialog.scrollTop=0
  }
  function close(){
    if(!dialog.open)return
    dialog.close()
    strategy.modal=''
  }
  pause.onclick=()=>open(false)
  vehicles.onclick=()=>open(true)
  $('returnField').onclick=close
  dialog.oncancel=e=>{e.preventDefault();close()}
  dialog.addEventListener('keydown',e=>e.stopPropagation())
  // Close before invoking the existing action handlers, which check modal state.
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b){
      if(e.target===dialog){
        const r=dialog.getBoundingClientRect()
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
      }
      return
    }
    if(b.id==='reset'&&!confirm){
      confirm=true;b.lastChild.textContent='确认重建';b.classList.add('confirm')
      e.stopPropagation();return
    }
    if(!['sound','full','quality','slow'].includes(b.id))close()
    else if(confirm){
      confirm=false;$('reset').lastChild.textContent='重建';$('reset').classList.remove('confirm')
    }
  },true)
  const status=$('status')
  status.onclick=()=>{if(!strategy.contract.free)status.classList.toggle('details')}
  const destinations=$('places')
  for(const [i,stop] of stops.entries()){
    const b=document.createElement('button')
    b.innerHTML='<small>'+String(i+1).padStart(2,'0')+'</small>'+stop[0]
    b.onclick=()=>{strategy.map(false);strategy.travel(stop)}
    destinations.append(b)
  }
  const mini=button('miniMap','')
  mini.setAttribute('aria-label','展开小地图')
  mini.onclick=()=>strategy.map(true)
  const resize=()=>{
    const square=$('mapSquare').getBoundingClientRect()
    strategy.survey.touchBounds={x:square.x+square.width/2,y:square.y+square.height/2,size:Math.min(square.width,square.height)}
  }
  const layout=()=>{
    resize()
    const r=mini.getBoundingClientRect()
    strategy.survey.mini={x:r.left+r.width/2,y:r.top+r.height/2,size:r.width}
    strategy.survey.mapDirty=true
  }
  const watch=new ResizeObserver(layout)
  watch.observe($('mapSquare'));watch.observe(mini)
  window.addEventListener('resize',layout)
  strategy.touchMap=open=>{
    const free=strategy.contract.free
    $('phoneMap').hidden=!open
    $('places').hidden=!free
    $('phoneMap').classList.toggle('mission',!free)
    $('mapTip').textContent=free?'选择地点传送':'黄色目标 · 蓝色保护区'
    if(open){destinations.scrollTop=0;resize()}
  }
  strategy.survey.touch=true
  for(const [id,path] of Object.entries(paths))$(id).insertAdjacentHTML('afterbegin',icon(path))
  for(const [i,b] of [...$('kit').children].entries())b.insertAdjacentHTML('afterbegin',icon(arms[i]))
  $('scan').lastChild.textContent='扫描'
  $('more').setAttribute('aria-label','增加力度')
  $('less').setAttribute('aria-label','降低力度')
  $('stick').insertAdjacentHTML('afterbegin',icon('M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3'))
}

export function touchControls(strategy,input){
  document.body.classList.add('touch')
  panels(strategy)
  const slider=$('sensitivity')
  try{slider.value=localStorage.getItem('campus.look')||'100'}catch{}
  slider.oninput=()=>$('sensitivityValue').textContent=slider.value+'%'
  slider.onchange=()=>{try{localStorage.setItem('campus.look',slider.value)}catch{}}
  slider.oninput()
  // One captured pointer per role. Lifting the camera finger never releases
  // the trigger, and sliding across another button cannot start an action.
  const held=new Map(),stick=$('stick')
  function drop(role){
    const finger=held.get(role)
    if(!finger)return
    held.delete(role)
    finger.el.classList.remove('pressing')
    if(role==='stick'){
      $('thumb').style.transform=''
      input.move(0,0)
      stick.classList.remove('running')
    }
    if(role==='fire')input.stop()
    if(role==='lift')input.lift(0)
    if(finger.el.hasPointerCapture(finger.id))finger.el.releasePointerCapture(finger.id)
  }
  function bind(id,role,start,move){
    const el=$(id)
    el.addEventListener('pointerdown',e=>{
      if(strategy.modal||strategy.survey.large||e.button!==0)return
      if(id==='game'&&e.pointerType==='mouse')return
      e.preventDefault()
      if(held.has(role))return
      input.activate()
      const finger={el,id:e.pointerId,x:e.clientX,y:e.clientY}
      held.set(role,finger)
      el.setPointerCapture(e.pointerId)
      el.classList.add('pressing')
      start?.(finger,e)
    })
    if(move)el.addEventListener('pointermove',e=>{
      const finger=held.get(role)
      if(finger?.id!==e.pointerId)return
      move(finger,e)
      finger.x=e.clientX;finger.y=e.clientY
    })
    for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>{
      if(held.get(role)?.id===e.pointerId)drop(role)
    })
  }
  const steer=(finger,e)=>{
    const r=finger.rect,dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2
    const radius=r.width*.335,len=Math.hypot(dx,dy)
    const amount=Math.max(0,Math.min(1,(len/radius-.12)/.88))
    const k=amount/Math.max(1,len)
    $('thumb').style.transform='translate('+dx*k*radius+'px,'+dy*k*radius+'px)'
    input.move(dx*k,dy*k)
    stick.classList.toggle('running',amount>.93&&!strategy.sim.vehicle&&!strategy.sim.riding)
  }
  const turn=(finger,e)=>{
    const scale=Math.min(.008,Math.max(.0031,2.42/Math.min(innerWidth,innerHeight)))*slider.value/100
    input.look(e.clientX-finger.x,e.clientY-finger.y,scale)
  }
  bind('stick','stick',(finger,e)=>{finger.rect=stick.getBoundingClientRect();steer(finger,e)},steer)
  bind('game','view',null,turn)
  bind('trigger','fire',()=>input.fire(false),turn)
  bind('downstrike','fire',()=>input.fire(true),turn)
  bind('rise','lift',()=>input.lift(1))
  bind('descend','lift',()=>input.lift(-1))
  bind('leap','jump',()=>input.jump())
  $('focusAim').onclick=()=>input.aim()
  function clear(){
    for(const key of held.keys())drop(key)
    $('status').classList.remove('details')
  }
  const refresh=()=>{
    clear();input.cancelAim()
  }
  window.addEventListener('pagehide',refresh)
  window.addEventListener('contextmenu',e=>{if(e.target.closest('#ui'))e.preventDefault()})
  return {clear,releaseTrigger:()=>drop('fire')}
}
