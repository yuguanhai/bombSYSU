import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {V,clamp,rnd,materials,lighting} from './graphics.js'
import {stream} from './campus.js'
import {site} from './grounds.js'
import {Simulation,STEP} from './physics.js'
import {Effects} from './fx.js'
import {launcher} from './weapon.js'
import {Sound} from './audio.js'
import {contactShading} from './shading.js'
import {touchControls} from './touch.js'
import {titleScreen} from './title.js'
import {visitStats} from './visits.js'
import {Strategy} from './strategy.js'
import {initialLevel} from './levels.js'

const $=id=>document.getElementById(id)
const canvas=$('game'),PI=Math.PI
import {classroom,teachingKey} from './classroom.js'
import {roomLayout} from './furnish.js'
import {Motorpool} from './motorpool.js'
import {Bike} from './bike.js'
import {equipment,hammer} from './equipment.js'
// A Toy can start in a narrow preview frame on a desktop. A mouse/trackpad
// takes precedence on hybrid PCs, regardless of the initial window size.
const mobile=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine), (any-hover:hover)').matches
const testing=new URLSearchParams(location.search).has('test')
const stats=typeof __STATS_URL__!=='undefined'&&__STATS_URL__&&!testing?visitStats(__STATS_URL__):null
async function main(){
  const renderer=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance',preserveDrawingBuffer:testing})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.autoClear=false
  const [mats]=await Promise.all([materials(),R.init()])
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.105,840)
  let shading=mobile?null:contactShading(renderer,cam)
  const sun=lighting(scene,mats)
  if(mobile)sun.shadow.mapSize.set(1024,1024)
  const sound=new Sound(),fx=new Effects(scene,sound)
  fx.compact=mobile
  // One pooled, shadowless fill represents the nearest live fluorescent
  // fixtures. Keep the light count constant as rooms stream in and out.
  const workLight=new T.PointLight(0xfff4dc,0,7.6,1.73)
  scene.add(workLight)
  const yard=new T.Group();scene.add(yard)
  const grounds=site(yard,mats)
  scene.fog.density=.00365
  sun.shadow.camera.far=226;sun.shadow.camera.left=-63;sun.shadow.camera.right=63
  sun.shadow.camera.top=53;sun.shadow.camera.bottom=-53;sun.shadow.camera.updateProjectionMatrix()
  const initial=initialLevel(location.search)
  const sim=new Simulation(scene,mats,grounds,fx,initial),weapon=launcher(mats)
  let fov=55,zoom=0,aim=false,keys={},slow=false,activated=false,drag=null
  let pitch,yaw,reload,kick,swayX,swayY,run,walk,bob,elapsed=0,timeBank=0,now=performance.now(),stepMs=0
  const bike=new Bike(scene,weapon,sound,mats)
  const motor=new Motorpool(scene,weapon,mats,sound,notice)
  motor.touch=mobile
  let interval=1.46,smash=0,freeze=0,activeTool=0,vertical=false,overhand=false
  // Keep each airborne weapon's ready time independent when cycling 1 / 4.
  const readyAt=[0,0,0,0]
  let lastFireStep=-1
  let touch,altitudeControl=0,fireHeld=false,dx=0,dy=0,tip=0,jump=false,footstep=0,skipClick=false,fallback=false
  function releaseControls(){
    touch?.clear();altitudeControl=0
    keys={};dx=dy=0;fireHeld=aim=jump=overhand=false;drag=null
  }
  const strategy=new Strategy(sim,notice,reset,()=>{
    releaseControls()
    if(document.pointerLockElement)document.exitPointerLock()
  },mobile)
  strategy.switchFlightTool=tool=>{
    activeTool=tool
    fireHeld=overhand=false
    interval=tool===3?equipment[3].interval:.151
    reload=strategy.contract.free?0:Math.max(0,readyAt[tool]-sim.time)
  }
  let high=!mobile,limit=1,frames=0,perf=0,headroom=0
  $('qualityName').textContent=high?'高画质':'流畅'
  function quality(){
    high=!high
    $('qualityName').textContent=high?'高画质':'流畅'
    if(!high){shading?.dispose();shading=null}
    else shading=contactShading(renderer,cam,mobile?0:4)
    fx.compact=mobile&&!high
    sun.shadow.map?.dispose();sun.shadow.map=null
    sun.shadow.mapSize.setScalar(mobile?(high?1536:1024):(high?3072:1536))
    resize()
    notice(high?'高画质模式':'流畅模式',1.3)
  }
  function resize(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight),ratio=w/h
    // Re-read DPI when the frame expands or changes monitor. Desktop high
    // keeps the display's pixel density up to 4K even during a collapse.
    const native=mobile?Math.min(1.55,devicePixelRatio):clamp(devicePixelRatio,1.16,2)
    const budget=mobile?(high?1150000:660000):(high?3840*2160:2100000)
    limit=Math.min(high?native:1,Math.sqrt(budget/(w*h)))
    headroom=frames=perf=0
    renderer.setDrawingBufferSize(w,h,limit)
    fov=ratio<1?Math.min(91,66/Math.sqrt(ratio)):62
    cam.aspect=weapon.camera.aspect=ratio
    weapon.camera.fov=55+Math.max(0,1-ratio)*30
    cam.fov=fov;cam.updateProjectionMatrix();weapon.camera.updateProjectionMatrix()
  }
  function pose(){
    const [x,z]=sim.level.spawn
    const [a,b]=sim.level.focus||[0,0]
    yaw=Math.atan2(x-a,z-b);pitch=Math.atan2(sim.level.look-sim.player.translation().y-.755,Math.hypot(x-a,z-b))
    motor.reset(sim)
    readyAt.fill(0);lastFireStep=-1
    bike.park(sim,yaw);sim.parked=bike.parked.position;bike.hum=0;smash=freeze=activeTool=0
    reload=kick=swayX=swayY=run=walk=bob=0
    timeBank=footstep=stepMs=0;zoom=0;aim=false;overhand=vertical=fireHeld=skipClick=false
  }
  strategy.travel=([name,x,z,a,h,b,building,model])=>{
    if(!strategy.contract.free)return
    touch?.clear()
    stream(sim,x,z)
    let landing=0
    const indoor=typeof model==='string'
    if(model==='arena'){
      const lot=sim.plots[11];landing=lot.ground+lot.H
      if(!lot.pieces.some(o=>o.bay!=null&&!o.floor&&o.state==='fixed'&&Math.abs(x-o.p.x)<o.s.x*.5&&Math.abs(z-o.p.z)<o.s.z*.5)){notice(mobile?'这里已经损毁，可在菜单中重建':'这里已经损毁 · 按 R 重建');return}
    }else if(indoor){
      const lot=sim.plots[building]
      const floor=model==='dormLoft'?1:0
      landing=(lot.ground||0)+floor*lot.H
      const choices=lot.pieces.filter(o=>o.bay!=null&&o.floor===floor&&o.state==='fixed'&&(!floor||o.below?.state==='fixed'))
      choices.sort((u,v)=>Math.hypot(u.p.x-x,u.p.z-z)-Math.hypot(v.p.x-x,v.p.z-z))
      let found=false
      for(const tile of choices){
        const seating=classroom(lot,floor,tile.s.x,tile.s.z,tile.bay)
        if(model==='lecture'||model==='blackboard'){
          if(!seating||seating.tiered!==(model==='lecture')||lot.empty?.has(teachingKey(tile.bay,0)))continue
          const back=V(0,0,tile.s.z*.5-.84).applyQuaternion(tile.q)
          x=tile.home.x+back.x;z=tile.home.z+back.z;a=tile.home.x-back.x;b=tile.home.z-back.z
          h=landing+1.24;landing+=seating.at(-1).rise||0;found=true;break
        }
        const items=roomLayout(lot,floor,tile.s.x,tile.s.z,tile.bay)
        const j=items.findIndex(o=>o.shape===model)
        if(j<0||lot.empty?.has(tile.bay*10+j))continue
        const item=items[j]
        const aim=V(item.x,0,item.z).applyQuaternion(tile.q).add(tile.home)
        const turn=tile.q.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),item.yaw))
        if(sim.doors.blocksDoor(lot,tile.bay*10+j,V(aim.x,landing+item.h*.5,aim.z),turn,item.w,item.h,item.d))continue
        if(lot.blasts?.some(v=>v.p.distanceToSquared(V(aim.x,landing+item.h*.5,aim.z))<v.rr))continue
        // Back up along the unobstructed centre aisle so desks, lamps and
        // upper shelves fit in the initial first-person view.
        const back=V(0,0,-Math.sign(item.z)*Math.min(1.12,tile.s.z*.21)).applyQuaternion(tile.q)
        x=tile.home.x+back.x;z=tile.home.z+back.z;a=aim.x;b=aim.z
        h=landing+Math.min(1.56,item.h*.32+.86)
        found=true;break
      }
      if(!found){stream(sim,sim.player.translation().x,sim.player.translation().z);notice(mobile?'这里已经损毁，可在菜单中重建':'这里已经损毁 · 按 R 重建');return}
    }
    const p=V(x,indoor?landing+.92:grounds.spawnY?.(x,z)??.9,z)
    sim.lastZone.copy(p)
    sim.player.setTranslation(p,true);sim.player.setNextKinematicTranslation(p)
    sim.vel.set(0,0,0);sim.grounded=true
    yaw=Math.atan2(x-a,z-b);pitch=Math.atan2(h-p.y-.755,Math.hypot(x-a,z-b))
    motor.reset(sim)
    bike.park(sim,yaw);sim.parked=bike.parked.position;smash=reload=freeze=0
    fx.knock=null;zoom=kick=0;jump=fireHeld=aim=false
    if(indoor){motor.wasMounted=false;bike.parked.visible=false}
    notice('已到达'+name+(mobile?'':indoor?' · B 返回地图':' · X 骑行'),1.8)
    view(0)
  }
  function notice(txt,duration=1.68){
    $('notice').textContent=txt;$('notice').hidden=false;tip=duration
  }
  function reset(id=strategy.contract.id){
    releaseControls()
    sim.reset(id);fx.reset();pose();elapsed=0;strategy.reset(id)
    stats?.start(strategy.contract)
    if(!locked()&&!mobile){activated=false;$('start').hidden=false}
    $('notice').hidden=true;tip=0
    notice(strategy.contract.city?'只拆黄色目标 · 蓝色邻楼受损要赔钱':strategy.contract.spec.task,2.5)
    view(0)
  }
  function fullscreen(){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>notice('浏览器未允许全屏'))
  }
  function mute(){
    const muted=sound.toggle()
    $('soundLabel').textContent=muted?'开音效':'静音'
    $('sound').setAttribute('aria-pressed',String(muted))
    notice(muted?'声音已关闭':'声音已开启',1.14)
  }
  function tempo(){
    slow=!slow;$('slow').classList.toggle('selected',slow)
    $('rate').textContent=slow?'0.25×':'1×';$('slow').setAttribute('aria-pressed',String(slow))
    notice(slow?'慢动作 · 0.25×':'正常速度',1.18)
  }
  function drive(){
    if(strategy.modal||strategy.survey.large||smash)return
    if(!motor.enter(sim,yaw))return
    strategy.contract.tool=activeTool=0;strategy.syncReach();sim.pairNext=false
    bike.parked.visible=false
    strategy.contract.heavy=false;strategy.cached=''
    pitch=motor.initialPitch(sim)
    jump=aim=fireHeld=overhand=false;zoom=0
    strategy.switchFlightTool(0);activate()
  }
  function cameraMode(){
    if(sim.vehicle){motor.chase=!motor.chase;aim=false;notice(motor.chase?'跟随视角':'驾驶舱视角',.96)}
  }
  function ride(){
    if(strategy.modal||smash)return
    if(sim.vehicle){motor.leave(sim);jump=aim=fireHeld=overhand=false;return}
    const was=sim.riding
    bike.toggle(sim,yaw,notice,mobile)
    if(was===sim.riding)return
    jump=aim=fireHeld=overhand=false;activate()
  }
  function callBike(){if(!sim.riding&&!sim.vehicle){bike.park(sim,yaw);notice(mobile?'电动车已送达 · 在载具中点骑车':'电动车已送达 · X 骑行')}}
  $('ride').onclick=e=>{e.currentTarget.blur();ride()}
  $('callBike').onclick=e=>{e.currentTarget.blur();callBike()}
  canvas.addEventListener('wheel',e=>{if(!strategy.modal&&!strategy.survey.large&&hammer(strategy.contract.tool)){e.preventDefault();strategy.power(-Math.sign(e.deltaY))}},{passive:false})
  const commands={Digit6:drive,Digit7:drive,KeyV:cameraMode,KeyX:ride,KeyH:callBike,KeyR:reset,KeyT:tempo,KeyM:mute,KeyF:fullscreen,KeyG:quality}
  for(let [id,cmd] of Object.entries({heli:drive,camera:cameraMode,reset,slow:tempo,sound:mute,full:fullscreen,quality})){
    $(id).onclick=e=>{e.currentTarget.blur();cmd()}
  }
  function gaze(){return V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))}
  function strike(){
    const c=strategy.contract,bore=new T.Euler(pitch,yaw,0,'YXZ')
    const start=V(.216-.144*zoom,-.207+.037*zoom,-.96).applyEuler(bore).add(cam.position)
    const dir=sim.vehicle?cam.getWorldDirection(V()):gaze()
    const args=sim.vehicle&&c.tool===0?motor.aim(sim,cam.position,dir):[cam.position,dir,start]
    if(!c.shoot(...args))return
    if(c.feedback)notice(c.feedback,1.14)
    if(hammer(c.tool)){
      if(!c.feedback&&fx.knock){fx.knock.vertical=vertical;freeze=fx.knock.stop}
    }else if(!c.feedback)kick=c.tool===3?.16:sim.vehicle?.23:c.tool?.53:c.free?.38:1
  }
  let repeatAfter=0
  function pressTrigger(over=false,locking=false){
    overhand=over
    fireHeld=!locking||strategy.contract.free
    repeatAfter=performance.now()+(strategy.contract.tool===3?285:locking?140:0)
    if(!locking)fire(false,over)
  }
  function fire(repeating=false,down=false){
    const c=strategy.contract
    if(strategy.modal||strategy.survey.large||!c.canShoot||smash)return
    // One held input sample per physics tick, even if a frame contains multiple
    // ticks. A separate click can still fire immediately. The hammer needs
    // its return stroke so that the next swing starts at the grip.
    if(reload>0&&activeTool===c.tool&&(!c.free||hammer(c.tool)))return
    if(repeating&&(sim.round===lastFireStep||c.tool===3&&sim.strikes.length>=3))return
    if(repeating&&c.tool===3&&repeatAfter)repeatAfter=performance.now()+160
    lastFireStep=sim.round
    activate()
    activeTool=c.tool
    interval=sim.vehicle?(c.tool===3?equipment[3].interval:.151):c.free?[.116,.61,.12,.84][c.tool]:equipment[c.tool].interval
    // For continuous fire this only drives weapon animation.
    if(!c.free||!repeating||reload<=0)reload=interval
    if(sim.vehicle&&!c.free)readyAt[c.tool]=sim.time+interval
    if(hammer(c.tool)){
      fx.knock=null;freeze=0;vertical=down
      smash=interval*.39
      sound.play(790,110,.45,smash+.035)
    }else strike()
  }
  function activate(){
    if(!activated){activated=true;$('start').hidden=true}
    sound.start()
  }
  function look(x,y,scale=.00215){
    const factor=scale*(1-zoom*.48)
    yaw-=x*factor;pitch=clamp(pitch-y*factor,-1.44,1.48)
    swayX+=clamp(x,-100,100)*.00024;swayY+=clamp(y,-100,100)*.00019
  }
  const locked=()=>document.pointerLockElement===canvas
  function noLock(){
    if(!locked()&&!mobile){fallback=true;notice('拖动转向 · 单击开火 · 方向键微调',3.1)}
  }
  document.addEventListener('pointerlockerror',noLock)
  document.addEventListener('pointerlockchange',()=>{
    drag=null
    if(!locked()){keys={};overhand=fireHeld=aim=false;if(!strategy.modal&&!strategy.survey.large)notice('鼠标已释放 · 点击画面继续',2.55)}
    else{fallback=false;$('notice').hidden=true}
  })
  window.addEventListener('resize',resize)
  if(mobile)window.matchMedia('(orientation:portrait)').addEventListener('change',releaseControls)
  window.addEventListener('keydown',e=>{
    if((e.ctrlKey&&e.code!=='ControlLeft')||e.altKey||e.metaKey||menuInput(e))return
    if(e.repeat&&strategy.survey.large){e.preventDefault();return}
    if(['Tab','Space','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code))e.preventDefault()
    if((!e.repeat&&strategy.key(e.code))||(strategy.modal&&e.code!=='KeyR'))return
    keys[e.code]=true
    if(!e.repeat){
      if(commands[e.code])commands[e.code]()
      if(e.code==='Space')jump=true
      if(e.code==='Enter'){repeatAfter=0;overhand=e.shiftKey;fire(false,overhand);fireHeld=true}
    }
  })
  window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Enter')fireHeld=false})
  window.addEventListener('blur',releaseControls)
  document.addEventListener('visibilitychange',()=>{
    now=performance.now()
    if(sound.ctx)(document.hidden?sound.ctx.suspend():sound.ctx.resume()).catch(()=>{})
    if(mobile&&document.hidden&&!strategy.modal&&!strategy.survey.large)$('pauseKey').click()
  })
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('pointerdown',e=>{
    if(strategy.modal||strategy.survey.large||mobile&&e.pointerType!=='mouse')return
    skipClick=e.button===0&&!locked()&&!fallback&&!mobile
    canvas.focus();activate()
    if(!locked()){
      drag={id:e.pointerId,x:e.clientX,y:e.clientY}
      if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);return}
      if(canvas.requestPointerLock){
        try{canvas.requestPointerLock()?.catch(noLock)}catch{noLock()}
      }else noLock()
    }
  })
  // Pointer events only report the first button of a chord. Aiming and firing may overlap.
  canvas.addEventListener('mousedown',e=>{
    if(e.sourceCapabilities?.firesTouchEvents||strategy.modal||strategy.survey.large||mobile&&!locked())return

    if(e.button===0){pressTrigger(false,skipClick);skipClick=false}
    if(e.button===2){
      if(hammer(strategy.contract.tool)){pressTrigger(true)}
      else aim=true
    }
  })
  document.addEventListener('mouseup',e=>{
    if(mobile&&!locked())return
    if(e.button===0)fireHeld=false
    if(e.button===2){aim=false;if(overhand)fireHeld=overhand=false}
  })
  document.addEventListener('mousemove',e=>{if(locked())look(e.movementX,e.movementY)})
  canvas.addEventListener('pointermove',e=>{
    if(!locked()&&drag?.id===e.pointerId){
      look(e.clientX-drag.x,e.clientY-drag.y,e.pointerType==='touch'?.005:.003)
      drag.x=e.clientX;drag.y=e.clientY
    }
  })
  function release(e){
    if(e.pointerId===drag?.id)drag=null
    if(e.pointerType==='touch')return
    if(e.type==='pointercancel'||e.button===0)fireHeld=overhand=false
    if(e.button===2){aim=false;if(overhand)fireHeld=overhand=false}
  }
  for(let event of ['pointerup','pointercancel'])document.addEventListener(event,release)
  if(mobile){
    touch=touchControls(strategy,{
      activate,look,
      move(x,y){dx=x;dy=y},
      fire(vertical){
        pressTrigger(vertical)
        // Separate a tap from a sustained press even on a slow display.
        repeatAfter=performance.now()+(strategy.contract.tool===3?300:175)
      },
      stop(){fireHeld=overhand=false},
      lift(value){altitudeControl=value},
      jump(){jump=true},
      aim(){aim=!aim},
      cancelAim(){aim=false}
    })
    strategy.cancelTrigger=()=>{touch.releaseTrigger();aim=false}
  }else for(const [id,sign] of [['rise',1],['descend',-1]]){
    $(id).onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);altitudeControl=sign}
    $(id).onlostpointercapture=()=>{altitudeControl=0}
  }
  const key=(a,b)=>Number(!!keys[a])-Number(!!keys[b])
  function update(dt){
    if(strategy.modal)return
    if(strategy.survey.large){view(0);return}
    if(tip>0&&(tip-=dt)<=0)$('notice').hidden=true
    const spin=dt*(aim?.54:1.15)
    yaw-=key('ArrowRight','ArrowLeft')*spin;pitch=clamp(pitch+key('ArrowUp','ArrowDown')*spin,-1.44,1.48)
    zoom+=(Number(aim)-zoom)*(1-Math.exp(-dt*13))
    // Keep 60 Hz collisions under load. During the peak of a large collapse
    // shorten game time instead of queuing many costly steps in a single frame.
    const maxSteps=stepMs>12?1:stepMs>6?2:stepMs>4?3:6
    const delta=Math.min(dt*(slow?.25:1),STEP*maxSteps)
    elapsed+=delta;timeBank+=delta
    const steer=key('KeyD','KeyA')+dx,forward=key('KeyW','KeyS')-dy
    if(sim.riding)yaw+=bike.update(sim,delta,forward,steer)
    if(sim.vehicle)motor.inputs(yaw,forward,steer,clamp(altitudeControl+Number(!!keys.Space)-Number(!!(keys.ShiftLeft||keys.ShiftRight||keys.ControlLeft)),-1,1))
    const motion=sim.riding?V(-Math.sin(yaw),0,-Math.cos(yaw)):V(steer,0,-forward).clampLength(0,1).applyAxisAngle(V(0,1,0),yaw)
    if(activeTool!==strategy.contract.tool){fx.knock=null;smash=reload=freeze=0;overhand=vertical=aim=false;activeTool=strategy.contract.tool}
    // Arrest only the steel head. Chips, arms and camera respond on contact.
    freeze=Math.max(0,freeze-delta)
    if(smash>0&&(smash-=delta)<=1e-6){smash=0;strike()}
    const fast=!sim.vehicle&&(keys.ShiftLeft||keys.ShiftRight||mobile&&Math.hypot(dx,dy)>.93)&&!aim
    if(motion.lengthSq()||jump||aim)activate()
    if(reload>0){
      if(!strategy.contract.free&&!strategy.contract.tool&&reload>.28&&reload-delta<=.28)sound.click()
      reload=Math.max(0,reload-delta)
    }
    const before=performance.now()
    let count=0
    while(timeBank>=STEP){
      if(fireHeld&&performance.now()>=repeatAfter)fire(true,overhand)
      sim.step(motion,jump,fast);jump=false;timeBank-=STEP
      count++
      strategy.step()
      if(stats&&strategy.contract.result)stats.finish(strategy.contract)
      if(strategy.modal)break
    }
    if(count)stepMs=stepMs*.74+(performance.now()-before)*.26/count

    const speed=Math.hypot(sim.vel.x,sim.vel.z)
    run+=(Number(fast&&speed>4.2||false)-run)*(1-Math.exp(-dt*7))
    walk+=((sim.riding||sim.vehicle?0:clamp(speed/5))*Number(sim.grounded)-walk)*(1-Math.exp(-dt*12))
    bob+=delta*speed*2.35
    if(walk>.46&&bob>footstep){footstep=bob+PI;sound.walk()}
    fx.busy=sim.dynamic.size>66||sim.rockets.length>=3||sim.rubble.moving.size>160||sim.waves.length>0
    fx.tick(delta,cam.position)
    kick*=Math.exp(-delta*8.2);swayX*=Math.exp(-dt*10);swayY*=Math.exp(-dt*10)
    view(delta)
  }
  function view(dt){
    sim.presentFlight(Math.max(0,Math.min(STEP,timeBank)))
    const shake=fx.shake,contact=fx.knock
    const age=contact?.age??1,amp=contact?.amp??0
    const wave=amp*Math.exp(-age*15)*Math.sin(37*age+.32)
    const jolt=amp*Math.exp(-age*32)*Math.sin(108*age)
    const side=contact?.vertical?.19:1
    const pos=sim.player.translation()
    grounds.prepare(pos.x,pos.z)
    sim.rooms?.illuminate(workLight,pos,dt)
    const dist=sim.riding?35:27
    const x=Math.round((pos.x-dist*Math.sin(yaw))/3)*3,z=Math.round((pos.z-dist*Math.cos(yaw))/3)*3
    sun.position.set(x-52,81,z-52);sun.target.position.set(x,1,z)
    cam.position.copy(sim.player.translation())
    cam.position.y+=(sim.riding?.64:.755)+Math.sin(bob)*.025*walk
    cam.rotation.set(pitch+kick*.038-fx.punch*.039+rnd(-shake,shake),yaw+rnd(-shake,shake),rnd(-shake,shake)*.34,'YXZ')
    if(contact){
      cam.rotation.x+=(contact.vertical?.076:.037)*wave+.013*jolt
      cam.rotation.y-=side*(.061*wave+.008*jolt)
      cam.rotation.z+=side*.051*wave
      cam.position.addScaledVector(cam.getWorldDirection(V()),-.131*wave)
    }
    cam.fov=fov-zoom*34+run*3+kick*2-5.8*wave+(sim.riding?5*clamp((sim.wheelSpeed||0)/33.333)*(1-zoom):0);cam.updateProjectionMatrix()
    if(sim.vehicle)motor.display(sim,cam,yaw,zoom,dt)
    const t=freeze>0?.39:1-reload/interval
    const scope=weapon.pose({clock:sim.time,pending:sim.strikes.length,riding:sim.riding,contact,vertical,he:strategy.contract.heavy,tool:sim.vehicle?-1:strategy.contract.tool,force:strategy.contract.force,t,zoom,kick,run,bob,walk,breathe:Math.cos(elapsed*1.43)*.002,aspect:clamp(cam.aspect/1.65,.48,1.16),swayX:clamp(swayX,-.04,.04),swayY:clamp(swayY,-.034,.034)})
    if(!sim.vehicle&&motor.wasMounted)bike.parked.visible=true
    motor.wasMounted=!!sim.vehicle
    bike.view(sim,cam.aspect,zoom)
    if(sim.riding)$('speed').textContent=bike.last+' km/h'
    $('aim').firstElementChild.style.opacity=1-scope
    const empty=reload>0&&!strategy.contract.free
    $('ammo').textContent=empty?'00':strategy.contract.free?'∞':'01';$('ammo').classList.toggle('depleted',empty)
    $('reload').style.width=t*100+'%'
    $('aim').style.width=$('aim').style.height=(37-zoom*9+kick*17+amp*28*Math.exp(-age*19))+'px'
    $('hit').style.opacity=clamp(fx.mark*7)
    $('flash').style.opacity=fx.flash
    if(mobile&&$('focusAim').getAttribute('aria-pressed')!==String(aim))$('focusAim').setAttribute('aria-pressed',String(aim))
    sound.listen(cam.position,yaw)
    strategy.draw(cam,sim.vehicle?cam.getWorldDirection(V()):gaze())
  }
  function render(showWeapon=true){
    if(shading)shading.draw(scene,fx)
    else{renderer.clear();renderer.render(scene,cam)}
    if(showWeapon){renderer.clearDepth();renderer.render(weapon.scene,weapon.camera)}
  }
  function frame(time){
    requestAnimationFrame(frame)
    if(document.hidden||strategy.modal||testing&&window.demo?.paused){now=time;return}
    if(mobile&&strategy.survey.large&&!strategy.survey.mapDirty){now=time;return}
    // Cap work on high refresh screens without slowing the fixed physics clock.
    if(mobile&&time-now<11)return
    strategy.survey.mapDirty=false
    const dt=clamp((time-now)/1000,0,.09);now=time
    update(dt);render()
    if(!testing&&dt>0&&(mobile||!high)){
      // Reduce fill cost only after sustained frame pressure. Leave UI and
      // physics untouched, then recover resolution slowly when the load eases.
      frames++;perf+=Math.min(dt,.08)
      if(frames>=30){
        const avg=perf/frames
        const current=renderer.getPixelRatio()
        frames=perf=0
        headroom=avg<(mobile?.024:.0187)?headroom+1:0
        const floor=mobile?(high?.87:.70):.72
        if(avg>(mobile?.036:.028)&&current>floor+.01&&innerWidth*innerHeight*current*current>(mobile?180000:670000)){
          renderer.setDrawingBufferSize(innerWidth,innerHeight,Math.max(floor,current*.84))
        }else if(headroom>=5&&current<limit&&!fx.busy){
          headroom=0;renderer.setDrawingBufferSize(innerWidth,innerHeight,Math.min(limit,current*1.09))
        }
      }
    }
  }
  // Run the first transparent, fracture and volumetric passes behind the
  // loading screen. No shot, physics step, sound or persistent damage.
  function warmEffects(){
    const n=cam.getWorldDirection(V()),p=cam.position.clone().addScaledVector(n,12)
    const sample={p,q:new T.Quaternion(),parts:[]}
    for(const [name,shape] of [['cast','fracture0'],['brick','splitw0'],['iron','cylinder'],['edgeGlass','box'],['crack','plane']])
      sim.batch.add(sample,name,0xe7dcca,V(.45,.42,.57),V(),undefined,shape)
    fx.volume.blast(p,n,.53);fx.trail(p)
    fx.bitsAt(p,2,.45);fx.bitsAt(p,2,.45,1,false,true)
    fx.presentRockets([{mesh:{position:p,quaternion:new T.Quaternion()}}])
    fx.tick(.037,cam.position)
    render(false)
    sim.batch.erase(sample);fx.reset()
  }
  pose();resize();view(0);warmEffects();render()
  if(testing)window.demo={sim,fx,bike,motor,scene,cam,renderer,fire,reset,paused:false,render,strategy,
    from(x,y,z,a,h,b,weapon=false){
      cam.position.set(x,y,z);cam.lookAt(a,h,b);cam.updateMatrixWorld();grounds.prepare(x,z,true)
      sun.position.set(a-52,81,b-52);sun.target.position.set(a,1,b);render(weapon)
    },
    tick(n){for(let i=0;i<n;i++)update(STEP);render()},
    target(x,y,z,redraw=true){let v=V(x,y,z).sub(cam.position);yaw=Math.atan2(-v.x,-v.z);pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));view(0);if(redraw)render()},
    get state(){return {broken:sim.percent,hits:sim.hits,live:sim.dynamic.size,parts:sim.structure.length,time:sim.time,reload,pos:sim.player.translation()}}
  }
  const menuInput=titleScreen(strategy,(id,map)=>{
    if(id!==null)reset(id)
    else view(0)
    if(!map)stats?.start(strategy.contract)
    now=performance.now()
    canvas.focus({preventScroll:true})
    activate()
    if(map){strategy.map(true);view(0);return}
    if(!mobile&&!locked()){
      try{
        if(canvas.requestPointerLock)canvas.requestPointerLock()?.catch(noLock)
        else noLock()
      }catch{noLock()}
    }
  })
  stats?.ready(strategy)
  $('load').hidden=true
  now=performance.now();requestAnimationFrame(frame)
}
main().catch(err=>{
  stats?.failed()
  console.error(err);$('loading').textContent='启动失败，请在支持 WebGL 2 的浏览器中打开。'+err.message
})
