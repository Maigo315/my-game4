'use strict'
;(() => {
  const {Game,rules:R,dirs,dist,toward,species:S,skills,status,items,types,terrain,traps,
    icon,pic,itemIcon,isGear,isStorage,jarCap,draw,mini,position,select}=Mochi
  const $=id=>document.getElementById(id),dialog=$('panel'),inside=$('inside')
  const {motion,marks}=Mochi
  let g=null,shown=null,turnOnly=false,sound=true,audio,backPage=null,held=null
  let teamKey='',canQueue=false,contact=null,pendingMenu=false
  const {tuning,sector}=Mochi.pad
  const landscape=matchMedia('(orientation: landscape) and (pointer: coarse) and (max-height: 940px)')
  const portrait=matchMedia('(orientation: portrait) and (pointer: coarse) and (max-width: 1024px)')
  const {zoom}=Mochi
  const zoomKey='mochime-dungeon.zoom'
  try{
    const saved=Number(localStorage.getItem(zoomKey))
    if(zoom.levels.includes(saved))zoom.value=saved
  }catch{} // Some file viewers do not provide persistent storage.
  function stopWalking(){
    if(held)clearTimeout(held.timer)
    held=null
    pendingMenu=false
    contact=null
    lightPad(-1)
  }
  function enableAudio(){
    if(!sound||!window.AudioContext)return null
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    return audio
  }
  function beep(notes=[600],duration=.1){
    if(!enableAudio())return
    notes.forEach((v,i)=>{
      const o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+i*duration*.72
      o.frequency.value=v;o.connect(gain);gain.connect(audio.destination)
      gain.gain.setValueAtTime(.045,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration*2)
      o.start(t);o.stop(t+duration*2)
    })
  }
  function soundBtn(){
    $('sound').innerHTML=icon(sound?'on':'off')
    $('sound').setAttribute('aria-pressed',sound)
  }
  soundBtn()
  $('how').append(' ・ 全'+Mochi.floors.length+'階')
  function toggle(){sound=!sound;soundBtn();beep([600,820])}
  $('sound').onclick=toggle
  document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon))
  for(let i=0;i<34;i++)$('sparkles').insertAdjacentHTML('beforeend','<i style="left:'+Math.random()*98+'%;top:'+Math.random()*96+'%;animation-delay:-'+Math.random()*4+'s;font-size:'+(9+Math.random()*17)+'px">✦</i>')
  function close(){if(dialog.open)dialog.close();backPage=null}
  function node(tag,html='',cls='',parent=inside){
    const el=document.createElement(tag)
    el.className=cls;el.innerHTML=html;parent.append(el);return el
  }
  const btn=(parent,label,fn,cls='',disabled=false)=>{
    const b=node('button',label,cls,parent)
    b.disabled=disabled;b.onclick=fn;return b
  }
  function page(title,back=null){
    stopWalking();inside.replaceChildren();backPage=back
    const h=node('div','','head')
    if(back)btn(h,'‹',back).ariaLabel='戻る'
    node('h2',title,'',h)
    if(!g?.end)btn(h,'×',close).ariaLabel='閉じる'
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  const row=()=>node('div','','row'),list=()=>node('div','','list'),p=s=>node('p',s)
  const gauge=(name,value,max,color)=>'<div class="gauge"><span>'+name+'<b>'+value+' / '+max+'</b></span><i style="--color:'+color+';--percent:'+100*value/max+'%"></i></div>'
  const hp=u=>gauge('たいりょく',u.hp,u.max,u.hp<=u.max*.3?'#ed684c':'#65bb69')
  const mood=u=>u.maxMood?gauge('きげん',u.mood,u.maxMood,'#f193aa'):''
  const chargeText=u=>!u.charge?'':u.charge.type==='leap'?' ぴょんっ準備中':u.charge.type==='blizzard'?' 吹雪をため中':u.charge.type==='rush'?' とっしん準備中':u.charge.type==='rumble'?' ぐらぐら準備中':' 風を集め中'
  const states=u=>Object.keys(u.status).map(k=>status[k][0]+u.status[k]).join(' ') + chargeText(u) + (u.shell>0?' いしのまもり'+u.shell:'')
  const name=u=>g.name(u)+(g.team.concat(g.rest).filter(a=>a.kind===u.kind).length>1?' #'+u.id:'')
  function info(u,text){
    const box=node('div','','profile')
    const level=u.enemy?'':('<span>Lv. '+u.lv+'</span>')
    node('div',pic(u.kind)+level,'faceplate',box)
    const values=node('div','','values',box)
    node('div','<b>'+name(u)+'</b><span>'+S[u.kind].family+'</span>','identity',values)
    if(u.enemy)node('small',text,'',values)
    values.insertAdjacentHTML('beforeend',hp(u)+mood(u))
    if(!u.enemy){
      const xp=u.lv===u.cap?'<small>経験値 MAX</small>':gauge('経験値',u.xp,R.xp(u.lv),'#edb033')
      values.insertAdjacentHTML('beforeend',xp)
    }
  }
  function start(seed){
    motion.stop();stopWalking();close();g=new Game(seed);turnOnly=false;teamKey='';canQueue=false
    $('effects').replaceChildren()
    $('title').hidden=$('sound').hidden=true;$('play').hidden=false
    document.body.classList.add('playing')
    beep([523,659,784,1046])
    refresh()
  }
  function home(){
    close();stopWalking();motion.stop();g=shown=null
    document.body.classList.remove('playing')
    $('play').hidden=true;$('title').hidden=$('sound').hidden=false
  }
  function finish(){
    const win=g.end==='clear'
    page(win?'迷宮を踏破した！':g.end==='bell'?'おやつの時間！':'今日はここまで')
    node('div',g.team.map(u=>pic(u.kind)).join(''),'row')
    p(win?'最後の階段の先に、甘い香りが待っていた。みんなでおやつにしよう！':g.end==='bell'?'三度目の鐘に呼ばれて、おうちへ帰った。':'もちめはすっかりくたくた。おうちでゆっくり休もう。')
    p(g.floor+'F　'+g.total+' 行動　Lv.'+g.hero.lv+'　見送った数 '+g.wins)
    p('仲間 '+(g.team.length-1)+'匹　やくそく '+g.rest.length+'匹')
    const r=row();btn(r,'タイトルへ',home);btn(r,'もう一度',()=>start(),'primary')
    beep(win?[523,659,784,1046,1318]:[523,440,330],.24)
  }
  function quick(a){
    if(!a)return
    if(!g.switchable(a))return companion(a)
    act('change',a)
  }
  function refresh(state=g,paint=true){
    const live=g
    update(state,live,paint)
  }
  function update(g,live,paint){
    shown=g
    const u=g.active
    if($('floor').dataset.n!==g.floor+'/'+g.coins){
      $('floor').dataset.n=g.floor+'/'+g.coins
      $('floor').innerHTML='<strong>'+g.floor+'F</strong><span>'+g.def.name+'</span><b class="coins">'+g.coins+'G</b>'
    }
    $('player').className=u.maxMood?'extra':''
    // Keep embedded portraits out of repeated HTML parsing during a walk.
    if($('player').dataset.kind!==u.kind){
      $('player').dataset.kind=u.kind
      $('player').innerHTML=pic(u.kind)+'<div class="readout"></div>'
    }
    const panel=$('player').lastElementChild
    panel.innerHTML='<strong>'+name(u)+' <small>Lv.'+u.lv+'　'+chargeText(u)+(u.shell>0?' いしのまもり'+u.shell:'')+'</small></strong>'+
      hp(u)+gauge('おなか',g.belly,100,g.belly<=15?'#ed684c':'#efac3a')+mood(u)
    $('statuses').replaceChildren()
    if(g.def.snow){
      if(g.isCold())btn($('statuses'),'<b>❄</b>さむい',coldInfo,'cold')
      else btn($('statuses'),'<b>☀</b>あったかい',coldInfo,'warm')
    }
    const owed=g.shopOwed?.()||0
    if(owed)btn($('statuses'),'<b>G</b>未精算 '+owed+'G',()=>shopDialog(),'shopChip')
    if(g.robbery)btn($('statuses'),'<b>!</b>どろぼう中',()=>map(),'hungry')
    if(u.shell>0)btn($('statuses'),'<b>⛨</b>いしのまもり '+u.shell,()=>companion(live.active),'positive')
    if(g.belly<=15)btn($('statuses'),'<b>!</b>おなか '+g.belly,()=>bag(),'hungry')
    if(g.shadow())btn($('statuses'),'<b>☾</b>部屋が暗い',()=>map(),'shade')
    if(g.speed(u)===2)btn($('statuses'),'<b>»</b>'+(u.half?'もう1回':'倍速'),()=>companion(live.active),'positive')
    if(g.ownerDue)btn($('statuses'),'<b>!</b>次階に持ち主',()=>map(),'hungry')
    if(u.kind==='worker'&&g.bells)btn($('statuses'),'<b>×2</b>ざんぎょう',()=>companion(live.active),'positive')
    if(g.has(u,'negotiator')&&g.hostileTalks>0)btn($('statuses'),'<b>話</b>交渉 '+g.hostileTalks+'/'+R.negotiatorMax,()=>companion(live.active),'positive')
    if(g.hasTrapSight?.())btn($('statuses'),'<b>👁</b>罠みえ',()=>map(),'positive')
    for(const key in u.status){
      const chip=btn($('statuses'),'<b>'+marks[key]+'</b>'+status[key][0]+' '+u.status[key],()=>companion(live.active),status[key][4]?'positive':'negative')
      chip.title=status[key][2]
    }
    const ammo=g.ammo()
    $('fire').hidden=!ammo||u!==g.hero
    if(ammo)$('fire').innerHTML=itemIcon('throw')+'なげる ('+ammo.count+') <kbd>R</kbd>'
    $('feet').classList.toggle('loaded',g.landmark(g.p)||g.items.has(g.p)||!!g.traps.get(g.p)?.seen)
    $('feet').textContent=g.treat===g.p?'おやつ':g.springs.includes(g.p)?'きのこ':'あしもと'
    $('talk').classList.toggle('lit',!!g.residentAt(g.p+g.face)||!!g.travelerAt?.(g.p+g.face)||!!(g.front?.shopkeeper&&!g.robbery))
    $('clock').classList.toggle('urgent',!!g.bells||R.bell-g.turn%R.bell<=10)
    const left=R.bell-g.turn%R.bell
    $('clock').innerHTML=itemIcon('charm')+g.bells+'/3<span>あと '+left+'</span>'
    $('clock').title='次の鐘まで '+left+' ターン'
    const key=[u.id,...g.team.map(a=>[a.id,a.kind,a.lv,a.hp,a.mood,a.lock,a.shell||0,states(a)]),...g.rest.map(a=>a.id)].join('/')
    if(key!==teamKey){
      teamKey=key
      $('team').replaceChildren()
      for(const a of g.team){
        const index=g.team.indexOf(a)+1
        const current=()=>live.team.find(t=>t.id===a.id)
        const short=name(a).length>7?name(a).replace('もちめ',''):name(a)
        const b=btn($('team'),'<kbd>'+index+'</kbd>'+pic(a.kind)+'<span class="allyName">'+short+'</span>'+hp(a)+mood(a)+'<span class="flag">'+(a.lock?'封'+a.lock:states(a)?Object.keys(a.status).map(k=>marks[k]).join(''):(!a.mood&&a!==g.hero?'休':'Lv.'+a.lv))+'</span>',()=>quick(current()),a===u?'active':'')
        b.classList.toggle('locked',!!a.lock)
        b.classList.toggle('affected',!!states(a)||!a.mood&&a!==g.hero)
        b.setAttribute('aria-label',name(a)+(a.lock?' チェンジ封じ 残り'+a.lock+'ターン':'')+'　たいりょく '+a.hp+' / '+a.max)
        b.title=a.lock?'チェンジ封じ　残り'+a.lock+'ターン':(a===u?'ようすを見る':'クリックでチェンジ')+' ・ 右クリックでようす'
        b.oncontextmenu=ev=>{ev.preventDefault();companion(current())}
      }
      for(let i=g.team.length;i<=R.team;i++)btn($('team'),icon('leaf')+'仲間の枠',()=>guide(),'empty')
    }
    // Preserve full messages in the journal. In the narrow HUD, prioritize
    // amount and attacker so simultaneous hits can still be distinguished.
    const lines=g.log.slice(-2)
    // Put the spoken line in view even when several enemies acted afterwards.
    if(g.quote&&!lines.includes(g.quote))lines[0]=g.quote
    if(innerWidth<=600||landscape.matches)for(let i=0;i<lines.length;i++)lines[i]=lines[i].replace(/^(.+?)もちめから (.*?)もちめに (\d+) ダメージ。$/, '−$3　$1 → $2もちめ')
    $('log').innerHTML='<div>'+(lines.length>1?lines[0]:'はなしかけて、めのあいずで仲間にしよう。')+'</div><div>'+lines.at(-1)+'</div>'
    $('stairs').classList.toggle('lit',g.p===g.stairs)
    $('signal').classList.toggle('lit',g.front?.bond>=R.friendly)
    $('face').classList.toggle('lit',turnOnly)
    $('skill').classList.toggle('lit',!!u.charge)
    $('attack').innerHTML=icon('attack')+(u.charge?(u.charge.type==='leap'?'飛びつく':u.charge.type==='blizzard'?'吹雪を放つ':u.charge.type==='rush'?'とっしん！':u.charge.type==='rumble'?'ぐらぐら！':'風を放つ'):'こうげき')+'<kbd>Z</kbd>'
    for(const b of $('directions').querySelectorAll('button'))b.classList.toggle('aim',turnOnly&&Number(b.dataset.d)===g.face)
    mini(g,$('mini'))
    if(paint)draw(g)
  }
  function present(){
    stopWalking()
    motion.present(g,enableAudio(),()=>{if(g?.end)finish();else resume()})
  }
  function resume(){
    if(!g?.forcedWait||document.hidden||motion.busy||dialog.open)return
    stopWalking()
    act('wait')
  }
  function act(cmd,arg,aux){
    if(!g||g.end||motion.busy)return
    hover.hidden=true
    close();turnOnly=false
    const origin=g.p
    const scenes=Mochi.record(g,cmd,arg,aux)
    $('effects').replaceChildren()
    if(!scenes.length){
      if(g.pendingShopExit){
        const {dir,owed}=g.pendingShopExit
        g.pendingShopExit=null
        stopWalking()
        refresh()
        shopExitPrompt(dir,owed)
        return
      }
      refresh();return
    }
    // Notices now belong to the recorded scenes. Debug refresh must not replay them.
    const prompt=origin!==g.p&&g.landmark(g.p)&&!g.end
    if(prompt)stopWalking()
    canQueue=!prompt&&cmd==='move'&&!g.end&&!g.forcedWait&&scenes.length===1&&scenes[0].action==='move'&&
      !g.fx.length&&!g.cues.length&&!g.strikes.length
    g.cues=[]
    if(g.end||scenes.some(s=>s.view.cues.length))stopWalking()
    motion.sequence(scenes,enableAudio(),renderScene,()=>{
      canQueue=false
      if(!g.end&&!g.forcedWait)held?.ready?.()
      if(motion.busy)return
      refresh()
      if(g.end)finish()
      else if(prompt&&!g.forcedWait)landmark()
      else if(pendingMenu)menu()
      else resume()
    })
  }
  function renderScene({view:g,action:cmd}){
    refresh(g,false)
    $('effects').replaceChildren()
    const stacks=new Map()
    for(const fx of g.fx){
      if(!g.visible.has(fx.p))continue
      const board=$('board')
      const x=.5+(Mochi.x(fx.p)-Mochi.x(g.p))*80/board.width
      const y=.5+(Mochi.y(fx.p)-Mochi.y(g.p))*80/board.height
      const s=node('span',fx.text,fx.cause==='crit'?'crit':'',$('effects'))
      const offset=stacks.get(fx.p)||0
      stacks.set(fx.p,offset+1)
      Object.assign(s.style,{left:100*x+'%',top:'calc('+100*y+'% - '+offset*22+'px)',color:fx.color,
        animationDelay:fx.cause==='poison'?'0ms':'35ms',animationDuration:fx.cause==='poison'?'.4s':''})
    }
    const critEnemy=cmd==='enemy'&&g.fx.some(f=>f.cause==='crit')
    const critAlly=cmd!=='enemy'&&g.fx.some(f=>f.cause==='crit')
    if(critEnemy){
      beep([220,130,72],.11)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        $('field').animate([{borderColor:'#ff2e1a',boxShadow:'0 0 28px #ff2e1a'},{}],460)
        $('board').animate([{translate:'0'},{translate:'-6px 3px'},{translate:'6px -3px'},{translate:'-3px'},{translate:'0'}],260)
      }
    }else if(cmd==='enemy'&&g.strikes.length){
      beep([155,88],.09)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('field').animate([{borderColor:'#ff674a',boxShadow:'0 0 18px #e75531'},{}],360)
    }
    if(critAlly){
      beep([587,880,1175,1760],.07)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        $('field').animate([{borderColor:'#ffe64d',boxShadow:'0 0 22px #ffcf33'},{}],340)
    }else if(g.roomFx?.length){
      const rt=g.roomFx[0].type
      beep(rt==='meteor'?[784,988,1318,659]:rt==='clean'?[523,659,784,1046]:rt==='sense'?[880,1046,1318]:[440,392,523,349],.08)
    }else if(cmd==='spring')beep([440,659,988,1318],.08)
    else if(g.blasts?.length)beep([140,90,62],.12)
    else if(cmd==='travel')beep([587,740,880,1175],.12)
    else if(cmd==='pay'||cmd==='sell'||cmd==='payMove'||g.fx.some(f=>f.text.endsWith('G')))beep([880,1175],.06)
    else if(g.cues.some(c=>c.kind==='robbery'))beep([620,440,620,440],.11)
    else if(g.leaps?.length)beep([340,560,740],.06)
    else if(cmd==='visit'||cmd==='taste')beep([587,740,880,1175],.14)
    else if(g.cues.some(c=>c.kind==='owner'))beep([392,330,262,196],.19)
    else if(g.def.snow&&g.cues.some(c=>c.kind==='floor'))beep([659,784,1046,1318],.14)
    else if(g.def.autumn&&g.cues.some(c=>c.kind==='floor'))beep([523,784,698,659,523],.18)
    else if(g.cues.some(c=>c.kind==='fusion'))beep([392,494,587,784,988],.13)
    else if(g.cues.some(c=>c.kind==='house'))beep([523,392,311,392,523],.12)
    else if(g.cues.some(c=>c.kind==='join'||c.kind==='floor'))beep([523,659,784,1046])
    else if(['talk','change','skill'].includes(cmd))beep([780,920])
    else if(cmd==='attack')beep([200,120],.06)
    else if(g.projectile)beep([720,420],.06)
    else if(g.fx.length&&['fire','toss'].includes(cmd))beep([290,180],.05)
    else if(!['move','step','enemy','status','upkeep','bell','toss','fire'].includes(cmd)&&!g.forcedWait)beep([660])
  }
  function note(symbol,title,text,cls='',badge=''){
    const box=node('section','','note '+cls)
    node('div',symbol+'<b>'+title+'</b>'+(badge?'<span class="badge">'+badge+'</span>':''),'noteTitle',box)
    node('p',text,'',box)
    return box
  }
  function guide(back){
    page('あそびかた',back)
    note(itemIcon('stairs'),Mochi.floors.length+'階の階段を降りよう','一歩動くと相手も動くよ。鐘が3回鳴る前に、次の階へ！','goal')
    function chapter(k,title,lines,open=false){
      const section=node('details','','chapter')
      node('summary',icon(k)+title,'',section)
      section.open=open
      for(const [term,body] of lines)node('p','<b>'+term+'</b>'+body,'',section)
    }
    chapter('face','歩く・向きを変える',[
      ['歩く','8方向パッドをタップ。押し続けると連続で歩くよ。新しい敵の接近や拾い物で止まったら、もう一度押そう。'],
      ['向き','マスをタップして黄色い矢印を合わせよう。敵にぶつかっても攻撃しないよ。'],
      ['倍率','右上のメニューで迷宮を拡大できるよ。広く見渡したいときは100%に戻そう。'],
      ['足踏み','パッドの中央で1行動待てるよ。すやすや・かちこちの間は自動で進むよ。']
    ],true)
    chapter('face','スマホの丸いパネル',[
      ['移動','矢印を押すと1歩。長押ししたまま滑らせると、次の歩みから方向が変わるよ。'],
      ['止まる','中央に滑らせてひと休み。外に戻すと歩き出すよ。敵や危険で止まったら指を離して押し直そう。'],
      ['足踏み','中央を直接タップすると1行動だけ待つよ。'],
      ['向き','「向き」を押して、丸いパネルで方向を選ぼう。滑らせても歩かないよ。']
    ])
    chapter('party','仲間に誘う・休む',[
      ['誘う','隣ではなしかけて、友好度が'+R.friendly+'以上で「めのあいず」。♥が目印だよ。赤い！は敵対中だよ。'],
      ['交代','仲間の顔を押すとチェンジ。きげんが0で主人公に戻り、たいりょくが0で仲間は住処に帰るよ。'],
      ['休む','「仲間」から控えの子を選んで「やくそくで休む」。どうぐ1枠で回復し、「どうぐ」からよびだせるよ。']
    ])
    chapter('bag','どうぐ・装備',[
      ['拾う','床のどうぐは自動で拾うよ。持ちきれないときは「あしもと」か手持ちのどうぐから交換。'],
      ['しまう','どんぐりポッケの「みる」から中身を直接使えるよ。「とりだす」はまとめて選んでも1ターン。'],
      ['装備','装備できるのは主人公だけ。なげものを装備すると「なげる」で正面に1個ずつ投げられるよ。'],
      ['食べる','おなかはみんなで共有。0になると毎ターンたいりょくが減るよ。']
    ])
    chapter('attack','罠・鏡・危険な床',[
      ['罠','正面の空いたマスに素振りをすると隠れた罠を見つけるよ。見つけた罠は「あしもと」からふめるよ。'],
      ['破裂','ぱんっは最大たいりょくの'+traps.pop[2]*100+'%、どかーんは'+traps.boom[2]*100+'%を失うよ。罠では1残るけど、その後の攻撃やどくに気をつけてね。'],
      ['床','白い光はどうぐ。赤い縞はとげ、氷はつるつる床。とげと氷は敵には効かないよ。'],
      ['鏡','矢印の鏡はつえとすいすいまほうを跳ね返すよ。正面に気をつけてね。']
    ])
    chapter('skill','鐘楼へ向かう前に',[
      ['風','赤い予告は敵のかぜおこし、青緑は仲間のわざ。中心以外の5×5に固定'+R.windDamage+'ダメージ。範囲から出るか、すやすやなどで止めよう。'],
      ['備え','硬い敵にはぱちん豆。つやだし絵本はぶきとぼうぐを両方着けてから使おう。'],
      ['ハウス','入ると眠る子がいっせいに起きるよ。ゆうぐれの絵本やしゅわりラムネで先に動こう。全員を倒さなくても階段を使えるよ。']
    ])
    chapter('leaf','秋の森と寄り道',[
      ['小島','水辺の宝はタコ・とり・かぜや、わた雲ソーダで。赤いきのこを踏めば岸に帰れるよ。'],
      ['おやつ','リボン包みはだれかのおやつ。食べると次の階に強い持ち主が来るよ。王冠が目印。'],
      ['住処','家の印の子やベッドを隣から選ぼう。無料で一度だけ。利用後におやつを投げると、住民はもう一度だけお手伝い。敵も入るから注意！'],
      ['合成','ぶき同士かぼうぐ同士で、素材の＋だけを足せるよ。のろいは先に解こう。'],
      ['どく','自然回復が止まり、'+R.poisonTime+'行動のあいだ、毎回たいりょくが1減るよ。白菊茶や声のしずくで治そう。'],
      ['封じ','きつねに交代させられても、封じられていない子にはチェンジできるよ。封の数字が残りターン。']
    ])
    chapter('bag','おみせと雪景色（6〜20階）',[
      ['コイン','1階から「もちコイン」が手に入るよ。どうぐ枠は使わないよ。'],
      ['おみせ','6〜29階に時々登場。じゅうたんの品は乗っても自動では拾わないよ。「あしもと」から拾うかポッケに入れ、出口脇の店員さん（店の印）に話してお会計。不要な品をじゅうたんに置いて売れるよ。おかいもの券は超希少レア品！'],
      ['泥棒','未精算のまま出口から出ようとすると確認が出るよ。払わずに出たり、掘った壁・壁抜けで外に出たり、店員に手を出すと泥棒に！ 商人もちめは2倍速・超強力だよ。'],
      ['さむい','16〜20階の雪景色は「さむい」環境。おなかが2ターンごとに減り、移動しなかったターンは冷えで1ダメージ。住処・おみせの室内、ぽかぽか（ほかほかシチュー・しょうが湯等）、もこもこマフラー・わた雪マント・いろりの羽織、ゆきだるまもちめで防げるよ。'],
      ['凍結','かちこち（凍結）中は動けず、受けるダメージが1.3倍になるよ（さむさダメージでは増えず解けない）。'],
      ['透明','敵がすけすけになると完全に姿が見えなくなるよ。攻撃や投げ物はそのまま当たるよ。']
    ])
    chapter('skill','旅パーティ・廃墟・新どうぐ（11〜30階）',[
      ['旅の印','11〜29階の空き部屋に「旅のもちめパーティ」が登場！ リーダー（★付き）に話しかけると1出会い1回、もちコインでいれもの拡張・レベル上限＋10・二択のおやつ・仲間のうりょく伝授（最大4枠・上書き可）が受けられるよ。'],
      ['つえ投げ','つえを敵に投げつけると、振ったときと同じ効果が発動して消えるよ。残り0回でもOK！'],
      ['つぼ・掘る','いやしのつぼは押すと操作キャラ全回復（状態異常は非治療）。ばくはつのつぼは押し・投げで3×3大爆発（壁・床どうぐ破壊、おみせ商品巻き込みは代金加算）。ほりほりのつえは直線上の壁を5マス掘れるよ。'],
      ['廃墟','21〜30階は環境効果なしの廃墟エリア。26〜30階は廃墟後半で強化とりもちめ・おの・ゾンビ・あくま・とかげの5種が登場！'],
      ['かいしん','かいしんぶき（きこりの大おの等）、「かいしんこうげき」、二つ名「はりきっている」を持つ場合のみ、通常攻撃が確率で1.5倍のかいしん攻撃になるよ。'],
      ['新ほん類','ほしぞらの絵本（同室敵に固定50ダメ・住民/旅/店員保護）、おそうじの絵本（フロア全罠消去）、めがねの絵本（その階の罠を全可視化）、あわてんぼうの絵本（同室混乱）を活用しよう！'],
      ['30階決戦','30階は広い中部屋が2つの専用構造！ スタート中部屋で準備し、階段中部屋の確定・中部屋もちめハウスを抜けて階段を降りればクリア！'],
      ['壁・融合','おばけもちめは壁の中を移動。うまりもちめのぐらぐらは固定40ダメ（浮遊無効）。スライムもちめは被弾で分裂。くろ×しろはモノクロもちめに融合するよ。']
    ])
    chapter('book','パソコンの操作',[
      ['移動','矢印・テンキー・WASD。斜めは Q E / Y V。隣の床をクリックしても1歩。右クリックか Shift ＋ 方向で向きだけ変更。'],
      ['行動','Z こうげき ／ X わざ ／ T はなす ／ G めのあいず ／ R なげる ／ Space 足踏み ／ Enter 階段'],
      ['倍率','＋ と − で拡大・縮小。0 で標準の'+zoom.default+'%に戻るよ。'],
      ['確認','I どうぐ ／ B あしもと ／ C 仲間 ／ 1〜4 交代 ／ 仲間の顔を右クリックでようす ／ M 地図 ／ Esc メニュー']
    ])
    p('<small>ページを閉じると冒険は終了するよ。</small>')
    btn(row(),'わかった',back||close,'primary')
  }
  function abilityInfo(u,usable=false){
    const ks=u.skills||S[u.kind].skills
    if(!ks.length){
      if(u===g.hero)note(icon('bag'),'装備で強くなる','ぶき・ぼうぐ・かざりをひとつずつ装備できるよ。')
      else p('のうりょくはないよ。')
      return
    }
    if(!u.enemy&&u!==g.hero)p('<small>のうりょく枠　'+ks.length+' / '+R.skillSlots+'（旅パーティの伝授で最大'+R.skillSlots+'個まで・上書き可）</small>')
    for(const k of ks){
      const [title,cost,desc,manual]=skills[k]
      const tag=(manual?'わざ':'特殊能力')+(!u.enemy&&cost?'　きげん '+cost:'')
      const enemyText={trick:'隣で強制チェンジ。交代元だけ'+R.foxLock+'ターン封じられる。有効な相手がいなければ交代なし。',
        melt:'主人公の装備中のぶきとぼうぐが各1〜2劣化。仲間ならしょんぼり・ふにゃふにゃ。みつろうの留め具で装備を守れるよ。',
        bloom:'同じ部屋の近くの子か自分を'+R.wildHeal+'回復。おだやかな時も、持ち主にも使うよ。'}
      const card=note(icon(manual?'skill':'leaf'),title,u.enemy&&enemyText[k]||desc,manual?'manual':'passive',tag)
      if(manual&&usable)btn(card,title+'を使う',()=>act('skill',k),'primary',u.mood<cost||!!u.status.mute)
    }
  }
  function stats(u){
    const def=g.stat(u,'def'),shield=g.reduction(u)
    const strip=node('div','','stats')
    for(const [type,label,n] of [['weapon','こうげき',g.stat(u,'atk')],['armor','ぼうぎょ',def],['leaf','通常軽減',shield]])
      node('div',itemIcon(type)+'<span>'+label+'</span><b>'+n+'</b>','',strip)
    if(shield!==def)p('<small>ぼうぎょが高いほど、通常攻撃の軽減量はゆるやかに伸びるよ。</small>')
    if(u.charge)note(icon('skill'),chargeText(u).trim(),
      u.charge.type==='leap'?'次の行動で予告した3×3の範囲へ飛びついて大ダメージ。':
      u.charge.type==='blizzard'?'次の行動で周囲5×5の全員に固定'+R.blizzardDamage+'ダメージとかちこち（凍結）。':
      u.charge.type==='rush'?'次の行動で正面5マスへ突撃・貫通して6マス目に着地。':
      u.charge.type==='rumble'?'次の行動で同じ部屋の自分以外全員に固定'+R.rumbleDamage+'ダメージ（浮遊中は無効）。':
      '次の行動で周囲5×5にかぜおこし。','warning')
    if(u.shell>0)note(icon('leaf'),'いしのまもり','受けるダメージを1/10（最低1）に軽減。残り '+u.shell+' ターン。動けず任意チェンジ不可。','passive','残り '+u.shell)
    for(const k in u.status)if(u.enemy||k!=='poison')note('<i>'+marks[k]+'</i>',status[k][0],status[k][2],status[k][4]?'passive':'warning','残り '+u.status[k])
  }
  function companion(a,back){
    const rest=g.rest.includes(a),active=g.active===a
    page(rest?'やくそく ・ ようすをみる':'もちめチェンジ',back)
    info(a)
    if(a.lock)note(icon('face'),'チェンジ封じ','残り '+a.lock+' ターン。控えや、やくそく中も短くなるよ。','warning')
    if(rest)note(itemIcon('promise'),'やくそくで休養中',
      'たいりょく ＋'+(g.has(a,'grow')?3:2)+'　きげん ＋2<small>休んでいる間は経験値が入らないよ。</small>','rest',R.rest+'ターンごと')
    const r=row()
    if(rest){
      btn(r,icon('leaf')+'よびだす',()=>{
        if(g.team.length<=R.team)return act('call',a)
        page('入れ替える仲間',()=>companion(a,back))
        const box=list()
        for(const b of g.team)if(b!==g.hero&&b!==g.active)btn(box,pic(b.kind)+name(b),()=>act('call',a,b))
      },'primary')
    }else if(!active){
      btn(r,'チェンジ',()=>act('change',a),'primary',!g.switchable(a))
      if(a!==g.hero)btn(r,'やくそくで休む',()=>act('rest',a),'',g.used()>=R.slots)
      if(!g.canStay(a,g.p))p('安全な床に戻ってからチェンジしよう。')
      if(a!==g.hero&&!a.mood)p('きげんが足りないよ。おやつか、やくそくで休養しよう。')
    }
    if(!active&&a!==g.hero)btn(r,'またあした',()=>confirm('またあした',name(a)+'とお別れする？ この冒険では戻ってこないよ。',()=>act('part',a),()=>companion(a,back)),'danger')
    if(!r.children.length)r.remove()
    if(a.status.poison){
      const supplies=g.bag.flatMap(i=>isStorage(i)&&!i.curse?i.inside:[i])
      const cure=supplies.find(i=>!i.curse&&['mum','mint'].includes(i.id))
      note(itemIcon('med'),'どく ・ あと'+a.status.poison+'行動',
        rest?'やくそく中はダメージを受けずに残り時間が減るよ。':active?'行動するたびにたいりょく−1。控えにすると進行を止められるよ。':'控えではどくが進まないよ。やくそくに入ると安全に治せるよ。','warning')
      if(!rest&&cure)btn(row(),itemIcon('med')+g.label(cure)+'で治す',()=>
        confirm('どくを治す',name(a)+'に'+g.label(cure)+'を使う？　1行動使うよ。',()=>act('use',cure,a),()=>companion(a,back)),'primary')
    }
    stats(a);abilityInfo(a,active)
  }
  function confirm(title,text,yes,back){
    page(title,back);p(text);const r=row()
    btn(r,'やめる',back);btn(r,'決定',yes,'danger')
  }
  function team(){
    page('仲間 ・ チェンジ')
    const r=list()
    for(const a of g.team)btn(r,pic(a.kind)+name(a)+'　Lv.'+a.lv,()=>companion(a,team))
    if(g.team.length===1)p('隣のもちめにはなしかけて、めのあいずで誘ってみよう。')
    if(g.rest.length)btn(row(),'やくそくを見る',bag)
  }
  function invite(e){
    if(g.hint(e)){page('いっしょにいこう',signals);p(g.hint(e));return}
    if(g.needsGift(e)){
      page('贈り物をひとつ渡す',signals)
      p('贈り物の効果は発動しないよ。')
      const r=list()
      for(const i of g.gifts(e))btn(r,itemIcon(i.type)+g.label(i),()=>confirm('贈り物',g.label(i)+'を1個渡して誘う？',()=>offer(i),()=>invite(e)))
    }else offer()
  }
  function offer(gift){
    if(g.team.length>R.team&&g.used()>=R.slots&&(!gift||gift.count>1)){
      const back=()=>offer(gift)
      page('仲間もどうぐも満員だよ',signals)
      p(name(g.front)+'を誘うには、ひとつ空きを作ろう。')
      const choices=list(),available=g.bag.filter(i=>!i.on&&i!==gift)
      function chooseDrop(){
        page('置くどうぐを選ぶ',back)
        p('足もとに置けないときは近くの空いた床に落ちるよ。あとで拾えるよ。')
        const r=list()
        for(const i of available)btn(r,itemIcon(i.type)+g.label(i),()=>
          confirm('枠を空ける',g.label(i)+'を置いて誘う？',()=>act('join',{gift,free:i}),chooseDrop))
      }
      btn(choices,icon('bag')+'どうぐを床に置く',chooseDrop,'primary',!available.length||g.floorSpace(g.p)==null)
      btn(choices,icon('party')+'仲間と別れる',()=>{
        page('お別れする仲間を選ぶ',back)
        const r=list()
        for(const a of [...g.team,...g.rest])if(a!==g.hero&&a!==g.active)
          btn(r,pic(a.kind)+name(a)+'と別れる',()=>confirm('お別れ',name(a)+'と別れて誘う？',()=>act('join',{gift,free:a}),back))
      })
      btn(row(),'誘うのをやめる',close)
    }else act('join',{gift})
  }
  function wildInfo(e){
    const mode=e.shopkeeper&&!g.robbery?'店員さん':e.asleep?'眠っている':e.ai==='flee'&&e.flee&&!e.hostile?'逃げている':e.hostile?'敵対中':'おだやか'
    info(e,e.shopkeeper?'お店の店員さん ・ 勧誘不可':e.title?'おやつの持ち主 ・ 勧誘不可':'友好度 '+e.bond+' / 100　'+mode)
    if(e.shopkeeper)note(icon('bag'),e.staff==='owner'?'商人もちめ（店主）':'バイトのわかぞうもちめ',
      e.staff==='owner'?'お会計や買い取りができるよ。泥棒すると2倍速・超高火力で追いかけてくる！（いたずら無効）':
      'お会計や買い取りができるよ。くろもちめとは融合しないよ。泥棒すると強い力で追ってくる！',g.robbery?'warning':'rest')
    if(e.title)note(itemIcon('snack'),Mochi.titles[e.title][0],Mochi.titles[e.title][1]+' 倒せば必ず宝が落ちるよ。','warning')
    if(e.kind==='breeze')p(g.speed(e)===2?'1ターンに2回行動！ 水あめのつえで足止めしよう。':'のろのろで今は普通の速さ。')
    if(e.kind==='toxin'&&!e.title)p('この子のどくを防いだ回数　'+(e.resisted||0)+' / 2')
    if(e.kind==='snail')p('ねんえきでぶきとぼうぐが傷むよ。仲間に交代しよう。')
    if(e.kind==='worker'&&g.bells)p('鐘が鳴ったので、ざんぎょう中！ '+(e.status.fast?'すいすいで最大4回攻撃。':'隣では2連続攻撃に注意。'))
    if(e.kind==='black')p('同じ部屋を暗くするよ。わかぞう・しろもちめに近づくと融合するよ。')
    if(e.kind==='long')p('正面1〜2マス先まで通常攻撃が届くよ。よく他の子を巻き込むから、お詫び用のシロップを贈ると仲間になるよ。')
    if(e.kind==='rabbit'&&!e.title)p('この子の「ぴょんっ」を受けた回数　'+(e.leaptHits||0)+' / 2')
    if(e.kind==='snowman')p('その場から動かず、周囲5×5に吹雪を放つよ。隣でかちこちを防ごう。')
    if(e.kind==='white')p('すべての良い状態・悪い状態を弾くよ。バフを弾かれると仲間に誘えるよ。廃墟ではくろもちめと融合！')
    if(e.kind==='stone'&&!e.title)p('この子に通常攻撃を当てた回数　'+(e.hitCount||0)+' / 10')
    if(e.kind==='ghost')p('壁の中を移動するよ。壁の中のおばけには、かべぬけ持ち以外からの攻撃は当たらない！　ぼうぐ贈呈で仲間に。')
    if(e.kind==='buried')p('部屋の中央に埋まって動かず、同室に入ると敵対。ぐらぐらは固定40ダメ（浮遊中は無効）。通路で誘おう。')
    if(e.kind==='pixel')p('通常攻撃でときどきのろのろに。友好度がとても上がりづらいけど、最大100で仲間になるよ。')
    if(e.kind==='jelly'&&!e.title)p('通常攻撃で分裂するよ。分裂状況：'+(e.hasSplit?'分裂済み！ 炭酸系を贈ろう':'まだ分裂していない'))
    if(e.kind==='mono'&&!e.title)p('すべての悪い状態を弾いてHP30回復（良い状態は有効）。悪い状態を無効化された回数　'+(e.debuffsBlocked||0)+' / 3')
    if(e.kind==='axe')p('かいしん攻撃（1.5倍）としぜん系への与ダメUP持ち。かいしんぶきを外して贈ると仲間になるよ。')
    if(e.kind==='zombie'&&!e.title)p('被弾で少し回復（倒せば回復なし）＆がぶがぶでふにゃふにゃに。'+(e.debuffedEver?'悪い状態を付与済み（別の子を探そう）':'悪い状態なしで通常攻撃　'+(e.cleanHits||0)+' / 6'))
    if(e.kind==='devil'&&!e.title)p('直線上に「ぐるぐるまほう」を放つ（鏡やつやつやで反射）。ぐるぐるまほうを防いだ回数　'+(e.spinBlocked||0)+' / 2')
    if(e.kind==='lizard'&&!e.title)p('隣から殴るとうろこで反撃！ 悪い状態を「だっぴ」で一括解除するよ。だっぴ状況：'+(e.shedDone?'発動済み！ 友好度60以上で誘えるよ':'まだ発動していない'))
    if(e.asleep)p('近づくと起きることがあるよ。話しかけると必ず起きるよ。')
  }
  function travelDialog(member){
    if(!g.travel||!member)return
    const near=dist(g.p,member.p)===1
    const again=()=>travelDialog(member)
    page('旅のもちめパーティ')
    note(pic(member.kind),S[member.kind].name,'「'+member.talk+'」','rest',member.leader?'リーダー':'旅の仲間')
    if(!member.leader){
      const leader=g.travel.members.find(m=>m.leader)
      if(leader)p('★のついたリーダー（'+S[leader.kind].name+'）に話しかけると、特別なサービスを受けられるよ。')
      btn(row(),'閉じる',close)
      return
    }
    const srv=Mochi.travelServices[member.service]
    note(icon('skill'),srv.name,srv.desc,'manual',srv.cost+'G')
    p('所持もちコイン：'+g.coins+'G　（1出会い1回限り）')
    if(!near){p('隣まで近づいて話しかけよう。');btn(row(),'閉じる',close);return}
    if(g.travel.used){p('この旅パーティのサービスはもう利用済みだよ。またどこかの階で会おうね！');btn(row(),'閉じる',close);return}
    if(g.active.status.mute){p('しーんがとけたら話しかけよう。');btn(row(),'閉じる',close);return}
    if(g.coins<srv.cost){
      p('もちコインが足りないよ（あと '+(srv.cost-g.coins)+'G 必要）。コインを集めたらまた話しかけてね！')
      btn(row(),'閉じる',close)
      return
    }
    if(member.service==='expand'){
      const jars=g.travelExpandTargets()
      if(!jars.length){p('拡張できる収納系いれもの（のろい無し・上限'+R.jarMaxCap+'枠未満）を持っていないよ。');btn(row(),'閉じる',close);return}
      p('容量を＋1するいれものを選ぼう。')
      const box=list()
      for(const j of jars)btn(box,itemIcon(j.type)+g.label(j)+' → '+(jarCap(j)+1)+'枠',()=>
        confirm(srv.name,g.label(j)+'の容量を '+(jarCap(j)+1)+' 枠に拡張する？（'+srv.cost+'G）',()=>act('travel',member,{jar:j}),again))
    }else if(member.service==='capUp'){
      const allies=g.allAllies()
      if(!allies.length){p('レベル上限を上げられる仲間がまだいないよ（主人公は対象外）。');btn(row(),'閉じる',close);return}
      p('レベル上限を＋10する仲間を選ぼう（控え・やくそく含む）。')
      const box=list()
      for(const a of allies)btn(box,pic(a.kind)+'<div>'+name(a)+'<small>Lv.'+a.lv+' / 上限 Lv.'+a.cap+' → Lv.'+Math.min(99,a.cap+10)+'</small></div>',()=>
        confirm(srv.name,name(a)+'のレベル上限を Lv.'+Math.min(99,a.cap+10)+' に上げる？（'+srv.cost+'G）',()=>act('travel',member,{ally:a}),again))
    }else if(member.service==='feast'){
      p('今の操作キャラ（'+name(g.active)+'）が食べるよ。どっちのおやつにする？')
      const box=list()
      Mochi.travelDishes.forEach((dish,idx)=>btn(box,itemIcon('snack')+dish,()=>
        confirm(srv.name,name(g.active)+'が「'+dish+'」を食べる？（'+srv.cost+'G）<br>50%で最大HP＋'+R.cookHP+'・こうげき＋'+R.cookAtk+'、50%で最大HPの50%ダメージ（最低1残り）',()=>act('travel',member,{choice:idx}),again)))
    }else{
      const allies=g.allAllies()
      const skillKey=srv.skill
      if(!allies.length){p('伝授を受けられる仲間がまだいないよ（主人公不可）。');btn(row(),'閉じる',close);return}
      p('「'+skills[skillKey][0]+'」を伝授する仲間を選ぼう（主人公不可・最大'+R.skillSlots+'枠）。')
      const box=list()
      for(const a of allies){
        const ks=a.skills||S[a.kind].skills
        const already=ks.includes(skillKey)
        const b=btn(box,pic(a.kind)+'<div>'+name(a)+'<small>'+(already?'習得済み':'のうりょく '+ks.length+'/'+R.skillSlots)+'</small></div>',()=>{
          if(ks.length<R.skillSlots){
            confirm(srv.name,name(a)+'に「'+skills[skillKey][0]+'」を伝授する？（'+srv.cost+'G）',()=>act('travel',member,{ally:a}),again)
          }else{
            page('のうりょくがいっぱい（'+ks.length+'/'+R.skillSlots+'）',again)
            p(name(a)+'はのうりょくが'+R.skillSlots+'つ埋まっているよ。上書きするのうりょくを選ぶか、諦めよう。（固有能力も上書き可）')
            const ov=list()
            ks.forEach((k,idx)=>btn(ov,icon(skills[k][3]?'skill':'leaf')+'<div>'+skills[k][0]+' を上書き<small>'+skills[k][2]+'</small></div>',()=>
              confirm('のうりょく上書き',name(a)+'の「'+skills[k][0]+'」を忘れて「'+skills[skillKey][0]+'」を覚える？（'+srv.cost+'G）',
                ()=>act('travel',member,{ally:a,replaceIndex:idx}),again)))
            btn(row(),'諦める',again)
          }
        },'',already)
      }
    }
    btn(row(),'やめておく',close)
  }
  function coldInfo(){
    page(g.isCold()?'さむい環境':'あったかい！')
    note(icon('leaf'),g.isCold()?'16〜20階は「さむい」雪景色':'いまはさむさを防いでいるよ',
      'おなかが2ターンごとに減り、移動しなかったターンは冷えで1ダメージ（かちこちは解けないよ）。','rest')
    p('対策：住処・おみせの室内に入る／ぽかぽか状態（ひだまりパン・ほかほかシチュー・しょうが湯）／もこもこマフラー・わた雪マント・いろりの羽織／ゆきだるまもちめにチェンジ。')
    btn(row(),'わかった',close,'primary')
  }
  function shopDialog(staff){
    if(!g.shop)return
    if(g.robbery){page('おみせ');p('どろぼう中はお会計できないよ！ 階段を目指そう！');return}
    const keeper=staff||g.foes.find(e=>e.shopkeeper)
    page('もちめのおみせ')
    if(keeper)note(pic(keeper.kind),g.name(keeper),'「いらっしゃい！ 所持もちコインは '+g.coins+'G だよ。」','rest','店員')
    const owed=g.shopOwed(),sellables=g.shopSellables(),sellTotal=g.shopSellTotal()
    if(owed){
      const unpaidList=g.allCarriedItems().filter(it=>it.unpaid).map(it=>g.label(it))
      const extra=g.shopDebt?'（店内消費分 '+g.shopDebt+'G を含む）':''
      note(icon('bag'),'お会計　'+owed+' もちコイン',(unpaidList.length?unpaidList.join('、')+' ':'')+extra,'warning','未精算')
      if(g.coins<owed)p('もちコインが足りないよ。じゅうたんに不要な品や未精算の品を置いてね。')
      btn(row(),'お会計する（'+owed+'G）',()=>act('pay'),'primary',g.coins<owed)
    }else p('未精算の商品はないよ。じゅうたんの品は拾ってから出口の店員さんでお会計してね。')
    if(sellables.length){
      note(icon('leaf'),'じゅうたんの買い取り　＋'+sellTotal+' もちコイン',
        sellables.map(([,it])=>g.label(it)+'（'+g.sellPrice(it)+'G）').join('、'),'rest',sellables.length+'点')
      btn(row(),'まとめて売る（＋'+sellTotal+'G）',()=>act('sell'),'primary')
    }else p('不要などうぐをじゅうたんの空きマスに置いて話しかけると、まとめて買い取るよ。')
    btn(row(),'閉じる',close)
  }
  function shopExitPrompt(dir,owed){
    page('まだお会計が済んでいないよ！')
    const canPay=g.coins>=owed
    note(pic('merchant'),'商人もちめ','「おっとお客さん！ 未精算が '+owed+' もちコイン残ってるよ！」（所持 '+g.coins+'G）','warning','確認')
    p(canPay?'このまま外へ出ると泥棒になるよ。どうする？':'もちコインが足りないよ！ 店内に戻って商品をじゅうたんに戻すか、不要な品を売ろう。')
    const r=list()
    const stay=btn(r,'店内に戻る',close,'primary')
    if(canPay)btn(r,'払って出る（'+owed+'もちコイン）',()=>act('payMove',dir))
    btn(r,'払わずに出る（泥棒！）',()=>act('move',dir,{steal:true}),'danger')
    stay.focus()
  }
  function signals(){
    const e=g.front
    page('めのあいず（芽の合図）')
    if(!e){p(g.hint());return}
    wildInfo(e)
    if(e.title){btn(row(),'はなしかける',()=>act('talk'));return}
    if(g.hint(e))p(g.hint(e))
    else p('条件がそろったよ。いっしょにいこう！')
    const r=row()
    btn(r,'いっしょにいこう',()=>invite(e),'primary',e.bond<R.friendly)
    btn(r,'またあした',()=>act('bye'),'',!e.hostile||e.bond<R.friendly)
    p('敵対中の子に「またあした」で、戦わずに経験値をもらえるよ。')
    btn(row(),'はなしかける',()=>act('talk'))
  }
  function inspect(e){
    page('もちめのようす')
    wildInfo(e)
    if(e===g.front){
      const r=row()
      if(e.shopkeeper&&!g.robbery)btn(r,'おみせ（会計・売却）',()=>shopDialog(e),'primary')
      else btn(r,'はなしかける',()=>act('talk'),'primary')
      if(!e.title&&!e.shopkeeper)btn(r,'めのあいず',signals)
      btn(r,'こうげき',()=>act('attack'),'danger')
    }else p('隣まで近づくと、はなしかけられるよ。')
    if(!e.shopkeeper&&e.bond>=R.friendly)p(g.hint(e)||'いっしょにいこう、と誘えるよ。')
    stats(e);abilityInfo(e)
  }
  function bag(sorted=false){
    page('どうぐ　'+g.used()+' / '+R.slots+'　・　'+g.coins+'G')
    const actions=row()
    btn(actions,sorted===true?'整理しました ✓':'整理',()=>{g.sortBag();bag(true)},'',g.bag.length<2)
    const i=g.items.get(g.p)
    if(i)btn(actions,itemIcon(i.type)+'あしもと ・ '+g.label(i),()=>detail(i,bag))
    const r=list()
    for(const a of g.rest)btn(r,pic(a.kind)+'<div>'+name(a)+'<small>やくそく　きげん '+a.mood+' / '+a.maxMood+'</small></div>',()=>companion(a,bag),'promise')
    for(const it of g.bag)btn(r,itemIcon(it.type)+'<div>'+g.label(it)+'<small>'+types[it.type]+(items[it.id].japanese?' ・ 和菓子':'')+'</small></div>',()=>detail(it))
    if(!g.used())p('まだ何も持っていないよ。')
  }
  function landmark(){
    const treat=g.treat===g.p
    page(treat?'だれかのおやつ':'ぴょんぴょんきのこ')
    if(treat){
      const count=g.team.length-1+g.rest.length
      note(itemIcon('snack'),'食べると、次の階に強い持ち主が必ず来るよ！',
        count?'控え・やくそくを含む仲間 '+count+'匹のきげん ＋'+R.stolenMood+'。主人公は対象外。':
        '今は仲間がいないので、回復する子はいないよ。','warning')
    }else note(icon('leaf'),'おたから小島から岸へ','同じ部屋の岸に跳ぶよ。何度でも使えるよ。','rest')
    p('使うと1行動。見送っても「あしもと」から選び直せるよ。')
    const r=row()
    btn(r,'やめておく',close).focus()
    btn(r,treat?'食べる':'岸へ跳ぶ',()=>act(treat?'taste':'spring'),treat?'danger':'primary')
  }
  function visit(f){
    const {service,kind,used}=f,role=Mochi.roles[service],again=()=>visit(f)
    const near=g.p+g.face===f.p
    page('もちめの住処')
    if(kind){
      note(pic(kind),S[kind].name,'「'+Mochi.chatter[kind]+'」','rest','住民')
      if(near)note(icon('book'),'森のうわさ',f.hint)
    }else note(itemIcon('promise'),'空いているベッド','あたたかい毛布が敷いてある。','rest')
    if(!near){p('隣まで近づくと、'+role+'ができるよ。');return}
    if(used){
      p(role+'は利用済みだよ。')
      if(kind&&!(f.refills>=R.refillLimit)){
        p('この子におやつを投げると、もう一度だけ利用できるよ。')
        btn(row(),icon('bag')+'どうぐを開く',bag)
      }
      return
    }
    if(g.active.status.mute&&kind){p('しーんがとけたら話しかけよう。');return}
    p('無料 ・ 1回限り。決定すると1行動で、敵も動くよ。')
    if(service==='gift'||service==='bed'){
      const it=service==='gift'?g.item(f.gift):null
      const full=it&&!g.stack(it)&&g.used()>=R.slots
      const text=it?g.label(it)+'を受け取るよ。':'メイン全員のたいりょく ＋'+R.restHP+'、きげん ＋'+R.restMood+'。'
      p(text)
      if(full)p('どうぐがいっぱい。空きを作ってから来てね。')
      btn(row(),role,()=>confirm(role,text+' 1行動使うよ。',()=>act('visit',f),again),'primary',full)
      return
    }
    const mix=service==='combine'
    const pick=(base,part,back)=>{
      const result=g.preview(f,base,part)
      if(!result)return
      confirm(role,'残る品　'+g.label(result)+'<br>強化前　'+g.label(base)+
        (part?'<br>失う品　'+g.label(part)+'<br>素材の能力は引き継がないよ。':'')+'<br>1行動使うよ。',
        ()=>act('visit',f,{base,part}),back)
    }
    function materials(base){
      page('合成 ・ 失う素材を選ぶ',again)
      p('残す品　'+g.label(base))
      const box=list()
      for(const i of g.bag)if(g.preview(f,base,i))
        btn(box,itemIcon(i.type)+g.label(i),()=>pick(base,i,()=>materials(base)))
    }
    note(icon('skill'),role,mix?'同じ分類の装備から＋値だけ足すよ。素材は外した＋1以上の品。先に残す品を選んでね。':
      '選んだぶきかぼうぐの強化値を'+R.smithPlus+'上げるよ。')
    p('装備中も選べるよ。のろいは対象外。上限は＋'+R.plusLimit+'。')
    const box=list()
    for(const i of g.bag)if(mix?g.bag.some(j=>g.preview(f,i,j)):g.preview(f,i))
      btn(box,itemIcon(i.type)+g.label(i),()=>mix?materials(i):pick(i,null,again))
    if(!box.children.length)p('今は選べる装備がないよ。また来てね。')
  }
  function trapInfo(t){
    if(!t?.seen)return
    const [,kind,rate]=traps[t.id]
    if(kind==='hurt')p('最大たいりょくの'+rate*100+'%のダメージ。今ふむと '+g.active.hp+' → '+(g.active.hp-g.burstLoss(g.active,rate))+'。罠だけでは0にならないよ。')
  }
  function feet(){
    if(g.landmark(g.p))return landmark()
    page('あしもと')
    const i=g.items.get(g.p),trap=g.traps.get(g.p)
    p(terrain[g.tiles[g.p]]+(trap?.seen?' ・ '+traps[trap.id][0]:''))
    if(g.stairs===g.p)btn(row(),'階段を降りる',()=>act('stairs'),'primary')
    if(trap?.seen){
      trapInfo(trap)
      if(trap.owner)p((trap.owner===g.active.id?'自分が残した罠だよ。':'どろどろもちめが残した罠だよ。')+'敵にも効くよ。')
      btn(row(),'ふむ',()=>act('stepTrap'),'danger')
    }
    if(!i){p('ここにどうぐは落ちていないよ。');return}
    btn(list(),itemIcon(i.type)+g.label(i),()=>detail(i,feet))
    const options=row()
    btn(options,'拾う',()=>act('pick'),'primary',g.used()>=R.slots&&!g.stack(i))
    const openJars=i.type==='jar'?[]:g.bag.filter(j=>isStorage(j)&&!j.curse&&j.inside.length<jarCap(j))
    if(openJars.length)btn(options,'ポッケにいれる',()=>{
      if(openJars.length===1)return act('use',openJars[0],[i])
      page('いれるポッケを選ぶ',feet)
      const r=list()
      for(const j of openJars)btn(r,itemIcon(j.type)+g.label(j),()=>act('use',j,[i]))
    })
    btn(options,'交換',()=>{
      page('交換するどうぐ',feet)
      p('あしもとの「'+g.label(i)+'」と入れ替えるよ。なげものはまとめて交換。')
      const r=list()
      for(const it of g.bag)if(!it.on)btn(r,itemIcon(it.type)+g.label(it),()=>act('swap',i,it))
    },'',!g.bag.some(it=>!it.on))
    p('名前を押すと、床に置いたまま使えるよ。')
  }
  function pocket(i,mode,back){
    page(mode+' ・ '+g.label(i),back)
    const room=jarCap(i)-i.inside.length
    if(mode!=='みる'){
      const take=mode==='とりだす'
      p('まとめて選んでも1ターン。'+(take?'どうぐの空きは '+(R.slots-g.used())+' 枠。':'残り '+room+' 個しまえるよ。'))
      const ground=g.items.get(g.p)
      const floorCandidate=!take&&ground&&ground.type!=='jar'&&ground!==i?[ground]:[]
      const selected=new Set(),available=take?i.inside:[...floorCandidate,...g.bag.filter(t=>!t.on&&t.type!=='jar')]
      const actions=row()
      const confirm=btn(actions,'決定',()=>act(take?'take':'use',i,[...selected]),'primary',true)
      const fits=group=>take?g.used()+g.takeSlots(group)<=R.slots:group.length<=room
      if(take&&available.length>1)btn(actions,'ぜんぶ選ぶ',()=>{
        for(const it of available)selected.add(it)
        sync()
      },'',!fits(available))
      const choices=list()
      if(!available.length)p('選べるどうぐがないよ。')
      function sync(){
        confirm.textContent=selected.size+' 個を'+mode
        confirm.disabled=!selected.size
        available.forEach((t,j)=>{
          const b=choices.children[j],on=selected.has(t)
          b.setAttribute('aria-pressed',on);b.disabled=!on&&!fits([...selected,t])
        })
      }
      for(const t of available)btn(choices,itemIcon(t.type)+(t===ground?'あしもと ・ ':'')+g.label(t),()=>{
        if(selected.has(t))selected.delete(t);else selected.add(t)
        sync()
      })
      sync()
    }else{
      p(i.inside.length?'使いたいどうぐを選んでね。取り出さずに使えるよ。':'まだ何も入っていないよ。')
      const r=list()
      for(const t of i.inside){
        const title=itemIcon(t.type)+'<div>'+g.label(t)+'<small>'+items[t.id].desc+'</small></div>'
        btn(r,title,()=>detail(t,()=>pocket(i,mode,back)),'info')
      }
    }
  }
  function detail(i,back=bag){
    page(g.label(i),back)
    const def=items[i.id],floor=g.items.get(g.p)===i,jar=g.pocketOf(i)
    note(itemIcon(i.type),types[i.type],def.desc,'itemNote',i.unpaid?'未精算 '+(i.shopPrice||g.buyPrice(i))+'G':floor?'あしもと':jar?'ポッケの中':i.on?'装備中':'もちもの')
    if(g.shop&&!g.robbery&&!i.unpaid)p('おみせで売ると '+g.sellPrice(i)+' もちコイン。'+(g.isCarpet(g.p)?'ここに置いて店員さんに話すと売れるよ。':''))
    if(['weapon','armor'].includes(i.type))p('現在の装備効果　'+(i.type==='weapon'?'こうげき ':'ぼうぎょ ')+(g.gearValue(i)>=0?'＋':'')+g.gearValue(i))
    if(jar?.curse){p('ポッケののろいを解いてね。');return}
    if(isGear(i)&&!i.on){
      const old=g.bag.find(t=>t.type===i.type&&t.on)
      if(old){
        const delta=i.type==='charm'?0:g.gearValue(i)-g.gearValue(old)
        p('今の装備　'+g.label(old).replace('装備中 ・ ','')+(i.type==='charm'?'':'<br>付け替えると '+(i.type==='weapon'?'こうげき':'ぼうぎょ')+' '+(delta>=0?'＋':'')+delta))
      }
    }
    if(i.curse)p('のろいがかかっている。おひさま便りで解こう。')
    if(isGear(i)&&g.active!==g.hero)p('主人公にチェンジしてから装備しよう。')
    const r=row()
    if(isStorage(i)){
      for(const mode of ['いれる','みる','とりだす']){
        btn(r,mode,()=>pocket(i,mode,()=>detail(i,back)),mode==='いれる'?'primary':'',
          mode==='いれる'?i.inside.length>=jarCap(i):mode==='とりだす'&&!i.inside.length)
      }
    }else if(i.type==='jar'){
      btn(r,'おす',()=>act('use',i),'primary',i.uses===0)
    }else if(['med','snack'].includes(i.type)){
      p('使う相手を選ぼう。')
      const choices=list()
      for(const a of g.team)if(i.type==='med'||a!==g.hero)
        btn(choices,pic(a.kind)+name(a)+' '+(i.type==='med'?a.hp+'/'+a.max:'きげん '+a.mood+' / '+a.maxMood),()=>act('use',i,a))
      if(i.type==='snack'){
        if(g.front&&!g.front.title)btn(choices,'目の前の'+name(g.front)+'にあげる',()=>act('use',i,g.front))
        else p('野生の子には、隣で向きを合わせてから渡せるよ。')
      }
    }else if(i.type==='throw'){
      if(!floor&&!jar){
        btn(r,i.on?'外す':'装備する',()=>act('equip',i),'',g.active!==g.hero)
        p(g.active!==g.hero?'装備は主人公にチェンジしてから。':'装備すると「なげる」ボタンか R で1個ずつ投げられるよ。')
      }
    }else{
      btn(r,isGear(i)?i.on?'外す':'装備する':i.type==='food'?'食べる':'使う',()=>act('use',i),'primary',i.uses===0)
    }
    if(!i.on||i.type==='throw'&&g.active===g.hero){
      const actions=row()
      btn(actions,'なげる',()=>act('toss',i),i.type==='throw'?'primary':'',!!i.curse)
      if(floor){
        btn(actions,'拾う',()=>act('pick'))
        const openJars=i.type==='jar'?[]:g.bag.filter(j=>isStorage(j)&&!j.curse&&j.inside.length<jarCap(j))
        if(openJars.length)btn(actions,'ポッケにいれる',()=>{
          if(openJars.length===1)return act('use',openJars[0],[i])
          page('いれるポッケを選ぶ',()=>detail(i,back))
          const r=list()
          for(const j of openJars)btn(r,itemIcon(j.type)+g.label(j),()=>act('use',j,[i]))
        })
      }
      else if(jar)btn(actions,'とりだす',()=>act('take',jar,[i]),'',!g.stack(i)&&g.used()>=R.slots)
      else if(!i.on){
        const ground=g.items.get(g.p)
        if(ground)btn(actions,'あしもとと交換',()=>confirm('どうぐの交換',g.label(i)+'を置いて、'+g.label(ground)+'を拾う？',
          ()=>act('swap',ground,i),()=>detail(i,back)),'primary')
        else btn(actions,'足もとに置く',()=>act('drop',i))
      }
      p('<small>なげる方向　'+'↑↗→↘↓↙←↖'[dirs.indexOf(g.face)]+'　'+
        (def.effect==='boomJar'?'着弾点中心の3×3に大爆発して消滅するよ。':
          ({throw:'命中で1個消費。',snack:'野生の子と仲よくなる。利用済みの住民にはおかわりをお願いできるよ。',med:'当たった子に効くよ。',wand:'当たると振ったときと同じ効果が発動して消滅（残0回でも有効）。',food:'床に落ちると、ぴよもちめが食べるかも。'}[i.type]||'飛んだ先の床に落ちるよ。'))+'</small>')
    }
  }
  function map(){
    page(g.floor+'F　'+g.def.name)
    mini(g,node('canvas'))
    node('div','<span>あなた</span><span>もちめ</span><span>階段</span>','legend')
    if(g.ownerDue)p('次の階で、おやつの持ち主が待っているよ。')
    if(g.shop)p('金色の床はおみせのじゅうたん。所持もちコイン '+g.coins+'G。'+(g.shopOwed()?' 未精算 '+g.shopOwed()+'G。':''))
    if(g.travel&&g.travel.members.some(m=>g.seen.has(m.p)))p('水色の点は旅のもちめパーティ。★のリーダーに話しかけよう。')
    if(g.home&&g.home.props.some(f=>g.seen.has(f.p)))p('青緑の四角は住処の家具。隣で「はなす」を押そう。')
    if(g.shadow())p('くろもちめと同じ部屋。いま見えるのは周囲3マスまで。部屋を出ると明るくなるよ。')
    note(itemIcon('charm'),'この階で '+g.turn+' ターン','1回目で全員が敵対、2回目でお知らせ、3回目でおうちに帰るよ。','rest','次の鐘まで '+(R.bell-g.turn%R.bell))
  }
  function history(){
    page('冒険の記録')
    const journal=node('ol','','journal')
    for(const msg of [...g.log].reverse())node('li',msg,'',journal)
  }
  function setZoom(percent){
    stopWalking()
    close()
    zoom.value=percent
    try{localStorage.setItem(zoomKey,String(percent))}catch{}
    hover.hidden=true
    $('effects').replaceChildren()
    draw(g)
  }
  // Escape should stop a held walk even when there is no gap between frames.
  function pauseWalk(){
    stopWalking()
    pendingMenu=canQueue
  }
  function menu(){
    page('ひとやすみ')
    const selection=node('section','','zoom')
    node('div','<b>迷宮の表示倍率</b><span>標準 '+zoom.default+'%</span>','zoomTitle',selection)
    const levels=node('div','','levels',selection)
    for(const percent of zoom.levels){
      const b=btn(levels,percent+'%',()=>setZoom(percent))
      b.setAttribute('aria-pressed',String(percent===zoom.value))
    }
    const box=list()
    btn(box,icon('book')+'あそびかた',()=>guide(menu))
    btn(box,'仲間のようす',team);btn(box,'地図とおやつのかね',map)
    btn(box,'冒険の記録',history)
    btn(box,icon(sound?'on':'off')+'効果音　'+(sound?'オン':'オフ'),()=>{toggle();menu()})
    if(Mochi.debug)btn(box,'開発者メニュー',debug)
    btn(box,'タイトルへ戻る',()=>confirm('冒険を終える','この冒険の続きは遊べなくなるよ。タイトルに戻る？',home,menu))
  }
  const debug=()=>Mochi.debug?.({g,page,menu,btn,row,node,p,close,start,refresh,present})
  function move(d,face=false){act(turnOnly||face?'face':'move',d)}
  // A press owns one deadline. Pointer movement never issues a walking command.
  function stride(press){
    if(held!==press||motion.busy||!g||g.end||dialog.open||document.hidden)return stopWalking()
    const d=press.d
    const before=g.p,item=g.items.has(g.p+d),n=g.total,u=g.active
    const states=Object.keys(u.status).join()
    const enemies=new Map(g.foes.filter(e=>e.hostile&&!e.asleep&&!e.status.hide&&g.visible.has(e.p))
      .map(e=>[e.id,{near:dist(g.p,e.p)<=1,charge:e.charge}]))
    const delay=press.started?tuning.repeat:tuning.hold
    press.started=true
    const started=performance.now()
    move(d)
    const danger=g.foes.some(e=>e.hostile&&!e.asleep&&!e.status.hide&&g.visible.has(e.p)&&
      (!enemies.has(e.id)||dist(g.p,e.p)<=1&&!enemies.get(e.id).near||e.charge&&!enemies.get(e.id).charge))
    if(held!==press||g.total===n||item||g.end||g.p!==before+d||g.p===g.stairs||danger||
      g.active!==u||states!==Object.keys(u.status).join()||
      g.fx.some(f=>f.text.startsWith('−')&&f.p===g.p)||
      ['sticky','confuse','shock','stone','sleep'].some(k=>g.active.status[k])){
      canQueue=false
      stopWalking();return
    }
    if(press.released)return stopWalking()
    press.timer=setTimeout(()=>repeat(press),Math.max(0,delay-(performance.now()-started)))
  }
  function repeat(press){
    if(held!==press)return
    if(motion.busy){press.ready=()=>repeat(press);return}
    press.ready=null
    if(!press.d){
      // Keep the cadence in the dead zone, even for fast crossings.
      press.timer=setTimeout(()=>repeat(press),tuning.repeat)
      return
    }
    const q=g.p+press.d
    const blocker=g.at(q)
    if(press.started&&(blocker&&!blocker.status.hide||!g.can(g.active,q)||g.traps.get(q)?.seen||
      g.tiles[q]==='^'&&!g.active.status.float))return stopWalking()
    stride(press)
  }
  function startStride(code,d){
    if(motion.busy&&!canQueue)return
    const press=held={code,d,started:false}
    repeat(press)
  }
  function release(code){
    if(contact?.id===code){
      const wait=contact.wait
      contact=null
      lightPad(-1)
      if(wait&&!motion.busy&&!dialog.open)return act('wait')
    }
    if(held?.code!==code)return
    // Only a separate, freshly tapped direction can be buffered during a quiet step.
    if(!held.started&&!held.slid&&held.d)held.released=true
    else stopWalking()
  }
  addEventListener('keyup',e=>release(e.code))
  function resetInput(){
    stopWalking()
    if(turnOnly){turnOnly=false;if(g&&!motion.busy)refresh()}
  }
  addEventListener('blur',resetInput)
  addEventListener('pagehide',resetInput)
  addEventListener('resize',resetInput)
  window.visualViewport?.addEventListener('resize',resetInput)
  window.screen.orientation?.addEventListener('change',resetInput)
  document.addEventListener('visibilitychange',()=>{resetInput();resume()})
  // An extra finger cancels the gesture and cannot trigger the button under it.
  const touches=new Set()
  let multi=false,pressedInDialog=false
  addEventListener('pointerdown',e=>{
    pressedInDialog=dialog.contains(e.target)
    stopWalking()
    if(e.pointerType!=='touch')return
    if(e.isPrimary){touches.clear();multi=false}
    touches.add(e.pointerId)
    if(!e.isPrimary||touches.size>1){
      multi=true;e.preventDefault();e.stopImmediatePropagation()
    }
  },true)
  addEventListener('click',e=>{
    if(multi&&e.detail&&e.pointerType!=='mouse'){e.preventDefault();e.stopImmediatePropagation()}
  },true)
  addEventListener('pointerup',e=>{touches.delete(e.pointerId);release(e.pointerId)},true)
  addEventListener('pointercancel',e=>{touches.delete(e.pointerId);stopWalking()},true)
  addEventListener('lostpointercapture',e=>{
    if(contact?.id===e.pointerId||held?.code===e.pointerId&&!held.released)stopWalking()
  },true)
  const pad=$('directions')
  for(const event of ['selectstart','contextmenu','dragstart'])document.addEventListener(event,e=>{
    if(!e.target.closest?.('input,textarea,select,[contenteditable]'))e.preventDefault()
  })
  function directionAt(e,initial){
    const {left,top,width}=pad.getBoundingClientRect()
    return sector((e.clientX-left)*2/width-1,(e.clientY-top)*2/width-1,contact?.index,initial)
  }
  pad.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return
    e.preventDefault()
    if(motion.busy&&!canQueue)return
    if(landscape.matches||portrait.matches){
      const index=directionAt(e,true)
      if(index===-1||index===null&&motion.busy)return
      pad.setPointerCapture(e.pointerId)
      contact={id:e.pointerId,index,aim:turnOnly,wait:index===null&&!turnOnly,center:index===null}
      lightPad(index)
      if(index===null)return
      if(turnOnly)return move(dirs[index],true)
      startStride(e.pointerId,dirs[index])
      return
    }
    const button=e.target.closest('button')
    if(!button)return
    const d=Number(button.dataset.d)
    if(!d)return act('wait')
    if(turnOnly)return move(d)
    button.setPointerCapture(e.pointerId)
    startStride(e.pointerId,d)
  })
  // Use fresh coordinates before the next animation frame when available.
  // The normal pointermove fallback may repeat the same sector, which is a no-op.
  pad.addEventListener('pointerrawupdate',steer)
  pad.addEventListener('pointermove',steer)
  function steer(e){
    if(contact?.id!==e.pointerId)return
    const index=directionAt(e,false)
    if(index===contact.index)return
    if(index===-1||contact.center&&!contact.aim)return stopWalking()
    contact.index=index
    lightPad(index,index===null&&!contact.aim)
    if(contact.aim){
      if(index!==null)move(dirs[index],true)
    }else if(held?.code===e.pointerId){
      held.slid=true
      held.d=index===null?null:dirs[index]
    }
  }
  for(const event of ['click','contextmenu'])$('play').addEventListener(event,e=>{
    if(motion.busy){
      if(event==='click'&&e.target.closest('#menu'))pauseWalk()
      e.preventDefault();e.stopImmediatePropagation()
    }
  },true)
  function social(fn){
    const here=g.residentAt(g.p+g.face)
    if(here)return visit(here)
    const trav=g.travelerAt?.(g.p+g.face)
    if(trav)return travelDialog(trav)
    if(g.front?.shopkeeper&&!g.robbery)return shopDialog(g.front)
    if(!g.front){
      const locals=g.home?.props.filter(f=>dist(g.p,f.p)===1)||[]
      const travs=g.travel?.members.filter(m=>dist(g.p,m.p)===1)||[]
      const near=g.foes.filter(e=>dist(g.p,e.p)===1&&!e.status.hide)
      if(!near.length&&locals.length===1){
        act('face',locals[0].p-g.p)
        return visit(locals[0])
      }
      if(!near.length&&!locals.length&&travs.length===1){
        act('face',travs[0].p-g.p)
        return travelDialog(travs[0])
      }
      if(near.length===1){
        act('face',near[0].p-g.p)
        if(near[0].shopkeeper&&!g.robbery)return shopDialog(near[0])
      }
    }
    fn()
  }
  function aim(){turnOnly=!turnOnly;refresh()}
  function skill(){
    if(g.active.charge)return act('release')
    page('わざと特殊能力');abilityInfo(g.active,true)
    if(g.active.status.mute)p('しーんのあいだはわざを使えないよ。')
  }
  const actions=[
    ['attack','こうげき',()=>act('attack')],['skill','わざ',skill],
    ['talk','はなす',()=>social(()=>act('talk'))],['signal','めのあいず',()=>social(signals),'leaf'],
    ['bag','どうぐ',bag],['party','仲間',team],['face','向き',aim],['stairs','階段',()=>act('stairs')]
  ]
  for(const [id,title,fn,k] of actions){
    const key={attack:'Z',talk:'T',signal:'G',skill:'X',bag:'I',party:'C',face:'F',stairs:'Enter'}[id]
    const b=btn($('actions'),icon(k||id)+title+'<kbd>'+key+'</kbd>',fn);b.id=id;b.title=title+' ('+key+')'
  }
  for(const k of [7,0,1,6,-1,2,5,4,3]){
    const b=btn($('directions'),k<0?'足踏み':'↑↗→↘↓↙←↖'[k],e=>{if(e.detail===0&&!e.pointerType)k<0?act('wait'):move(dirs[k])},k<0?'wait':'')
    b.dataset.d=dirs[k]||0
  }
  const lightPad=Mochi.pad.mount(pad,dirs)
  function fitControls(){
    const classes=document.documentElement.classList
    classes.toggle('handheld',landscape.matches)
    classes.toggle('upright',portrait.matches)
    classes.toggle('roundPad',landscape.matches||portrait.matches)
    resetInput()
  }
  landscape.addEventListener('change',fitControls)
  portrait.addEventListener('change',fitControls)
  fitControls()
  $('start').onclick=()=>start();$('how').onclick=()=>guide()
  $('player').onclick=()=>companion(g.active)
  $('clock').onclick=$('map').onclick=map
  $('log').onclick=history;$('menu').onclick=menu
  const hover=node('div','','tileHint',$('field'))
  hover.hidden=true
  $('board').onpointerleave=()=>{hover.hidden=true}
  function tileAction(ev){
    const q=select(ev)
    if(q<0||motion.busy||g.end)return
    if(q===g.p)return feet()
    const d=toward(g.p,q)
    if(turnOnly||ev.shiftKey||ev.type==='contextmenu')return act('face',d)
    const raw=g.at(q),e=raw&&!(raw.enemy&&raw.status.hide)?raw:null,i=g.items.get(q),t=g.traps.get(q)
    const trav=g.travelerAt?.(q),cl=g.cloneAt?.(q)
    if(ev.pointerType==='mouse'&&!e&&!trav&&dist(q,g.p)===1&&g.can(g.active,q))return move(d)
    act('face',d)
    if(!g.visible.has(q))return
    if(g.residentAt(q))visit(g.residentAt(q))
    else if(trav)travelDialog(trav)
    else if(cl){page('分裂スライムもちめ');p('味方のスライムもちめから分裂したよ（HP '+cl.hp+' / '+cl.max+'）。敵を自動で攻撃し、歩くと場所を入れ替えられるよ。')}
    else if(e){if(e.shopkeeper&&!g.robbery&&dist(q,g.p)===1)shopDialog(e);else inspect(e)}
    else if(g.piles?.has(q)){page('マスのようす');p(g.piles.get(q)+' もちコイン。上に乗ると拾えるよ。')}
    else if(g.landmark(q)){
      page('マスのようす')
      p(q===g.treat?'だれかのおやつ。食べると次の階に強い持ち主が現れるよ。':'ぴょんぴょんきのこ。乗ると岸に帰れるよ。')
    }
    else if(i||t?.seen||!'.#X'.includes(g.tiles[q])){
      page('マスのようす')
      p(terrain[g.tiles[q]]+(t?.seen?' ・ '+traps[t.id][0]:''))
      if(i){
        node('div',itemIcon(i.type)+(i.known?g.label(i):types[i.type]),'info')
        p(i.known?items[i.id].desc:'まだ調べていないよ。上に乗ると名前がわかるよ。')
      }
      if(g.tiles[q]==='*')p('動かせないこだま鏡。つえの光やすいすいまほうを、来た方向に跳ね返すよ。')
      trapInfo(t)
      if(g.tiles[q]==='^')p('踏むとたいりょくが'+R.spikes+'減るよ。ふわふわなら平気。')
    }
  }
  $('board').onclick=tileAction
  $('board').oncontextmenu=e=>{e.preventDefault();tileAction(e)}
  $('board').onpointermove=e=>{
    if(e.pointerType!=='mouse'||motion.busy)return
    const p=select(e)
    const on=p>=0&&g.visible.has(p)
    $('board').style.cursor=on?'pointer':'crosshair'
    hover.hidden=!on
    if(!on)return
    const [xx,yy]=position(p),board=$('board')
    const size=80*board.clientWidth/board.width
    const walk=dist(p,g.p)===1&&g.can(g.active,p)
    const seenFoe=g.at(p)&&!(g.at(p).enemy&&g.at(p).status.hide)?g.at(p):null
    hover.textContent=p===g.p?'あしもと':turnOnly||e.shiftKey?'向き':g.residentAt(p)?'住処':g.travelerAt?.(p)?'旅パーティ':g.cloneAt?.(p)?(dist(p,g.p)===1?'入替':'分裂体'):seenFoe?(seenFoe.shopkeeper&&!g.robbery?'おみせ':'ようす'):g.piles?.has(p)?g.piles.get(p)+'G':g.landmark(p)?'調べる':
      g.tiles[p]==='^'?'とげ':g.tiles[p]==='*'?'こだま鏡':walk?'移動':
      g.items.has(p)||g.traps.get(p)?.seen||!'.#X'.includes(g.tiles[p])?'調べる':'向き'
    Object.assign(hover.style,{left:xx*board.clientWidth+'px',top:yy*board.clientHeight+'px',width:size+'px',height:size+'px'})
  }
  $('feet').onclick=feet
  $('fire').onclick=()=>act('fire')
  dialog.oncancel=e=>{e.preventDefault();if(backPage)backPage();else if(!g?.end)close()}
  // A held finger can finish on a newly opened modal. Only accept a click
  // that started inside it, so releasing the pad cannot dismiss a prompt.
  dialog.addEventListener('click',e=>{
    if(e.detail&&!pressedInDialog){e.preventDefault();e.stopImmediatePropagation();return}
    if(e.target===dialog&&!g?.end)close()
  },true)
  const keys={ArrowUp:0,ArrowRight:2,ArrowDown:4,ArrowLeft:6,KeyW:0,KeyD:2,KeyS:4,KeyA:6,KeyQ:7,KeyE:1,KeyY:5,KeyV:3,
    Numpad8:0,Numpad9:1,Numpad6:2,Numpad3:3,Numpad2:4,Numpad1:5,Numpad4:6,Numpad7:7}
  addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    if(motion.busy){
      if(e.code==='Escape'&&!e.repeat)pauseWalk()
      else if(canQueue&&!e.repeat&&!e.shiftKey&&e.code in keys){stopWalking();startStride(e.code,dirs[keys[e.code]])}
      e.preventDefault();return
    }
    if(dialog.open){
      if(e.repeat&&e.code==='Space'){e.preventDefault();return}
      if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code)&&!e.target.matches('input,select')){
        const options=[...inside.querySelectorAll('button:enabled,summary')]
        if(!options.length)return
        e.preventDefault()
        const inc=['ArrowDown','ArrowRight'].includes(e.code)?1:-1
        options[(options.indexOf(document.activeElement)+inc+options.length)%options.length].focus()
      }
      return
    }
    if(!g){
      if(e.code==='Enter'&&document.activeElement===document.body){e.preventDefault();start()}
      return
    }
    if(['+','-','=','0'].includes(e.key)){
      e.preventDefault()
      const i=zoom.levels.indexOf(zoom.value)+(e.key==='-'?-1:1)
      if(!e.repeat)setZoom(e.key==='0'?zoom.default:zoom.levels[i]??zoom.value)
      return
    }
    const fn={KeyZ:()=>act('attack'),KeyT:()=>social(()=>act('talk')),KeyG:()=>social(signals),KeyB:feet,KeyR:()=>act('fire'),KeyX:skill,KeyC:team,KeyI:bag,KeyM:map,
      Space:()=>act('wait'),Numpad5:()=>act('wait'),Enter:()=>act('stairs'),Escape:menu,KeyF:aim,Backquote:Mochi.debug?debug:null}[e.code]
    const slot=/^Digit[1-4]$/.test(e.code)?Number(e.key)-1:-1
    if(!fn&&!(e.code in keys)&&!(slot>=0))return
    e.preventDefault()
    if(e.repeat)return
    stopWalking()
    if(slot>=0)quick(g.team[slot])
    else if(fn)fn()
    else if(turnOnly||e.shiftKey)move(dirs[keys[e.code]],true)
    else startStride(e.code,dirs[keys[e.code]])
  })
  new ResizeObserver(()=>{if(shown&&$('board').clientHeight)draw(shown)}).observe($('field'))
  for(const img of [...Object.values(Mochi.frames),Mochi.tiles,Mochi.snowTiles,Mochi.ruinTiles,Mochi.atlas])img.onload=()=>{if(shown)draw(shown)}
})()
