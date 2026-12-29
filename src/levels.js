import {plotBase} from './elevations.js'
import data from '../assets/campus.json'
import {gezhiPlots} from './gezhi.js'
export const terrain={...data,buildings:gezhiPlots(data.buildings)}
const titles={40:'行政会议中心 · 连廊',10:'游泳馆',102:'计算机学院 · 兰园1号A座',103:'药学院 · 兰园1号B座',36:'兰园5号楼B座',38:'国家超级计算广州中心',14:'公教北翼楼',15:'公教西二翼楼',16:'公教西三翼楼',17:'公教南翼楼',1:'南门岗亭',3:'至善园11号楼 · 南餐厅',4:'明德园11号楼 · 北餐厅'}
// Corrections apply before generating the static view, the structural bays,
// the room plans and the HUD. Keep both ends of each laboratory link level.
const labBlocks=new Set([48,49,50,60,61,62,63,64,102,103])
export const buildings=terrain.buildings.map((plot,id)=>{
  const b={...plot,levels:id===10?2:labBlocks.has(id)?5:plot.levels}
  const xs=b.rings[0].map(p=>p[0]),zs=b.rings[0].map(p=>p[1])
  const l=Math.min(...xs),r=Math.max(...xs),u=Math.min(...zs),d=Math.max(...zs)
  const H=b.osm===1388507280?28.53/b.levels:id===100?5.8:id===10?4.8:b.kind==='dormitory'?3.28:4.05
  const high=id===0?11.4:b.levels*H
  return {...b,id,ground:plotBase(id),cx:(l+r)/2,cz:(u+d)/2,w:r-l,d:d-u,h:high,H,name:titles[id]||b.name}
})
const jobs=[
  ['南门小站',[1],[-64,309],2.2,12500,81,1.4],
  ['公教南翼',[17],[35,-82],6.9,28500,85,2.1],
  ['连廊两侧',[14,16],[44.7,-209],7.6,52000,88,2.2],
  ['公教东侧',[33],[100,-44],9.6,83000,91,3.1],
  ['跨区作业',[30,8],[111,-284],9.2,135000,92,2.5],
  ['中轴广场',[100],[-7,-93],20.5,218000,93,3.2]
]
export const sandbox=jobs.length,finalStage=sandbox-1
export const levels=jobs.map(([name,targets,spawn,look,fee,damage,height],id)=>{
  const target=buildings[targets[0]]
  return {id,name,targets,spawn,look:look+target.ground,fee,damage,height,number:id+1,city:true,limit:15,
    focus:[target.cx,target.cz],type:targets.map(i=>buildings[i].name).join('、'),
    task:(targets.length>1?'每栋':'')+'残高 ≤ '+height.toFixed(1)+' m 或 损毁 ≥ '+damage+'%'}
})
levels.push({id:sandbox,name:'自由模式',free:true,spawn:[-9,-103],focus:[-9,-19],look:15.8,number:0,targets:[],type:'东校园全图',task:'不限弹药 · 长按连续使用',height:0,damage:100})
export function initialLevel(search){
  const q=new URLSearchParams(search)
  if(q.get('mode')==='free'||!q.has('level')&&!q.has('test')&&q.get('mode')!=='mission')return sandbox
  return levels[Number(q.get('level'))-1]?.id??0
}
export const distance=(b,x,z)=>Math.hypot(Math.max(0,Math.abs(b.cx-x)-b.w/2),Math.max(0,Math.abs(b.cz-z)-b.d/2))
