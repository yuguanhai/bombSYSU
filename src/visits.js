// Compiled only into the Pages distribution. Each document writes the latest
// totals for one visit, so a retry or a delayed snapshot cannot add another PV.
export function visitStats(endpoint){
  if(location.origin!=='https://yuguanhai.github.io'||!/^\/bombSYSU\/(index\.html)?$/.test(location.pathname)||
    navigator.globalPrivacyControl||navigator.doNotTrack==='1'||!crypto.randomUUID)return null
  const key='bombsysu.metrics.v1',day=86400000
  let profile=null,game=null,round=null,ended=false,clock=performance.now(),elapsed=0,seq=0
  let data
  // Keep previous refusals and the author's opt-out across releases.
  try{
    profile=JSON.parse(localStorage.getItem(key))
    if(profile?.owner||profile?.off)return null
    if(!profile?.id||!(Date.now()-profile.since<day*90)){
      profile={id:crypto.randomUUID(),since:Date.now()}
      localStorage.setItem(key,JSON.stringify(profile))
    }
  }catch{return null}
  const origin=()=>{
    let host=''
    try{host=new URL(document.referrer).hostname}catch{}
    if(!host)return 'direct'
    if(/(^|\.)github(\.com|\.io)$/.test(host))return 'github'
    if(/(^|\.)(bilibili\.com|b23\.tv)$/.test(host))return 'bili'
    if(/(^|\.)(baidu\.com|bing\.com|google\.com|sogou\.com)$/.test(host))return 'search'
    if(/(^|\.)weixin\.qq\.com$/.test(host))return 'wechat'
    return 'other'
  }
  const send=()=>{
    if(!data)return
    // An owner exclusion in a second tab also applies to a restored page.
    try{
      const current=JSON.parse(localStorage.getItem(key))
      if(current?.id!==profile.id||current.off||current.owner){data=null;return}
    }catch{data=null;return}
    data.n=++seq
    data.seconds=Math.floor(elapsed/1000)
    try{fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain'},mode:'cors',credentials:'omit',
      referrerPolicy:'no-referrer',keepalive:true,body:JSON.stringify(data)}).catch(()=>{})}catch{}
  }
  data={page:crypto.randomUUID(),device:profile.id,source:origin(),screen:Math.min(screen.width,screen.height)<600?'small':matchMedia('(pointer:coarse)').matches?'tablet':'desktop',
    state:game?'ready':'loading',starts:Array(7).fill(0),wins:Array(7).fill(0),losses:Array(7).fill(0)}
  send()
  function start(c){
    if(!data||round===c)return
    round=c;ended=false;data.starts[c.spec.number]++;send()
  }
  function finish(c){
    if(!data||ended||round!==c||!c.result)return
    ended=true;data[c.result.failed?'losses':'wins'][c.spec.number]++;send()
  }
  function sample(){
    const now=performance.now()
    if(data&&game&&!game.modal&&!game.survey.large&&!document.hidden&&!game.contract.result){
      start(game.contract)
      elapsed+=Math.min(1500,now-clock)
    }
    clock=now
  }
  setInterval(sample,1000)
  setInterval(()=>{if(data&&!document.hidden)send()},60000)
  document.addEventListener('visibilitychange',()=>{clock=performance.now();send()})
  window.addEventListener('pagehide',send)
  window.addEventListener('storage',e=>{
    if(e.key===key||e.key===null)data=null
  })
  return {ready(s){game=s;if(data){data.state='ready';send()}},failed(){if(data){data.state='error';send()}},start,finish}
}
