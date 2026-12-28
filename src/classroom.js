// Teaching bays use a single focal wall. Seats face the same board with
// a clear longitudinal aisle. Deeper bays alternate level and raked seating.
export function classroom(b,f,w,d,bay){
  if(!((b.id>=13&&b.id<=35&&b.name.includes('教'))||b.id===51)||w<6.08||d<5.21)return
  const tiered=d>=6.14&&(Math.floor(bay% b.cells.length/2)+f)%3===1
  const count=Math.max(2,Math.min(6,Math.floor((d-2.27)/1.035)))
  const pitch=(d-2.26)/count,front=-d/2+.71,items=[]
  items.push({shape:'blackboard',x:0,z:front,w:Math.min(w*.62,3.69),h:2.48,d:1.22,yaw:0,tint:0xffffff})
  for(let row=0;row<count;row++){
    const z=2.02-d/2+pitch*(row+.5),rise=tiered?row*.194:0
    if(rise)items.push({shape:'riser',x:0,z,w:w-.57,h:rise,d:pitch+.002,yaw:0})
    for(const side of [-1,1]){
      items.push({shape:'classPair',x:side*w*.254,z,w:Math.min(w*.285,2.06),h:.984,d:Math.min(pitch-.072,1.03),yaw:0,rise,tint:tiered?0xfff1d5:0xf8fffc})
    }
  }
  items.tiered=tiered
  return items
}
export const teachingKey=(bay,j)=>-(bay*32+j+1)
