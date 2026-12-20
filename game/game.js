'use strict'
;(() => {
  const {rules:R,species:S,growth,skills,enemies,floors,dirs,dist,toward,search,generate} = Mochi
  class Game {
    constructor(seed=Date.now()){
      this.strikes=[];this.leaps=[];this.blasts=[];this.roomFx=[]
      this.seed=this.state=Number(seed)>>>0
      this.serial=this.total=this.wins=this.coins=0
      this.log=[];this.fx=[];this.cues=[];this.bag=[];this.rest=[];this.kin={};this.end=''
      this.hero=this.active=this.ally('hero')
      this.team=[this.hero];this.belly=100
      this.setupBag?.()
      this.enter(1)
    }
    random(){
      this.state=(Math.imul(this.state,1664525)+1013904223)>>>0
      return this.state/4294967296
    }
    int(n){return Math.floor(this.random()*n)}
    pick(a){return a[this.int(a.length)]}
    shuffle(a){
      for(let i=a.length-1;i>0;i--){
        const j=this.int(i+1); [a[i],a[j]]=[a[j],a[i]]
      }
      return a
    }
    say(msg){
      this.log.push(msg)
      if(msg.endsWith('」')||msg.startsWith('カラン'))this.quote=msg
      if(this.log.length>120)this.log.shift()
      return false
    }
    cue(kind,title,body,icon,ms=1200){
      this.cues.push({kind,title,body,icon,ms})
    }
    sayAt(p,msg){return this.inSight(p)?this.say(msg):false}
    effect(p,text,color='#ffdf79',cause){if(this.inSight(p))this.fx.push({p,text,color,cause})}
    name(u){return u.allyClone?'分裂スライムもちめ':u.staff==='clerk'?'バイトのわかぞうもちめ':(u.title?Mochi.titles[u.title][0]+' ':'')+S[u.kind].name}
    has(u,key){return (u.skills||S[u.kind].skills).includes(key)}
    ally(kind,id=++this.serial){
      const [hp,atk,def,mood,cap]=growth[kind]
      return {id,kind,hp,max:hp,atk,def,mood,maxMood:mood,cap,lv:1,xp:0,status:{},face:dirs[4],
        skills:[...S[kind].skills],bonusMax:0,bonusAtk:0}
    }
    makeEnemy(kind,p,id=++this.serial){
      const [hp,atk,def,xp]=this.def.stats?.[kind]||enemies[kind]
      const ai=S[kind].ai
      return {kind,id,p,hp,max:hp,atk,def,xp,ai,enemy:true,face:dirs[4],status:{},
        hostile:!!this.bells||!['calm','block','flee','buried'].includes(ai),bond:this.kin[kind]||0}
    }
    spawn(kind,p){
      const e=this.makeEnemy(kind,p);this.foes.push(e);return e
    }
    at(p){return this.foes.find(e=>e.p===p)}
    cloneAt(p){return this.clones?.find(c=>c.p===p)||null}
    pos(u){return u.enemy||u.allyClone?u.p:this.p}
    get front(){return this.at(this.p+this.face)}
    get def(){return floors[this.floor-1]}
    enter(n){
      this.floor=n;this.turn=this.bells=0;this.foes=[];this.clones=[];this.items=new Map();this.traps=new Map();this.piles=new Map()
      this.shop=null;this.travel=null;this.robbery=false;this.shopDebt=0;this.movedThisTurn=false;this.pendingShopExit=null;this.leaps=[];this.blasts=[];this.roomFx=[]
      this.hostileTalks=0;this.trapSight=false;this.terrainVersion=(this.terrainVersion||0)+1
      // Roll once per floor. A layout retry must not reroll an event.
      const twin=!!this.def.twinHall
      this.draws={
        house:!!this.def.house&&this.random()<this.def.house,
        home:!twin&&n>=6&&this.random()<R.homeRate,
        shop:!twin&&n>=6&&this.random()<R.shopRate,
        travel:!twin&&n>=11&&this.random()<R.travelRate,
        island:!twin&&!!this.def.island&&this.random()<R.islandRate,
        snack:!twin&&n>=4&&n<floors.length&&this.random()<R.snackRate
      }
      this.parcels=new Map()
      let map
      for(let i=0;i<50&&!map;i++) map=generate(this,this.def)
      if(!map)throw Error('生成失敗 seed '+this.seed)
      Object.assign(this,map)
      this.p=this.lastGround=this.start;this.face=dirs[4]
      this.seen=new Set()
      this.recruited=false
      this.active.half=false
      if(this.draws.travel){
        const freeRooms=[1,2,3].filter(i=>i!==this.home?.room&&i!==this.shop?.room)
        if(freeRooms.length)this.travel={room:this.pick(freeRooms),members:[],used:false}
      }
      this.house=null
      if(this.draws.house){
        const guaranteed=this.def.house===1
        const pool=[1,2,3,5].filter(i=>i!==this.home?.room&&i!==this.shop?.room&&i!==this.travel?.room)
        this.house={room:guaranteed?this.room[this.stairs]:this.pick(pool),opened:false}
      }
      this.treat=null
      if(this.draws.snack){
        const cells=this.vacant().filter(p=>this.room[p]>=0&&this.room[p]!==this.house?.room&&this.room[p]!==this.home?.room&&this.room[p]!==this.shop?.room&&this.room[p]!==this.travel?.room)
        this.treat=this.pick(cells)
      }
      this.settle?.()
      this.setupShop?.()
      this.setupTravel?.()
      this.populate?.()
      for(let i=0;i<this.def.count;i++){
        const kind=this.def.pool[i]||this.pick(this.def.pool)
        const first=i===0||n===1&&i===1
        if(kind==='buried'){
          const spot=this.buriedSpot(true)
          if(spot!=null){
            const e=this.spawn(kind,spot)
            if(n>=3&&this.room[e.p]>0&&this.random()<R.napRate)e.asleep=true
            continue
          }
        }
        const options=this.vacant().filter(p=>this.room[p]!==this.house?.room&&this.room[p]!==this.home?.room&&this.room[p]!==this.shop?.room&&this.room[p]!==this.travel?.room&&dist(p,this.p)>=(twin?6:first?3:4))
        const preferred=options.filter(p=>twin?this.room[p]===0:kind==='box'?this.room[p]<0:
          first?this.room[p]===0&&dist(p,this.p)===3:kind==='chick'?this.room[p]===5:this.room[p]>0)
        const shore=kind==='flower'?options.filter(p=>dirs.some(d=>this.tiles[p+d]==='~')):[]
        const e=this.spawn(kind,this.pick(shore.length?shore:preferred.length?preferred:options))
        if(n>=3&&this.room[e.p]>0&&this.random()<R.napRate)e.asleep=true
      }
      if(this.house)this.fillHouse()
      if(n>1)this.cue('floor',n+'F　'+this.def.name,this.def.tip||'おやつのかねまで '+R.bell+' ターン','stairs',1200)
      this.say(n+'F　'+this.def.name+'。'+(n===1?' 葉っぱが、さわさわ鳴っている。':''))
      if(this.def.tip)this.say(this.def.tip)
      if(this.ownerDue)this.arriveOwner()
      this.look()
    }
    buriedSpot(allowVisible=true){
      const elig=[1,2,3,4,5].filter(i=>this.rooms[i]&&i!==this.house?.room&&i!==this.home?.room&&i!==this.shop?.room&&i!==this.travel?.room&&!(this.island.length&&i===4))
      const candidates=this.shuffle(elig).map(i=>{
        const r=this.rooms[i]
        const cells=r.cells.filter(p=>this.ground.has(p)&&this.tiles[p]==='.'&&!this.landmark(p)&&!this.at(p)&&!this.cloneAt?.(p)&&!this.items.has(p)&&!this.traps.has(p)&&!this.piles.has(p)&&p!==this.p&&!this.travelerAt?.(p)&&(allowVisible||!this.visible.has(p)&&dist(p,this.p)>6))
        cells.sort((a,b)=>dist(a,r.mid)-dist(b,r.mid))
        return cells[0]
      }).filter(p=>p!=null)
      return candidates.length?this.pick(candidates):null
    }
    isWarmRoom(p=this.p){
      return this.room[p]>=0&&(this.room[p]===this.home?.room||this.room[p]===this.shop?.room)
    }
    isCold(u=this.active){
      if(!this.def.snow)return false
      if(this.isWarmRoom(this.p))return false
      if(u.status.warm||this.has(u,'chilly')||this.wears?.(u,'muffler')||this.wears?.(u,'parka')||this.wears?.(u,'hearth'))return false
      return true
    }
    burstLoss(u,rate){return Math.min(Math.max(0,u.hp-1),Math.ceil(u.max*rate))}
    fillHouse(){
      const h=this.house
      // Keep the first step from every corridor free, including diagonal approaches.
      let cells=this.shuffle(this.vacant().filter(p=>this.room[p]===h.room&&
        !dirs.some(d=>this.room[p+d]<0&&this.ground.has(p+d))))
      // On the mandatory floor, leave a walkable line from each doorway to the stairs.
      // The pack can still close those gaps after it wakes.
      if(this.room[this.stairs]===h.room){
        const lane=new Set()
        for(const p of this.rooms[h.room].cells){
          if(!this.ground.has(p)||!Mochi.axes.some(d=>this.room[p+d]<0&&this.ground.has(p+d)))continue
          let q=p
          while(q!==this.stairs&&!lane.has(q)){
            lane.add(q)
            const d=search(q,a=>this.room[a]===h.room&&this.ground.has(a),a=>a===this.stairs,Mochi.axes)
            if(!d)break
            q+=d
          }
        }
        cells=cells.filter(p=>!lane.has(p))
      }
      const grand=!!this.def.twinHall
      const treasure=grand?['meteorBook','clearTrapsBook','healJar','nectar','rush','panicBook','mightyTea']:
        this.def.snow?['nectar','song','polish','rush','warpSeed']:['tea','song','polish','rush','star']
      const extra=Math.min(3,Math.floor((this.rooms[h.room].cells.length-42)/14))
      const available=cells.length-treasure.length
      h.grand=grand
      h.count=grand?Math.min(R.grandHouseEnemies,Math.ceil(available*.45)):
        Math.min((this.def.house===1?R.towerEnemies:R.houseEnemies)+extra,Math.ceil(available*.56))
      const traps=grand?Math.min(R.grandHouseTraps,available-h.count):Math.min(8+extra,available-h.count)
      const pack=this.shuffle([...this.def.pool])
      for(let i=0;i<h.count;i++){
        const e=this.spawn(pack[i%pack.length],cells.pop())
        e.resident=e.asleep=true
      }
      if(this.item)for(const id of treasure)this.items.set(cells.pop(),this.item(id))
      const seen=!!this.hasTrapSight?.()
      for(let i=0;i<traps;i++)this.traps.set(cells.pop(),{id:R.houseTraps[i%R.houseTraps.length],seen})
    }
    sealed(e){return e.resident&&!this.house?.opened}
    wake(e){
      if(!e.asleep)return
      e.asleep=false
      this.effect(e.p,'！')
    }
    arrival(duringWorld=false){
      const r=this.room[this.p],h=this.house
      if(h&&!h.opened&&r===h.room){
        h.opened=true
        this.say(h.grand?'中部屋もちめハウスだ！ 強敵たちが一斉に目を覚ました！':'もちめハウスだ！ みんながいっせいに目を覚ました！')
        this.cue('house',h.grand?'中部屋もちめハウスだ！':'もちめハウスだ！',h.grand?'どうぐと仲間を活かして、階段へ駆け抜けよう！':'今がチャンス！ 逃げても、階段を降りてもいいよ。','stairs',1280)
        for(const e of this.foes)if(e.resident||this.room[e.p]===r){
          e.hostile=true;e.asleep=false;e.alertTurn=this.turn+Number(!duringWorld)
          delete e.flee
        }
      }
      for(const e of this.foes){
        if(!e.asleep||this.sealed(e))continue
        const level=dist(this.p,e.p)<=2?2:r>=0&&this.room[e.p]===r?1:0
        if(level>(e.proximity||0)&&this.random()<(level===2?R.wakeNear:R.wakeRoom))this.wake(e)
        e.proximity=level
      }
    }
    landmark(p){return this.treat===p||this.springs.includes(p)}
    vacant(){
      return [...this.ground].filter(p=>p!==this.p&&!this.landmark(p)&&this.tiles[p]==='.'&&!this.at(p)&&!this.cloneAt?.(p)&&!this.travelerAt?.(p)&&!this.items.has(p)&&!this.traps.has(p)&&!this.piles.has(p))
    }
    shadow(r=this.room[this.p]){
      return r>=0&&this.foes.some(e=>this.has(e,'shade')&&this.room[e.p]===r)
    }
    inSight(p){
      const r=this.room[this.p],dark=this.active.status.dark
      if(dist(p,this.p)<=(dark?1:3))return true
      if(!dark&&r>=0&&!this.shadow(r)){
        if(this.room[p]===r)return true
        if(this.tiles[p]==='#'&&dirs.some(d=>this.room[p+d]===r))return true
      }
      return false
    }
    look(){
      const r=this.room[this.p],dark=this.active.status.dark,wide=!dark&&r>=0&&!this.shadow(r)
      this.visible=new Set()
      this.tiles.forEach((t,p)=>{
        if(dist(p,this.p)<=(dark?1:3)||(wide&&this.room[p]===r)){
          this.visible.add(p);this.seen.add(p)
          if(!dark)for(const d of dirs)if('#X'.includes(this.tiles[p+d])){
            this.seen.add(p+d)
            if(wide&&this.room[p]===r&&this.tiles[p+d]==='#')this.visible.add(p+d)
          }
        }
      })
    }
    can(u,p){
      if(this.travelerAt?.(p))return false
      const t=this.tiles[p]
      if(t==='#')return this.has(u,'phase')
      if(t==='~'&&this.has(u,'swim'))return true
      if(t==='~'||t==='o')return !!(u.status.float||this.has(u,'fly')||this.has(u,'drift'))
      return '.>^='.includes(t)
    }
    canStrikeWall(a,b){
      if(this.tiles[this.pos(b)]==='#'&&!this.has(a,'phase'))return false
      return true
    }
    speed(u,s=u.status){
      const swift=this.has(u,'swift')||this.wears?.(u,'acorn')
      return s.slow?(swift?1:.5):swift||s.fast?2:1
    }
    advance(u,p,observe){
      const q=this.pos(u)
      if(u.status.sticky||!this.can(u,p)||this.at(p)||p===this.p||this.travelerAt?.(p))return false
      const clone=this.cloneAt?.(p)
      if(clone){
        if(u.enemy||u.allyClone)return false
        clone.p=q
        this.p=p
        if(this.ground.has(p))this.lastGround=p
        this.say('分裂スライムと場所を入れ替えた！')
        this.land?.(u,p,p-q,false,observe)
        return true
      }
      if(u.enemy||u.allyClone){u.p=p;u.face=toward(q,p)}
      else {this.p=p;if(this.ground.has(p))this.lastGround=p}
      this.land?.(u,p,p-q,false,observe)
      return true
    }
    stat(u,stat){
      const buff=stat==='atk'?['up','sad']:['guard','soft']
      return Math.max(0,u[stat]+(this.gearBonus?.(u,stat)||0)+(u.status[buff[0]]?3:0)-(u.status[buff[1]]?3:0))
    }
    reduction(u){
      const def=this.stat(u,'def')
      // The party can stack level and gear bonuses. Preserve the full effect
      // of temporary buffs and debuffs after diminishing permanent defense.
      if(u.enemy)return def
      const base=u.def+(this.gearBonus?.(u,'def')||0)
      const extra=Math.max(0,base-R.defenseKnee)
      // Keep early armor gains, then taper the permanent part toward a soft cap.
      const gain=Math.min(Math.floor(extra/2),Math.floor(R.defenseTail*extra/(8+extra)))
      return Math.max(0,def-extra+gain)
    }
    hit(a,b,observe){
      if(!this.canStrikeWall(a,b)){
        this.sayAt(this.pos(b),'壁の中の'+this.name(b)+'には攻撃が届かない！')
        this.effect(this.pos(b),'壁！','#b8cde0')
        return
      }
      this.strike(a,b)
      const isDouble=this.has(a,'doubleHit')||(this.has(a,'overtime')&&this.bells)
      const extraCost=this.has(a,'doubleHit')?R.doubleHitCost:R.overtime
      if(!isDouble||this.end||!a.hp||!b.hp||
        a.status.sleep||a.status.stone||(!a.enemy&&!a.allyClone&&a.mood<=extraCost)||
        (a.enemy?(b.allyClone?!this.clones.includes(b):this.active!==b):(!this.foes.includes(b)||this.active!==a))||
        dist(this.pos(a),this.pos(b))!==1)return
      observe?.(a.enemy?'enemy':'attack',a.enemy?a:undefined)
      this.say(this.name(a)+'の '+(this.has(a,'doubleHit')?'にかいこうげき！':'ざんぎょう！'))
      this.spend(a,extraCost)
      this.strike(a,b)
    }
    reachTargets(a,dir){
      const p=this.pos(a),q1=p+dir,list=[]
      if('#X*H'.includes(this.tiles[q1])||this.travelerAt?.(q1))return list
      const t1=q1===this.p?this.active:this.at(q1)||this.cloneAt?.(q1)
      if(t1&&(a.enemy?!t1.enemy||t1.enemy:t1.enemy))list.push(t1)
      const q2=q1+dir
      if(!'#X*H'.includes(this.tiles[q2])&&!this.travelerAt?.(q2)){
        const t2=q2===this.p?this.active:this.at(q2)||this.cloneAt?.(q2)
        if(t2&&(a.enemy?!t2.enemy||t2.enemy:t2.enemy))list.push(t2)
      }
      return list
    }
    reachHit(a,dir,observe){
      const targets=this.reachTargets(a,dir)
      if(!targets.length)return false
      const swing=()=>{
        for(const b of targets){
          if(!a.hp||this.end)break
          if(b.enemy&&!this.foes.includes(b))continue
          if(b.allyClone&&!this.clones.includes(b))continue
          if(!this.canStrikeWall(a,b))continue
          this.strike(a,b,dir)
        }
      }
      swing()
      const isDouble=this.has(a,'doubleHit')||(this.has(a,'overtime')&&this.bells)
      const extraCost=this.has(a,'doubleHit')?R.doubleHitCost:R.overtime
      if(isDouble&&!this.end&&a.hp&&!a.status.sleep&&!a.status.stone&&
        (a.enemy||a.mood>extraCost)&&targets.some(b=>b.hp&&(b.enemy?this.foes.includes(b):this.active===b))){
        observe?.(a.enemy?'enemy':'attack',a.enemy?a:undefined)
        this.say(this.name(a)+'の '+(this.has(a,'doubleHit')?'にかいこうげき！':'ざんぎょう！'))
        this.spend(a,extraCost)
        swing()
      }
      return true
    }
    critChance(a){
      let p=0
      if(this.has(a,'crit'))p+=R.critSkillRate
      if(a.title==='eager')p+=R.critTitleRate
      if(a===this.hero){
        const w=this.bag.find(i=>i.on&&i.type==='weapon')
        if(w&&Mochi.items[w.id]?.crit)p+=Mochi.items[w.id].crit
      }
      return Math.min(R.critMax,p)
    }
    strike(a,b,dir){
      if(!this.canStrikeWall(a,b)){
        this.sayAt(this.pos(b),'壁の中の'+this.name(b)+'には攻撃が届かない！')
        this.effect(this.pos(b),'壁！','#b8cde0')
        return
      }
      const cc=this.critChance(a),isCrit=cc>0&&this.random()<cc
      this.strikes.push({id:a.id,dir:dir??toward(this.pos(a),this.pos(b)),crit:isCrit})
      if(!a.enemy&&b.enemy&&b.kind==='stone')b.hitCount=(b.hitCount||0)+1
      if(!a.enemy&&b.enemy&&b.kind==='zombie'&&!b.debuffedEver)b.cleanHits=(b.cleanHits||0)+1
      const raw=Math.max(1,this.stat(a,'atk')-this.reduction(b)+this.int(2))
      // Soften large incoming swings before species-specific modifiers unless pierced (merchant).
      const hit=a.enemy&&!a.pierceHeavy&&raw>R.heavyHit?R.heavyHit+Math.ceil((raw-R.heavyHit)/2):raw
      const hpBefore=b.hp
      this.damage(b,hit,a,false,isCrit?'crit':undefined)
      const dealt=Math.max(0,hpBefore-b.hp)
      if(dealt>0&&this.wears?.(a,'moonblade')&&a.hp>0&&!this.end){
        const drain=Math.max(2,Math.floor(dealt*.2))
        this.heal(a,drain)
        this.effect(this.pos(a),'＋'+drain,'#9effb8')
      }
      if(dealt>0&&dist(this.pos(a),this.pos(b))===1&&(this.has(b,'roughScale')||this.wears?.(b,'thornMail'))&&a.hp>0&&!this.end){
        const refl=Math.max(R.scaleMin,Math.ceil(dealt*R.scaleRate))
        this.sayAt(this.pos(a),this.name(b)+(this.has(b,'roughScale')?'のざらざらうろこ':'のいばらの羽織')+'で '+refl+' ダメージ跳ね返った！')
        this.effect(this.pos(a),'ざらっ！','#f5b878')
        this.damage(a,refl,null,true,'thorns')
      }
      if(b.hp&&!this.end&&this.has(a,'venom')&&this.random()<R.venomRate)
        this.apply(b,'poison',undefined,true,a)
      if(b.hp&&!this.end&&this.has(a,'ooze')&&this.random()<R.stickyHit)this.apply(b,'sticky',2)
      if(b.hp&&!this.end&&this.has(a,'dragDown')&&this.random()<R.dragRate)this.apply(b,'slow',undefined,true,a)
      if(b.hp&&!this.end&&this.has(a,'chomp')&&this.random()<R.chompRate)this.apply(b,'soft',undefined,true,a)
      if(b.hp&&!this.end&&a.title==='chilly'&&this.random()<R.chillyRate)this.apply(b,'stone',4,true,a)
      if(b.hp&&!this.end&&a.title==='hungry'&&!b.enemy&&!b.allyClone&&this.random()<R.hungryTitleRate){
        this.belly=Math.max(0,this.belly-R.hungryLoss)
        this.say('はらぺこなオーラでおなかが '+R.hungryLoss+' 減った！')
        this.effect(this.p,'おなか−'+R.hungryLoss,'#ffbe7a')
      }
      if(b.hp&&!this.end&&this.wears?.(a,'iceblade')&&this.random()<.25)this.apply(b,'stone',4,true,a)
      if(b.hp&&!this.end&&this.has(b,'split')&&!b.allyClone&&this.random()<R.splitRate)this.trySplit?.(b)
    }
    damage(b,num,a=null,fixed=false,cause){
      if(this.end||b.hp<=0)return
      if(b.allyClone){this.damageClone?.(b,num);return}
      if(b.enemy&&b.shopkeeper&&a&&!a.enemy&&!this.robbery)this.triggerRobbery?.('attack')
      if(!fixed&&a){
        if(this.has(a,'hall')&&this.room[this.pos(a)]<0)num=Math.ceil(num*1.25)
        const room=this.room[this.pos(a)]
        if(this.has(a,'shade')&&(room<0||a.status.dark||this.shadow(room)))num=Math.ceil(num*R.shadeBonus)
        if(!a.enemy&&this.has(a,'negotiator')&&this.hostileTalks>0)
          num=Math.ceil(num*(1+R.negotiatorBonus*this.hostileTalks))+this.hostileTalks
        if(this.has(a,'craftsman')&&S[b.kind]?.family==='しぜん系')num=Math.ceil(num*R.craftsmanBonus)
        if(this.has(b,'hall')&&this.room[this.pos(b)]<0)num=Math.max(1,Math.floor(num*0.8))
      }
      if(cause==='crit')num=Math.ceil(num*R.critBonus)
      if(b.status.stone&&cause!=='cold')num=Math.ceil(num*R.freezeBonus)
      if(b.shell>0&&cause!=='cold')num=Math.max(1,Math.ceil(num/10))
      if(this.has(b,'brace')&&b.charge&&cause!=='cold')num=Math.max(1,Math.ceil(num/4))
      const p=this.pos(b)
      const hiddenHit=b.enemy&&b.status.hide
      b.hp=Math.max(0,b.hp-num)
      if(b.enemy&&a&&!a.enemy){
        this.wake(b)
        b.attacked=true
        if(b.ai==='flee'&&!b.hostile)b.flee=true
        else b.hostile=true
        if(b.ai==='chick')b.flee=true
      }else if(b.enemy&&a?.enemy){
        this.wake(b)
      }
      if(cause!=='cold')delete b.status.stone
      if(cause==='crit')this.effect(p,'かいしん！',a?.enemy?'#ff5c42':'#ffe64d','crit')
      this.effect(p,'−'+num,cause==='cold'?'#8ee8ff':cause==='poison'?'#efb7ff':cause==='crit'?(a?.enemy?'#ff5c42':'#fff36e'):b.enemy?'#ffec88':'#ff9b89',cause)
      const source=cause==='cold'?'さむさで ':a?.enemy&&!b.enemy?this.name(a)+'から ':''
      const critTag=cause==='crit'?'かいしんのいちげき！ ':''
      this.sayAt(p,critTag+(hiddenHit?'見えない相手にヒット！ ':'')+source+this.name(b)+'に '+num+' ダメージ。')
      if(!b.hp){
        if(b.enemy)this.defeat(b,a)
        else if(b===this.hero){
          this.end='down'
          this.say('もちめは、すっかりくたくた。')
          this.cue('return','たいりょくがなくなった…','もちめは、すっかりくたくた。','leaf',1050)
        }
        else this.recall(b)
      }else{
        if(this.has(b,'zombieBody')&&a&&!this.end){
          const rec=Math.max(R.zombieHealMin,Math.ceil(b.max*R.zombieHealRate))
          const prevHp=b.hp
          this.heal(b,rec)
          if(b.hp>prevHp){
            this.effect(p,'＋'+(b.hp-prevHp),'#9cf59c')
            this.sayAt(p,this.name(b)+'のぞんびのからだ！ たいりょくが '+(b.hp-prevHp)+' 回復した。')
          }
        }
        if(b.title&&(!a||!a.enemy))this.ownerReaction(b)
        if(a)this.react?.(b,a)
      }
    }
    defeat(e,killer=null){
      const index=this.foes.indexOf(e)
      if(index<0)return
      this.foes.splice(index,1)
      if(killer?.enemy){
        this.sayAt(e.p,this.name(e)+'は巻き込まれて住処に帰った。')
        return
      }
      this.wins++
      this.sayAt(e.p,this.name(e)+'は住処に帰った。経験値 ＋'+e.xp)
      this.reward?.(e)
    }
    heal(u,n){
      u.hp=Math.min(u.max,u.hp+(this.has(u,'grow')?Math.ceil(n*1.5):n))
    }
    think(e,observe){
      const p=e.p,d=dist(p,this.p),s=e.status
      if(e.ai==='staff'||e.asleep||e.alertTurn===this.turn||e.fusedTurn===this.turn||e.shell>0)return
      this.tryShed?.(e)
      if(this.blocked?.(e))return
      if(e.ai==='turret'||e.ai==='buried'){
        if(e.ai==='buried'){
          if(this.room[p]>=0&&this.room[p]===this.room[this.p])e.hostile=true
        }else if(d<=6||this.room[p]>=0&&this.room[p]===this.room[this.p])e.hostile=true
        if(this.specialAI?.(e,d))return
        if(e.hostile&&d===1&&!s.dark&&!s.confuse){e.face=toward(p,this.p);this.hit(e,this.active,observe)}
        return
      }
      if(this.specialAI?.(e,d))return
      if(e.ai==='block'&&d===1)e.hostile=true
      if(!e.hostile){
        // A calm visitor will stay for a conversation when approached.
        if(e.ai==='calm'&&d>1&&(this.turn+e.id)%2===0){
          const options=dirs.filter(a=>{
            const q=p+a
            return this.can(e,q)&&!this.at(q)&&!this.cloneAt?.(q)&&this.room[q]===this.room[p]&&
              !this.items.has(q)&&this.tiles[q]==='.'&&q!==this.p
          })
          if(options.length)this.advance(e,p+this.pick(options))
        }
        return
      }
      if(e.title==='sneaky'&&!s.hide&&!(e.nextHide>this.turn)&&d<=6&&this.random()<R.sneakyRate){
        e.nextHide=this.turn+R.sneakyDelay
        this.apply(e,'hide',5)
      }
      if(s.dark||s.confuse){this.advance(e,p+this.pick(dirs));return}
      if(this.has(e,'reach')&&(d===1||d===2)){
        const dir=toward(p,this.p)
        if((d===1||p+2*dir===this.p)&&!'#X*H'.includes(this.tiles[p+dir])){
          e.face=dir;this.reachHit(e,dir,observe);return
        }
      }
      if(d===1){e.face=toward(p,this.p);this.hit(e,this.active,observe);return}
      const adjClone=this.clones?.find(c=>dist(p,c.p)===1)
      if(adjClone){e.face=toward(p,adjClone.p);this.hit(e,adjClone,observe);return}
      if(this.active.status.hide||d>6&&this.room[p]!==this.room[this.p]||d>10){
        if(this.floor>=3&&this.random()<R.roam){
          const free=dirs.filter(a=>this.can(e,p+a)&&!this.at(p+a)&&!this.cloneAt?.(p+a)&&
            (this.house?.opened||this.room[p+a]!==this.house?.room)&&this.tiles[p+a]!=='^')
          if(free.length)this.advance(e,p+this.pick(free))
        }
        return
      }
      // Prefer a straight approach over a diagonal tie in the shortest-path search.
      const score=a=>(Mochi.x(p+a)-Mochi.x(this.p))**2+(Mochi.y(p+a)-Mochi.y(this.p))**2
      const ordered=[...dirs].sort((a,b)=>score(a)-score(b))
      const step=search(p,q=>this.can(e,q)&&!this.at(q)&&!this.cloneAt?.(q),q=>dist(q,this.p)===1,ordered)
      if(step)this.advance(e,p+step)
    }
    ring(){
      if(this.end)return
      this.bells++
      if(this.bells===1){
        for(const e of this.foes){
          if(e.shopkeeper&&!this.robbery)continue
          e.hostile=true;if(!this.sealed(e))this.wake(e)
        }
        this.say('カラン。おやつのかね！ みんながこちらを見ている。')
      }else if(this.bells===2)this.say('カラン、カラン。次の鐘でおうちに帰る時間！')
      else {this.end='bell';this.say('三度目の鐘。おやつの時間に呼び戻された。')}
      const body=['','この階のもちめがみんな敵対した！','次の鐘でおうちに帰るよ。階段を急ごう！','おやつの時間。みんなでおうちに帰ろう。'][this.bells]
      this.cue('bell','おやつのかね　'+this.bells+'回目',body,'charm',1900+this.bells*180)
      this.effect(this.p,'♪')
    }
    world(observe){
      this.turn++
      for(const a of [...this.team,...this.rest])if(a.lock&&!--a.lock)
        this.say(this.name(a)+'のチェンジ封じがとけた。')
      const u=this.active
      const cold=this.isCold(u)
      const hungerRate=cold?R.coldHunger:R.hunger
      if(this.turn%hungerRate===0&&this.belly>0){
        this.belly=Math.max(0,this.belly-(this.wears?.(u,'acorn')?2:1))
        if(this.belly===15||this.belly===14&&this.wears?.(u,'acorn')||!this.belly)this.say(this.belly?'おなかが、ぐぅ。たべものはあるかな？':'おなかがぺこぺこ！ 毎ターンたいりょくが減るよ。')
      }
      if(!this.belly)this.damage(u,1)
      else if(!u.status.poison&&this.turn%R.heal===0){
        const dew=u===this.hero&&this.bag.some(i=>i.on&&(i.id==='charm'||i.id==='sightCharm'))
        this.heal(u,(u.status.warm?3:1)+Number(dew))
      }
      if(cold&&!this.movedThisTurn&&u.hp>0&&!this.end)this.damage(u,1,null,true,'cold')
      this.movedThisTurn=false
      observe?.('upkeep')
      if(this.end)return
      this.recover?.()
      if(this.turn%R.bell===0){this.ring();observe?.('bell')}
      if(this.end)return
      if(this.turn%R.spawn===0&&this.foes.length<R.limit){
        this.look()
        const kind=this.pick(this.def.pool)
        if(kind==='buried'&&this.buriedSpot){
          const spot=this.buriedSpot(false)
          if(spot!=null)this.spawn(kind,spot)
        }else{
          const free=this.vacant().filter(p=>!this.visible.has(p)&&dist(this.p,p)>6&&
            this.room[p]!==this.shop?.room&&this.room[p]!==this.travel?.room&&
            (this.house?.opened||this.room[p]!==this.house?.room))
          if(free.length)this.spawn(kind,this.pick(free))
        }
      }
      this.thinkClones?.(observe)
      this.shopWorld?.()
      for(const e of [...this.foes]){
        if(this.end)break
        if(!this.foes.includes(e))continue
        const speed=this.speed(e),n=speed===.5?(this.turn%2?0:1):speed
        // Eating can replace this enemy with a fresh bird. Never tick the old status.
        for(let i=0;i<n&&!this.end&&this.foes.includes(e);i++){
          if(i&&this.speed(e)!==2)break
          const before={...e.status}
          const origin=this.p
          this.think(e,observe)
          if(!this.end&&this.p!==origin)this.arrival(true)
          observe?.('enemy',e)
          if(this.end||!this.foes.includes(e))break
          this.tick?.(e,before)
          observe?.('status',e)
        }
      }
    }
    get forcedWait(){
      const s=this.active.status
      return !this.end&&!!(s.sleep||s.stone||this.active.shell>0)
    }
    act(cmd,arg,aux,observe){
      if(this.end)return false
      this.fx=[];this.projectile=null;this.cues=[];this.strikes=[];this.leaps=[];this.blasts=[];this.roomFx=[];this.pendingShopExit=null
      if(cmd==='face'){if(dirs.includes(arg))this.face=arg;return false}
      this.quote=null
      const u=this.active
      if(u.status.sleep||u.status.stone||u.status.shock)this.tryShed?.(u)
      const s={...u.status},start=this.p,speed=this.speed(u)
      if((cmd==='move'||cmd==='payMove')&&dirs.includes(arg))this.face=arg
      if(this.blocked?.(u,true))cmd='wait'
      if(u.charge&&cmd!=='change')cmd='release'
      if(s.confuse&&['move','attack'].includes(cmd))this.face=this.pick(dirs)
      const dest=this.p+this.face
      let cost=1
      if(cmd==='payMove'){
        if(!this.payShop?.())return false
        cmd='move'
      }
      if(cmd==='move'){
        if(s.sticky) this.say('べたべたで足が動かない。')
        else if(!s.confuse&&!aux?.steal&&this.wouldExitShop?.(dest)){
          this.pendingShopExit={dir:this.face,owed:this.shopOwed()}
          return false
        }else if(!this.advance(u,dest,observe)){
          if(!s.confuse){
            if(this.travelerAt?.(dest))return this.say('旅のもちめがいるよ。はなしかけてみよう。')
            if(this.at(dest)?.status.hide){
              this.effect(dest,'気配！','#b8e8ff')
              return this.say('見えないなにかの気配にぶつかった！')
            }
            return this.say(this.at(dest)?'目の前にもちめ。攻撃か、はなしかけるを選ぼう。':'そこには進めないよ。')
          }
        }else if(start!==this.p)this.movedThisTurn=true
      }else if(cmd==='attack'){
        if(this.residentAt?.(dest))return this.say('ここは住処だよ。隣からはなしかけよう。')
        if(this.travelerAt?.(dest))return this.say('旅のもちめには攻撃できないよ。隣からはなしかけよう。')
        if(this.has(u,'reach')&&this.reachTargets(u,this.face).length)this.reachHit(u,this.face,observe)
        else if(this.front)this.hit(u,this.front,observe)
        else if(this.traps.has(dest)){
          const t=this.traps.get(dest)
          t.seen=true
          this.say('正面に'+Mochi.traps[t.id][0]+'を発見！')
          this.effect(dest,'罠発見！','#ffae79')
        }
        else {this.effect(dest,'✦');this.say('しゅっ。')}
      }else if(cmd==='stairs'){
        if(this.p!==this.stairs)return this.say('階段の上で使おう。')
        this.total++
        this.spend?.(u,1)
        if(this.robbery)this.say('階段を降りて、なんとか逃げ切った！')
        if(this.floor===floors.length){this.end='clear';this.say('迷宮を抜けた！ さあ、おやつにしよう。')}
        else this.enter(this.floor+1)
        observe?.(cmd)
        return true
      }else if(cmd!=='wait'){
        cost=this.command?.(cmd,arg,aux,observe)
        if(cost===false||cost==null)return false
      }
      for(const [q,it] of this.parcels)if(!this.items.has(q)){this.items.set(q,it);this.parcels.delete(q)}
      if(start!==this.p&&!this.end)this.arrival()
      if(!this.end)this.checkRobbery?.()
      this.total++
      observe?.(cmd)
      if(this.end)return true
      this.spend?.(u,cost,cmd)
      if(u===this.active&&!this.end)this.tryShed?.(u)
      let beats=speed===.5?2:1
      if(u===this.active)this.tick?.(u,s)
      // Both ends of a half turn must belong to the same fast actor.
      if(speed===2&&u===this.active&&this.speed(u)===2){
        u.half=!u.half
        if(u.half)beats=0
      }else u.half=false
      observe?.('status')
      if(!this.end){
        for(let i=0;i<beats&&!this.end;i++)this.world(observe)
      }
      this.look()
      return true
    }
  }
  Mochi.Game=Game
})()
