'use strict'
globalThis.Mochi = (() => {
  const rules = {
    slots:24, team:3, friendly:60, talk:32, kin:5, bell:100, spawn:22, limit:12,
    hunger:3, heal:3, benchHeal:4, moodRegen:6, rest:3, spikes:4, waterCost:2, jump:0.32, spore:0.7, drop:0.26,
    tail:0.65, enemyCast:0.27, wind:0.4, power:28, range:12, windDamage:20, windRadius:2, defenseKnee:6,
    napRate:.19, wakeNear:.7, wakeRoom:.36, houseRate:.16, supportRate:.24, supportRange:5,
    houseEnemies:9, towerEnemies:10, houseTraps:['glue','spin','pop','scare','boom','pop','glue','spin','scare','pop','glue'],
    supportDelay:9, plantRate:.17, plantDelay:12, patches:2, wildPatchLimit:5, breakChance:.72,
    defenseTail:7, heavyHit:9, plusChance:.28, doublePlus:.08, deepSpikes:8, deepMirrors:3,
    stickyHit:.23, wool:.35, shadeBonus:1.3, overtime:2, roam:.32,
    venomRate:.43, poisonTime:32, foxLock:30, trickRate:.32, slimeRate:.3, touchDelay:5,
    bloomHeal:20, wildHeal:40, bloomRadius:4, bloomDelay:10, bloomRate:.55, bloomLimit:2,
    plusLimit:99, stolenMood:30, snackRate:.20, homeRate:.20, islandRate:.30,
    restHP:35, restMood:20, smithPlus:2, refillLimit:1,
    ownerHP:2.3, ownerAttack:4, ownerDefense:2, rageRate:.35, friendRate:.32, calls:2,
    coldHunger:2, freezeBonus:1.3, shopRate:.18, coinDrop:.16, clerkSpawn:6, clerkLimit:6,
    leapRate:.26, leapDelay:7, blizzardDamage:30, blizzardRadius:2, blizzardDelay:6, crisisRate:.3,
    shellTurns:4, shellRate:.25, shellDelay:9, stubbornRate:.35,
    chillyRate:.28, sneakyRate:.28, sneakyDelay:12,
    travelRate:.22, skillSlots:4, jarMaxCap:10, wallCost:5, doubleHitCost:2,
    negotiatorBonus:.08, negotiatorMax:5, cookHP:10, cookAtk:2,
    rumbleDamage:40, rumbleDelay:6, dragRate:.28, splitRate:.35, chillRate:.22, chillDelay:7,
    hungryTitleRate:.45, hungryLoss:10, monoHeal:30,
    critBonus:1.5, critSkillRate:.25, critTitleRate:.28, critMax:.6, craftsmanBonus:1.25,
    zombieHealRate:.08, zombieHealMin:4, chompRate:.28,
    spinRange:6, spinCastRate:.30, spinDelay:6,
    scaleRate:.25, scaleMin:4, shedRate:.45, shedCost:8,
    grandHouseEnemies:18, grandHouseTraps:14, couponRareRate:.08,
    heroAttackLevels:lv=>lv-1-Math.floor(Math.max(0,lv-6)/2),
    xp:lv=>5+4*lv+3*Math.max(0,lv-4)
  }
  // Growth tuple: initial HP, attack, defense, mood, cap (5-step increments), then HP/attack/defense per level
  const growth = {
    hero:[32,6,2,0,50,5,1,0.7], round:[18,5,1,50,15,4,1,0.5], pink:[24,6,2,54,15,4,1,0.6],
    rice:[38,7,3,65,15,5,1,0.8], shrimp:[23,10,6,52,20,3,1,1], octo:[31,9,4,65,20,4,1,1],
    cap:[43,9,3,56,20,6,1,0.5], box:[30,9,7,55,20,4,1,1], chick:[27,11,4,58,20,4,1,1],
    breeze:[34,15,4,38,25,4,1,1],flower:[40,13,6,64,25,5,1,1],
    snail:[65,17,11,65,25,6,1,1],toxin:[62,16,8,62,25,5,1,1],fox:[55,16,8,68,25,5,1,1],
    bird:[47,16,6,72,25,6,2,1],
    fairy:[29,14,4,60,20,4,1,1],youth:[50,15,9,65,20,5,1,1],
    slime:[58,12,6,62,20,6,1,1],black:[44,14,7,58,25,5,1,1],
    sheep:[45,13,7,60,25,5,1,1],worker:[57,17,10,68,25,5,1,1],
    long:[68,19,6,62,30,6,1,0.7],rabbit:[44,21,5,64,30,4,1.3,0.7],
    snowman:[76,16,8,66,30,6,1,1],white:[58,17,8,64,30,5,1,1],
    stone:[66,15,14,70,30,5,0.9,1.3],merchant:[90,22,12,80,30,6,1.2,1],
    ghost:[48,22,7,68,30,4,1.1,0.7],buried:[78,20,14,68,30,6,1.0,1.2],
    pixel:[72,25,11,66,35,6,1.2,1.0],jelly:[84,21,8,68,35,7,1.0,0.8],
    mono:[88,27,13,74,40,7,1.3,1.1],
    matryoshka:[70,18,10,70,30,5,1,1],brave:[80,22,12,70,30,6,1,1],
    cook:[72,19,10,70,30,5,1,1],pirate:[76,23,11,70,30,5,1,1],centaur:[78,21,11,70,30,6,1,1],
    axe:[86,28,10,68,35,7,1.3,0.9],zombie:[96,24,9,70,35,8,1.0,0.8],
    devil:[68,25,10,72,35,5,1.1,1.0],lizard:[74,24,15,70,35,6,1.0,1.3]
  }
  const species = {}
  function kind(id,name,family,ai,join,skills,lines){
    species[id]={id,name:name+'もちめ',family:family+'系',ai,join,skills,lines}
  }
  kind('hero','','もちめ','player','',[],[])
  kind('round','まる','もちめ','hunt','',['jump'],['ころん。きみも、まんまる？','手をつなげば、はねても平気！'])
  kind('pink','ピンク','もちめ','calm','any',['signal'],['この葉っぱ、春のにおいがするよ。','おそろいの宝物、ひとつほしいな。'])
  kind('rice','おにぎり','たべもの','hunt','food',['rice'],['おなかの音、聞こえちゃった？','おべんとうがあれば、遠くまで行けるね。'])
  kind('shrimp','エビフライ','たべもの','hunt','',['tail'],['さくっ。……まだ、ないしょ。','しっぽの先まで、仲よしだよ。'])
  species.shrimp.affinity=0.5
  species.shrimp.talk=12
  kind('octo','タコ','どうぶつ','hunt','',['swim','ink'],['水の下にも道があるんだよ。','いっしょに、あの島まで行こうか。'])
  kind('cap','きのこ','しぜん','calm','cure',['spore','grow'],['ここ、声がしずむところ。','消えた声をとりもどす音、聞きたいな。'])
  kind('box','しかく','もちめ','block','hall',['hall'],['すきまにぴたり。いい気分。','通路でなら、おへんじできるよ。'])
  kind('chick','ぴよ','どうぶつ','chick','food',['eat'],['ぴ。ここ、いいにおい！','ひとくち分、わけてくれる？'])
  kind('bird','とり','どうぶつ','hunt','max',['fly','wind'],['風にのせて、もうひと声。','きみの葉音、空からでもわかるよ。'])
  kind('fairy','ようせい','しんぴ','calm','haste',['haste','hover'],['ひとふりで、あの子の足もかるくなるの。','たまには、わたしも風になりたいな。'])
  kind('youth','わかぞう','なりきり','hunt','company',['enjoy'],['やっほー！　きょうも絶好めびより！','この階でできた友だち、紹介してよ！'])
  kind('slime','どろどろ','マテリアル','hunt','patch',['ooze','plant'],['あしあと、ぽたん。ぼくのしるし。','ぼくのあしあと、ふんでみた？'])
  kind('black','くろ','もちめ','hunt','ink',['shade'],['暗いところは、ぼくの庭。','目を閉じたみたいな、もっと深い夜がすき。'])
  kind('sheep','ひつじ','どうぶつ','flee','dream',['wool'],['ひとーつ、ふたーつ……。','目の前で、すやすやしてみて。'])
  kind('worker','サラリーマン','なりきり','hunt','coffee',['overtime'],['おつかれさまです。おやつは経費ですか？','休憩のおともは、やっぱりコーヒーですね。'])
  kind('breeze','かぜ','しぜん','hunt','slow',['drift','swift'],['ひゅうっ。きみも走る？','ゆっくり歩くと、いい音がするね。'])
  kind('flower','はな','しぜん','calm','shore',['bloom'],['花びらで、傷を包んであげる。','水辺でおへんじするね。'])
  kind('snail','かたつむり','どうぶつ','hunt','polished',['melt'],['からの模様、よく見ると迷宮だよ。','三つぶん磨いた、つやつやのが好き。'])
  kind('toxin','どく','まもの','hunt','resist',['venom'],['手をつないだら、ぴりっとするかも。','二度へっちゃらなら、一緒に行けるね。'])
  kind('fox','きつね','どうぶつ','hunt','sweet',['trick'],['あれ？　さっきと顔が違うよ。','和菓子をひとつ、しっぽにのせて。'])
  kind('long','なが','もちめ','hunt','syrup',['reach'],['にょきっ。……あ、また奥の子に当たっちゃった！','巻き込んだ子にあげるシロップ、分けてくれる？'])
  kind('rabbit','うさぎ','どうぶつ','hunt','leapt',['leap','crisis'],['ぴょんぴょん！　雪の上ははずむね！','二度も受け止めてくれたら、もう友だち！'])
  kind('snowman','ゆきだるま','しぜん','turret','unfrozen',['blizzard','chilly'],['しゃららん。ここではずっと元気だよ。','こおらないなんて、あったかい子だね！'])
  kind('white','しろ','もちめ','hunt','pure',['pure'],['まっしろ、まっさら。なにもつかないよ。','きれいな色だね。はじいちゃってごめんね。'])
  kind('stone','いし','マテリアル','hunt','hits',['shell','stubborn'],['ごつん。ちょっとやそっとじゃ動じないよ。','十回もノックするなんて、きみも頑固だね。'])
  kind('merchant','商人','なりきり','staff','',['swift'],['いらっしゃい！　お会計は出口のそばでどうぞ。','まいどあり！　またのご来店を。'])
  species.merchant.shopkeeper=true
  kind('ghost','おばけ','まもの','hunt','armor',['phase','drift','chillHand'],['うらめし……もっちー。壁の中は涼しいよ。','お気に入りのぼうぐ、わけてくれるの？'])
  kind('buried','うまり','しぜん','buried','buriedHall',['rumble','brace'],['ずずず……。部屋のまんなか、落ち着くよ。','通路に出ちゃった！　でも一緒なら安心かも。'])
  kind('pixel','画質の悪い','マテリアル','hunt','max',['dragDown'],['ｶﾞｻﾞｶﾞｻﾞ……ﾓﾁ……（少しぼやけている）。','ﾋﾟｺｯ！　ｷﾐﾄ　ﾅﾗ　ﾊｯｷﾘ　ｱﾕﾒﾙヨ！'])
  species.pixel.affinity=0.25
  species.pixel.talk=6
  kind('jelly','スライム','マテリアル','hunt','soda',['split'],['ぷるん！　たたかれると、増えちゃうかも？','しゅわしゅわの炭酸、ぼくのだいこうぶつ！'])
  kind('mono','モノクロ','もちめ','hunt','debuff3',['blackWhite'],['白と黒、迷いはないよ。悪いものはぜんぶ跳ね返す。','三度も確かめたんだね。きみの隣を歩こう。'])
  kind('matryoshka','マトリョーシカ','なりきり','staff','',['enjoy'],['パカッ！　入れ子にすれば、もっと入るよ！','旅の荷物は大きいほど安心だよ。'])
  kind('brave','ゆうしゃ','なりきり','staff','',['enjoy'],['仲間にはまだまだ伸びしろがあるはずだ！','さあ、限界のその先へ踏み出そう！'])
  kind('cook','コック','なりきり','staff','',['enjoy'],['できたての二択おやつだよ！　運だめしはいかが？','おいしくなあれ、もっちりなあれ！'])
  kind('pirate','かいぞく','なりきり','staff','',['doubleHit'],['お宝もいいが、二連撃の技も極上だぜ！','豪快にいこうぜ、相棒！'])
  kind('centaur','ケンタウロス','どうぶつ','staff','',['rush'],['一直線に駆け抜ける、とっしんの極意を教えよう！','風を切って進むのは気持ちいいぞ！'])
  for(const k of ['matryoshka','brave','cook','pirate','centaur'])species[k].traveler=true
  kind('axe','おの','なりきり','hunt','critWeapon',['crit','craftsman'],['よいしょっと！　一振り入魂、いくよ！','切れ味ばつぐんのぶき、見せてくれるの？'])
  kind('zombie','ゾンビ','まもの','hunt','cleanHits6',['zombieBody','chomp'],['うぅ……もっちぃ……まだまだ、へいき……。','まっすぐぶつかってくれるんだね……うれしいよ。'])
  kind('devil','あくま','まもの','hunt','spinBlocked2',['spinSpell'],['ひひっ、目がまわる魔法、よけられるかな？','二度も効かないなんて、おもしろい子だね！'])
  kind('lizard','とかげ','どうぶつ','hunt','shed',['roughScale','shed'],['ざらっ。うろこ、けっこう硬いんだぞ。','ひと皮むけてすっきり！　いっしょに行こうか。'])
  const skills = {
    drift:['ふゆう',2,'水や谷を渡れる。移動時はきげんを追加消費。地面の罠は踏むよ。'],
    swift:['かぜとともに',0,'いつも2回行動。のろのろの間は普通の速さ。交代で残りの一手は消えるよ。'],
    bloom:['しぜんのめぐみ',23,'メイン全員のたいりょくを各'+rules.bloomHeal+'回復。やくそく中の子は対象外。',true],
    melt:['ぼろぼろねんえき',12,'目の前の相手をしょんぼり・ふにゃふにゃに。こうげきとぼうぎょが3下がる。',true],
    venom:['どくもちもち',0,'通常攻撃でときどき相手をどくに。自分はどくを防ぐ。'],
    trick:['いたずら',42,'正面の敵1匹を帰す。おやつの持ち主にも有効。経験値・どうぐ・討伐報酬はなし。',true],
    haste:['すいすいまほう',12,'直線上のひとりをすいすいに。こだま鏡に向けると自分に返るよ。',true],
    hover:['ちょっとうける',0,'見つけた罠を自動でよける。「ふむ」なら作動するよ。'],
    enjoy:['えんじょい',0,'しーんにならない。いつでも声が届くよ。'],
    ooze:['どろどろべたべた',0,'通常攻撃でときどき相手の足を止める。'],
    plant:['べたべたをのこす',8,'何もない床にべたべたのわな。敵にも効くよ。自分は自動でよける。',true],
    shade:['くろいからだ',0,'通路・暗い部屋・まっくらのとき、通常攻撃が強くなる。'],
    wool:['ねごこちばつぐん',0,'隣から攻撃されると、ときどき相手をすやすやにする。'],
    overtime:['ざんぎょう',rules.overtime,'鐘が鳴った階では通常攻撃が2連続。きげんは2撃目だけ追加で使う。'],
    jump:['はねる',2,'攻撃を受けると、ときどき後ろへ跳ぶ。'],
    signal:['なかよしのあいず',8,'目の前の相手とぐっと仲よくなる。',true],
    rice:['おにぎりパワー',52,'みんなのおなかを28回復。',true],
    tail:['しっぽはじき',8,'目の前の相手のどうぐを後ろに弾く。成功は相手ごとに一度。',true],
    swim:['すいちゅういどう',2,'水を渡れる。水中での行動はきげんを追加消費。'],
    ink:['タコすみ',15,'目の前の相手をまっくらにする。',true],
    spore:['むずむずほうし',4,'隣から攻撃されると、ときどき相手をしーんにする。'],
    grow:['ぐんぐん',0,'受ける回復の量が増える。'],
    hall:['つうろだいすき',0,'通路にいるとき、攻めも守りも強くなる。'],
    eat:['たべざかり',0,'床のたべものに乗ると、すぐに食べる。'],
    fly:['ひこう',2,'水や谷を渡れる。渡るたびにきげんを追加消費。罠には注意。'],
    wind:['かぜおこし',18,`次の行動で周囲5×5の敵に固定${rules.windDamage}ダメージ。3マス吹き飛ばす。`,true],
    reach:['ながいからだ',0,'正面1〜2マス先まで通常攻撃が届く。壁や鏡の先には届かないよ。'],
    leap:['ぴょんっ',22,'1ターンためて3×3を予告。次の行動で範囲内の敵の隣へ飛びつき大ダメージ。空きがないと不発。',true],
    crisis:['ききかん',0,'攻撃を受けると、ときどきすいすい（倍速）になる。'],
    blizzard:['びゅおおお',24,`1ターンためて次の行動で周囲5×5の全員に固定${rules.blizzardDamage}ダメージとかちこち（凍結）。`,true],
    chilly:['ひんやり',0,'雪景色の「さむい」環境の効果を受けない。'],
    pure:['まっしろまっさら',0,'良い状態も悪い状態もすべて防ぐ（自然睡眠・チェンジ封じは別）。'],
    shell:['いしのまもり',16,'4ターンのあいだ動けず任意チェンジ不可になるが、受けるダメージを1/10（最低1）にする。',true],
    stubborn:['いしがつよい',0,'基本のきげん消費がときどき0になる。'],
    mochiThrow:['もちなげ',10,'周囲7×7のランダムな敵1匹に、通常攻撃の約0.8倍ダメージを飛ばす。',true],
    doubleHit:['にかいこうげき',rules.doubleHitCost,'通常攻撃が2連続になる。2撃目だけきげんを追加消費（ざんぎょうとは重複しない）。'],
    rush:['とっしん',18,'1ターンためて次の行動で正面5マスへ突撃・貫通し6マス目に着地。障害物で止まるよ。',true],
    negotiator:['こうしょうにん',0,'その階でパーティ全体が敵対もちめに話しかけた回数（最大5回）に応じて与ダメージが上がる。'],
    phase:['かべぬけ',rules.wallCost,'壁の中（外壁除く）を歩ける。壁内では毎行動きげんを大きく消費。外からの非かべぬけ攻撃を防ぐ。'],
    chillHand:['ひえひえおてて',14,'目の前の相手をかちこち（凍結）にする。',true],
    rumble:['ぐらぐら',24,`1ターンためて次の行動で同じ部屋の自分以外全員に固定${rules.rumbleDamage}ダメージ。ひこう・ふゆう・ふわふわには効かない。`,true],
    brace:['ふんばり',0,'わざのチャージ中に受けるダメージを1/4（端数切上げ・最低1）に軽減する。'],
    dragDown:['みちづれ',0,'通常攻撃でときどき相手をのろのろにする。'],
    split:['ぶんれつ',0,'通常攻撃を受けるとときどき分裂。味方の分裂体は能力なし・HP半分・最大2体で自動攻撃、位置入替できる。'],
    blackWhite:['しろくろはっきり',4,'すべての悪い状態を防ぎ、防ぐたびにたいりょくを30回復（良い状態は有効）。味方時はきげんを消費。'],
    crit:['かいしんこうげき',0,'通常攻撃がときどきかいしん攻撃（1.5倍ダメージ）になる。'],
    craftsman:['しょくにん',0,'しぜん系もちめへの与ダメージが1.25倍になる。'],
    zombieBody:['ぞんびのからだ',0,'通常攻撃や技を受けても、倒れなければたいりょくが少し回復する。'],
    chomp:['がぶがぶ',0,'通常攻撃でときどき相手をふにゃふにゃ（ぼうぎょ−3）にする。'],
    spinSpell:['ぐるぐるまほう',14,'直線上の相手をぐるぐる（混乱）にする魔法弾。壁や家具で消え、鏡やつやつやボディで反射するよ。',true],
    roughScale:['ざらざらうろこ',0,'隣から通常攻撃を受けると、相手にも少しダメージを跳ね返す。'],
    shed:['だっぴ',rules.shedCost,'悪い状態のとき、行動時に一定確率ですべての悪い状態を一気に解除する（仲間時はきげん消費）。']
  }
  // Enemy tuples: HP, attack, defense, XP. Overrides live in each floor.
  const enemies = {
    breeze:[22,12,4,16],flower:[28,10,5,17],snail:[44,14,9,23],toxin:[42,13,7,21],fox:[36,13,7,19],
    round:[9,4,1,4],pink:[14,5,1,5],rice:[21,6,2,7],shrimp:[16,9,5,10],
    octo:[22,8,3,10],cap:[31,8,2,10],box:[23,9,6,12],chick:[18,10,3,11],bird:[42,18,5,22],
    fairy:[20,13,3,12],youth:[34,13,7,16],slime:[40,11,5,14],
    black:[31,13,6,16],sheep:[32,13,6,16],worker:[46,18,9,28],
    long:[38,24,4,35],rabbit:[24,23,4,34],snowman:[40,19,6,37],
    white:[34,22,6,34],stone:[36,19,13,36],merchant:[420,165,26,120],
    ghost:[30,25,5,42],buried:[46,23,12,44],pixel:[54,29,9,48],jelly:[62,24,6,44],mono:[78,33,12,72],
    axe:[64,30,8,58],zombie:[78,27,7,57],devil:[58,27,9,58],lizard:[62,27,14,60]
  }
  const brook=['box','chick','fairy','youth','slime'],night=['fairy','youth','slime','black','sheep']
  const floors = [
    {name:'木もれびの間',pool:['round','pink'],count:4},
    {name:'こだまの小径',tip:'つやだし絵本は、ぶきとぼうぐを着けてから。',pool:['round','pink','rice'],count:5,stats:{round:[11,5,1,5]}},
    {name:'こはくの庭',tip:'赤い縞はとげ。白く光るどうぐを集めよう。',pool:['round','pink','rice'],count:7,stats:{round:[13,6,2,6],rice:[24,7,3,8]}},
    {name:'しずくの泉',pool:['shrimp','cap','octo'],count:8,island:true,
      tip:'かたいエビフライには、ぱちん豆が効くよ。',
      stats:{shrimp:[18,10,8,10],cap:[33,9,2,10],octo:[24,9,3,10]}},
    {name:'風待ちの鐘楼',pool:['shrimp','cap','octo','box','chick'],count:9,island:true,
      tip:'ぴよもちめのそばに、たべものを置くと……？',
      stats:{shrimp:[20,11,9,10],cap:[35,10,2,10],octo:[26,10,3,10],box:[27,11,6,12],chick:[22,12,3,11]}},
    {name:'妖精のせせらぎ',pool:brook,count:8,island:true,house:rules.houseRate,
      tip:'ようせいの魔法を、こだま鏡に向けてみよう。',
      stats:{box:[28,11,7,13],chick:[24,12,4,12],youth:[32,12,6,15]}},
    {name:'あめ色の水辺',pool:brook,count:9,island:true,house:rules.houseRate,
      tip:'どろどろの罠は、敵の足も止めるよ。',
      stats:{box:[30,12,7,14],chick:[26,13,5,13]}},
    {name:'宵待ちの森',tip:'くろとわかぞう、ふたりが出会うと……？',pool:night,count:9,island:true,house:rules.houseRate},
    {name:'星明かりの庭',pool:night,count:10,island:true,house:rules.houseRate,
      tip:'ひつじの前で、おやすみミルクはいかが？',
      stats:{slime:[43,13,6,16],youth:[37,14,8,17],sheep:[34,14,6,17]}},
    {name:'おやつの鐘楼',pool:night,count:8,island:true,house:1,
      tip:'階段の部屋に気をつけて。速さを味方に！',
      stats:{slime:[44,13,6,16],youth:[38,15,8,18],fairy:[23,15,4,14],black:[34,14,7,18]}}
  ]
  const autumn=['breeze','flower','snail','toxin','fox']
  ;[
    ['紅葉の入り口','かぜもちめは2回行動。のろのろにしてみよう。'],
    ['金木犀の小径','ねんえきで装備が傷むよ。仲間に交代しよう。'],
    ['錦のさざ波','水のそばで、はなもちめを誘ってみよう。'],
    ['夕焼けの坂','きつねのいたずらで交代しても、別の子には戻れるよ。'],
    ['落ち葉の鐘楼','階段の先は雪景色。あたたかい食べ物やコインを残しておこう。']
  ].forEach(([name,tip],i)=>floors.push({name,tip,pool:autumn,count:6+Math.floor(i/2),
    autumn:true,island:true,house:rules.houseRate,
    stats:i<2?{}:{breeze:[24,13,4,18],fox:[39,14,7,21],toxin:[44,14,7,23]}}))
  const snow=['long','rabbit','snowman','white','stone']
  ;[
    ['粉雪の入り口','ここからさむい雪景色！ 立ち止まると冷えるよ。室内やぽかぽかで対策しよう。'],
    ['霜柱の小径','うさぎもちめは1ターンためて飛びつくよ。赤い3×3の予告に気をつけて。'],
    ['氷花の広場','ゆきだるまもちめは動かないけど、周囲5×5に冷たい風を放つよ。'],
    ['白銀のさざ波','しろもちめは状態変化が効かないよ。いしもちめが固くなったら少し待とう。'],
    ['雪見の鐘楼','20階のハウスを抜けて、その先の廃墟エリアへ進もう！']
  ].forEach(([name,tip],i)=>floors.push({name,tip,pool:snow,count:4+Math.floor(i/2),
    snow:true,island:true,house:i===4?1:rules.houseRate,
    stats:i<2?{}:{long:[42,27,4,38],rabbit:[27,26,4,37],snowman:[44,21,6,40],white:[38,24,6,37],stone:[40,21,14,39]}}))
  const ruin=['ghost','buried','pixel','jelly','black','white']
  ;[
    ['苔むす回廊','ここから廃墟エリア。壁の中から迫るおばけもちめに気をつけて。'],
    ['ひび割れの石室','部屋の中央のうまりもちめは、ぐらぐらで部屋全体に大ダメージ！'],
    ['色あせた中庭','スライムもちめは攻撃すると分裂！ 分裂後に炭酸系を贈ると仲間に。'],
    ['白黒の遺跡','くろもちめとしろもちめが出会うと、強力なモノクロもちめに融合するよ。'],
    ['静寂の鐘楼','階段の先は廃墟の後半！ かいしんぶきや新ほん類をそろえて進もう。']
  ].forEach(([name,tip],i)=>floors.push({name,tip,pool:ruin,count:4+Math.floor(i/2),
    ruin:true,island:true,house:rules.houseRate,
    stats:i<2?{black:[46,26,8,43],white:[48,27,8,43]}:{
      ghost:[34,27,6,45],buried:[52,25,13,47],pixel:[60,31,10,52],jelly:[68,26,7,47],
      black:[50,28,9,46],white:[52,29,9,46]}}))
  const deepRuin=['bird','axe','zombie','devil','lizard']
  ;[
    ['黒曜の石廊','ここから廃墟後半！ 強化されたとりもちめや、かいしん攻撃のおのもちめに注意。'],
    ['うろこの回廊','とかげもちめは反撃うろこ持ち。悪い状態にするとだっぴで脱ぎ捨てるよ。'],
    ['まものの礼拝堂','あくまもちめのぐるぐるまほうは直線飛び。おまもりリボンや鏡が頼もしいよ。'],
    ['崩れた大広間','次の30階は中部屋2部屋の大決戦！ ほしぞらの絵本やおそうじの絵本を準備しよう。'],
    ['最奥の鐘楼','階段の中部屋は確定の大規模もちめハウス！ 全滅不要、どうぐを活かして階段へ！']
  ].forEach(([name,tip],i)=>floors.push({name,tip,pool:deepRuin,count:i===4?3:4+Math.floor(i/2),
    ruin:true,deepRuin:true,twinHall:i===4,island:i<4,house:i===4?1:rules.houseRate,
    stats:i<2?{bird:[56,28,8,56]}:{
      bird:[62,31,9,62],axe:[72,33,9,64],zombie:[86,30,8,63],devil:[64,30,10,64],lizard:[68,29,15,66]}}))
  const terrain = {'H':'住処の家具','#':'壁','X':'外壁','.':'床','~':'水','o':'谷','^':'とげマス','=':'つるつる床','*':'こだま鏡','>':'階段'}
  const W=37,H=23, dirs=[-W,-W+1,1,W+1,W,W-1,-1,-W-1], axes=[1,W,-1,-W]
  const x=p=>p%W, y=p=>Math.floor(p/W), dist=(p,q)=>Math.max(Math.abs(x(p)-x(q)),Math.abs(y(p)-y(q)))
  const toward=(p,q)=>Math.sign(x(q)-x(p))+W*Math.sign(y(q)-y(p))
  return {rules,species,growth,skills,enemies,floors,terrain,W,H,dirs,axes,x,y,dist,toward}
})()
