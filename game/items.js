'use strict'
;(() => {
  const {Game,rules:R,items,dist,toward}=Mochi
  const isGear=i=>['weapon','armor','charm'].includes(i.type)
  const isStorage=i=>!!i&&i.type==='jar'&&items[i.id].effect==='storage'
  const jarCap=i=>i.cap||items[i.id].value
  Object.assign(Game.prototype,{
    item(id){
      const {type,uses,effect,value}=items[id]
      const rolled=(effect==='healJar'||effect==='boomJar')?4+this.int(2):uses
      const it={id,type,uses:rolled,count:type==='throw'?3:1,on:false,plus:0,curse:false,inside:[]}
      if(effect==='storage')it.cap=value
      return it
    },
    label(i){
      const storage=isStorage(i)
      return (i.unpaid?'未精算 ・ ':'')+(i.on?'装備中 ・ ':'')+(i.curse?'のろい ・ ':'')+items[i.id].name+
        (i.type==='throw'?'('+i.count+')':(!storage&&i.uses!=null)?'('+i.uses+')':'')+(i.plus>0?'＋'+i.plus:i.plus||'')+
        (storage?' ['+i.inside.length+'/'+jarCap(i)+']':'')+
        (i.unpaid?' ['+(i.shopPrice||this.buyPrice?.(i)||0)+'G]':'')
    },
    sortBag(){
      const types=Object.keys(Mochi.types),ids=Object.keys(items)
      this.bag.sort((a,b)=>Number(b.on)-Number(a.on)||types.indexOf(a.type)-types.indexOf(b.type)||
        ids.indexOf(a.id)-ids.indexOf(b.id)||b.plus-a.plus||Number(a.curse)-Number(b.curse))
    },
    ammo(){return this.bag.find(i=>i.type==='throw'&&i.on)},
    setupBag(){this.bag.push(this.item('lunch'))},
    foundItem(id){
      const it=this.item(id)
      if(it.type==='weapon'||it.type==='armor'){
        const roll=this.random()
        if(roll<R.plusChance)it.plus=this.floor>=6&&roll<R.doublePlus?2:1
      }
      return it
    },
    loot(){
      const pool=Object.keys(items).filter(k=>items[k].floor<=this.floor)
      let id=this.pick(pool)
      if(items[id].rare&&this.random()>=R.couponRareRate){
        id=this.pick(pool.filter(k=>!items[k].rare))
      }
      return this.foundItem(id)
    },
    hasTrapSight(){
      return !!this.trapSight||this.wears?.(this.hero,'sightCharm')
    },
    revealAllTraps(){
      let found=0
      for(const t of this.traps.values())if(!t.seen){t.seen=true;found++}
      return found
    },
    populate(){
      const free=this.shuffle(this.vacant().filter(p=>this.room[p]>=0&&this.room[p]!==this.house?.room&&this.room[p]!==this.home?.room&&this.room[p]!==this.shop?.room))
      for(const [idx,id] of this.def.supplies.entries()){
        const near=free.findIndex(p=>this.room[p]===0&&dist(p,this.p)>1&&dist(p,this.p)<=3)
        const p=idx<2&&near>=0?free.splice(near,1)[0]:free.pop()
        this.items.set(p,this.foundItem(id))
      }
      for(let i=0;i<3;i++)this.items.set(free.pop(),this.loot())
      if(this.coinValue){
        const coins=this.random()<.65?1:2
        for(let i=0;i<coins&&free.length;i++)this.piles.set(free.pop(),this.coinValue())
      }
      for(const start of this.springs){
        const land=[...Mochi.search(start,p=>this.island.includes(p))].filter(p=>p!==start)
        const options=['star','polish','song','twig','cloak','heal','charm','rush','daifuku','lull','shell','fork','wax','nectar','muffler','parka','icicle','warpSeed','swapWand','tunnelWand','healJar','boomJar','fizzCider','ruinSword','ruinShield','critAxe','meteorBook','clearTrapsBook','senseTrapsBook','panicBook','mightyTea','ruinLance','ruinPlate']
        for(const q of this.shuffle(land).slice(0,1+this.int(land.length))){
          const gift=this.item(this.pick(options.filter(id=>items[id].floor<=this.floor)))
          if(['weapon','armor'].includes(gift.type))gift.plus=2+this.int(3)
          this.items.set(q,gift)
        }
      }
      const seen=this.hasTrapSight()
      for(const id of this.def.hazards)this.traps.set(free.pop(),{id,seen})
    },
    floorSpace(p){
      return this.landing(p)
    },
    leaveItem(it){
      const q=this.floorSpace(this.p)
      if(q==null||it.on||!this.bag.includes(it))return this.say('落とせる床がないよ。')
      this.bag.splice(this.bag.indexOf(it),1)
      it.known=true
      this.items.set(q,it)
      this.say(this.label(it)+(q===this.p?'を置いた。':'は、近くの空いた床に落ちた。'))
      this.effect(q,'↓')
      return true
    },
    dropLoot(p){
      const q=this.floorSpace(p)
      if(q!=null)this.items.set(q,this.loot())
    },
    stack(i){
      return i.type==='throw'&&this.bag.find(j=>j.id===i.id&&j.curse===i.curse&&!!j.unpaid===!!i.unpaid)
    },
    storeItem(i){
      const stack=this.stack(i)
      if(stack)stack.count+=i.count
      else if(this.used()<R.slots)this.bag.push(i)
      else return false
      i.known=true
      return true
    },
    pickup(){
      const i=this.items.get(this.p)
      if(!i)return false
      i.known=true
      if(!this.storeItem(i))return this.say('どうぐがいっぱい。あしもとに '+this.label(i)+'。')
      this.items.delete(this.p)
      this.say(this.label(i)+'を拾った。')
      this.effect(this.p,'＋','#ccffa2')
      return true
    },
    flick(u,target){
      const from=this.pos(u),p=this.pos(target)
      const q=this.floorSpace(p+toward(from,p))
      if(q==null)return this.say('落ちる場所がなかった。')
      if(target.enemy){
        if(target.flicked||this.random()>=R.tail)return this.say('しっぽが空を切った。')
        this.items.set(q,this.loot());target.flicked=true
      }else{
        const it=this.pick(this.bag.filter(it=>!it.on&&!it.unpaid))
        if(!it)return this.say('弾けるどうぐがなかった。')
        it.known=true;this.items.set(q,it);this.bag.splice(this.bag.indexOf(it),1)
      }
      this.say(this.label(this.items.get(q))+'が飛び出した！')
    },
    feed(n){
      this.belly=Math.min(100,this.belly+n)
      this.say('みんなのおなかがふくらんだ。')
    },
    eatFloor(u){
      const p=this.pos(u),it=this.items.get(p)
      if(it?.unpaid)return
      this.items.delete(p)
      if(u.enemy){
        const bird=this.makeEnemy('bird',p,u.id)
        if(u.title)this.crown(bird,u.title)
        this.foes[this.foes.indexOf(u)]={...bird,bond:u.bond,flicked:u.flicked,calls:u.calls}
        this.sayAt(p,'もぐもぐ、ぱっ！ ぴよもちめがとりもちめになった！')
        if(this.inSight(p))this.cue('evolve','とりもちめに変化！','ごはんを食べて、ぐんと大きくなった！','food')
        this.effect(p,'✦')
      }else{
        this.say(this.name(u)+'は'+this.label(it)+'をぱくり。')
        this.feed(items[it.id].value)
        this.mealBonus(it,u)
      }
    },
    mealBonus(i,u){
      if(i.id==='bread')this.apply(u,'warm')
      if(i.id==='stew')this.apply(u,'warm',30)
      if(i.id==='pudding')this.apply(u,'regen')
    },
    adjustPlus(i,n){return Math.max(-R.plusLimit,Math.min(R.plusLimit,i.plus+n))},
    rust(mucus){
      const parts=[]
      if(this.wears(this.hero,'wax'))parts.push('みつろうが装備を守った！')
      else for(const i of this.bag)if(i.on&&['weapon','armor'].includes(i.type)){
        const before=i.plus
        i.plus=this.adjustPlus(i,-1-(mucus?this.int(2):0))
        parts.push(items[i.id].name+' '+before+' → '+i.plus)
      }
      const msg=parts.join('、')||'傷む装備がなかった。'
      this.say(msg)
      if(mucus)this.effect(this.p,this.wears(this.hero,'wax')?'守った！':'ねんえき！')
      return msg
    },
    medicine(def,u){
      if(def.effect==='detox'){delete u.status.poison;this.heal(u,def.value)}
      if(def.effect==='ginger'){delete u.status.poison;delete u.status.stone;this.heal(u,def.value);this.apply(u,'warm')}
      if(def.effect==='cider'){this.heal(u,def.value);this.apply(u,'up')}
      if(def.effect==='fortify'){this.heal(u,def.value);this.apply(u,'guard');this.apply(u,'shield')}
      if(def.effect==='clean')this.clean(u)
      if(def.effect==='hp'||def.effect==='coffee')this.heal(u,def.value)
      if(def.effect==='coffee')this.apply(u,'shield')
      if(def.effect==='buff')this.apply(u,def.value)
      if(def.effect==='warp'){
        if(u.enemy&&u.shopkeeper&&!this.robbery)this.triggerRobbery?.('attack')
        const curRoom=this.room[this.pos(u)]
        const pool=this.vacant()
        const far=pool.filter(q=>this.room[q]!==curRoom&&this.room[q]>=0)
        const dest=this.pick(far.length?far:pool)
        if(dest!=null){
          if(u.enemy){u.p=dest;this.sayAt(dest,this.name(u)+'はどこかへワープした！')}
          else{this.p=dest;this.rescue();this.say('ぴょんっ！ 別の場所へワープした！');this.checkRobbery?.()}
          this.effect(dest,'ワープ！','#c5f4ff')
        }
      }
    },
    wears(u,id){return u===this.hero&&this.bag.some(i=>i.on&&i.id===id)},
    gearValue(i){
      const extra=i.id==='maple'&&this.belly<=50?6:i.id==='quilt'&&this.hero.hp*2<=this.hero.max?8:0
      return items[i.id].value+i.plus+extra
    },
    gearBonus(u,key){
      if(u!==this.hero)return 0
      const i=this.bag.find(i=>i.on&&items[i.id].effect===key)
      return i?this.gearValue(i):0
    },
    refreshGround(){
      this.ground=Mochi.search(this.start,p=>'.>'.includes(this.tiles[p]),null,Mochi.axes)
    },
    digWall(p){
      if(this.tiles[p]!=='#')return false
      this.tiles[p]='.'
      this.terrainVersion=(this.terrainVersion||0)+1
      this.effect(p,'⛏','#e8d5a8')
      return true
    },
    applyWandEffect(def,t,d,caster=this.active){
      switch(def.effect){
        case 'heal':this.clean(t);this.heal(t,def.value);break
        case 'hurt':this.damage(t,def.value,caster,true);break
        case 'state':this.apply(t,def.value,undefined,true,caster);break
        case 'blow':this.push(t,d,def.value);break
        case 'tunnel':this.damage(t,10,caster,true);break
        case 'swapPos':{
          if(t===caster)break
          if(t.enemy&&t.shopkeeper&&!this.robbery)this.triggerRobbery?.('attack')
          const cp=this.pos(caster),tp=this.pos(t)
          if(caster.enemy)caster.p=tp;else this.p=tp
          if(t.enemy)t.p=cp;else this.p=cp
          this.say('ぴかっ！ 場所が入れ替わった！')
          this.effect(cp,'⇄','#a5f5ff');this.effect(tp,'⇄','#a5f5ff')
          this.rescue()
          if(t.enemy&&!this.can(t,t.p)){
            const free=this.vacant().sort((a,b)=>dist(a,t.p)-dist(b,t.p))
            if(free.length)t.p=free[0]
          }
          this.checkRobbery?.()
        }
      }
    },
    explode(center,source=this.active){
      this.sayAt(center,'どかーん！ 周囲3×3が大爆発！')
      this.effect(center,'どかーん！','#ff9d47')
      this.blasts?.push(center)
      let dug=false
      const cells=[]
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const xx=Mochi.x(center)+dx,yy=Mochi.y(center)+dy
        if(xx>=0&&xx<Mochi.W&&yy>=0&&yy<Mochi.H)cells.push(xx+yy*Mochi.W)
      }
      for(const q of cells){
        if(this.tiles[q]==='#'){
          this.tiles[q]='.'
          dug=true
          this.effect(q,'崩壊','#e0caa2')
        }
        const floorIt=this.items.get(q)
        if(floorIt){
          if(floorIt.unpaid&&this.shop&&!this.robbery){
            const charge=floorIt.shopPrice||this.buyPrice(floorIt)
            this.shopDebt=(this.shopDebt||0)+charge
            this.say('おみせの商品（'+items[floorIt.id].name+'）が吹き飛んだ！ 代金 '+charge+'G が加算された。')
          }
          this.items.delete(q)
        }
      }
      if(dug){
        this.terrainVersion=(this.terrainVersion||0)+1
        this.refreshGround()
      }
      for(const q of cells){
        if(this.end)break
        if(q===this.p){
          const loss=this.burstLoss(this.active,0.5)
          if(loss>0)this.damage(this.active,loss,null,true,'boom')
          else this.say(this.name(this.active)+'は残り1でふんばった！')
        }
        const foe=this.at(q)
        if(foe){
          const loss=Math.max(1,Math.ceil(foe.max*0.5))
          this.damage(foe,loss,source,true,'boom')
        }
        const cl=this.cloneAt?.(q)
        if(cl)this.damageClone?.(cl,Math.max(1,Math.ceil(cl.max*0.5)))
      }
      if(dug)this.look()
    },
    ray(def,caster=this.active){
      let p=this.pos(caster),d=caster.enemy?caster.face:this.face,reflected=false
      const limit=def.effect==='tunnel'?def.value:R.range
      let dug=false
      for(let n=0;n<limit;n++){
        p+=d
        if(this.tiles[p]==='X'||this.tiles[p]==='H'||this.travelerAt?.(p))break
        if(this.tiles[p]==='#'){
          if(def.effect==='tunnel'){
            this.digWall(p);dug=true
            continue
          }
          break
        }
        if(this.tiles[p]==='*'){
          if(reflected||def.type!=='wand')break
          this.sayAt(p,'こだま鏡が光を跳ね返した！')
          reflected=true;d=-d;n=-1;continue
        }
        this.effect(p,def.spell==='spinSpell'?'◎':'·',def.spell==='spinSpell'?'#e29eff':'#b8ffff')
        const t=p===this.p?this.active:this.at(p)
        if(!t)continue
        if(!reflected&&def.type==='wand'&&t.title==='glossy'){
          this.sayAt(p,this.name(t)+'はつやつやボディで光を跳ね返した！')
          this.effect(p,'反射！','#9effff')
          reflected=true;d=-d;n=-1;continue
        }
        if(dug){this.refreshGround();this.look()}
        if(def.spell==='spinSpell')caster._spinSpell=true
        try{this.applyWandEffect(def,t,d,caster)}
        finally{if(def.spell==='spinSpell')caster._spinSpell=false}
        return
      }
      if(dug){
        this.refreshGround();this.look()
        this.sayAt(this.pos(caster),'壁を掘り抜いた！')
        return
      }
      this.sayAt(this.pos(caster),'光はすうっと消えた。')
    },
    landing(p,i){
      // Breadth first, staying on the near side of walls. A single floor item
      // leaves its original cell free, but the rest of a stack stays there.
      const free=q=>!this.items.has(q)||(i&&this.items.get(q)===i&&i.count===1)
      const queue=new Set([p])
      for(const q of queue){
        if(this.tiles[q]==='.'&&!this.landmark(q)&&free(q)&&(p===q||!this.at(q))&&!this.traps.has(q)&&!this.piles.has(q))return q
        for(const d of Mochi.dirs){
          const next=q+d
          if('.>^=~o'.includes(this.tiles[next]))queue.add(next)
        }
      }
    },
    toss(i,remove,observe){
      if(i.on&&i.type!=='throw')return this.say('装備を外してから投げよう。')
      const def=items[i.id]
      const boomThrow=def.effect==='boomJar'&&i.uses>0
      let p=this.p,hit
      for(let n=0;n<R.range;n++){
        const q=p+this.face
        if('#X*'.includes(this.tiles[q])){
          if(boomThrow&&this.tiles[q]==='#')p=q
          break
        }
        p=q
        const local=this.residentAt(q)
        if(i.type==='snack'&&local?.kind){
          if(!local.used||local.refills>=R.refillLimit)return this.say('今はおやつはいらないみたい。')
          this.projectile={from:this.p,to:q,landing:null,type:i.type}
          remove(i);observe?.('flight')
          this.refill(local)
          return 1
        }
        if(this.travelerAt?.(q))continue
        hit=this.at(p)
        if(hit)break
      }
      const consume=boomThrow||(hit&&['throw','med','snack','wand'].includes(i.type))
      const dest=consume?null:this.landing(p,i)
      if(!consume&&dest==null)return this.say('落とせる床がないよ。')
      this.projectile={from:this.p,to:p,landing:dest,type:i.type}
      const wasUnpaid=!!i.unpaid
      let unitCharge=0
      if(wasUnpaid){
        if(i.count>1){
          unitCharge=Math.max(10,Math.round((i.shopPrice||this.buyPrice(i))/i.count/10)*10)
          i.shopPrice=Math.max(0,(i.shopPrice||this.buyPrice(i))-unitCharge)
        }else unitCharge=i.shopPrice||this.buyPrice(i)
      }
      if(i.count>1)i.count--
      else remove(i)
      this.say(def.name+'を投げた！')
      observe?.('flight')
      if(!consume){
        const thrown={...i,count:1,on:false,known:true}
        if(wasUnpaid){
          thrown.unpaid=true
          thrown.shopPrice=unitCharge
        }
        if(p===this.p)this.say('こつん！ '+(dest===this.p?'あしもと':'近くの床')+'に落ちた。')
        this.items.set(dest,thrown)
        if(hit&&dest===p&&hit.kind==='chick'&&i.type==='food'&&!thrown.unpaid)this.eatFloor(hit)
        else if(hit&&isGear(i))this.damage(hit,4,this.active,true)
        return 1
      }
      if(wasUnpaid&&this.shop&&!this.robbery)this.shopDebt=(this.shopDebt||0)+unitCharge
      if(boomThrow)this.explode(p,this.active)
      else if(i.type==='wand')this.applyWandEffect(def,hit,this.face,this.active)
      else if(i.type==='throw')this.damage(hit,def.value,this.active,true)
      else if(i.type==='snack')this.bond(hit,40)
      else this.medicine(def,hit)
      return 1
    },
    putMany(i,group){
      const ground=this.items.get(this.p)
      if(!isStorage(i)||!group.length||new Set(group).size!==group.length||group.some(it=>
        (!this.bag.includes(it)&&it!==ground)||it.on||it.type==='jar'||it===i)||
        group.length+i.inside.length>jarCap(i))return this.say('空きと中身を確認しよう。')
      for(const it of group){
        if(this.bag.includes(it))this.bag.splice(this.bag.indexOf(it),1)
        else if(it===ground){this.items.delete(this.p);it.known=true}
        i.inside.push(it)
      }
      this.say(items[i.id].name+'に '+group.length+'個しまった。')
      return 1
    },
    pocketOf(it){
      return [...this.bag,this.items.get(this.p)].find(j=>isStorage(j)&&j.inside.includes(it))
    },
    takeSlots(group){
      const stacks=new Set()
      let n=0
      for(const it of group){
        if(it.type==='throw'){
          const key=it.id+'-'+it.curse
          if(stacks.has(key)||this.stack(it))continue
          stacks.add(key)
        }
        n++
      }
      return n
    },
    takeMany(jar,group){
      if(!Array.isArray(group)||!group.length||new Set(group).size!==group.length||
        group.some(it=>!jar.inside.includes(it))||this.used()+this.takeSlots(group)>R.slots)
        return this.say('空きと中身を確認しよう。')
      for(const it of group){
        jar.inside.splice(jar.inside.indexOf(it),1)
        this.storeItem(it)
      }
      this.say((group.length===1?this.label(group[0]):group.length+'個')+'を取り出した。')
      return 1
    },
    itemAction(cmd,i,target,observe){
      if(cmd==='pick')return this.pickup()?1:false
      if(cmd==='fire'){
        i=this.ammo()
        if(!i)return this.say('なげものを装備しよう。')
        cmd='toss'
      }
      const floor=i&&this.items.get(this.p)===i
      const jar=!floor&&!this.bag.includes(i)&&this.pocketOf(i)
      if(!floor&&!this.bag.includes(i)&&!jar)return false
      if(jar){
        if(jar.curse)return this.say('ポッケののろいを解いてね。')
        if(!['use','toss'].includes(cmd))return false
      }
      const def=items[i.id],u=this.active,who=target||u
      const source=jar?jar.inside:this.bag
      const remove=it=>floor?this.items.delete(this.p):source.splice(source.indexOf(it),1)
      if(cmd==='take'&&isStorage(i)&&!i.curse)return this.takeMany(i,target)
      if(cmd==='swap'){
        const slot=this.bag.indexOf(target)
        if(!floor||slot<0||target.on||this.traps.has(this.p))return this.say('装備していないどうぐを選ぼう。')
        this.bag.splice(slot,1)
        this.storeItem(i)
        target.known=true
        this.items.set(this.p,target)
        this.say(this.label(target)+'を置き、'+this.label(i)+'を拾った。')
        return 1
      }
      if(cmd==='equip'&&i.type==='throw'){
        if(floor||u!==this.hero)return this.say('主人公のもちものから装備しよう。')
        const old=this.ammo()
        if(old?.curse)return this.say('のろいで外れない。')
        if(old)old.on=false
        i.on=i!==old
        this.say(def.name+(i.on?'を装備した。':'を外した。'))
        return 1
      }
      if(cmd==='toss'||(cmd==='use'&&i.type==='throw')){
        if(i.on&&u!==this.hero)return this.say('主人公にチェンジしてから投げよう。')
        if(i.curse)return this.say('のろいで投げられない。')
        return this.toss(i,remove,observe)
      }
      if(cmd==='drop'){
        if(i.on||floor)return this.say('装備を外してから置こう。')
        return this.leaveItem(i)?1:false
      }
      if(cmd!=='use')return false
      if(isGear(i)){
        if(u!==this.hero)return this.say('装備は主人公にチェンジしてから。')
        const old=this.bag.find(v=>v.type===i.type&&v.on)
        if(old?.curse)return this.say('のろいで外れない。')
        if(floor||jar){
          if(!this.storeItem(i))return this.say('装備には空きが必要だよ。')
          remove(i)
        }
        if(old)old.on=false
        i.on=old!==i
        if(i.on&&i.id==='sightCharm')this.revealAllTraps()
        this.say(this.label(i)+(i.on?'を身につけた。':'を外した。'));return 1
      }
      if(i.curse&&def.effect!=='uncurse')return this.say('のろいを解いてから使おう。')
      if(i.uses===0)return this.say('もう使い切ったよ。')
      if(isStorage(i)){
        if(i.inside.includes(target))return this.takeMany(i,[target])
        return this.putMany(i,Array.isArray(target)?target:[target])
      }
      if(i.type==='med'&&!this.team.includes(who))return false
      switch(def.effect){
        case 'healJar':
          u.hp=u.max
          this.say(this.name(u)+'のたいりょくが全回復した！')
          this.effect(this.p,'全回復！','#8effa8')
          break
        case 'boomJar':
          this.explode(this.p,u)
          break
        case 'belly':this.feed(def.value);this.mealBonus(i,u);break
        case 'detox':case 'ginger':case 'cider':case 'fortify':case 'hp':case 'clean':case 'buff':case 'coffee':case 'warp':this.medicine(def,who);break
        case 'mood':
          if(who===this.front)this.bond(who,40)
          else if(this.team.includes(who)&&who!==this.hero)who.mood=Math.min(who.maxMood,who.mood+def.value)
          else return this.say('仲間か、目の前の子を選んでね。')
          break
        case 'boost':{
          const eq=this.bag.filter(v=>v.on&&['weapon','armor'].includes(v.type))
          if(!eq.length)return this.say('先にぶきかぼうぐを装備しよう。')
          eq.forEach(v=>v.plus=this.adjustPlus(v,1));break
        }
        case 'uncurse':for(const v of this.bag)v.curse=false;i.curse=false;break
        case 'coupon':{
          if(!this.shop||this.robbery||!this.inShop(this.p))return this.say('おみせの中で使おう。')
          if(i.unpaid)return this.say('未精算のおかいもの券は使えないよ！')
          if(!this.shopOwed())return this.say('未精算の商品がないよ。')
          this.clearAllUnpaid()
          this.say('おかいもの券を使った！ 未精算の商品がすべて精算された！')
          this.effect(this.p,'精算！','#ffe46b')
          break
        }
        case 'roomHurt':{
          const r=this.room[this.p]
          this.roomFx?.push({type:'meteor',room:r,p:this.p})
          let hitCount=0
          for(const e of [...this.foes]){
            if(!this.foes.includes(e))continue
            if(e.shopkeeper&&!this.robbery)continue
            const inRange=r>=0?this.room[e.p]===r:dist(e.p,this.p)<=2
            if(!inRange)continue
            hitCount++
            this.damage(e,def.value,u,true,'meteor')
          }
          if(!hitCount)this.say('星の光が広がったが、当たる相手がいなかった。')
          break
        }
        case 'clearTraps':{
          const count=this.traps.size
          this.traps.clear()
          this.roomFx?.push({type:'clean',room:this.room[this.p],p:this.p})
          this.say(count?'この階の罠 '+count+'個 をすべて消去した！':'この階に消せる罠はなかった。')
          this.effect(this.p,count?'罠全消去！':'ぴかぴか','#9effd2')
          break
        }
        case 'senseTraps':{
          this.trapSight=true
          const found=this.revealAllTraps()
          this.roomFx?.push({type:'sense',room:this.room[this.p],p:this.p})
          this.say('この階の罠がすべて見えるようになった！（新発見 '+found+'個）')
          this.effect(this.p,'罠みえ！','#ffe67a')
          break
        }
        case 'room':case 'area':
          if(def.effect==='room'&&def.value==='confuse')this.roomFx?.push({type:'panic',room:this.room[this.p],p:this.p})
          for(const e of [...this.foes]){
            if(!this.foes.includes(e)||(e.shopkeeper&&!this.robbery))continue
            if(dist(e.p,this.p)<=2||def.effect==='room'&&this.room[this.p]>=0&&this.room[e.p]===this.room[this.p])this.apply(e,def.value)
          }
          break
        default:this.ray(def)
      }
      if(i.unpaid)this.chargeUnpaid?.(i)
      if(i.uses==null){
        remove(i)
        this.say(def.name+'を使った。')
      }else{
        i.uses--
        if(i.type==='book'&&i.uses<=0){
          remove(i)
          this.say(def.name+'は読み終えて消えた。')
        }else this.say(def.name+'を使った。')
      }
      return 1
    }
  })
  Object.assign(Mochi,{isGear,isStorage,jarCap})
})()
