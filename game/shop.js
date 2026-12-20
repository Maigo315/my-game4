'use strict'
;(() => {
  const {Game,rules:R,items,enemies,dist}=Mochi
  Object.assign(Game.prototype,{
    coinValue(floor=this.floor){
      const base=10+floor*4
      return Math.max(10,Math.round((base+this.int(base*.6))/10)*10)
    },
    buyPrice(it){
      const def=items[it.id]
      let val=def.price||150
      if(it.type==='weapon'||it.type==='armor'){
        if(it.plus>0)val+=it.plus*80
        else if(it.plus<0)val=Math.max(Math.round(val*.5),val+it.plus*30)
      }
      if(it.type==='throw')val=Math.max(30,Math.round(val*(it.count/3)))
      if(def.uses&&it.uses!=null)val=Math.max(40,Math.round(val*(.35+.65*(it.uses/def.uses))))
      if(Mochi.isStorage?.(it)&&it.inside?.length){
        for(const sub of it.inside)val+=this.buyPrice(sub)
      }
      return Math.max(10,Math.round(val/10)*10)
    },
    sellPrice(it){
      const base=Math.round(this.buyPrice(it)*.38/10)*10
      const price=it.curse?Math.round(base*.7/10)*10:base
      return Math.max(10,price)
    },
    isCarpet(p){return !!this.shop?.carpet.includes(p)},
    inShop(p=this.p){return !!this.shop&&this.room[p]===this.shop.room},
    allCarriedItems(){
      const list=[]
      for(const it of this.bag){
        list.push(it)
        if(Mochi.isStorage?.(it)&&it.inside?.length)list.push(...it.inside)
      }
      return list
    },
    shopOwed(){
      if(!this.shop||this.robbery)return 0
      let sum=this.shopDebt||0
      for(const it of this.allCarriedItems())if(it.unpaid)sum+=it.shopPrice||this.buyPrice(it)
      // Also account for unpaid items dropped outside the carpet (e.g. flung into a hallway or border)
      for(const [p,it] of this.items)if(it.unpaid&&!this.isCarpet(p))sum+=it.shopPrice||this.buyPrice(it)
      return sum
    },
    shopSellables(){
      if(!this.shop||this.robbery)return []
      const list=[]
      for(const p of this.shop.carpet){
        const it=this.items.get(p)
        if(it&&!it.unpaid)list.push([p,it])
      }
      return list
    },
    shopSellTotal(){
      return this.shopSellables().reduce((s,[,it])=>s+this.sellPrice(it),0)
    },
    chargeUnpaid(it){
      if(!it?.unpaid||!this.shop||this.robbery)return
      this.shopDebt=(this.shopDebt||0)+(it.shopPrice||this.buyPrice(it))
      it.unpaid=false
      delete it.shopPrice
    },
    clearAllUnpaid(){
      this.shopDebt=0
      for(const it of this.allCarriedItems()){it.unpaid=false;delete it.shopPrice}
      for(const [p,it] of this.items)if(!this.isCarpet(p)){it.unpaid=false;delete it.shopPrice}
    },
    makeClerk(p){
      const pool=this.def.pool.map(id=>this.def.stats?.[id]||enemies[id])
      const avg=idx=>pool.reduce((s,a)=>s+a[idx],0)/pool.length
      const e=this.makeEnemy('youth',p)
      e.hp=e.max=Math.max(90,Math.round(avg(0)*3.3))
      e.atk=Math.max(30,Math.round(avg(1)*3.0))
      e.def=Math.max(14,Math.round(avg(2)*2.5))
      e.xp=Math.round(avg(3)*2)
      e.shopkeeper=true
      e.staff='clerk'
      e.ai=this.robbery?'hunt':'staff'
      e.hostile=!!this.robbery
      e.asleep=false
      e.bond=0
      return e
    },
    setupShop(){
      if(!this.shop)return
      this.shopDebt=0
      this.robbery=false
      const posts=this.shuffle([...this.shop.posts])
      // Place 1 Merchant + (exits-1) Part-timer Youths at exit flanks.
      posts.forEach((p,idx)=>{
        if(idx===0){
          const m=this.makeEnemy('merchant',p)
          m.shopkeeper=true;m.staff='owner';m.ai='staff';m.hostile=false;m.asleep=false;m.bond=0;m.pierceHeavy=true
          this.foes.push(m)
        }else{
          this.foes.push(this.makeClerk(p))
        }
      })
      // Stock 5-8 goods on the carpet (exclude rare items like coupon).
      const stockPool=Object.keys(items).filter(k=>items[k].floor<=Math.max(this.floor+2,8)&&items[k].floor!==Infinity&&!items[k].rare)
      const spots=this.shuffle([...this.shop.carpet])
      const count=Math.min(spots.length,5+this.int(4))
      for(let i=0;i<count;i++){
        const it=this.foundItem(this.pick(stockPool))
        it.known=true
        it.unpaid=true
        it.shopPrice=this.buyPrice(it)
        this.items.set(spots[i],it)
      }
    },
    wouldExitShop(dest){
      return !!this.shop&&!this.robbery&&this.inShop(this.p)&&!this.inShop(dest)&&
        this.shop.exits.includes(this.p)&&!'#X'.includes(this.tiles[dest])&&
        this.shopOwed()>0&&this.can(this.active,dest)&&!this.at(dest)
    },
    payShop(){
      if(!this.shop||this.robbery)return this.say('今はお会計できないよ。')
      const owed=this.shopOwed()
      if(!owed)return this.say('未精算の商品はないよ。')
      if(this.coins<owed)return this.say('もちコインが足りないよ（必要 '+owed+' ／ 所持 '+this.coins+'）。')
      this.coins-=owed
      this.clearAllUnpaid()
      this.say(owed+' もちコイン支払った！ 「まいどあり！」')
      this.effect(this.p,'−'+owed+'G','#ffe46b')
      return true
    },
    sellShop(){
      if(!this.shop||this.robbery)return this.say('今は買い取りできないよ。')
      const list=this.shopSellables()
      if(!list.length)return this.say('売りたいどうぐをじゅうたんの上に置いてね。')
      let total=0
      for(const [,it] of list){
        total+=this.sellPrice(it)
        it.unpaid=true
        it.shopPrice=this.buyPrice(it)
        it.known=true
      }
      this.coins+=total
      this.say(list.length+'点を '+total+' もちコインで買い取ってもらった！')
      this.effect(this.p,'+'+total+'G','#ffe46b')
      return true
    },
    triggerRobbery(reason='どろぼう'){
      if(!this.shop||this.robbery)return
      this.robbery=true
      this.robberyTurn=this.turn
      this.clearAllUnpaid()
      for(const e of this.foes){
        e.hostile=true
        if(e.shopkeeper){
          e.ai='hunt'
          e.asleep=false
        }else if(!this.sealed(e))this.wake(e)
      }
      const msg=reason==='attack'?'お店の店員に手を出した！ どろぼう扱いになった！':'未精算のまま外へ出た！ どろぼうだーっ！'
      this.say(msg)
      this.cue('robbery','どろぼうだーっ！','店員たちが追いかけてくる！ 階段へ逃げ切れ！','trap',2000)
    },
    checkRobbery(){
      if(this.shop&&!this.robbery&&!this.inShop(this.p)&&this.shopOwed()>0){
        this.triggerRobbery('exit')
      }
    },
    shopWorld(){
      if(!this.robbery||!this.shop)return
      if((this.turn-this.robberyTurn)>0&&(this.turn-this.robberyTurn)%R.clerkSpawn===0){
        const clerks=this.foes.filter(e=>e.staff==='clerk').length
        if(clerks<R.clerkLimit){
          const free=this.vacant().filter(p=>dist(this.p,p)>3&&(!this.house||this.house.opened||this.room[p]!==this.house.room))
          if(free.length){
            const c=this.makeClerk(this.pick(free))
            this.foes.push(c)
            this.sayAt(c.p,'応援のバイトのわかぞうもちめが駆けつけた！')
            this.effect(c.p,'応援！','#ff8e72')
          }
        }
      }
    }
  })
})()
