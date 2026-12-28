
// Connect each bay to its neighbours only within the same building.
const standing=o=>o?.state==='fixed'
export function connectBays(structure){
  const plates=structure.filter(o=>o.kind==='slab')
  for(const post of structure)if(post.kind==='post')post.caps=[]
  for(const tile of plates)for(const post of tile.pillars)post.caps.push(tile)
  for(const tile of plates){
    const nearby=new Set(tile.pillars.flatMap(p=>p.caps))
    tile.joints=[...nearby].filter(peer=>peer!==tile&&peer.floor===tile.floor&&peer.block===tile.block&&
      peer.pillars.filter(post=>tile.pillars.includes(post)).length===2)
  }
}
function braced(o){
  const [a,b,c,d]=o.pillars
  return (standing(a)&&standing(d))||(standing(b)&&standing(c))
}
function count(items,live=standing){
  let n=0
  for(const v of items)if(live(v))n++
  return n
}
const intact=o=>standing(o)&&braced(o)
export function supported(o){
  // A local floor hole doesn't sever the vertical column. Above a missing
  // column a sound bay can transfer the load to the other three corners.
  if(o.kind==='post'){
    if(!o.floor)return true
    if(!o.bases.some(standing)&&!o.caps.some(standing))return false
    if(standing(o.lower))return true
    return o.bases.some(p=>intact(p)&&count(p.pillars)>=3&&p.hp>.54)||count(o.bases,intact)>=2
  }
  if(o.kind==='slab'){
    if(braced(o))return true
    // A partly intact edge can hang off two independently supported neighbours.
    // Never let two failed plates hold one another up in a cycle.
    const n=count(o.pillars)
    if(n<2||o.hp<.54)return false
    // Two adjacent columns can tie back into one undamaged bay, never a chain
    // held up exclusively by other overhangs.
    return o.joints.some(j=>intact(j)&&count(j.pillars)>=3&&j.hp>.73)
  }
  if(o.kind==='jamb')return standing(o.edge)||standing(o.sill)||standing(o.lintel)
  if(o.kind==='window')return standing(o.sill)||standing(o.lintel)
  if(o.hall)return o.corners.some(standing)
  if(o.stair)return o.corners.some(standing)&&(!o.floor||standing(o.base)||standing(o.top))
  if(o.overhead)return standing(o.top)||o.corners.every(standing)
  const feet=!o.floor||standing(o.base)
  return (feet&&o.corners.some(standing))|| (standing(o.top)&&o.corners.every(standing))
}

// Redistribute the estimated dead load after a joint breaks. All loads are mass
// equivalents (kg). Capacity is a game tuning parameter, not a concrete design code.
export function gravityLoads(structure){
  const plates=[],columns=[]
  let highest=0
  const share=(mass,targets)=>{
    const n=count(targets)
    if(!n||!mass)return
    const delta=mass/n
    for(const t of targets)if(standing(t))t.load+=delta
  }
  for(const o of structure){
    if(!standing(o))continue
    highest=Math.max(highest,o.floor)
    o.load=o.weight
    if(o.kind==='slab')plates.push(o)
    if(o.kind==='post')columns.push(o)
  }
  for(const o of structure)if(standing(o)&&o.corners)share(o.weight,o.corners)
  for(let f=highest;f>=0;f--){
    for(const slab of plates)if(slab.floor===f)share(slab.load,slab.pillars)
    for(const post of columns)if(post.floor===f){
      const axial=standing(post.lower)?(post.bases.some(standing)?.9:1):0
      if(axial)post.lower.load+=post.load*axial
      if(axial<1)share(post.load*(1-axial),post.bases)
    }
  }
  return columns
}
