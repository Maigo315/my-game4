'use strict'
;(() => {
  const {Game,dirs,dist,species,items,rules:R}=Mochi
  const roles={gift:'おすそわけ',polish:'装備の強化',combine:'装備の合成',bed:'ベッドで休憩'}
  const chatter={
    round:'おふとんも、ぼくも、ころころ。朝には床の上だよ。',
    pink:'おそろいの器、ひとつ増やそうかな。',rice:'湯気って、炊きたての雲みたい。',
    shrimp:'しっぽだけは毛布から出して寝るの。',octo:'水くみならまかせて。こぼした分はぼくが飲むよ。',
    cap:'しいっ。ここは、きのこが育つ音まで聞こえるよ。',box:'部屋のすみっこ、ぼくの特等席。',
    chick:'ぴっ。おやつの時間、まだかな。',bird:'窓から風が通るように、家具を並べたよ。',
    fairy:'早く混ぜても、煮える時間は同じなのね。',youth:'きょうの当番？　もちろん味見！',
    slime:'戸口のべたべた、ちゃんとふいたよ。',black:'火が消えたら、星が見えるんだ。',
    sheep:'ふかふかの毛布？　それ、ぼくだよ。',worker:'きょうは定時で、ことこと煮込みです。',
    breeze:'落ち葉を集めたら、くしゃみでぜんぶ飛んじゃった。',flower:'花を一輪、お水に浮かべておくね。',
    snail:'家の中に、もうひとつぼくの家。',toxin:'手をよく洗って、いっしょにごはんにしよう。',fox:'きょうは化けないよ。しっぽがあったかいから。',
    long:'手が長くてよく他の子にぶつけちゃうんだ。お詫びのシロップ、いつも持ち歩きたいな。',rabbit:'ぴょんぴょん跳ねたいけど、室内ではおとなしくね。',
    snowman:'ストーブの近くだけは、ちょっとだけ遠慮しておくよ。',white:'まっ白なシーツに寝ころぶと、どこにいるかわからなくなるよ。',
    stone:'どっしり座っていると、おうちが落ち着くんだ。',
    ghost:'壁を抜けて遊びに来たよ。……あ、ちゃんと玄関から入ったからね！',
    buried:'おふとんにすっぽり埋まるのが、いちばんのしあわせ。',
    pixel:'ｺｺﾉ　ｲｴ、　ｶﾞｼﾂｶﾞ　ｷﾚｲﾀﾞﾈ……（にっこり）。',
    jelly:'おやつのぷりん、ぼくに似てるって言われるんだ！',
    mono:'おうちの中は白と黒のタイルにすると落ち着くんだよ。',
    axe:'まき割りならまかせて！　一振りでぱかーんといくよ！',
    zombie:'うぅ……あったかいスープ……からだにしみるぅ……。',
    devil:'おうちの中では、ぐるぐるまほうはお休みだよ。ひひっ。',
    lizard:'ひなたぼっこしてると、古い皮がつるんと脱げるんだぞ。'
  }
  const tips=[
    'ぴよもちめが床のたべものを食べると、とりもちめに！　贈り物なら変わらないよ。',
    'くろとわかぞうが出会うと、サラリーマンに融合。コーヒーを贈ってみて。',
    'いやしのつえを鏡に向けると、自分のどくも治せるよ。',
    'こうげきで素振りをすると、目の前の罠が見つかるよ。',
    '島からは、赤いきのこで岸へ。交代しても大丈夫。',
    'ひつじもちめの前で、相手に向いておやすみミルクを飲んでみて。',
    'かぜもちめに水あめのつえを使ってみて。ゆっくりお話しできるよ。',
    'どくもちめを誘うなら、同じ子のどくを二度防ごう。すずらんのお守りが便利！',
    'きつねもちめには和菓子。星くずこんぺいとうも和菓子だよ。',
    '持ち主が怖いときは、きつねのいたずらで帰せるよ。お礼の品はもらえないよ。',
    '鐘が鳴っても家の子は味方だよ。でも外の子はここにも入ってくるからね。',
    '水辺にいるはなもちめを誘ってみて。仲間みんなを回復できるよ。',
    '6階から見つかるおみせでは、じゅうたんに不要な品を置いて売れるよ。',
    'おみせの商品は、お会計の前に外へ出ると大変！　商人もちめはとっても強いよ。',
    '16階からの雪景色は「さむい」よ。住処やおみせの中、ぽかぽか、マフラーで防げるよ。',
    'ながもちめは2マス先まで届いて他の子も巻き込みがち。お詫び用のシロップを贈ってみよう。',
    'うさぎもちめの赤い3×3予告に2回飛びつかれると、仲間に誘えるようになるよ。',
    'ゆきだるまもちめの隣でかちこちを防いでみよう。きらきらやマフラーが頼もしいよ。',
    'しろもちめには良い状態も効かないよ。ラムネを投げて弾かれてみよう。',
    'いしもちめは同じ子に10回通常攻撃すると誘えるよ。いしのまもり中でも数えるよ。',
    '11階から出会える旅のもちめパーティは、もちコインで拡張や伝授をしてくれるよ！',
    '残り0回のつえでも、相手に投げつければ1回ぶんの効果が発動して消えるよ。',
    'ばくはつのつぼは壁やどうぐも吹き飛ばすよ。おみせの商品を巻き込むと代金が加算されるから注意！',
    '21階からの廃墟では、壁の中のおばけもちめに非かべぬけ攻撃は当たらないよ。',
    'うまりもちめのぐらぐらは固定40ダメージ！　浮いていれば避けられるよ。通路へ押し出せば誘えるよ。',
    'スライムもちめは分裂したあとに炭酸系（ラムネ・ソーダ・サイダー）を贈ると仲間になるよ。',
    'くろもちめとしろもちめが廃墟で出会うとモノクロもちめに融合！　悪い状態を3回弾かれると誘えるよ。',
    '26階からは廃墟の後半！　強化されたとりもちめや、かいしん攻撃のおのもちめが登場するよ。',
    'おのもちめにはかいしん攻撃が出るぶき（きこりの大おの等）を贈ると仲間になるよ。',
    'ゾンビもちめは悪い状態を付けずに通常攻撃を6回当てると誘えるよ。うっかり状態異常にしないよう注意！',
    'あくまもちめのぐるぐるまほうは鏡で跳ね返せるよ。おまもりリボンやきらきらで2回防ぐと仲間に誘えるよ。',
    'とかげもちめは隣で殴るとうろこで反撃！　悪い状態を付けてだっぴさせると仲間になるよ。',
    '30階は中部屋が2つの大決戦！　ほしぞらの絵本・おそうじの絵本・めがねの絵本が頼りになるよ。'
  ]
  Object.assign(Game.prototype,{
    spring(){
      if(!this.springs.includes(this.p))return false
      const shore=[...this.ground].filter(p=>this.room[p]===this.room[this.p]&&this.tiles[p]==='.'&&
        !this.landmark(p)&&dirs.some(d=>this.tiles[p+d]==='~'))
        .sort((a,b)=>dist(a,this.p)-dist(b,this.p))
      let q=shore.find(p=>!this.at(p)&&!this.traps.has(p)&&!this.items.has(p))??shore.find(p=>!this.at(p))
      if(q==null){
        const other=this.vacant().find(p=>!shore.includes(p))
        if(other==null)return this.say('岸が混んでいるよ。少し待ってみよう。')
        q=shore[0];this.at(q).p=other
      }
      this.p=this.lastGround=q
      this.say('ぴょん！ おたから小島から岸へひとっとび。')
      this.effect(q,'ぴょん！','#ffef90')
      return 1
    },
    settle(){
      if(!this.home)return
      const pool=Object.keys(species).filter(k=>k!=='hero'&&!species[k].shopkeeper&&!species[k].traveler)
      const services=this.shuffle(['gift','combine','polish'])
      const hints=this.shuffle([...tips])
      for(const f of this.home.props){
        if(f.type==='bed'){f.service='bed';continue}
        f.kind=this.pick(pool)
        f.service=services.pop()
        f.hint=hints.pop()
        if(f.service==='gift')f.gift=this.pick(['polish','rush','seed','tea','cloud','mint','song'])
      }
    },
    residentAt(p){return this.home?.props.find(f=>f.p===p)},
    refill(f){
      if(!f.kind||!f.used||f.refills>=R.refillLimit)return false
      f.used=false;f.refills=(f.refills||0)+1
      this.say(species[f.kind].name+'「おいしい！ '+roles[f.service]+'をもう一度どうぞ」')
      this.effect(f.p,'おかわり！')
      return true
    },
    workshop(i){
      return this.bag.includes(i)&&!i.curse&&['weapon','armor'].includes(i.type)
    },
    preview(f,base,part){
      if(!this.workshop(base))return null
      let delta=R.smithPlus
      if(f.service==='combine'){
        if(!this.workshop(part)||part.on||part===base||part.type!==base.type||part.plus<=0)return null
        delta=part.plus
      }
      const plus=this.adjustPlus(base,delta)
      if(plus===base.plus)return null
      return {...base,plus}
    },
    visit(f,{base,part}={}){
      if(!f||f!==this.residentAt(this.p+this.face)||f.used||this.active.status.mute&&f.kind)return false
      if(f.service==='bed'){
        for(const u of this.team){
          u.hp=Math.min(u.max,u.hp+R.restHP)
          u.mood=Math.min(u.maxMood,u.mood+R.restMood)
        }
        this.say('ふかふか！ メイン全員がひと休みした。')
      }else if(f.service==='gift'){
        const it=this.item(f.gift)
        if(!this.storeItem(it))return this.say('どうぐがいっぱい。空けてから来てね。')
        this.say(this.label(it)+'を分けてもらった。')
      }else{
        const result=this.preview(f,base,part)
        if(!result)return this.say('装備を確認してね。')
        if(f.service==='combine')this.bag.splice(this.bag.indexOf(part),1)
        base.plus=result.plus
        this.say(this.label(base)+'のできあがり！')
      }
      f.used=true
      this.effect(f.p,'ありがとう！','#ffecad')
      return 1
    }
  })
  Object.assign(Mochi,{roles,chatter})
})()
