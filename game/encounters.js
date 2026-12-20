'use strict'
;(() => {
  const {Game,rules:R,dirs,dist,toward,search,x,y}=Mochi
  const awake=e=>!e.asleep&&!e.status.sleep&&!e.status.stone
  Object.assign(Game.prototype,{
    canPlant(u){
      const p=this.pos(u)
      if(this.landmark(p)||this.tiles[p]!=='.'||this.items.has(p)||this.traps.has(p))return false
      if(!u.enemy)return true
      if(this.room[p]<0)return false
      let own=0,total=0
      for(const t of this.traps.values())if(t.wild){
        if(t.owner===u.id)own++
        total++
      }
      return own<R.patches&&total<R.wildPatchLimit
    },
    plant(u){
      const p=this.pos(u)
      this.traps.set(p,{id:'glue',owner:u.id,wild:!!u.enemy,seen:this.inSight(p)||!!this.hasTrapSight?.()})
      this.effect(p,'べたっ','#ffc692')
    },
    support(e){
      if(e.status.mute||e.nextSpell>this.turn)return false
      // Aim at an ally. Resolve actual contact with the same ray used by wands.
      const targets=this.foes.filter(t=>{
        if(e===t||!awake(t)||t.status.fast||this.sealed(t))return false
        const d=toward(e.p,t.p),range=dist(e.p,t.p)
        if(range>R.supportRange||e.p+d*range!==t.p)return false
        for(let q=e.p+d;q!==t.p;q+=d)if('#X'.includes(this.tiles[q]))return false
        return true
      })
      if(!targets.length||this.random()>=R.supportRate)return false
      e.nextSpell=this.turn+R.supportDelay
      e.face=toward(e.p,this.pick(targets).p)
      return this.cast(e,'haste')
    },
    seekPartner(e){
      const room=this.room[e.p]
      const choices=this.foes.filter(t=>t.kind==='youth'&&!t.title&&!t.shopkeeper&&awake(t)&&!t.status.confuse&&
        t.alertTurn!==this.turn&&(dist(e.p,t.p)<=5||room>=0&&this.room[t.p]===room))
        .sort((a,b)=>dist(e.p,a.p)-dist(e.p,b.p))
      for(const youth of choices){
        if(dist(e.p,youth.p)===1){
          const worker=this.makeEnemy('worker',youth.p,youth.id)
          worker.bond=youth.bond
          worker.face=youth.face
          this.foes.splice(this.foes.indexOf(e),1)
          this.foes[this.foes.indexOf(youth)]=worker
          if(this.inSight(worker.p)){
            this.say('くろもちめとわかぞうもちめが融合。就職おめでとう！')
            this.cue('fusion','サラリーマンもちめに融合！','就職おめでとう！ 鐘のあとは2連続攻撃。','charm',1100)
            this.effect(worker.p,'就職！')
          }
          return true
        }
        if(e.status.sticky)continue
        const score=d=>(x(e.p+d)-x(youth.p))**2+(y(e.p+d)-y(youth.p))**2
        const step=search(e.p,q=>q!==this.p&&!this.at(q)&&this.can(e,q)&&dist(q,e.p)<=10,
          q=>dist(q,youth.p)===1,[...dirs].sort((a,b)=>score(a)-score(b)))
        if(step)return this.advance(e,e.p+step)
      }
      return false
    },
    autumnAI(e,d){
      if(e.status.mute||e.nextSpell>this.turn)return false
      let key,target=this.active
      if(e.kind==='flower'){
        if(e.blooms>=R.bloomLimit)return false
        const hurt=this.foes.filter(t=>t.hp<t.max&&!(t.bloomUntil>this.turn)&&!this.sealed(t)&&
          dist(t.p,e.p)<=R.bloomRadius&&(t===e||this.room[e.p]>=0&&this.room[e.p]===this.room[t.p]))
        if(!hurt.length||this.random()>=R.bloomRate)return false
        target=hurt.sort((a,b)=>(b.max-b.hp)-(a.max-a.hp))[0]
        key='bloom'
      }else if(e.hostile&&d===1){
        if(e.kind==='fox'&&this.team.some(a=>this.switchable(a))&&this.random()<R.trickRate)key='trick'
        if(e.kind==='snail'&&this.random()<R.slimeRate)key='melt'
      }
      if(!key)return false
      if(target!==e)e.face=toward(e.p,this.pos(target))
      e.nextSpell=this.turn+(key==='bloom'?R.bloomDelay:R.touchDelay)
      return this.cast(e,key,target)
    },
    snowAI(e,d){
      if(!e.hostile||e.status.mute)return false
      if(e.kind==='snowman'){
        if(d<=R.blizzardRadius&&!this.active.status.hide&&!(e.nextSpell>this.turn)){
          e.nextSpell=this.turn+R.blizzardDelay
          return this.cast(e,'blizzard')
        }
        return false
      }
      if(e.nextSpell>this.turn)return false
      if(e.kind==='rabbit'&&d>=2&&this.room[e.p]>=0&&this.room[e.p]===this.room[this.p]&&
        !this.active.status.hide&&this.random()<R.leapRate){
        e.nextSpell=this.turn+R.leapDelay
        return this.cast(e,'leap')
      }
      if(e.kind==='stone'&&d<=2&&!e.shell&&this.random()<R.shellRate){
        e.nextSpell=this.turn+R.shellDelay
        return this.cast(e,'shell')
      }
      return false
    },
    seekMono(e){
      const partnerKind=e.kind==='black'?'white':e.kind==='white'?'black':null
      if(!partnerKind||e.title||e.shopkeeper)return false
      const room=this.room[e.p]
      const choices=this.foes.filter(t=>t.kind===partnerKind&&!t.title&&!t.shopkeeper&&awake(t)&&!t.status.confuse&&
        t.alertTurn!==this.turn&&t.fusedTurn!==this.turn&&(dist(e.p,t.p)===1||(room>=0&&this.room[t.p]===room)))
        .sort((a,b)=>dist(e.p,a.p)-dist(e.p,b.p))
      for(const other of choices){
        if(dist(e.p,other.p)===1){
          const mono=this.makeEnemy('mono',other.p,other.id)
          mono.bond=Math.max(e.bond,other.bond)
          mono.face=other.face
          mono.hostile=e.hostile||other.hostile
          mono.fusedTurn=this.turn
          this.foes.splice(this.foes.indexOf(e),1)
          this.foes[this.foes.indexOf(other)]=mono
          if(this.inSight(mono.p)){
            this.say('くろもちめとしろもちめが融合！ モノクロもちめが現れた！')
            this.cue('fusion','モノクロもちめに融合！','悪い状態をぜんぶ防いでHP30回復する強敵！','charm',1200)
            this.effect(mono.p,'白黒融合！','#eef4ff')
          }
          return true
        }
        if(e.status.sticky||room<0||this.room[other.p]!==room)continue
        const score=d=>(x(e.p+d)-x(other.p))**2+(y(e.p+d)-y(other.p))**2
        const step=search(e.p,q=>q!==this.p&&!this.at(q)&&!this.cloneAt?.(q)&&this.can(e,q)&&this.room[q]===room,
          q=>dist(q,other.p)===1,[...dirs].sort((a,b)=>score(a)-score(b)))
        if(step)return this.advance(e,e.p+step)
      }
      return false
    },
    ruinAI(e,d){
      if(!e.hostile||e.status.mute)return false
      if(e.kind==='buried'){
        if(this.room[e.p]>=0&&this.room[e.p]===this.room[this.p]&&!this.active.status.hide&&!(e.nextSpell>this.turn)){
          e.nextSpell=this.turn+R.rumbleDelay
          return this.cast(e,'rumble')
        }
        return false
      }
      if(e.kind==='ghost'&&d===1&&!(e.nextSpell>this.turn)&&!this.active.status.stone&&this.random()<R.chillRate){
        e.nextSpell=this.turn+R.chillDelay
        e.face=toward(e.p,this.p)
        return this.cast(e,'chillHand',this.active)
      }
      if(e.kind==='devil'&&!(e.nextSpell>this.turn)&&!this.active.status.hide&&d>=1&&d<=R.spinRange){
        const dir=toward(e.p,this.p)
        if(e.p+dir*d===this.p){
          let clear=true
          for(let q=e.p+dir;q!==this.p;q+=dir){
            if('#XH'.includes(this.tiles[q])||this.at(q)||this.travelerAt?.(q)){clear=false;break}
          }
          if(clear&&this.random()<R.spinCastRate){
            e.nextSpell=this.turn+R.spinDelay
            e.face=dir
            return this.cast(e,'spinSpell')
          }
        }
      }
      return false
    },
    deepAI(e,d){
      if(this.ruinAI(e,d))return true
      if(this.snowAI(e,d))return true
      if(this.autumnAI(e,d))return true
      if((e.kind==='black'||e.kind==='white')&&!e.title&&this.seekMono(e))return true
      if(e.kind==='black'&&!e.title&&this.seekPartner(e))return true
      if(e.kind==='fairy'&&this.support(e))return true
      if(e.kind==='slime'&&d>1&&!e.status.mute&&!(e.nextPlant>this.turn)&&this.canPlant(e)&&
        this.random()<R.plantRate){
        e.nextPlant=this.turn+R.plantDelay
        return this.cast(e,'plant')
      }
      if(e.ai==='flee'&&!e.hostile&&e.flee&&d<=6){
        const choices=this.shuffle([...dirs]).sort((a,b)=>dist(e.p+b,this.p)-dist(e.p+a,this.p))
        return choices.some(a=>dist(e.p+a,this.p)>=d&&this.advance(e,e.p+a))
      }
      return false
    }
  })
})()
