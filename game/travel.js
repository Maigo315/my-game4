'use strict'
;(() => {
  const {Game,rules:R,species,skills,items,dirs,axes,dist,search}=Mochi
  const travelServices={
    expand:{kind:'matryoshka',cost:2000,name:'いれもの＋1拡張',
      desc:'持っている収納系いれもの（どんぐりポッケ等）の容量を＋1拡張するよ（最大'+R.jarMaxCap+'枠・のろい不可）。'},
    capUp:{kind:'brave',cost:5000,name:'レベル上限＋10',
      desc:'選んだ仲間1匹（控え・やくそく含む）のレベル上限を＋10するよ！'},
    feast:{kind:'cook',cost:1000,name:'二択のおやつ',
      desc:'2つのおやつから1つを選んで今の操作キャラが食べるよ。50%で最大たいりょく＆こうげき永続UP、50%で最大たいりょくの50%ダメージ（最低1残り）。'},
    teach_throw:{kind:'round',cost:3000,skill:'mochiThrow',name:'伝授：もちなげ',
      desc:'仲間1匹に「もちなげ」（周囲7×7のランダムな敵に約0.8倍ダメージ）を伝授するよ（主人公不可）。'},
    teach_double:{kind:'pirate',cost:10000,skill:'doubleHit',name:'伝授：にかいこうげき',
      desc:'仲間1匹に「にかいこうげき」（通常攻撃が2連続・攻撃時きげん消費）を伝授するよ（主人公不可）。'},
    teach_rush:{kind:'centaur',cost:3000,skill:'rush',name:'伝授：とっしん',
      desc:'仲間1匹に「とっしん」（1ターンためて正面5マス貫通攻撃＋6マス目着地）を伝授するよ（主人公不可）。'},
    teach_negotiate:{kind:'worker',cost:5000,skill:'negotiator',name:'伝授：こうしょうにん',
      desc:'仲間1匹に「こうしょうにん」（その階でパーティ全体が敵対もちめに話しかけた回数×与ダメUP・最大5回）を伝授するよ（主人公不可）。'}
  }
  const travelTalk=[
    '旅のもちめパーティだよ！　リーダーに話しかけると特別なサービスを受けられるよ。',
    '11階から先のどこかで、ぼくたち旅パーティに出会えるよ。コインを貯めておいてね！',
    '伝授は仲間限定だよ。のうりょくが4つ埋まっていても、入れ替えられるんだって。',
    '残り0回のつえでも、敵に投げつければ1回ぶんの効果が発動するよ！',
    'ばくはつのつぼはおみせの壁を壊しても、外に出なければ泥棒にならないよ。商品の巻き込みには気をつけてね。',
    'ほりほりのつえは直線上の壁を5マス掘れるよ。ただし外壁は掘れないから注意！',
    '21階からの廃墟には環境効果がないよ。壁の中のおばけもちめと、部屋中央のうまりもちめに気をつけて。',
    'くろもちめとしろもちめが廃墟で出会うと、強力なモノクロもちめに融合するんだって！',
    'スライムもちめは叩くと分裂するよ。分裂したあとに炭酸系のどうぐを贈ると仲間になるらしいよ。',
    'かいしん攻撃は対応するぶきや「かいしんこうげき」、二つ名「はりきっている」持ちだけが1.5倍で繰り出すよ！',
    '26階からは廃墟の奥！　強化とりもちめ・おの・ゾンビ・あくま・とかげの5種が待ち受けているよ。',
    '30階は広い中部屋が2つ！　階段の部屋は確定の中部屋もちめハウスだから、ほしぞらの絵本やおそうじの絵本を温存しよう！'
  ]
  const dishes=['特製ふわとろプレート','秘伝じっくりシチュー']

  Object.assign(Game.prototype,{
    travelerAt(p){
      return this.travel?.members.find(m=>m.p===p)||null
    },
    setupTravel(){
      if(!this.travel)return
      const r=this.rooms[this.travel.room]
      const serviceKey=this.pick(Object.keys(travelServices))
      const srv=travelServices[serviceKey]
      const count=2+this.int(2) // 2-3 members
      // Pick interior room cells away from doorways so start->stairs is never blocked.
      const interior=this.shuffle(r.cells.filter(p=>
        this.tiles[p]==='.'&&!this.at(p)&&!this.items.has(p)&&!this.traps.has(p)&&
        !this.landmark(p)&&p!==this.p&&p!==this.stairs&&
        axes.every(d=>this.room[p+d]===this.travel.room)
      ))
      const fallback=this.shuffle(r.cells.filter(p=>
        this.tiles[p]==='.'&&!this.at(p)&&!this.items.has(p)&&!this.traps.has(p)&&
        !this.landmark(p)&&p!==this.p&&p!==this.stairs
      ))
      const pool=interior.length>=count?interior:fallback
      const chosen=[]
      for(const p of pool){
        const blocked=new Set([...chosen,p])
        const walk=search(this.start,q=>'.>'.includes(this.tiles[q])&&!blocked.has(q),null,axes)
        if(walk.has(this.stairs)){
          chosen.push(p)
          if(chosen.length===count)break
        }
      }
      if(!chosen.length){this.travel=null;return}
      const companionPool=Object.keys(species).filter(k=>
        k!=='hero'&&!species[k].shopkeeper&&!species[k].traveler&&k!==srv.kind)
      const talks=this.shuffle([...travelTalk])
      const members=[{
        p:chosen[0],kind:srv.kind,leader:true,service:serviceKey,
        talk:species[srv.kind].lines[0]
      }]
      for(let i=1;i<chosen.length;i++){
        const k=this.pick(companionPool)
        members.push({p:chosen[i],kind:k,leader:false,talk:talks.pop()||travelTalk[0]})
      }
      this.travel.members=members
      this.travel.service=serviceKey
      this.travel.used=false
    },
    allAllies(){
      return [...this.team,...this.rest].filter(a=>a!==this.hero)
    },
    travelExpandTargets(){
      return this.bag.filter(i=>Mochi.isStorage(i)&&!i.curse&&Mochi.jarCap(i)<R.jarMaxCap)
    },
    travelService(member,opt={}){
      if(!this.travel||!member||!member.leader||!this.travel.members.includes(member))return false
      if(dist(this.p,member.p)!==1)return this.say('隣まで近づいて話しかけよう。')
      if(this.active.status.mute)return this.say('しーん。声も葉音も出ない。')
      if(this.travel.used)return this.say('この旅パーティのサービスはもう利用したよ。')
      const srv=travelServices[member.service]
      if(this.coins<srv.cost)return this.say('もちコインが足りないよ（必要 '+srv.cost+'G ／ 所持 '+this.coins+'G）。')
      switch(member.service){
        case 'expand':{
          const jar=opt.jar
          if(!this.bag.includes(jar)||!Mochi.isStorage(jar)||jar.curse)return this.say('のろわれていない収納系いれものを選んでね。')
          const cap=Mochi.jarCap(jar)
          if(cap>=R.jarMaxCap)return this.say('これ以上は拡張できないよ（上限 '+R.jarMaxCap+'枠）。')
          this.coins-=srv.cost
          jar.cap=cap+1
          this.travel.used=true
          this.say(this.label(jar)+'の容量が '+jar.cap+' 枠に増えた！')
          this.effect(member.p,'容量＋1','#ffe46b')
          return 1
        }
        case 'capUp':{
          const ally=opt.ally
          if(!ally||ally===this.hero||!this.allAllies().includes(ally))return this.say('レベル上限を上げる仲間を選んでね。')
          this.coins-=srv.cost
          ally.cap=Math.min(99,ally.cap+10)
          this.travel.used=true
          this.say(this.name(ally)+'のレベル上限が Lv.'+ally.cap+' になった！')
          this.effect(this.p,'上限＋10','#ffe46b')
          return 1
        }
        case 'feast':{
          const u=this.active
          const dish=dishes[opt.choice?1:0]
          this.coins-=srv.cost
          this.travel.used=true
          if(this.random()<0.5){
            u.bonusMax=(u.bonusMax||0)+R.cookHP
            u.bonusAtk=(u.bonusAtk||0)+R.cookAtk
            u.max+=R.cookHP
            u.hp=Math.min(u.max,u.hp+R.cookHP)
            u.atk+=R.cookAtk
            this.say(this.name(u)+'は'+dish+'を食べた！ 大当たり！ 最大たいりょく＋'+R.cookHP+'、こうげき＋'+R.cookAtk+'！')
            this.effect(this.p,'大当たり！','#9effa2')
          }else{
            const loss=this.burstLoss(u,0.5)
            this.say(this.name(u)+'は'+dish+'を食べた！ 激辛ハズレ！')
            if(loss>0)this.damage(u,loss,null,true,'feast')
            else this.say(this.name(u)+'は残り1でふんばった！')
          }
          return 1
        }
        default:{
          const skillKey=srv.skill
          if(!skillKey)return false
          const ally=opt.ally
          if(!ally||ally===this.hero||!this.allAllies().includes(ally))return this.say('伝授できるのは仲間だけだよ（主人公不可）。')
          if(!ally.skills)ally.skills=[...species[ally.kind].skills]
          if(ally.skills.includes(skillKey))return this.say(this.name(ally)+'はすでに '+skills[skillKey][0]+' を覚えているよ。')
          if(ally.skills.length>=R.skillSlots){
            const idx=opt.replaceIndex
            if(!Number.isInteger(idx)||idx<0||idx>=ally.skills.length)return this.say('上書きするのうりょくを選んでね。')
            const oldName=skills[ally.skills[idx]][0]
            this.coins-=srv.cost
            ally.skills[idx]=skillKey
            this.travel.used=true
            this.say(this.name(ally)+'は '+oldName+' を忘れて '+skills[skillKey][0]+' を覚えた！')
          }else{
            this.coins-=srv.cost
            ally.skills.push(skillKey)
            this.travel.used=true
            this.say(this.name(ally)+'は '+skills[skillKey][0]+' を覚えた！')
          }
          this.effect(this.p,'伝授！','#b6f2ff')
          if(ally===this.active)this.rescue()
          return 1
        }
      }
    }
  })
  Object.assign(Mochi,{travelServices,travelDishes:dishes})
})()
