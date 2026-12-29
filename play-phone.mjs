// Run explicitly. Serve just the built game on one private interface while
// the console is open. No access to the source tree or directory listings.
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {randomBytes} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
import {once} from 'node:events'

const local=/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/
const adapters=Object.entries(networkInterfaces()).flatMap(([name,items])=>
  items.filter(i=>!i.internal&&i.family==='IPv4'&&local.test(i.address)).map(i=>({
    address:i.address,rank:/wi[- ]?fi|wlan|无线/i.test(name)?0:/virtual|vmware|vethernet|docker|vpn|wsl|tun/i.test(name)?2:1
  }))).sort((a,b)=>a.rank-b.rank)
const check=process.argv.includes('--check')
const host=check?'127.0.0.1':adapters[0]?.address
if(!host){
  console.error('没有找到局域网地址。请先把电脑和手机连到同一个 Wi-Fi，再重新打开。')
  process.exit(1)
}
const game=await readFile(new URL('./index.html',import.meta.url))
const route='/'+randomBytes(16).toString('base64url')
const server=createServer((req,res)=>{
  const peer=req.socket.remoteAddress
  if((req.method!=='GET'&&req.method!=='HEAD')||req.url!==route||!(local.test(peer)||check&&peer===host)){
    res.writeHead(404).end();return
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':game.length,
    'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'})
  res.end(req.method==='GET'?game:undefined)
})
if(check){
  server.listen(0,host)
}else{
  server.listen(43891,host)
}
try{await once(server,'listening')}
catch(e){
  console.error(e.code==='EADDRINUSE'?'试玩窗口已打开或端口已被占用，请关闭旧窗口后再试。':'启动失败，请检查局域网连接。')
  process.exit(1)
}
const address='http://'+host+':'+server.address().port
const link=address+route
const require=createRequire(import.meta.url)
let qr
for(const location of ['qrcode-terminal',join(dirname(process.execPath),'node_modules/npm/node_modules/qrcode-terminal')]){
  try{qr=require(location);break}catch{}
}
if(check){
  try{
    const {default:assert}=await import('node:assert/strict')
    const res=await fetch(link)
    assert.equal(res.status,200)
    assert(game.equals(Buffer.from(await res.arrayBuffer())))
    for(const file of ['/','/.git/config','/src/game.js','/index.html'])assert.equal((await fetch(address+file)).status,404)
    assert.equal((await fetch(link,{method:'POST'})).status,404)
    if(qr)qr.generate(link,{small:true},s=>assert(s.length>200))
    console.log('Local phone entry checked. Terminal QR available:',!!qr)
  }finally{server.close()}
}else{
  console.log('\n  《我把中山大学拆了》   手机试玩\n')
  console.log('  手机和电脑连同一个 Wi-Fi，用手机浏览器打开下方地址。')
  console.log('  关闭此窗口即停止提供游戏，请勿转发本次链接。\n')
  if(qr)qr.generate(link,{small:true})
  console.log('\n  '+link+'\n')
}
