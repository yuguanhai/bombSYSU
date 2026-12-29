import hero from '../assets/title.webp'
import previews from './previews.js'
import {sandbox} from './levels.js'

const $=id=>document.getElementById(id)
export function titleScreen(strategy,enter){
  const page=$('titleScreen'),guide=$('manual'),menu=$('mainMenu')
  const direct=new URLSearchParams(location.search)
  const campuses=$('campuses'),credits=page.querySelector('.titleCredits')
  let session=false,inGameHelp=false,pending=''
  function pick(mode){
    pending=mode
    $('campusMode').textContent={menuFree:'自由模式',menuJobs:'任务模式',menuMap:'校园地图'}[mode]
    if(!$('campusView').hasAttribute('src'))$('campusView').src=previews[sandbox]
    menu.hidden=credits.hidden=true
    campuses.hidden=false;campuses.scrollTop=0
    $('campusEast').focus({preventScroll:true})
  }
  function cancelPick(){
    const source=pending
    campuses.hidden=true;menu.hidden=credits.hidden=false;pending=''
    $(source).focus({preventScroll:true})
  }
  $('campusBack').onclick=cancelPick
  $('campusEast').onclick=()=>{
    const mode=pending
    cancelPick()
    if(mode==='menuJobs')choose()
    else launch(sandbox,mode==='menuMap')
  }
  const active=()=>!page.hidden
  const help=on=>{
    if(!on&&inGameHelp){launch(null);return}
    $('guideBack').textContent=inGameHelp?'返回现场':'返回主菜单'
    credits.hidden=on
    guide.hidden=!on
    menu.hidden=on
    if(on){guide.scrollTop=0;$('guideBack').focus({preventScroll:true})}
    else $('guideKey').focus({preventScroll:true})
  }
  function show(){
    pending='';campuses.hidden=true;inGameHelp=false;credits.hidden=false
    strategy.pause();strategy.close();strategy.map(false)
    $('ui').hidden=true
    strategy.modal='cover'
    $('returnGame').hidden=!session||!!strategy.contract.result
    $('jobCount').textContent=strategy.bestCount+' / '+sandbox
    $('audioChoice').setAttribute('aria-pressed',String($('sound').getAttribute('aria-pressed')==='true'))
    document.body.classList.add('home')
    if(!$('titleArt').hasAttribute('src'))$('titleArt').src=hero
    page.hidden=false;menu.hidden=false;guide.hidden=true;page.inert=false
    $($('returnGame').hidden?'menuFree':'returnGame').focus({preventScroll:true})
  }
  const launch=(id,map=false)=>{
    inGameHelp=false
    const fresh=id!==null&&(session||strategy.contract.id!==id)
    session=true
    document.body.classList.remove('home')
    page.hidden=true;page.inert=false;strategy.close()
    enter(fresh?id:null,map)
  }
  function openMap(){
    if(session&&!strategy.contract.result)launch(null,true)
    else pick('menuMap')
  }
  function guideFromGame(){
    if(strategy.modal||strategy.survey.large)return
    show();inGameHelp=true;help(true)
  }
  function choose(){
    page.inert=true
    strategy.choose()
    $('backHome').focus({preventScroll:true})
  }
  const restart=strategy.restart
  strategy.restart=id=>active()?launch(id):restart(id)
  $('homeKey').onclick=$('resultHome').onclick=$('backHome').onclick=show
  $('menuMap').onclick=openMap
  $('guideHud').onclick=guideFromGame
  $('returnGame').onclick=()=>launch(null)
  $('menuFree').onclick=()=>pick('menuFree')
  $('menuJobs').onclick=()=>pick('menuJobs')
  $('guideKey').onclick=()=>help(true)
  $('guideBack').onclick=()=>help(false)
  $('audioChoice').onclick=e=>{
    $('sound').click()
    e.currentTarget.setAttribute('aria-pressed',$('sound').getAttribute('aria-pressed'))
    e.currentTarget.blur()
  }
  if(!direct.has('test')&&!direct.has('mode')&&!direct.has('level')||direct.has('cover'))show()
  else session=true
  return e=>{
    if(!active()){
      if(e.code==='Slash'&&!strategy.modal&&!strategy.survey.large){
        e.preventDefault();if(!e.repeat)guideFromGame();return true
      }
      if(e.code!=='Home')return false
      e.preventDefault();if(!e.repeat)show();return true
    }
    if(pending){
      if(e.code==='Escape'||e.code==='Home'){
        e.preventDefault();if(!e.repeat)cancelPick()
      }else if(e.code==='Enter'||e.code==='Space'){
        if(e.repeat)e.preventDefault()
        else if(!campuses.contains(document.activeElement)){e.preventDefault();$('campusEast').click()}
      }
      return true
    }
    if(strategy.modal==='board'){
      if(e.code==='Tab'||e.code==='Escape'||e.code==='Home'){
        e.preventDefault();if(!e.repeat)show();return true
      }
      if(e.code==='Enter'||e.code==='Space')return true
      return false
    }
    if(e.code==='Tab')return true
    if(e.code==='Enter'||e.code==='Space'){
      if(e.repeat)e.preventDefault()
      else if(!document.activeElement?.matches('button,a')){e.preventDefault();if(guide.hidden)pick('menuFree')}
      return true
    }
    if(e.repeat)return true
    if(!guide.hidden){
      if(e.code==='Home')show()
      else if(e.code==='Escape'||e.code==='KeyH'||e.code==='Slash')help(false)
      return true
    }
    if(e.code==='Digit0')pick('menuFree')
    if(e.code==='Digit1')pick('menuJobs')
    if(e.code==='KeyH'||e.code==='Slash')help(true)
    if(e.code==='KeyB')openMap()
    if(e.code==='ArrowDown'||e.code==='ArrowUp'){
      const opts=[...menu.querySelectorAll('button:not([hidden])')]
      const i=opts.indexOf(document.activeElement)
      opts[(i+opts.length+(e.code==='ArrowDown'?1:-1))%opts.length].focus({preventScroll:true})
    }
    return true
  }
}
