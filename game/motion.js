'use strict'
;(() => {
  const {draw,itemIcon}=Mochi
  const notice=document.getElementById('notice'),play=document.getElementById('play')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame,timer,busy=false,tones=[]
  const steps=new Map()
  function stop(){
    cancelAnimationFrame(frame)
    steps.clear()
    clearTimeout(timer)
    busy=false;notice.hidden=true;play.inert=false
    play.removeAttribute('aria-busy')
    for(const tone of tones)tone.stop()
    tones=[]
  }
  // Inharmonic partials, fast strike and a long tail for each toll.
  function toll(audio,n){
    for(let i=0;i<n;i++){
      const t=audio.currentTime+i*.59
      for(const [hz,v,d] of [[392,.12,2.4],[785,.07,1.6],[1062,.035,1.3],[1606,.025,.85],[2308,.016,.4]]){
        const o=audio.createOscillator(),gain=audio.createGain()
        o.frequency.value=hz
        o.connect(gain);gain.connect(audio.destination)
        gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(v,t+.008)
        gain.gain.exponentialRampToValueAtTime(.0001,t+d)
        o.start(t);o.stop(t+d);tones.push(o)
      }
    }
  }
  function lock(active){
    busy=active
    if(active)play.setAttribute('aria-busy','true')
    else play.removeAttribute('aria-busy')
  }
  function present(g,audio,done){
    lock(true)
    notices(g,audio,()=>{lock(false);done()})
  }
  function notices(g,audio,done){
    const events=g.cues.splice(0)
    if(!events.length){done();return}
    play.inert=true
    function next(){
      if(!events.length){
        notice.hidden=true;play.inert=false
        done();return
      }
      const {kind,title,body,icon,ms}=events.shift()
      const bell=kind==='bell'
      if(audio&&bell)toll(audio,g.bells)
      if(audio&&kind==='trap'){
        const o=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime
        o.type='triangle';o.frequency.setValueAtTime(620,t);o.frequency.exponentialRampToValueAtTime(95,t+.32)
        vol.gain.setValueAtTime(.12,t);vol.gain.exponentialRampToValueAtTime(.001,t+.46)
        o.connect(vol);vol.connect(audio.destination);o.start(t);o.stop(t+.48)
      }
      notice.hidden=false;notice.className=kind
      const art=kind==='fusion'?Mochi.pic(title.includes('モノクロ')?'mono':'worker'):kind==='house'?Mochi.pic('slime'):kind==='robbery'?Mochi.pic('merchant'):itemIcon(icon)
      notice.innerHTML=art+'<div><strong>'+title+'</strong><span>'+body+'</span></div>'
      if(!reduced.matches){
        notice.animate([{opacity:0,translate:'0 -16px'},{opacity:1,translate:'0 0',offset:.12},{opacity:1,offset:.92},{opacity:0}],ms)
        if(kind==='trap')document.getElementById('board').animate(
          [{translate:'0'},{translate:'-4px 2px'},{translate:'4px -2px'},{translate:'-2px'},{translate:'0'}],260)
      }
      timer=setTimeout(next,ms)
    }
    next()
  }
  function animate({view:g,prev,action:cmd,delays},crowd,complete){
    const started=performance.now()
    cancelAnimationFrame(frame)
    const impacts=g.fx.filter(f=>f.cause!=='poison'&&f.cause!=='cold')
    const hit=new Set(impacts.filter(f=>f.text.startsWith('−')).map(f=>f.p))
    const crit=new Set(impacts.filter(f=>f.cause==='crit').map(f=>f.p))
    const leaps=new Map((g.leaps||[]).map(l=>[l.id,l]))
    const walk=prev.get(g.active.id)!==g.p&&cmd!=='change'&&!leaps.size
    const hitTime=g.roomFx?.length?300:g.blasts?.length?280:leaps.size?275:crit.size?255:g.projectile?240:g.strikes.length?205:cmd==='attack'?175:0
    const asleep=cmd==='wait'&&g.forcedWait
    const duration=hitTime||(cmd==='enemy'?(crowd?55:84):walk?155:asleep?330:110)
    const wait=impacts.length?Math.max(265,duration+60):cmd==='talk'?360:duration
    if(reduced.matches||g.cues.some(e=>e.kind==='floor')){
      draw(g);return hitTime||impacts.length?300:asleep?230:75
    }
    const strikes=new Map(g.strikes.map(s=>[s.id,s.dir]))
    if(cmd==='attack'&&!strikes.size)strikes.set(g.active.id,g.face)
    for(const a of [...g.foes,g.active])if(prev.has(a.id)&&prev.get(a.id)!==g.pos(a))
      steps.set(a.id,steps.get(a.id)===0?2:0)
    const motion={prev,steps,hit,crit,strikes,leaps,delays,changing:cmd==='change',progress:0}
    draw(g,motion)
    let last=started,n=0
    const followWalk=(walk||!!g.projectile)&&wait===duration&&!g.cues.length
    function tick(t){
      // A busy device can miss the entire first half of a step. Limit the
      // distance of each camera jump and finish on a painted frame.
      const dt=Math.max(0,t-last)
      last=Math.max(last,t)
      n=Math.min(1,n+Math.min(followWalk ? .25 : 1,dt/duration))
      motion.progress=walk||g.projectile?n:n*n*(3-2*n)
      draw(g,motion)
      if(n<1)frame=requestAnimationFrame(tick)
      else if(followWalk)complete()
    }
    frame=requestAnimationFrame(tick)
    return followWalk?null:wait
  }
  function sequence(scenes,audio,render,done){
    lock(true)
    let index=0
    function next(){
      if(index===scenes.length){cancelAnimationFrame(frame);lock(false);done();return}
      const scene=scenes[index++],g=scene.view
      render(scene)
      const delay=animate(scene,scenes.length>=4,next)
      if(g.cues.length)notices(g,audio,next)
      else if(delay!==null)timer=setTimeout(next,delay)
    }
    next()
  }
  Mochi.motion={sequence,present,stop,get busy(){return busy}}
})()
