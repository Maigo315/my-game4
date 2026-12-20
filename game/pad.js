'use strict'
;(() => {
  // Distances are fractions of the pad radius. Sector zero points north.
  const tuning={hold:285,repeat:150,center:.32,rest:.28,resume:.39,slop:7,reach:1.26}
  const sector=(x,y,previous=null,initial=false)=>{
    const r=Math.hypot(x,y)
    if(r>(initial?1.03:tuning.reach))return -1
    if(r<(initial?tuning.center:previous==null?tuning.resume:tuning.rest))return null
    const degrees=Math.atan2(x,-y)*180/Math.PI
    if(previous!=null&&Math.abs((degrees-previous*45+540)%360-180)<=22.5+tuning.slop)return previous
    return Math.round((degrees+360)/45)%8
  }
  function mount(pad,dirs){
    const ns='http://www.w3.org/2000/svg'
    const wheel=document.createElementNS(ns,'svg')
    wheel.setAttribute('viewBox','-100 -100 200 200')
    wheel.setAttribute('aria-hidden','true')
    wheel.classList.add('wheel')
    const wedges=dirs.map((d,i)=>{
      const path=document.createElementNS(ns,'path')
      path.setAttribute('transform','rotate('+i*45+')')
      path.setAttribute('d','M-34 -87 Q-36 -92 -30 -94 A99 99 0 0 1 30 -94 Q36 -92 34 -87 L12 -34 Q11 -31 8 -32 Q0 -34 -8 -32 Q-11 -31 -12 -34 Z')
      wheel.append(path)
      const b=pad.querySelector('[data-d="'+d+'"]')
      b.setAttribute('aria-label',['上','右上','右','右下','下','左下','左','左上'][i])
      b.style.setProperty('--angle',i*45+'deg')
      return path
    })
    pad.prepend(wheel)
    const hub=pad.querySelector('.wait')
    hub.setAttribute('aria-label','足踏み')
    return (index,paused=false)=>{
      // Echo the covered wedge under the thumb in the center of the wheel.
      const steering=index!=null&&index>=0
      const label=paused?'休止':'足踏み'
      if(hub.textContent!==label)hub.textContent=label
      hub.classList.toggle('steering',steering)
      if(steering)hub.style.setProperty('--heading',index*45+'deg')
      wedges.forEach((w,i)=>w.classList.toggle('lit',index===i))
      pad.classList.toggle('waiting',index===null)
    }
  }
  Mochi.pad={tuning,sector,mount}
})()
