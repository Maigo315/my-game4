'use strict'
;(() => {
  const {Game,rules:R,growth,species:S,skills,dist}=Mochi
  Object.assign(Game.prototype,{
    used(){return this.bag.length+this.rest.length},
    spend(u,n,cmd){
      if(u===this.hero||u.enemy||u.allyClone||!u.hp)return
      if(this.has(u,'stubborn')&&n===1&&this.random()<R.stubbornRate)n=0
      const tile=this.tiles[this.p]
      if(u===this.active&&tile==='#'&&this.has(u,'phase'))n+=R.wallCost
      if(u===this.active&&((tile==='~'&&this.has(u,'swim'))||
          (cmd==='move'&&'o~'.includes(tile)&&(this.has(u,'fly')||this.has(u,'drift')))))n+=R.waterCost
      u.mood=Math.max(0,u.mood-n)
      if(!u.mood)u.exhaustedAt=this.total
      if(!u.mood&&this.active===u)this.recall(u)
    },
    recall(u){
      u.charge=false;u.shell=0
      this.active=this.hero;this.hero.half=false;this.hero.lock=0
      this.cue('return',this.name(u)+(u.hp?'はひと休み':'は住処に帰った'),u.hp?'きげんがなくなったよ。控えで休ませよう。':'主人公にチェンジ。冒険を続けよう。','leaf')
      if(!u.hp){
        this.team.splice(this.team.indexOf(u),1)
        this.say(this.name(u)+'は住処に帰った。また会おうね。')
      }else this.say(this.name(u)+'はひと休み。もちめにチェンジ！')
      this.rescue()
    },
    rescue(){
      if(this.ground.has(this.p)){this.lastGround=this.p;return}
      if(this.canStay(this.active,this.p))return
      const wasWall=this.tiles[this.p]==='#'
      const p=this.lastGround
      this.p=[...this.ground].filter(q=>!this.at(q)&&!this.travelerAt?.(q)&&!this.cloneAt?.(q)).sort((a,b)=>dist(a,p)-dist(b,p))[0]
      this.lastGround=this.p
      this.say(wasWall?'ふわり。壁の外の空き床へ戻った。':'ふわり。足のつく岸まで戻った。')
    },
    canStay(u,p){
      return this.can(u,p)
    },
    recover(){
      if(this.belly>0)for(const a of this.team){
        if(a!==this.active&&!a.status.poison&&this.turn%R.benchHeal===0)this.heal(a,a.status.warm?3:1)
        if(a.maxMood&&a.exhaustedAt!==this.total&&this.turn%R.moodRegen===0)
          a.mood=Math.min(a.maxMood,a.mood+1)
      }
      for(const a of this.rest){
        if(this.turn%R.rest===0){
          this.heal(a,2)
          a.mood=Math.min(a.maxMood,a.mood+2)
        }
        this.tick?.(a,{...a.status},true)
      }
    },
    reward(e){
      for(const a of this.team){
        if(a.lv===a.cap)continue
        a.xp+=e.xp
        while(a.lv<a.cap&&a.xp>=R.xp(a.lv)){
          a.xp-=R.xp(a.lv);a.lv++
          const [hp,atk,def,,,dh,da,dd]=growth[a.kind]
          const attackLevels=a===this.hero?R.heroAttackLevels(a.lv):a.lv-1
          a.max=hp+dh*(a.lv-1)+(a.bonusMax||0);a.atk=atk+Math.floor(da*attackLevels)+(a.bonusAtk||0);a.def=def+Math.floor(dd*(a.lv-1))
          this.heal(a,dh)
          this.say(this.name(a)+'が Lv.'+a.lv+' になった！')
          this.effect(this.p,'Lv.'+a.lv)
        }
      }
      if(e.title)this.ownerLoot(e)
      else if(!e.noDrop){
        const lucky=this.wears?.(this.hero,'luckyBell')
        if(this.random()<(lucky?R.drop*1.4:R.drop))this.dropLoot?.(e.p)
        else if(this.random()<(lucky?R.coinDrop*1.5:R.coinDrop)&&this.coinValue){
          const q=this.floorSpace?.(e.p)
          if(q!=null&&!this.piles.has(q))this.piles.set(q,Math.max(10,Math.round(this.coinValue()*(lucky?1.05:.7)/10)*10))
        }
      }
    },
    bond(e,n,talk=false){
      if(e.shopkeeper)return this.say('お店の店員さんは仲間に誘えないよ。')
      if(e.title)return this.say('持ち主はまだ怒っている。仲間には誘えないよ。')
      const species=S[e.kind],rate=species.affinity??1
      const gain=(talk&&species.talk?species.talk:Math.floor(n*rate))+(talk&&this.wears?.(this.active,'spoon')?10:0)
      e.bond=Math.min(100,e.bond+gain)
      this.kin[e.kind]=Math.min(R.friendly,(this.kin[e.kind]||0)+Math.floor(R.kin*rate))
      this.effect(e.p,'♥ '+e.bond,'#ffaabe')
      if(e.bond>=R.friendly)this.say('葉っぱがゆれた。めのあいずが届きそう！')
    },
    needsGift(e){return ['food','any','coffee','polished','sweet','syrup','armor','soda','critWeapon'].includes(S[e.kind].join)},
    gifts(e){
      if(e.title||e.shopkeeper)return []
      const need=S[e.kind].join
      return this.bag.filter(it=>!it.on&&!it.unpaid&&(need==='any'||need==='food'&&it.type==='food'||need==='coffee'&&it.id==='coffee'||
        need==='syrup'&&['tea','nectar'].includes(it.id)||
        need==='armor'&&it.type==='armor'||
        need==='soda'&&Mochi.items[it.id].carbonated||
        need==='critWeapon'&&it.type==='weapon'&&Mochi.items[it.id].crit||
        need==='sweet'&&Mochi.items[it.id].japanese||need==='polished'&&it.plus>=3&&['weapon','armor'].includes(it.type)))
    },
    hint(e){
      if(!e)return 'となりのもちめに向いてね。'
      if(e.shopkeeper)return 'お店の店員さんは仲間にできないよ。'
      if(e.title)return 'おやつの持ち主は仲間にできないよ。'
      if(e.bond<R.friendly)return 'はなしかけて、友好度を'+R.friendly+'まで上げよう。'
      switch(S[e.kind].join){
        case 'armor':if(!this.gifts(e).length)return '装備していないぼうぐをひとつプレゼントしよう。';break
        case 'critWeapon':if(!this.gifts(e).length)return 'かいしん攻撃が出るぶき（きこりの大おの・ほしくだきの斧など）を外してプレゼントしよう。';break
        case 'cleanHits6':
          if(e.debuffedEver)return 'この子に悪い状態を付けてしまったね。別のゾンビもちめを探そう。'
          if(!(e.cleanHits>=6))return '悪い状態を付けずに通常攻撃を6回当てよう。今 '+(e.cleanHits||0)+' / 6 回。'
          break
        case 'spinBlocked2':if(!(e.spinBlocked>=2))return 'この子の「ぐるぐるまほう」を2回防ごう（きらきら・おまもりリボン・しろ・モノクロ等）。今 '+(e.spinBlocked||0)+' / 2 回。';break
        case 'shed':if(!e.shedDone)return 'この子に悪い状態を付けて、「だっぴ」で解除させよう。';break
        case 'buriedHall':if(this.room[e.p]>=0)return 'この子が通路にいる状態で誘おう（そよ風・いれかえのつえ等を使おう）。';break
        case 'soda':
          if(!e.hasSplit)return 'まずこの子を通常攻撃して分裂させよう。'
          if(!this.gifts(e).length)return '分裂させたあと、炭酸系のどうぐ（ラムネ・ソーダ・サイダー）を贈ろう。'
          break
        case 'debuff3':if(!(e.debuffsBlocked>=3))return 'この子に悪い状態を3回無効化されよう。今 '+(e.debuffsBlocked||0)+' / 3 回。';break
        case 'syrup':if(!this.gifts(e).length)return 'よく他の子を巻き込むから、お詫び用のあさつゆ／ごくじょうシロップを贈ろう。';break
        case 'leapt':if(!(e.leaptHits>=2))return 'この子の「ぴょんっ」を2回受けよう。今 '+(e.leaptHits||0)+' / 2 回。';break
        case 'unfrozen':if(!e.frostResisted)return '隣にいるとき、この子の「かちこち」を防ごう（きらきら・対策装備・しろもちめ等）。';break
        case 'pure':if(!e.pureBlocked)return 'この子に良い状態（しゅわりラムネ投げ・すいすいまほう等）をかけて弾かれよう。';break
        case 'hits':if(!(e.hitCount>=10))return 'この子に通常攻撃を10回当てよう（いしのまもり中もOK）。今 '+(e.hitCount||0)+' / 10 回。';break
        case 'slow':if(!e.slowed)return 'この子をのろのろに。水あめのつえやゆうぐれの絵本を試そう。';break
        case 'shore':if(!Mochi.dirs.some(d=>this.tiles[e.p+d]==='~'))return 'この子が水辺にいるときに誘おう。斜めもいいよ。';break
        case 'polished':if(!this.gifts(e).length)return '強化値＋3以上のぶきかぼうぐを外して贈ろう。';break
        case 'resist':if(!(e.resisted>=2))return 'この子のどくを2回防ごう。すずらんのお守りがおすすめ。今 '+(e.resisted||0)+' 回。';break
        case 'sweet':if(!this.gifts(e).length)return '和菓子を贈ろう。星くずこんぺいとうやくり大福だよ。';break
        case 'coffee':if(!this.gifts(e).length)return 'ひと休みのコーヒーをプレゼントしよう。';break
        case 'haste':if(!e.hurried)return 'この子をすいすいにしよう。しゅわりラムネを投げてみて。';break
        case 'company':if(!this.recruited)return 'この階で先にほかの子を仲間にしてね。';break
        case 'patch':if(!e.caught)return 'この子が残した罠でべたべたになろう。あしもとから「ふむ」でもいいよ。';break
        case 'ink':if(!e.inked)return 'この子をまっくらに。タコすみや夜つゆのつえが効くよ。';break
        case 'dream':
          if(e.attacked)return 'この子を攻撃したね。別のひつじもちめを探そう。'
          if(!e.dream)return 'この子を攻撃せず、隣でこの子に向いてすやすやになろう。'
          break
        case 'max':if(e.bond<100)return '友好度を100にして、もう一度誘おう。';break
        case 'hall':if(this.room[e.p]>=0)return 'しかくもちめが通路にいるときに誘ってね。';break
        case 'cure':if(!this.cured)return '「しーん」をくすりや反射したつえで治してみよう。';break
        case 'food':if(!this.gifts(e).length)return 'たべものがひとつ必要だよ。';break
        case 'any':if(!this.gifts(e).length)return '装備していないどうぐをひとつ渡そう。'
      }
      return ''
    },
    join(e,{gift,free}={}){
      const reason=this.hint(e)
      if(reason)return this.say(reason)
      const needed=this.needsGift(e)
      if(needed&&!this.gifts(e).includes(gift))return this.say('贈り物を選んでね。')
      const full=this.team.length>R.team&&this.used()>=R.slots&&(!needed||gift.count>1)
      // Validate every cost before mutating either list.
      if(full){
        if(free!==gift&&this.bag.includes(free)&&!free.on){
          if(!this.leaveItem(free))return false
        }else if(free&&free!==this.hero&&free!==this.active&&(this.team.includes(free)||this.rest.includes(free))){
          this.removeAlly(free)
        }else return this.say('満員だよ。仲間かどうぐの枠を空けよう。')
      }
      if(needed){
        if(gift.count>1)gift.count--
        else this.bag.splice(this.bag.indexOf(gift),1)
      }
      this.foes.splice(this.foes.indexOf(e),1)
      this.recruited=true
      const a=this.ally(e.kind,e.id)
      const reserve=this.team.length>R.team
      ;(reserve?this.rest:this.team).push(a)
      this.say(this.name(a)+(reserve?'とやくそくした！':'が仲間になった！'))
      this.cue('join',this.name(a)+(reserve?'とやくそく！':'が仲間になった！'),reserve?'どうぐから呼び出せるよ。':'顔を押すと、もちめチェンジ！','promise',1050)
      this.effect(e.p,'♥','#ffaabb')
      return 1
    },
    removeAlly(a){
      const group=this.team.includes(a)?this.team:this.rest
      group.splice(group.indexOf(a),1)
      this.say(this.name(a)+'とお別れ。またあした！')
    },
    switchable(a,forced=false){
      return this.team.includes(a)&&a!==this.active&&!a.lock&&(forced||!(this.active.shell>0)&&this.tiles[this.p]!=='#')&&(a===this.hero||a.mood>0)&&(forced||this.canStay(a,this.p))
    },
    switchTo(a,forced=false){
      if(!forced&&this.active.shell>0)return this.say('いしのまもり中はチェンジできないよ。')
      if(!forced&&this.tiles[this.p]==='#')return this.say('壁の中ではチェンジできないよ。')
      if(a?.lock)return this.say('あと'+a.lock+'ターン、チェンジ封じだよ。')
      if(!this.switchable(a,true))return this.say('今はチェンジできないよ。')
      if(!forced&&!this.canStay(a,this.p))return this.say('ここは渡れないよ。岸に戻ろう。')
      this.active.charge=false;this.active.shell=0;this.active=a
      a.half=false
      this.say(this.name(a)+'にチェンジ！')
      if(forced)this.rescue()
      return 1
    },
    command(cmd,a,b,observe){
      const u=this.active,e=this.front
      if(['talk','bye','join','skill'].includes(cmd)&&u.status.mute)return this.say('しーん。声も葉音も出ない。')
      if(['talk','bye','join'].includes(cmd)&&!e)return this.say(this.hint())
      switch(cmd){
        case 'spring':return this.spring()
        case 'taste':return this.taste()
        case 'visit':return this.visit(a,b)
        case 'travel':return this.travelService(a,b)
        case 'pay':return this.payShop?.()?1:false
        case 'sell':return this.sellShop?.()?1:false
        case 'stepTrap':{
          const trap=this.traps.get(this.p)
          if(!trap?.seen)return false
          this.trap(trap)
          return 1
        }
        case 'talk':
          this.wake(e)
          e.face=Mochi.toward(e.p,this.p)
          if(e.shopkeeper){
            if(this.robbery){this.say(this.name(e)+'「どろぼうは許さないぞ！」');return 1}
            this.say(this.name(e)+'「いらっしゃい！　ご用件は？」')
            return 1
          }
          if(e.hostile){
            this.hostileTalks=Math.min(R.negotiatorMax,(this.hostileTalks||0)+1)
          }
          if(e.title){
            this.say(this.name(e)+'「'+Mochi.complaints[e.kind]+'」')
            return 1
          }
          this.bond(e,R.talk,true)
          this.say(this.name(e)+'「'+S[e.kind].lines[+(e.bond>=R.friendly)]+'」')
          return 1
        case 'join':return this.join(e,a)
        case 'bye':
          if(e.shopkeeper||e.title||!e.hostile||e.bond<R.friendly)return this.say('友好的になった敵対中の相手に合図しよう。')
          this.say('またあした！');this.defeat(e);return 1
        case 'change':return this.switchTo(a)
        case 'rest':
          if(!this.team.includes(a)||a===this.hero||a===u||this.used()>=R.slots)return this.say('控えの仲間と空き枠が必要だよ。')
          this.team.splice(this.team.indexOf(a),1);this.rest.push(a)
          this.say(this.name(a)+'とやくそく。ゆっくり休んでね。');return 1
        case 'call':
          if(!this.rest.includes(a))return false
          if(this.team.length>R.team){
            if(!this.team.includes(b)||b===u||b===this.hero)return this.say('入れ替える控えの仲間を選ぼう。')
            this.team[this.team.indexOf(b)]=a;this.rest[this.rest.indexOf(a)]=b
          }else {this.team.push(a);this.rest.splice(this.rest.indexOf(a),1)}
          this.say(this.name(a)+'をよびだした！');return 1
        case 'part':
          if(a===u||a===this.hero||!(this.team.includes(a)||this.rest.includes(a)))return false
          this.removeAlly(a);return 1
        case 'skill':
          if(!this.has(u,a)||!skills[a][3])return false
          if(u.mood<skills[a][1])return this.say('きげんが足りないよ。')
          return this.cast(u,a,e)?skills[a][1]:false
        case 'release':
          if(!u.charge)return false
          this.releaseCharge(u);return 0
        default:return this.itemAction?.(cmd,a,b,observe)
      }
    }
  })
})()
