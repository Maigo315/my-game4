'use strict'
;(() => {
  // Keep rules synchronous. Views share only the floor layout and immutable effects.
  const positions=g=>new Map([...g.foes,...(g.clones||[]),g.active].map(u=>[u.id,g.pos(u)]))
  // A quiet pursuit fits inside a stride. Keep every impact, telegraph,
  // change of control and second step of a fast enemy in its own scene.
  function pace(scenes){
    const first=scenes[0]
    const quiet=v=>v.fx.every(f=>f.cause==='poison'||f.cause==='cold')&&!v.cues.length&&!v.strikes.length&&!v.leaps?.length&&!v.blasts?.length&&!v.roomFx?.length&&!v.projectile
    if(first?.action!=='move'||!quiet(first.view)||
      Mochi.dist(first.prev.get(first.view.active.id),first.view.p)!==1)return scenes
    const delays=new Map()
    for(let i=1;i<scenes.length;i++){
      const {actor,action,view,prev}=scenes[i]
      if(action!=='enemy'||delays.has(actor)||!quiet(view)||view.p!==first.view.p||
        view.active.id!==first.view.active.id||view.log.at(-1)!==first.view.log.at(-1))break
      const e=view.foes.find(u=>u.id===actor)
      if(!e||e.charge||!prev.has(actor)||Mochi.dist(prev.get(actor),e.p)!==1)break
      delays.set(actor,Math.min(.48,.2+.07*delays.size))
    }
    if(delays.size){
      const view=scenes[delays.size].view
      view.fx=scenes.slice(0,delays.size+1).flatMap(s=>s.view.fx)
      scenes.splice(0,delays.size+1,{...first,view,delays})
    }
    return scenes
  }
  function record(g,cmd,arg,aux){
    const scenes=[]
    let prev=positions(g),fx=0,cues=0,strikes=0,leaps=0,blasts=0,roomFx=0,projectile=null
    function capture(action,actor){
      const delta={
        fx:g.fx.slice(fx),cues:g.cues.slice(cues),strikes:g.strikes.slice(strikes),
        leaps:g.leaps.slice(leaps),blasts:(g.blasts||[]).slice(blasts),roomFx:(g.roomFx||[]).slice(roomFx),
        projectile:g.projectile===projectile?null:g.projectile
      }
      fx=g.fx.length;cues=g.cues.length;strikes=g.strikes.length;leaps=g.leaps.length;blasts=(g.blasts||[]).length;roomFx=(g.roomFx||[]).length;projectile=g.projectile
      const last=scenes.at(-1)?.view
      const visible=p=>(last||g).visible.has(p)
      const moved=actor&&actor.p!==prev.get(actor.id)&&(visible(actor.p)||visible(prev.get(actor.id)))
      // Do not make the player wait for unseen movement or for each idle actor.
      if(last&&scenes.at(-1).action!=='flight'&&!moved&&!delta.cues.length&&!delta.fx.some(f=>visible(f.p))&&
          !delta.strikes.length&&!delta.leaps.length&&!delta.blasts.length&&!delta.roomFx.length&&last.active.id===g.active.id&&last.p===g.p&&
          !(action==='enemy'&&actor.charge&&visible(actor.p)))return
      const {active,hero,team,rest,foes,clones,items,bag,traps,piles}=g
      const view=Object.assign(Object.create(Mochi.Game.prototype),g,
        structuredClone({active,hero,team,rest,foes,clones:clones||[],items,bag,traps,piles,home:g.home,shop:g.shop,travel:g.travel}),delta,
        {log:g.log.slice(),seen:new Set(g.seen),house:g.house&&{...g.house}})
      view.look()
      // Show a routine poison tick on the action that incurred it. Never fold a
      // defeat, a switch, a relocation or a second impact into another action.
      const prior=scenes.at(-1)
      if(action==='status'&&prior&&prior.actor===actor?.id&&last.active.id===g.active.id&&
        last.p===g.p&&!g.end&&(!actor||actor.hp>0)&&!delta.cues.length&&!delta.strikes.length&&
        !delta.projectile&&delta.fx.length===1&&delta.fx[0].cause==='poison'){
        prior.view=Object.assign(view,{fx:last.fx.concat(delta.fx),cues:last.cues,
          strikes:last.strikes,projectile:last.projectile})
      }else scenes.push({view,action,prev,actor:actor?.id})
      prev=positions(g)
    }
    if(g.act(cmd,arg,aux,capture))return pace(scenes)
    return []
  }
  Mochi.record=record
})()
