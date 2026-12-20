'use strict'
;(() => {
  const {Game,rules:R,species,dist,dirs}=Mochi
  const titles={
    chewy:['もっちり感がすごい','たいりょくが高く、吹き飛ばせない。','#ffc759'],
    lively:['すごくげんきな','悪い状態が早くとける。','#62eac1'],
    angry:['おこりっぽい','傷つくと、こうげきが上がることがある。','#ff7966'],
    lonely:['さみしがりやな','傷つくと仲間を呼ぶことがある。','#e4a1ff'],
    chilly:['ひんやりした','通常攻撃でときどき相手をかちこち（凍結）にする。','#74dcff'],
    sneaky:['こっそりした','戦闘中、ときどきすけすけ（完全透明）になって姿を消す。','#b4c6e8'],
    glossy:['つやつやな','こだま鏡のように、つえ・すいすいまほう等の直線効果を跳ね返す（投げたものは当たる）。','#7ff0ff'],
    hungry:['はらぺこな','通常攻撃を当てると、ときどきこちらのおなかを減らす。','#ffaa5e'],
    eager:['はりきっている','通常攻撃がときどきかいしん攻撃（1.5倍ダメージ）になる。','#ff643b']
  }
  const complaints={
    round:'ひとつぶも残ってないよ！',pink:'ふたりで半分こしたかったのに！',rice:'おべんとうのあとに食べるはずが！',
    shrimp:'しっぽの分まで食べたの？',octo:'水に冷やしておいたのに！',cap:'胞子が飛びそうなくらい、ぷんぷん！',
    box:'四つに切っておいたのに！',chick:'ぴぃーっ！ ぼくのおやつ！',bird:'上からぜんぶ見てたよ！',
    fairy:'一瞬でなくなった！　魔法じゃないよね？',youth:'ひと声かけてよ、もう！',slime:'ねばって取っておいたのに！',
    black:'暗くても、お皿が空なのはわかるよ！',sheep:'夢の中ではまだあったのに！',worker:'残業用のおやつだったのに！',
    breeze:'風より早く食べたのはきみか！',flower:'最後のひとつ、咲くまで待ったのに！',
    snail:'急いで来たのに、からっぽ！',toxin:'ぼくの分まで、よく食べられたね！',fox:'空っぽのお皿、本物じゃないか！',
    long:'長いあいだ楽しみにしてたのに！',rabbit:'ぴょんっと飛びつきたくなるくらい悔しいよ！',
    snowman:'雪の下にかくしておいたのに！',white:'お皿がまっしろになっちゃったじゃないか！',
    stone:'石みたいに固くしまっておいたはずなのに！',
    ghost:'うらめしや〜！　ぼくのおやつ、どこへ消えたの！',
    buried:'せっかく部屋に埋めておいたのに、掘り返したな！',
    pixel:'ｶﾞﾋﾞｰﾝ!!　ｵﾔﾂｶﾞ　ｷｴﾃﾙヨ!!',
    jelly:'ぷるぷる震えるくらい悔しいよ！',
    mono:'白黒はっきりつけようじゃないか、おやつの行方！',
    axe:'おれのおやつを真っ二つにしたのは誰だーっ！',
    zombie:'うぅ……おやつ……かえして……おなかすいた……。',
    devil:'ひひっ、ぼくのおやつを食べた罰、たっぷり受けてもらうよ！',
    lizard:'うろこが逆立つくらい悔しいぞ！　返してもらう！'
  }
  const prizes=[
    ['song','polish','coffee','rush','nectar','healJar','boomJar','meteorBook','clearTrapsBook','panicBook'],
    ['maple','iceblade','moonblade','starAxe'],
    ['quilt','hearth','mirrorCloak','thornMail'],
    ['acorn','luckyBell','sightCharm']
  ]
  Object.assign(Game.prototype,{
    taste(){
      if(this.p!==this.treat||this.ownerDue||this.floor>=Mochi.floors.length)return false
      this.treat=null;this.ownerDue=true
      for(const u of [...this.team,...this.rest])if(u!==this.hero)u.mood=Math.min(u.maxMood,u.mood+R.stolenMood)
      this.effect(this.p,'もぐもぐ')
      this.say('だれかのおやつを食べた。次の階に持ち主が来る！')
      return 1
    },
    arriveOwner(){
      this.ownerDue=false
      let cells=this.vacant().filter(p=>this.room[p]>0&&this.room[p]!==this.home?.room&&
        this.room[p]!==this.house?.room&&this.room[p]!==this.shop?.room&&this.room[p]!==this.travel?.room&&dist(p,this.p)>7)
      if(!cells.length)cells=this.vacant().filter(p=>this.room[p]!==this.house?.room&&dist(p,this.p)>5)
      if(!cells.length)cells=this.vacant()
      const e=this.spawn(this.pick(this.def.pool),this.pick(cells))
      this.crown(e,this.pick(Object.keys(titles)))
      this.cue('owner','おやつの持ち主が来た！',this.name(e)+'がいるよ。倒さずに階段へ逃げてもいいよ。','snack',2100)
      this.say('「おやつを食べたのはだれだーっ！」 '+this.name(e)+'が来た！')
    },
    crown(e,title){
      e.title=title;e.hostile=true;e.asleep=false;e.bond=0
      e.hp=e.max=Math.ceil(e.max*R.ownerHP*(title==='chewy'?1.5:1))+12
      e.atk+=R.ownerAttack;e.def+=R.ownerDefense;e.xp*=2
    },
    ownerReaction(e){
      if(e.title==='angry'&&!e.status.up&&this.random()<R.rageRate){
        this.apply(e,'up',6)
        this.effect(e.p,'ぷんぷん！')
      }
      if(e.title==='sneaky'&&!e.status.hide&&!(e.nextHide>this.turn)&&this.random()<R.sneakyRate){
        e.nextHide=this.turn+R.sneakyDelay
        this.apply(e,'hide',5)
      }
      if(e.title!=='lonely'||e.calls>=R.calls||this.random()>=R.friendRate)return
      const cells=this.vacant().filter(p=>dist(p,e.p)<=2&&this.room[p]===this.room[e.p]&&
        e.p!==p&&(this.house?.opened||this.room[p]!==this.house?.room))
      if(!cells.length)return
      const ally=this.spawn(this.pick(this.def.pool),this.pick(cells))
      ally.hostile=true
      e.calls=(e.calls||0)+1
      this.effect(e.p,'おいで！')
      this.sayAt(e.p,this.name(e)+'が '+this.name(ally)+'を呼んだ！')
    },
    prize(){
      const it=this.item(this.pick(this.pick(prizes)))
      if(it.type==='armor'||it.type==='weapon')it.plus=2
      return it
    },
    ownerLoot(e){
      const it=this.prize()
      const options=[...this.ground].filter(p=>this.tiles[p]==='.'&&!this.landmark(p)&&!this.traps.has(p)&&!this.at(p))
      options.sort((a,b)=>dist(a,e.p)-dist(b,e.p))
      const q=options.find(p=>!this.items.has(p))??options[0]
      if(this.items.has(q))this.parcels.set(q,this.items.get(q))
      it.known=true;it.prize=true
      this.items.set(q,it)
      this.say('持ち主の落とし物！ '+this.label(it)+'が本土の床に落ちた。')
      this.effect(q,'宝！')
    }
  })
  Object.assign(Mochi,{titles,complaints})
})()
