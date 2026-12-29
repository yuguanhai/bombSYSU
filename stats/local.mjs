import {PGlite} from '@electric-sql/pglite'
import {join,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createServer} from 'node:http'
import {stat,readFile,writeFile,mkdir} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {store} from './lib/store.js'
import {handler} from './lib/handler.js'

const root=dirname(fileURLToPath(import.meta.url))
const access={'/':['index.html','text/html'],'/ui.js':['ui.js','text/javascript'],'/ui.css':['ui.css','text/css']}
export async function local({password,port=0,folder}){
  const pg=await PGlite.create(folder)
  const db=store(async(text,params)=>(await pg.query(text,params)).rows)
  const api=handler(db,password,{local:true})
  const app=createServer(async(req,res)=>{
    if(!['localhost:'+app.address().port,'127.0.0.1:'+app.address().port].includes(req.headers.host)){res.writeHead(403).end();return}
    const path=req.url.split('?')[0]
    if(path==='/api/stats')return api(req,res)
    if(req.method!=='GET'||!Object.hasOwn(access,path)){res.writeHead(404).end();return}
    const [filename,type]=access[path]
    const file=await readFile(join(root,'public',filename))
    res.writeHead(200,{'Cache-Control':'no-store','Content-Type':type+'; charset=utf-8','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}).end(file)
  })
  app.listen(port,'127.0.0.1')
  await once(app,'listening')
  return {app,pg,url:'http://127.0.0.1:'+app.address().port,close:async()=>{app.close();await pg.close()}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const folder=join(root,'.local')
  await mkdir(folder,{recursive:true})
  const pass=join(folder,'dashboard.key')
  if(!await stat(pass).catch(()=>null))await writeFile(pass,randomBytes(24).toString('base64url'),{mode:0o600,flag:'wx'})
  const server=await local({password:(await readFile(pass,'utf8')).trim(),port:43921,folder:join(folder,'db')})
  console.log('本地统计后台  '+server.url)
  console.log('本机密码文件  '+pass)
  console.log('关闭窗口会停止服务，数据库留在本机。')
  process.once('SIGINT',()=>server.close())
}
