export const equipment=[
  {name:'火箭炮',range:180,interval:1.3,hint:'Q 普通弹 / 高爆弹 · C 联动起爆'},
  {name:'小锤',range:3.5,interval:.46,hint:'近距离单件破拆 · 左键横挥，右键下砸，滚轮调力度'},
  {name:'引力钩',range:45,interval:.77,hint:'把命中的构件拉向自己 · 射程 45 米'},
  {name:'猛锤',range:4.2,interval:.84,hint:'重击震碎周边构件 · 左键横挥，右键下砸，滚轮调力度'},
  {name:'对地导弹',range:220,interval:.84,freeOnly:true,hint:'对准楼体或地面 · 左键召唤 · 长按连续标记'}
]
export const hammer=id=>id===1||id===3
export function useTool(s,id,eye,dir,muzzle,force){
  const {range}=equipment[id],hit=s.aim(eye,dir,range)
  const impact=eye.clone().addScaledVector(dir,hit?.timeOfImpact??range)
  const o=hit&&s.actors.get(hit.collider.handle)
  const street=hit&&!o&&s.scenery?.at?.(hit.collider)
  const furnishing=hit&&!o&&s.rooms?.colliders.get(hit.collider.handle)
  const material=o?.kind==='window'||/glass/i.test(o?.finish)?'glass':
    street?.kind==='tree'||street?.kind==='bench'||furnishing&&!furnishing.tread?'wood':
    street||o?.finish==='metal'?'metal':!o&&hit?.normal.y>.58?'tile':'stone'
  const prop=hit&&!o&&(s.scenery?.direct(hit.collider,eye,id===3)||s.rooms?.direct(hit.collider,eye,id===3,force,id===2)||hammer(id)&&hit.normal.y>.58&&s.excavation?.hit(impact,0,force*(id===3?1.75:.78)))
  s.fx.tool(id,muzzle,impact,!!(o||prop),force,material,hit?.normal)
  s.shots++
  if(!hit)return hammer(id)?'靠近至 '+range+' 米内再挥锤':'超出射程或未命中'
  if(prop){s.hits++;s.lastImpactTime=s.time;return}
  if(!o)return '未击中建筑构件'
  s.lastImpactTime=s.time;s.hits++
  if(hammer(id)){
    const strong=id===3
    if(strong){
      const center=impact.clone().addScaledVector(dir,.35),r=2.65+force*1.48
      for(const part of s.structure){
        if(part===o||part.state!=='fixed')continue
        const d=s.distance(center,part)
        if(d>r)continue
        const energy=force*(1-d/r)**1.46
        part.hp-=energy*2.65;s.revision++;s.dirty=true
        s.mark(part)
        if(part.hp<=0)s.release(part,impact,.42+energy*.63,'hammer')
      }
      for(const piece of s.dynamic)if(s.distance(center,piece)<r*.78)s.push(piece,eye,.9*force)
    }
    const energy=(strong?1.3:.64)*force
    if(o.state==='fixed')s.release(o,impact,energy,'hammer')
    else if(o.kind!=='chunk')s.fracture(o,impact,energy*.62)
    else s.push(o,eye,energy)
    return
  }
  if(o.state==='fixed'){
    o.tug=eye.clone().sub(o.p).normalize().multiplyScalar(10.5);o.tug.y+=2.3
    s.release(o,null,0,'hook')
  }
  if(o.body){
    const pull=eye.clone().sub(o.p).normalize().multiplyScalar(11)
    pull.y+=2.3
    o.body.setLinvel(pull,true)
    o.body.setAngvel({x:1,y:.7,z:-1},true)
  }
}
