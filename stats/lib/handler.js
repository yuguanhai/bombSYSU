import {createHmac,timingSafeEqual,randomBytes} from 'node:crypto'

const publicOrigin='https://yuguanhai.github.io'
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const count=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
function valid(v){
  if(!v||typeof v!=='object'||!['loading','ready','error'].includes(v.state))return false
  if(!['desktop','small','tablet'].includes(v.screen)||!['github','bili','wechat','search','direct','other'].includes(v.source))return false
  if(!['device','page'].every(k=>typeof v[k]==='string'&&uuid.test(v[k]))||!count(v.n,1000000)||!count(v.seconds,7776000))return false
  if(!['starts','wins','losses'].every(k=>Array.isArray(v[k])&&v[k].length===7&&v[k].every(z=>count(z,5000))))return false
  return !v.wins[0]&&!v.losses[0]&&v.starts.every((n,i)=>v.wins[i]+v.losses[i]<=n)
}
function platform(ua){
  return [
    /MicroMessenger/i.test(ua)?'微信':/Edg/i.test(ua)?'Edge':/Firefox|FxiOS/i.test(ua)?'Firefox':/Chrome|CriOS/i.test(ua)?'Chrome':/Safari/i.test(ua)?'Safari':'其他',
    /Android/i.test(ua)?'Android':/iPhone|iPad|iPod/i.test(ua)?'iOS':/Windows/i.test(ua)?'Windows':/Macintosh/i.test(ua)?'macOS':/Linux/i.test(ua)?'Linux':'其他'
  ]
}
async function read(req){
  if(Number(req.headers['content-length'])>1600)return null
  try{
    if(req.body&&typeof req.body==='object'&&!Buffer.isBuffer(req.body))return req.body
    let raw=req.body?.toString()||''
    if(!raw)for await(const chunk of req){raw+=chunk;if(raw.length>1600)return null}
    return raw.length<=1600?JSON.parse(raw):null
  }catch{return null}
}
export function handler(db,password,{local=false}={}){
  const name=local?'local_stats':'__Host-bombstats'
  const sign=value=>createHmac('sha256',password).update(value).digest('hex')
  const equal=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
  function session(cookie){
    const token=cookie.split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1)
    if(!token||!/^\d{13}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(token))return false
    const [expiry,nonce,sig]=token.split('.')
    return Number(expiry)>Date.now()&&equal(sig,sign('session:'+expiry+'.'+nonce))
  }
  return async(req,res)=>{
    const h=req.headers,method=req.method,origin=h.origin
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Vary','Origin')
    const send=(code,value)=>{
      res.statusCode=code
      res.setHeader('Content-Type','application/json; charset=utf-8')
      res.end(value?JSON.stringify(value):undefined)
    }
    if(!password||password.length<20||!db)return send(503)
    const ip=(local?req.socket.remoteAddress:h['x-forwarded-for']||'').split(',')[0].trim()
    const key=kind=>sign([kind,Math.floor(Date.now()/86400000),ip].join('/'))
    try{
      if(origin===publicOrigin){
        res.setHeader('Access-Control-Allow-Origin',publicOrigin)
        if(method!=='POST'||!/^text\/plain(;|$)/i.test(h['content-type']||''))return send(405)
        const v=await read(req)
        if(!valid(v))return send(400)
        if(h.dnt==='1'||h['sec-gpc']==='1'||/bot\b|spider|crawler/i.test(h['user-agent']||''))return send(204)
        if(!await db.allowed(key('write'),1200))return send(429)
        const country=local?'':h['x-vercel-ip-country']||''
        await db.visit(v,sign('device:'+v.device),...platform(h['user-agent']||''),/^[A-Z]{2}$/.test(country)?country:'ZZ')
        return send(204)
      }
      if(origin&&origin!==(local?'http://':'https://')+h.host)return send(403)
      if(h['sec-fetch-site']&&h['sec-fetch-site']!=='same-origin')return send(403)
      if(method==='POST'){
        if(!origin||!/^application\/json(;|$)/i.test(h['content-type']||''))return send(403)
        const body=await read(req)
        const cookie=(token,age)=>res.setHeader('Set-Cookie',name+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(local?'':'; Secure'))
        if(body?.logout===true){cookie('',0);return send(204)}
        if(typeof body?.password!=='string')return send(400)
        if(!await db.allowed(key('login'),10))return send(429)
        if(!equal(sign('login:'+body.password),sign('login:'+password)))return send(401)
        const head=(Date.now()+8*3600000)+'.'+randomBytes(16).toString('hex')
        cookie(head+'.'+sign('session:'+head),8*3600)
        return send(204)
      }
      if(method!=='GET')return send(405)
      if(!session(h.cookie||''))return send(401)
      const days=Number(new URL(req.url,'https://local.invalid').searchParams.get('days')||7)
      if(![1,7,30,90].includes(days))return send(400)
      return send(200,{...await db.report(days),local})
    }catch{return send(503)}
  }
}
