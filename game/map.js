'use strict'
;(() => {
  const {W,H,x,y,dist,axes,dirs} = Mochi

  // Flood fill also provides a first step for chase and food searches.
  function search(start,pass,goal,steps=dirs){
    const first=new Map([[start,0]])
    for(const [p,d] of first){
      if(goal?.(p)) return d
      for(const a of steps){
        const q=p+a
        if(!first.has(q)&&pass(q,p)) first.set(q,d||a)
      }
    }
    return goal ? 0 : new Set(first.keys())
  }

  function generateTwinHall(g){
    const tiles=Array.from({length:W*H},(_,p)=>x(p)&&x(p)<W-1&&y(p)&&y(p)<H-1?'#':'X')
    const rooms=[],room=Array(W*H).fill(-1)
    // Two half-floor medium halls (14x17 = 238 tiles each) separated by a 5-tile stone wall.
    const specs=[[2,3,14,17],[21,3,14,17]]
    specs.forEach(([l,t,w,h],i)=>{
      const cells=[]
      for(let a=l;a<l+w;a++)for(let b=t;b<t+h;b++){
        const p=b*W+a
        room[p]=i;tiles[p]='.';cells.push(p)
      }
      rooms.push({cells,mid:l+Math.floor(w/2)+W*(t+Math.floor(h/2))})
    })
    // Connect the two medium halls with 2-3 corridors so players have tactical options.
    const ys=[5+g.int(4),14+g.int(4)]
    if(g.random()<.5)ys.push(11)
    for(const cy of ys)for(let cx=15;cx<=21;cx++)tiles[cy*W+cx]='.'
    const start=(2+4+g.int(4))+W*(3+6+g.int(5))
    const stairs=(21+6+g.int(5))+W*(3+5+g.int(7))
    tiles[stairs]='>'
    // Light tactical terrain away from doorways, start and stairs.
    const open=rooms.map((r,i)=>g.shuffle(r.cells.filter(p=>tiles[p]==='.'&&
      dist(p,start)>3&&dist(p,stairs)>3&&axes.every(d=>room[p+d]===i))))
    for(const [ri,mirrors,spikes] of [[0,1,2],[1,2,3]]){
      for(let k=0;k<mirrors&&open[ri].length;k++)tiles[open[ri].pop()]='*'
      for(let k=0;k<spikes&&open[ri].length;k++)tiles[open[ri].pop()]='^'
    }
    const flip=(g.state>>>16)&3
    const project=p=>(flip&1?W-1-x(p):x(p))+W*(flip&2?H-1-y(p):y(p))
    const map={
      tiles:tiles.map((_,p)=>tiles[project(p)]),room:room.map((_,p)=>room[project(p)]),
      rooms:rooms.map(r=>({mid:project(r.mid),cells:r.cells.map(project)})),
      start:project(start),stairs:project(stairs),island:[],springs:[],home:null,shop:null
    }
    map.ground=search(map.start,p=>'.>'.includes(map.tiles[p]),null,axes)
    if(!map.ground.has(map.stairs)||map.rooms.some(r=>!r.cells.some(p=>map.ground.has(p))))return null
    return map
  }

  function generate(g,def){
    if(def.twinHall)return generateTwinHall(g)
    const tiles=Array.from({length:W*H},(_,p)=>x(p)&&x(p)<W-1&&y(p)&&y(p)<H-1?'#':'X')
    const {island:treasure,home:dwelling,shop:hasShop}=g.draws
    const shopRoom=hasShop?g.pick(dwelling?[1,2]:[1,2,3]):-1
    const rooms=[],room=Array(W*H).fill(-1)
    for(let i=0;i<6;i++){
      const island=treasure&&i===4,house=dwelling&&i===3,isShop=i===shopRoom
      const w=house?7:island?10:isShop?8+g.int(2):7+g.int(4), h=house?7:island?9:isShop?7+g.int(2):6+g.int(4)
      const l=2+i%3*12+g.int(11-w), t=2+Math.floor(i/3)*11+g.int(10-h)
      const cells=[]
      for(let a=l;a<l+w;a++) for(let b=t;b<t+h;b++){
        const p=b*W+a
        room[p]=i; tiles[p]='.';cells.push(p)
      }
      rooms.push({cells,mid:l+Math.floor(w/2)+W*(t+Math.floor(h/2))})
    }
    const line=(a,b,d)=>{for(let p=a;;p+=d){tiles[p]='.';if(p===b)break}}
    // Random spanning tree plus occasional loops. Bend between the rooms.
    const groups=rooms.map((_,i)=>i)
    for(const [a,b] of g.shuffle([[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]])){
      if(groups[a]===groups[b]&&g.random()<0.55) continue
      const old=groups[b]
      groups.forEach((v,i)=>{if(v===old) groups[i]=groups[a]})
      const p=rooms[a].mid,q=rooms[b].mid,d=b-a===1?1:W
      const bend=d===1?12*(a%3+1):11
      const u=d===1?p-x(p)+bend:bend*W+x(p),v=d===1?q-x(q)+bend:bend*W+x(q)
      line(p,u,d);line(q,v,-d);line(u,v,Math.sign(v-u)*(d===1?W:1))
    }
    const start=rooms[0].mid, stairs=rooms[5].mid
    tiles[stairs]='>'
    const island=[],springs=[],furniture=[]
    if(dwelling){
      // Four alcoves, outside the cross that connects all possible doors.
      const c=rooms[3].mid,slots=g.shuffle([-2*W-2,-2*W+2,2*W-2,2*W+2])
      const props=g.shuffle(['stove','quilt','fire']).slice(0,1+g.int(3))
      for(const type of ['bed',...props]){
        const p=c+slots.pop()
        tiles[p]='H';furniture.push({p,type})
      }
    }
    if(def.island){
      const c=rooms[4].mid
      if(treasure){
        const shapes=[[[0,1,2]],[[0,1,W,W*2]],[[0,-1,-W,1,W]],[[0,-W],[3,3+W]],[[0,1,W,W+1]]]
        const groups=g.pick(shapes),origin=c-(groups.length>1?2:g.int(2))-g.int(2)*W
        for(const offsets of groups){
          const cells=offsets.map(o=>o+origin)
          island.push(...cells);springs.push(g.pick(cells))
        }
        // Keep a connected ring of dry bank on all sides, even for paired islands.
        const width=1+g.int(2)
        for(const p of rooms[4].cells)if(!island.includes(p)&&axes.every(d=>room[p+d]===4)&&
          island.some(q=>dist(q,p)<=width))tiles[p]='~'
      }else{
        for(const offset of [0,-1,1,W,-W,W+1])tiles[c+offset]='~'
      }
      if((def.autumn||def.snow)&&shopRoom!==1)for(const d of [-2*W+1,-2*W+2,-W+2])tiles[rooms[1].mid+d]='~'
      if(g.floor<6)tiles[rooms[3].mid+1]='*'
      const gap=rooms[1].mid
      if(shopRoom!==1)for(const p of [gap-W,gap,gap+W,gap+1]) tiles[p]='o'
    }
    if(g.floor>=2){
      const ice=rooms[2].mid
      if(shopRoom!==2)for(let k=-2;k<=2;k++) tiles[ice+k]='='
      if(g.floor<6){
        tiles[rooms[3].mid-1]='^'
        tiles[rooms[1].mid-2]='^'
      }else{
        // Distribute hazards away from doorways, stairs, home, shop and the island.
        const open=rooms.map((r,i)=>g.shuffle((i===3&&dwelling||i===shopRoom)?[]:r.cells.filter(p=>tiles[p]==='.'&&
          !island.includes(p)&&dist(p,start)>2&&dist(p,stairs)>2&&axes.every(d=>room[p+d]===i))))
        const scatter=(tile,count,order)=>{
          for(let k=0;k<count;k++){
            const eligible=order.filter(i=>(!dwelling||i!==3)&&i!==shopRoom)
            const roomId=eligible[k%eligible.length]
            const pool=open[roomId].length?open[roomId]:open.find(a=>a.length)
            if(pool)tiles[pool.pop()]=tile
          }
        }
        scatter('*',Mochi.rules.deepMirrors,g.shuffle([0,1,2,3]))
        scatter('^',Mochi.rules.deepSpikes+(g.floor>=9?2:0),g.shuffle([1,2,3,5]))
      }
    }
    let shop=null
    if(shopRoom>=0){
      const r=rooms[shopRoom]
      // Carpet occupies the interior of the shop room, leaving a 1-tile walkable walkway around walls and exits.
      const carpet=r.cells.filter(p=>dirs.every(d=>room[p+d]===shopRoom))
      const exits=r.cells.filter(p=>axes.some(d=>room[p+d]<0&&tiles[p+d]==='.'))
      const posts=[]
      for(const ex of exits){
        // Stand beside the exit inside the room without blocking the doorway or carpet.
        const beside=axes.map(d=>ex+d).filter(q=>room[q]===shopRoom&&!carpet.includes(q)&&!exits.includes(q)&&!posts.includes(q))
        if(!beside.length)return null
        posts.push(g.pick(beside))
      }
      if(!carpet.length||!posts.length)return null
      shop={room:shopRoom,carpet,exits,posts}
    }
    // Reflect the whole layout so the exit is not always southeast.
    const flip=(g.state>>>16)&3
    const project=p=>(flip&1?W-1-x(p):x(p))+W*(flip&2?H-1-y(p):y(p))
    const map={
      tiles:tiles.map((_,p)=>tiles[project(p)]),room:room.map((_,p)=>room[project(p)]),
      rooms:rooms.map(r=>({mid:project(r.mid),cells:r.cells.map(project)})),
      start:project(start),stairs:project(stairs),island:island.map(project),springs:springs.map(project),
      home:dwelling?{room:3,props:furniture.map(f=>({...f,p:project(f.p)}))}:null,
      shop:shop?{room:shop.room,carpet:shop.carpet.map(project),exits:shop.exits.map(project),posts:shop.posts.map(project)}:null
    }
    map.ground=search(map.start,p=>'.>'.includes(map.tiles[p]),null,axes)
    if(!map.ground.has(map.stairs)||map.rooms.some(r=>!r.cells.some(p=>map.ground.has(p))))return null
    if(map.island.some(p=>dirs.some(d=>!map.island.includes(p+d)&&map.tiles[p+d]!=='~')))return null
    if(map.home){
      const cells=map.rooms[3].cells
      if(cells.some(p=>map.tiles[p]==='.'&&!map.ground.has(p))||
        map.home.props.some(f=>!dirs.some(d=>map.ground.has(f.p+d))))return null
    }
    if(map.shop){
      // Verify the player can still reach stairs and all rooms even with staff standing on posts.
      const blocked=new Set(map.shop.posts)
      const walk=search(map.start,p=>'.>'.includes(map.tiles[p])&&!blocked.has(p),null,axes)
      if(!walk.has(map.stairs)||map.shop.carpet.some(p=>!walk.has(p)))return null
    }
    return map
  }
  Object.assign(Mochi,{search,generate})
})()
