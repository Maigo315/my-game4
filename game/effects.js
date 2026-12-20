'use strict'
;(() => {
  const {Game,status,skills,rules:R,dist,toward,dirs,search}=Mochi
  const stops=['confuse','mute','sleep','stone','shock']
  Object.assign(Game.prototype,{
    apply(u,key,n=status[key][1],announce=true,source=null){
      const [name,,,opposite,good]=status[key]
      if(u.enemy&&u.shopkeeper&&!good&&!this.robbery&&(!source||!source.enemy))this.triggerRobbery?.('attack')
      const snowmanBlock=()=>{
        if(key==='stone'&&!u.enemy&&source?.enemy&&!source.title&&source.kind==='snowman'&&dist(this.p,source.p)===1){
          source.frostResisted=true
          this.say('ゆきだるまもちめ「あれ、こおらないの？ すごいね！」')
        }
      }
      const devilBlock=()=>{
        if(key==='confuse'&&!u.enemy&&source?.enemy&&!source.title&&source.kind==='devil'&&source._spinSpell){
          source.spinBlocked=Math.min(2,(source.spinBlocked||0)+1)
          this.say(source.spinBlocked===2?'あくまもちめ「二度も効かないなんて、おもしろい子だね！」':'あくまもちめ「あれ、目がまわらないの？ もう一回試してみようかな！」')
        }
      }
      if(this.has(u,'pure')){
        this.sayAt(this.pos(u),this.name(u)+'はまっしろまっさらで '+name+' を弾いた！')
        this.effect(this.pos(u),'まっさら！','#f0f8ff')
        if(u.enemy&&u.kind==='white'&&good){
          u.pureBlocked=true
          this.say('しろもちめ「まっしろだから、ぜんぶはじいちゃうよ！」')
        }
        snowmanBlock();devilBlock()
        return false
      }
      if(!good&&this.has(u,'blackWhite')&&(u.enemy||u.mood>=skills.blackWhite[1])){
        this.heal(u,R.monoHeal)
        if(!u.enemy)this.spend(u,skills.blackWhite[1])
        else if(u.kind==='mono'){
          u.debuffsBlocked=(u.debuffsBlocked||0)+1
          this.sayAt(this.pos(u),'モノクロもちめ「悪い状態は跳ね返すよ（'+u.debuffsBlocked+'/3）」')
        }
        this.sayAt(this.pos(u),this.name(u)+'はしろくろはっきりで '+name+' を防ぎ、たいりょくを'+R.monoHeal+'回復した！')
        this.effect(this.pos(u),'白黒＋'+R.monoHeal,'#e4f0ff')
        snowmanBlock();devilBlock()
        return false
      }
      if(key==='poison'&&(this.has(u,'venom')||this.wears(u,'lotus'))||
          key==='stone'&&(this.wears(u,'muffler')||this.wears(u,'hearth'))||
          ['slow','sad','soft'].includes(key)&&this.wears(u,'mirrorCloak')||
          u.status.shield&&!good||key==='mute'&&this.has(u,'enjoy')||
          key==='sticky'&&this.wears(u,'boots')||['sleep','dark'].includes(key)&&this.wears(u,'pin')||
          ['mute','confuse'].includes(key)&&this.wears(u,'ribbon')){
        this.sayAt(this.pos(u),this.name(u)+'は '+name+' を防いだ！')
        this.effect(this.pos(u),'防いだ！','#abf3ff')
        if(key==='poison'&&source?.enemy&&!source.title&&source.kind==='toxin'&&!u.enemy){
          source.resisted=Math.min(2,(source.resisted||0)+1)
          this.say(source.resisted===2?'どくもちめ「二度もへっちゃら！ 仲良くなれそう！」':'どくもちめ「ぼくのどくが平気？　あと一度、見せて！」')
        }
        snowmanBlock();devilBlock()
        return false
      }
      if(key==='slow'&&u.kind==='breeze')u.slowed=true
      if(opposite)delete u.status[opposite]
      if(stops.includes(key))u.charge=false
      if(u.enemy&&key==='fast'&&u.kind==='fairy')u.hurried=true
      if(u.enemy&&key==='dark'&&u.kind==='black')u.inked=true
      if(u===this.active&&key==='sleep'&&!u.status.sleep&&this.front?.kind==='sheep'&&!this.front.attacked){
        this.front.dream=true
        this.say('ひつじもちめが、そっと毛布をかけてくれた。')
      }
      if(u.title==='lively'&&!good)n=Math.max(1,Math.floor(n*.75))
      if(!good)u.debuffedEver=true
      u.status[key]=n
      if(u.enemy&&key==='hide'){
        this.sayAt(this.pos(u),this.name(u)+'は すけすけになって姿を消した！')
        this.effect(this.pos(u),'すっ…','#c7ecff')
      }else{
        this.sayAt(this.pos(u),this.name(u)+'は '+name+' に。')
        this.effect(this.pos(u),name,good?'#bdffac':'#f5cbff')
      }
      if(u===this.active&&!good&&announce)
        this.cue('status',name+'　'+n+'行動',status[key][2],'med',1000)
      return true
    },
    clean(u){
      if(u.status.mute&&!u.enemy)this.cured=true
      for(const k in u.status)if(!status[k][4])delete u.status[k]
      this.say(this.name(u)+'はすっきりした！')
    },
    tryShed(u){
      if(!this.has(u,'shed')||!u.hp||this.end)return false
      const bad=Object.keys(u.status).filter(k=>!status[k][4])
      if(!bad.length)return false
      if(!u.enemy&&u.mood<R.shedCost)return false
      if(this.random()>=R.shedRate)return false
      for(const k of bad)delete u.status[k]
      if(u.enemy)u.shedDone=true
      else this.spend(u,R.shedCost)
      this.sayAt(this.pos(u),this.name(u)+'はだっぴして悪い状態をすべて脱ぎ捨てた！')
      this.effect(this.pos(u),'だっぴ！','#a8ff9e')
      return true
    },
    blocked(u,player=false){
      const s=u.status
      if(u.shell>0){
        if(player)this.say('いしのまもりでじっと耐えている。')
        return true
      }
      const stop=s.sleep||s.stone||(s.shock&&this.random()<0.3)
      if(stop&&player)this.say('今は動けない……。')
      return stop
    },
    tick(u,prev,rest=false){
      if(!rest&&prev.poison&&u.status.poison)this.damage(u,1,null,true,'poison')
      if(!u.hp||this.end)return
      if(!rest&&prev.regen&&u.status.regen)this.heal(u,2)
      for(const k in prev){
        if(prev[k]===u.status[k]&&--u.status[k]<=0){
          delete u.status[k]
          if(!rest&&u===this.active)this.say(status[k][0]+'がとけた。')
        }
      }
      if(!rest&&u.shell>0){
        if(u.shellFresh)u.shellFresh=false
        else if(!--u.shell&&u===this.active)this.say('いしのまもりがとけた。')
      }
      if(u===this.active)this.rescue()
      if(u.enemy&&!this.can(u,u.p)){
        const free=this.vacant().sort((a,b)=>dist(a,u.p)-dist(b,u.p))
        if(free.length)u.p=free[0]
      }
    },
    react(u,a){
      const p=this.pos(u),q=this.pos(a)
      const proc=(key,prob)=>this.has(u,key)&&(u.enemy||u.mood>=skills[key][1])&&this.random()<prob
      if(proc('crisis',R.crisisRate)&&!u.status.fast)this.apply(u,'fast')
      if(dist(p,q)===1&&proc('wool',R.wool))this.apply(a,'sleep',2)
      if(dist(p,q)===1&&proc('spore',R.spore)){
        this.apply(a,'mute');this.spend(u,skills.spore[1])
      }
      if(proc('jump',R.jump)){
        const d=dirs.indexOf(toward(q,p))
        for(const off of [0,...this.shuffle([1,7])]){
          if(this.advance(u,p+dirs[(d+off)%8])){
            this.sayAt(this.pos(u),this.name(u)+'はぴょんとはねた。')
            this.spend(u,skills.jump[1]);break
          }
        }
      }
    },
    cast(u,key,target){
      if(key==='plant'&&!this.canPlant(u))return u.enemy?false:this.say('何もない、ふつうの床に残そう。')
      if(key==='trick'&&!u.enemy&&(!target?.enemy||target.boss||!this.foes.includes(target)))return this.say('帰せる敵が目の前にいないよ。')
      if(!target&&!['rice','wind','haste','spinSpell','plant','bloom','leap','blizzard','shell','mochiThrow','rush','rumble'].includes(key))return this.say('目の前に相手がいないよ。')
      if(['wind','leap','blizzard','rush','rumble'].includes(key)&&stops.some(k=>u.status[k]))return u.enemy?false:this.say('今は力をためられないよ。')
      if(key==='mochiThrow'&&!u.enemy){
        const pool=this.foes.filter(f=>dist(this.p,f.p)<=3&&this.canStrikeWall(u,f))
        if(!pool.length)return this.say('周囲7×7に攻撃できる敵がいないよ。')
        target=this.pick(pool)
      }
      if(key==='leap'&&!u.enemy){
        const r=this.room[this.p]
        const pool=this.foes.filter(f=>this.visible.has(f.p)&&(r>=0?this.room[f.p]===r:dist(this.p,f.p)<=5))
          .sort((a,b)=>dist(this.p,a.p)-dist(this.p,b.p))
        if(!pool.length)return this.say('飛びつける敵が見当たらないよ。')
        target=pool[0]
      }
      this.sayAt(this.pos(u),this.name(u)+'の '+skills[key][0]+'！')
      this.effect(this.pos(u),key==='wind'?'〰':key==='blizzard'?'❄':key==='leap'?'⤴':key==='rush'?'⇒':key==='rumble'?'⚡':key==='spinSpell'?'◎':'✦')
      switch(key){
        case 'bloom':
          if(u.enemy){
            this.heal(target,R.wildHeal)
            target.bloomUntil=this.turn+R.bloomDelay
            u.blooms=(u.blooms||0)+1
            this.effect(target.p,'✿ 回復','#a0ffc8')
            this.sayAt(target.p,this.name(target)+'に花が咲き、たいりょくが回復した。')
          }else{
            for(const a of this.team)a.hp=Math.min(a.max,a.hp+R.bloomHeal)
            this.say('メイン全員のたいりょくが '+R.bloomHeal+' 回復！')
          }
          break
        case 'melt':
          if(target===this.hero)this.rust(true)
          else {this.apply(target,'sad',undefined,false);this.apply(target,'soft')}
          break
        case 'trick':
          if(u.enemy){
            const next=this.pick(this.team.filter(a=>this.switchable(a)))
            if(!next)return false
            this.switchTo(next)
            target.lock=R.foxLock
            this.say(this.name(target)+'へのチェンジが封じられた！')
            this.cue('status','いたずらで '+this.name(next)+'に！',this.name(target)+'に'+R.foxLock+'ターン戻れない。ほかの仲間には交代できるよ。','promise',1400)
          }else{
            if(target.shopkeeper&&!this.robbery)this.triggerRobbery?.('attack')
            if(target.kind==='merchant'){
              this.say('商人もちめには いたずらが効かない！')
              this.effect(target.p,'無効！','#ffcf85')
              break
            }
            target.charge=false
            this.foes.splice(this.foes.indexOf(target),1)
            this.say(this.name(target)+'はおうちへ。経験値・どうぐなし。')
            this.effect(target.p,'またね！')
          }
          break
        case 'haste':this.ray({type:'wand',effect:'state',value:'fast'},u);break
        case 'spinSpell':this.ray({type:'wand',effect:'state',value:'confuse',spell:'spinSpell'},u);break
        case 'plant':this.plant(u);break
        case 'ink':this.apply(target,'dark');break
        case 'signal':this.bond(target,65);break
        case 'rice':this.feed(R.power);break
        case 'tail':this.flick(u,target);break
        case 'wind':
          u.charge={type:'wind'};this.sayAt(this.pos(u),'風が集まる。次の行動で周り5×5に固定'+R.windDamage+'ダメージ！');break
        case 'leap':{
          const center=u.enemy?this.p:target.p
          u.charge={type:'leap',center}
          this.sayAt(this.pos(u),'力をためている！ 次の行動で3×3の範囲へ飛びつく！')
          break
        }
        case 'blizzard':
          u.charge={type:'blizzard'}
          this.sayAt(this.pos(u),'冷気が集まる！ 次の行動で周り5×5に固定'+R.blizzardDamage+'ダメージとかちこち！')
          break
        case 'shell':
          u.shell=R.shellTurns;u.shellFresh=true
          this.sayAt(this.pos(u),this.name(u)+'は石のように固くなった！（'+R.shellTurns+'ターン・ダメージ1/10）')
          this.effect(this.pos(u),'かちん！','#d8d5cf')
          break
        case 'chillHand':
          this.apply(target,'stone',4,true,u)
          break
        case 'mochiThrow':{
          const raw=Math.max(1,this.stat(u,'atk')-this.reduction(target)+this.int(2))
          const dmg=Math.max(1,Math.ceil(raw*.8))
          this.projectile={from:this.p,to:target.p,landing:null,type:'throw'}
          this.damage(target,dmg,u,false)
          break
        }
        case 'rush':{
          const dir=u.enemy?u.face:this.face
          u.charge={type:'rush',dir}
          this.sayAt(this.pos(u),'とっしんの構え！ 次の行動で正面5マスへ突撃！')
          break
        }
        case 'rumble':
          u.charge={type:'rumble'}
          this.sayAt(this.pos(u),'地面がぐらぐら揺れ始めた！ 次の行動で同じ部屋全員に固定'+R.rumbleDamage+'ダメージ！')
          break
      }
      return true
    },
    rushPreview(u,dir){
      const start=this.pos(u),path=[]
      let stopped=false
      for(let k=1;k<=5;k++){
        const q=start+k*dir
        if('#X*H'.includes(this.tiles[q])||this.travelerAt?.(q)||!this.can(u,q)){stopped=true;break}
        path.push(q)
      }
      let land=start
      if(!stopped){
        const q6=start+6*dir
        if(!'#X*H'.includes(this.tiles[q6])&&!this.travelerAt?.(q6)&&this.can(u,q6)&&
          !this.at(q6)&&!this.cloneAt?.(q6)&&q6!==this.p){
          land=q6
        }else{
          const open=[...path].reverse().find(q=>!this.at(q)&&!this.cloneAt?.(q)&&q!==this.p)
          if(open!=null)land=open
        }
      }else{
        const open=[...path].reverse().find(q=>!this.at(q)&&!this.cloneAt?.(q)&&q!==this.p)
        if(open!=null)land=open
      }
      return {path,land}
    },
    releaseCharge(u){
      if(u.charge?.type==='leap')return this.releaseLeap(u)
      if(u.charge?.type==='blizzard')return this.releaseBlizzard(u)
      if(u.charge?.type==='rush')return this.releaseRush(u)
      if(u.charge?.type==='rumble')return this.releaseRumble(u)
      return this.gust(u)
    },
    releaseRush(u){
      const dir=u.charge.dir
      u.charge=false
      const from=this.pos(u)
      const {path}=this.rushPreview(u,dir)
      this.sayAt(from,this.name(u)+'の とっしん！')
      for(const q of path){
        if(!u.hp||this.end)break
        const t=u.enemy?(q===this.p?this.active:this.cloneAt?.(q)):this.at(q)
        if(t)this.strike(u,t,dir)
      }
      if(!u.hp||this.end)return
      const {land}=this.rushPreview(u,dir)
      if(land!==from){
        this.leaps.push({id:u.id,from,to:land})
        if(u.enemy){u.p=land;u.face=dir}
        else{this.p=land;this.face=dir;if(this.ground.has(land))this.lastGround=land;this.movedThisTurn=true}
        this.effect(land,'ドドッ！','#ffdf85')
        this.land(u,land,dir,true)
      }
    },
    releaseRumble(u){
      u.charge=false
      const p=this.pos(u),room=this.room[p]
      this.sayAt(p,this.name(u)+'の ぐらぐら！')
      this.effect(p,'ぐらぐら！','#e0a85c')
      const inZone=t=>room>=0?this.room[this.pos(t)]===room:dist(p,this.pos(t))<=1
      const pool=u.enemy?[this.active,...this.clones,...this.foes.filter(f=>f!==u&&!f.shopkeeper)]:[...this.foes]
      for(const t of pool){
        if(!t.hp||this.end||!inZone(t))continue
        if(this.has(t,'fly')||this.has(t,'drift')||t.status.float){
          this.sayAt(this.pos(t),this.name(t)+'は浮いているのでぐらぐらが効かない！')
          this.effect(this.pos(t),'浮いて回避！','#b8f4ff')
          continue
        }
        this.damage(t,R.rumbleDamage,u,true)
      }
    },
    trySplit(u){
      const p=this.pos(u)
      const free=dirs.map(d=>p+d).filter(q=>this.tiles[q]==='.'&&!this.at(q)&&!this.cloneAt?.(q)&&q!==this.p&&!this.travelerAt?.(q))
      if(!free.length)return false
      if(u.enemy){
        if((u.splitCount||0)>=2||this.foes.filter(f=>f.kind==='jelly').length>=6)return false
        const q=this.pick(free),c=this.spawn('jelly',q)
        c.hp=Math.max(1,Math.floor(u.hp/2))
        c.max=Math.max(1,Math.floor(u.max/2))
        c.xp=Math.max(1,Math.floor(u.xp/2))
        c.noDrop=true;c.splitCount=2;c.hasSplit=true;c.hostile=u.hostile
        u.splitCount=(u.splitCount||0)+1;u.hasSplit=true
        this.sayAt(q,this.name(u)+'がぷるんと分裂した！')
        this.effect(q,'分裂！','#8ef5ff')
        return true
      }
      if(this.clones.length>=2)return false
      const q=this.pick(free),half=Math.max(1,Math.floor(u.max/2))
      const cl={id:++this.serial,kind:'jelly',p:q,hp:half,max:half,
        atk:Math.max(1,Math.floor(u.atk*.85)),def:Math.max(1,Math.floor(u.def*.85)),
        face:dirs[4],status:{},skills:[],allyClone:true}
      this.clones.push(cl)
      this.sayAt(q,'スライムもちめが分裂した！（'+this.clones.length+'/2）')
      this.effect(q,'分裂！','#8effd2')
      return true
    },
    damageClone(cl,num){
      if(!this.clones.includes(cl)||cl.hp<=0)return
      cl.hp=Math.max(0,cl.hp-num)
      this.effect(cl.p,'−'+num,'#8effd2')
      this.sayAt(cl.p,'分裂スライムもちめに '+num+' ダメージ。')
      if(!cl.hp){
        this.clones.splice(this.clones.indexOf(cl),1)
        this.sayAt(cl.p,'分裂スライムもちめはぷちんと消えた。')
      }
    },
    thinkClones(observe){
      for(const cl of [...this.clones]){
        if(this.end||!this.clones.includes(cl))continue
        const hostiles=this.foes.filter(e=>e.hostile&&!(e.shopkeeper&&!this.robbery)&&this.canStrikeWall(cl,e))
          .sort((a,b)=>dist(cl.p,a.p)-dist(cl.p,b.p))
        const adj=hostiles.find(e=>dist(cl.p,e.p)===1)
        if(adj){
          cl.face=toward(cl.p,adj.p)
          this.strike(cl,adj)
          observe?.('enemy',cl)
          continue
        }
        const near=hostiles.find(e=>dist(cl.p,e.p)<=8||(this.room[cl.p]>=0&&this.room[e.p]===this.room[cl.p]))
        if(near){
          const step=search(cl.p,q=>this.can(cl,q)&&!this.at(q)&&!this.cloneAt(q)&&q!==this.p&&!this.travelerAt?.(q),q=>dist(q,near.p)===1)
          if(step){cl.p+=step;cl.face=step;observe?.('enemy',cl);continue}
        }
        if(dist(cl.p,this.p)>2){
          const step=search(cl.p,q=>this.can(cl,q)&&!this.at(q)&&!this.cloneAt(q)&&q!==this.p&&!this.travelerAt?.(q),q=>dist(q,this.p)===1)
          if(step){cl.p+=step;cl.face=step;observe?.('enemy',cl)}
        }
      }
    },
    releaseLeap(u){
      const center=u.charge.center
      u.charge=false
      const candidates=u.enemy?(dist(this.p,center)<=1?[this.active]:[]):this.foes.filter(f=>dist(f.p,center)<=1)
      if(!candidates.length){
        this.sayAt(this.pos(u),this.name(u)+'の ぴょんっ！ ……しかし範囲に誰もいなかった。')
        return
      }
      const target=this.pick(candidates),tp=this.pos(target)
      const spots=dirs.map(d=>tp+d).filter(q=>this.can(u,q)&&!this.at(q)&&q!==this.p)
      if(!spots.length){
        this.sayAt(this.pos(u),this.name(u)+'の ぴょんっ！ ……着地する空きマスがなくて不発！')
        this.effect(this.pos(u),'不発…','#dcdcdc')
        return
      }
      const from=this.pos(u),dest=this.pick(spots)
      this.leaps.push({id:u.id,from,to:dest})
      if(u.enemy){u.p=dest;u.face=toward(dest,tp)}
      else{this.p=dest;this.face=toward(dest,tp);if(this.ground.has(dest))this.lastGround=dest;this.movedThisTurn=true}
      this.sayAt(dest,this.name(u)+'が弧を描いて飛びついた！')
      this.effect(dest,'ぴょんっ！','#ffdf85')
      const raw=Math.max(32,Math.ceil(this.stat(u,'atk')*1.85)-this.reduction(target)+this.int(4))
      this.damage(target,raw,u)
      if(u.enemy&&!target.enemy)u.leaptHits=(u.leaptHits||0)+1
      if(u.hp&&!this.end&&(u.enemy?this.foes.includes(u):this.active===u))this.land(u,dest,toward(from,dest),true)
    },
    releaseBlizzard(u){
      u.charge=false
      const p=this.pos(u)
      this.sayAt(p,this.name(u)+'の びゅおおお！');this.effect(p,'❄❄','#a8f0ff')
      const pool=u.enemy?[this.active,...this.foes.filter(f=>f!==u&&!f.shopkeeper)]:[...this.foes]
      const targets=pool.filter(t=>dist(p,this.pos(t))<=R.blizzardRadius)
      for(const t of targets){
        if(!t.hp||this.end)continue
        this.damage(t,R.blizzardDamage,u,true)
        if(t.hp&&!this.end&&(t.enemy?this.foes.includes(t):this.active===t))
          this.apply(t,'stone',4,true,u)
      }
    },
    gust(u){
      u.charge=false
      const p=this.pos(u)
      this.sayAt(p,'かぜおこし！');this.effect(p,'彡')
      const targets=(u.enemy?[this.active]:[...this.foes]).filter(t=>dist(p,this.pos(t))<=R.windRadius)
      targets.sort((a,b)=>dist(p,this.pos(b))-dist(p,this.pos(a)))
      for(const t of targets){
        if(!t.hp||this.end)continue
        const d=toward(p,this.pos(t))
        this.damage(t,R.windDamage,u,true)
        if(t.hp&&(t.enemy||this.active===t))this.push(t,d,3)
      }
    },
    push(u,d,n){
      if(u.enemy&&u.shopkeeper&&!this.robbery)this.triggerRobbery?.('attack')
      if(u.title==='chewy'){this.effect(u.p,'もっちり！');return}
      for(let k=0;k<n;k++){
        const p=this.pos(u)+d
        if(!this.can(u,p)||this.at(p)||p===this.p)break
        if(u.enemy)u.p=p
        else this.p=p
      }
      this.land(u,this.pos(u),d,true)
    },
    specialAI(e,d){
      const s=e.status,p=e.p
      if(e.charge){this.releaseCharge(e);return true}
      if(!s.dark&&!s.confuse&&this.deepAI(e,d))return true
      if(e.ai==='chick'&&!s.dark&&!s.confuse){
        const room=this.room[p]
        const edible=q=>room>=0&&this.room[q]===room&&this.items.get(q)?.type==='food'&&!this.items.get(q)?.unpaid
        if(edible(p)){this.eatFloor(e);return true}
        if([...this.items.keys()].some(edible)){
          const step=search(p,q=>this.room[q]===room&&this.can(e,q)&&!this.at(q)&&q!==this.p,edible)
          if(step){this.advance(e,p+step);return true}
        }
        if(e.flee){
          const ds=this.shuffle([...dirs]).sort((a,b)=>dist(p+b,this.p)-dist(p+a,this.p))
          if(ds.some(a=>dist(p+a,this.p)>=d&&this.advance(e,p+a)))return true
        }
      }
      if(!e.hostile||s.mute||s.dark||s.confuse)return false
      if(d===1&&(this.has(e,'ink')||this.has(e,'tail'))&&this.random()<R.enemyCast){
        e.face=toward(p,this.p)
        return this.cast(e,this.has(e,'ink')?'ink':'tail',this.active)
      }
      if(this.has(e,'wind')&&d>1&&d<=4&&!this.active.status.hide&&this.random()<R.wind)
        return this.cast(e,'wind')
      return false
    },
    land(u,p,d,forced=false,observe){
      if(u.allyClone)return
      const float=u.status.float
      if(!u.enemy&&!float&&this.tiles[p]==='='){
        while(this.tiles[p]==='='&&this.can(u,p+d)&&!this.at(p+d)&&!this.cloneAt?.(p+d)&&p+d!==this.p)p+=d
        this.p=p;this.say('つるるん！')
      }
      if(!u.enemy&&this.ground.has(p))this.lastGround=p
      if(!u.enemy&&!float&&this.tiles[p]==='^')this.damage(u,R.spikes)
      if(!u.hp||this.end)return
      if(!u.enemy&&this.piles.has(p)){
        const rawAmt=this.piles.get(p)
        const amt=this.wears?.(this.hero,'luckyBell')?Math.round(rawAmt*1.5/10)*10:rawAmt
        this.piles.delete(p);this.coins+=amt
        this.say(amt+' もちコインを拾った。')
        this.effect(p,'+'+amt+'G','#ffe46b')
      }
      const floorItem=this.items.get(p)
      if(this.has(u,'eat')&&floorItem?.type==='food'&&!floorItem?.unpaid)this.eatFloor(u)
      else if(!u.enemy&&floorItem){
        if(floorItem.unpaid){
          floorItem.known=true
          this.say(this.label(floorItem)+'の上に乗った。「あしもと」から拾えるよ。')
        }else this.pickup()
      }
      const trap=this.traps.get(p)
      if(trap&&!float&&!forced&&(!u.enemy||trap.owner)&&trap.owner!==u.id&&
          !(trap.seen&&this.has(u,'hover'))){
        if(!u.enemy)observe?.('step')
        this.trap(trap,u)
      }
      if(!u.enemy&&p===this.stairs)this.say('下り階段だ。「階段」か Enter で進もう。')
    },
    trap(t,u=this.active){
      const [name,key,val]=Mochi.traps[t.id]
      const hp=u.hp,mood=u.mood,before=this.pos(u),oldFoes=this.foes.length
      let detail='何も起こらなかった。'
      if(this.inSight(before))t.seen=true
      this.sayAt(before,name+'！');this.effect(before,'！','#ff8982')
      const eq=this.bag.filter(i=>i.on)
      switch(key){
        case 'hurt':{
          const loss=this.burstLoss(u,val)
          if(loss>0)this.damage(u,loss)
          detail='最大たいりょくの'+val*100+'% ・ '+(loss>0?this.name(u)+' −'+loss:'残り1でふんばった！')
          break
        }
        case 'state':{
          const applied=this.apply(u,val,undefined,false)
          detail=applied?status[val][0]+' ・ '+u.status[val]+'行動　'+status[val][2]:'効果を防いだ！'
          if(t.owner){
            const maker=this.foes.find(e=>e.id===t.owner)
            if(maker&&applied&&!u.enemy)maker.caught=true
            if(this.random()<R.breakChance){
              this.traps.delete(before);detail+='　罠はこわれた。'
            }
          }
          break
        }
        case 'blow':this.push(u,this.pick(dirs),5);break
        case 'scare':if(u!==this.hero)this.spend(u,12);break
        case 'change':{
          const a=this.pick(this.team.filter(a=>this.switchable(a,true)))
          if(a)this.switchTo(a,true)
          break
        }
        case 'curse':{
          const it=this.pick(this.bag.filter(i=>!i.curse&&!i.unpaid))
          if(it){it.curse=true;detail=Mochi.items[it.id].name+'にのろいがかかった。'}
          break
        }
        case 'rust':if(u===this.hero)detail=this.rust(false);break
        case 'strip':
          if(u===this.hero&&eq.length){
            detail=eq.some(it=>it.curse)?'のろいの装備もいっしょに外れた！':'装備がすべて外れた！'
            for(const it of eq)it.on=false
          }
          break
        case 'warp':this.p=this.pick(this.vacant())??this.p;this.rescue();break
        case 'call':
          for(const p of this.shuffle(this.vacant().filter(p=>dist(p,this.p)<=2)).slice(0,2))
            this.spawn(this.pick(this.def.pool),p)
          break
        case 'noise':
          for(const e of this.foes){this.wake(e);delete e.status.sleep;e.bond=Math.max(0,e.bond-25)}
          detail='みんなが目を覚まし、友好度が下がった。'
      }
      if(key==='blow'&&this.p!==before)detail='風で '+dist(before,this.p)+'マス 飛ばされた！'
      if(key==='warp'&&this.p!==before)detail='別の場所へ飛ばされた！'
      if(key==='scare'&&mood>u.mood)detail='きげん −'+(mood-u.mood)
      if(key==='change'&&this.active!==u)detail=this.name(this.active)+'にチェンジ！'
      if(key==='call'&&this.foes.length>oldFoes)detail=(this.foes.length-oldFoes)+'匹が近くに現れた！'
      this.sayAt(before,name+' ・ '+detail)
      if(u.enemy)return
      this.cues.unshift({kind:'trap',title:name+'！',body:detail,icon:'trap',ms:1550})
    }
  })
})()
