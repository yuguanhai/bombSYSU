const $=id=>document.getElementById(id)
const num=n=>n.toLocaleString('zh-CN')
const pct=(a,b)=>b?(100*a/b).toFixed(1).replace(/\.0$/,'')+'%':'—'
const time=n=>Math.floor(n/60)+'分'+String(Math.floor(n%60)).padStart(2,'0')+'秒'
const labels=['自由模式','南门小站','公教南翼','连廊两侧','公教东侧','跨区作业','中轴广场']
const names={github:'GitHub',bili:'哔哩哔哩',wechat:'微信',search:'搜索引擎',direct:'直接访问或未知',other:'其他网站',desktop:'桌面',small:'小屏设备',tablet:'大屏触控'}
const regions=new Intl.DisplayNames(['zh-CN'],{type:'region'})
let days=7,info=null,busy=false,generation=0
function node(tag,text,parent,cls){
  const e=document.createElement(tag)
  if(cls)e.className=cls
  if(text!=null)e.textContent=text
  parent.append(e)
  return e
}
function gate(text=''){
  generation++;info=null
  $('app').hidden=true;$('gate').hidden=false
  $('error').textContent=text;$('password').value=''
  for(const id of ['kpis','chart','funnel','levels','bars','free','active','time','message','fail'])$(id).replaceChildren()
  $('password').focus()
}
const post=data=>fetch('/api/stats',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
$('login').onsubmit=async e=>{
  e.preventDefault();$('submit').disabled=true
  try{
    const res=await post({password:$('password').value})
    $('password').value=''
    if(res.ok){
      // GitHub Pages must write the exclusion in a first-party context.
      // A third-party cookie or embedded frame would fail in private browsers.
      if(location.origin==='https://bombsysu-stats.vercel.app'){
        location.replace($('owner').querySelector('a').href)
        return
      }
      await update()
    }
    else gate(res.status===429?'尝试次数过多，请稍后再试':res.status===401?'密码不正确，请重新输入':'服务尚未就绪，请稍后重试')
  }catch{gate('连接失败，请重试')}
  finally{$('submit').disabled=false}
}
$('logout').onclick=async()=>{
  try{if((await post({logout:true})).ok){gate();return}}catch{}
  $('message').textContent='退出失败，请检查网络后重试。'
}
async function update(){
  if(busy)return
  busy=true
  const id=++generation
  $('refresh').disabled=true
  try{
    const r=await fetch('/api/stats?days='+days,{cache:'no-store'})
    if(id!==generation)return
    if(r.status===401){gate();return}
    if(!r.ok)throw Error()
    const rows=await r.json()
    if(id!==generation)return
    info=rows
    $('owner').hidden=rows.local
    if(location.hash==='#excluded'||location.hash==='#storage-error'){
      $('ownerStatus').textContent=location.hash==='#excluded'?'已排除此浏览器的游戏访问。':'无法保存排除设置，请允许 GitHub Pages 使用本地存储。'
      history.replaceState(null,'',location.pathname)
    }
    $('gate').hidden=true;$('app').hidden=false
    draw()
  }catch{
    if(!info)gate('统计服务未就绪，请检查数据库连接。')
    else $('message').textContent='本次刷新失败，当前显示上次查询结果。'
  }finally{busy=false;$('refresh').disabled=false}
}
$('ranges').onclick=e=>{
  if(!busy&&e.target.dataset.d){days=Number(e.target.dataset.d);update()}
}
$('refresh').onclick=update
$('group').onchange=distribution
function meter(id,label,n,total){
  const m=node('div',null,$(id),'meter')
  const head=node('div',null,m,'row')
  node('b',label,head)
  node('span',num(n)+'　'+pct(n,total),head)
  const prog=node('progress',null,m)
  prog.max=total||1;prog.value=n
}
function distribution(){
  $('bars').replaceChildren()
  const group=$('group').value
  for(const item of info.groups.filter(g=>g.kind===group)){
    const label=group==='country'?(item.label==='ZZ'?'未知地区':regions.of(item.label)):(names[item.label]||item.label)
    meter('bars',label,item.total,info.pv)
  }
  if(!$('bars').children.length)node('small','所选时段暂无数据。',$('bars'))
}
function plot(){
  const box=$('chart')
  box.replaceChildren()
  const a=info.daily,w=Math.max(220,box.clientWidth),h=box.clientHeight
  const l=38,r=w-18,top=16,b=h-26
  const x=i=>a.length===1?(l+r)/2:l+(r-l)*i/(a.length-1)
  const step=Math.max(1,Math.ceil(Math.max(...a.map(t=>t.pv))/4))
  const y=v=>b-(b-top)*v/(step*4)
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 '+w+' '+h)
  box.append(svg)
  const add=(tag,attrs,text)=>{
    const el=document.createElementNS(svg.namespaceURI,tag)
    for(const k in attrs)el.setAttribute(k,attrs[k])
    if(text!==undefined)el.textContent=text
    svg.append(el);return el
  }
  for(let i=0;i<5;i++){
    const n=i*step
    add('path',{d:'M'+l+' '+y(n)+'H'+r,stroke:'#e3ebeb'})
    add('text',{x:l-7,y:y(n)+4,'text-anchor':'end'},n>9999?(n/10000).toFixed(1)+'万':n)
  }
  const ticks=Math.min(a.length,Math.max(2,Math.floor((r-l)/52)))
  for(let j=0;j<ticks;j++){
    const i=ticks===1?0:Math.round(j*(a.length-1)/(ticks-1))
    add('text',{x:x(i),y:h-4,'text-anchor':'middle'},a[i].day.slice(5).replace('-','/'))
  }
  for(const [key,color] of [['pv','#00856d'],['uv','#4280d6']]){
    const path=a.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p[key])).join(' ')
    if(key==='pv')add('path',{d:path+'V'+b+'H'+x(0)+'Z',fill:'#09847413'})
    add('path',{d:path,fill:'none',stroke:color,'stroke-width':2.5,'stroke-linejoin':'round'})
    if(a.length<16)for(const [i,p] of a.entries())add('circle',{cx:x(i),cy:y(p[key]),r:3.4,fill:color,stroke:'white'})
  }
  const mark=add('path',{stroke:'#648078','stroke-dasharray':'4 4'})
  const tip=node('output',null,box);tip.hidden=true
  svg.onpointermove=svg.onpointerdown=e=>{
    const pos=e.clientX-svg.getBoundingClientRect().left
    const i=Math.round(Math.max(0,Math.min(1,(pos-l)/(r-l)))*(a.length-1))
    const t=a[i]
    mark.setAttribute('d','M'+x(i)+' '+top+'V'+b)
    tip.textContent=t.day+'\n浏览量　'+num(t.pv)+'\n访客　　'+num(t.uv)+'\n开玩　　'+num(t.plays)
    tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)+12))+'px'
  }
  svg.onpointerleave=()=>{tip.hidden=true;mark.removeAttribute('d')}
}
function draw(){
  const v=info
  for(const b of $('ranges').children)b.classList.toggle('chosen',+b.dataset.d===v.daily.length)
  $('platform').textContent=v.local?'本地验证':'GitHub Pages'
  $('active').textContent=num(v.active)
  $('time').textContent='更新于 '+new Date(v.time).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})+' 北京时间'
  $('message').textContent=v.local?'本机独立数据库，仅用于联调，未接入线上访客。':v.pv?'':'所选时段还没有收到访问记录。'
  $('kpis').replaceChildren()
  for(const [title,value,desc] of [
    ['页面浏览量',num(v.pv),'每次打开页面计一次'],
    ['去重访客',num(v.uv),'所选时间内去重'],
    ['开玩人数',num(v.players),'访客转化率　'+pct(v.players,v.uv)],
    ['平均游玩时长',v.plays?time(v.seconds/v.plays):'—','按已开玩的访问计算']
  ]){
    const el=node('article',title,$('kpis'))
    node('strong',value,el);node('small',desc,el)
  }
  $('funnel').replaceChildren()
  for(const [label,n] of [['打开页面',v.pv],['加载完成',v.ready],['开始游玩',v.plays]])meter('funnel',label,n,v.pv)
  $('fail').textContent='启动失败 '+num(v.failed)+' 次  ·  未确认结果 '+num(v.pv-v.ready-v.failed)+' 次'
  $('free').textContent='自由模式　'+num(v.modes[0].starts)+' 局'
  $('levels').replaceChildren()
  const table=node('table',null,$('levels')),head=node('tr',null,table)
  for(const title of ['任务','开局','通关','失败','通关率'])node('th',title,head)
  for(const m of v.modes.slice(1)){
    const row=node('tr',null,table)
    for(const text of ['0'+m.id+'　'+labels[m.id],m.starts,m.wins,m.losses,pct(m.wins,m.starts)])node('td',text,row)
  }
  distribution();plot()
}
$('csv').onclick=()=>{
  if(!info)return
  const lines=['日期,浏览量,去重访客,开始游玩的访问,游玩秒数',...info.daily.map(d=>[d.day,d.pv,d.uv,d.plays,d.seconds].join(',')),
    '','模式,开局,通关,失败',...info.modes.map(m=>[labels[m.id],m.starts,m.wins,m.losses].join(','))]
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}))
  link.download='bombSYSU-'+info.daily[0].day+'_'+info.daily.at(-1).day+'.csv'
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
window.onresize=()=>{if(info)plot()}
setInterval(()=>{if(info&&!document.hidden)update()},60000)
update()
