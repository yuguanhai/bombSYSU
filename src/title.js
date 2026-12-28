import hero from '../assets/title.webp'
import {sandbox} from './levels.js'

const $=id=>document.getElementById(id)
export function titleScreen(strategy,enter){
  const page=$('titleScreen'),guide=$('manual'),menu=$('mainMenu')
  const direct=new URLSearchParams(location.search)
  let session=false
  const active=()=>!page.hidden
  const help=on=>{
    guide.hidden=!on
    menu.hidden=on
    if(on){guide.scrollTop=0;$('guideBack').focus({preventScroll:true})}
    else $('guideKey').focus({preventScroll:true})
  }
  function show(){
    strategy.pause();strategy.close();strategy.map(false)
    $('ui').hidden=true
    strategy.modal='cover'
    $('returnGame').hidden=!session||!!strategy.contract.result
    $('jobCount').textContent=strategy.bestCount+' / '+sandbox
    $('audioChoice').setAttribute('aria-pressed',String($('sound').getAttribute('aria-pressed')==='true'))
    document.body.classList.add('home')
    if(!$('titleArt').hasAttribute('src'))$('titleArt').src=hero
    page.hidden=false;menu.hidden=false;guide.hidden=true;page.inert=false
    $('menuFree').focus({preventScroll:true})
  }
  const launch=id=>{
    const fresh=id!==null&&(session||strategy.contract.id!==id)
    session=true
    document.body.classList.remove('home')
    page.hidden=true;page.inert=false;strategy.close()
    enter(fresh?id:null)
  }
  function choose(){
    page.inert=true
    strategy.choose()
    $('backHome').focus({preventScroll:true})
  }
  const restart=strategy.restart
  strategy.restart=id=>active()?launch(id):restart(id)
  $('backHome').onclick=show
  $('returnGame').onclick=()=>launch(null)
  $('menuFree').onclick=()=>launch(sandbox)
  $('menuJobs').onclick=choose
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
      if(e.code!=='Home')return false
      e.preventDefault();if(!e.repeat)show();return true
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
      else if(document.activeElement?.tagName!=='BUTTON'){e.preventDefault();if(guide.hidden)launch(sandbox)}
      return true
    }
    if(e.repeat)return true
    if(!guide.hidden){
      if(e.code==='Escape'||e.code==='KeyH')help(false)
      return true
    }
    if(e.code==='Digit0')launch(sandbox)
    if(e.code==='Digit1')choose()
    if(e.code==='KeyH')help(true)
    if(e.code==='ArrowDown'||e.code==='ArrowUp'){
      const opts=[...menu.querySelectorAll('button:not([hidden])')]
      const i=opts.indexOf(document.activeElement)
      opts[(i+opts.length+(e.code==='ArrowDown'?1:-1))%opts.length].focus({preventScroll:true})
    }
    return true
  }
}
