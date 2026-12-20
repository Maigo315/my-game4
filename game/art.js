'use strict'
;(() => {
  const {x,y,W,H,dirs,dist,species,types,rules:R}=Mochi
  const drawings={
    leaf:'M12 21Q14 9 4 6M12 14Q1 15 2 4Q12 2 12 14M12 12Q12 1 22 3Q23 14 12 12',
    book:'M12 6Q7 2 2 5V19Q7 16 12 20Q17 16 22 19V5Q17 2 12 6V20',
    menu:'M4 6H20M4 12H20M4 18H20',
    on:'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
    off:'M3 9H7L12 4V20L7 15H3ZM16 9L22 15M16 15L22 9',
    bag:'M7 7V6Q7 2 12 2Q17 2 17 7M8 6H16Q21 6 21 13V19Q21 22 18 22H6Q3 22 3 19V13Q3 6 8 6ZM7 21V15Q7 13 10 13H14Q17 13 17 15V21M9 9H15',
    talk:'M5 17Q2 15 2 11Q2 3 12 3Q22 3 22 11Q22 19 11 19L5 22ZM8 11H8.2M12 11H12.2M16 11H16.2',
    attack:'M4 20L10 14M4 13L11 20M6 15L16 4L21 3L20 8L9 18',
    skill:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2M5 2V7M2.5 4.5H7.5',
    stairs:'M2 5H9V10H15V15H21V20H2ZM15 3L21 9M21 4V9H16',
    face:'M12 2L21 21L12 16L3 21Z',
    bell:'M3 18Q6 16 6 10C6 1 18 1 18 10Q18 16 21 18ZM10 21Q12 23 14 21M12 2V4',
    party:'M15 8A4 4 0 1 1 7 8A4 4 0 1 1 15 8M3 21Q3 14 11 14Q19 14 19 21M19 5Q24 8 19 11M20 14Q23 15 23 20'
  }
  const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+drawings[k]+'"/></svg>'
  const frames={},atlas=new Image(),tiles=new Image(),snowTiles=new Image(),ruinTiles=new Image()
  atlas.src=Mochi.images?.icons||'assets/icons.png'
  tiles.src=Mochi.images?.tiles||'assets/tiles.png'
  snowTiles.src=Mochi.images?.tilesSnow||'assets/tiles-snow.png'
  ruinTiles.src=Mochi.images?.tilesRuin||'assets/tiles-ruin.png'
  document.documentElement.style.setProperty('--atlas','url("'+atlas.src+'")')
  const sheets=['weapon','armor','charm','food','snack','med','wand','book','throw','jar','promise','trap','stairs','mirror','spike','leaf']
  const marks={poison:'☠',dark:'◒',sleep:'Z',confuse:'◎',slow:'▼',stone:'❄',sad:'↘',soft:'↓',mute:'×',shock:'ϟ',sticky:'※',
    up:'↗',guard:'⛨',fast:'»',warm:'☀',shield:'✦',regen:'＋',hide:'◌',float:'☁'}
  function itemIcon(t){
    const i=sheets.indexOf(t)
    return '<span class="object" role="img" aria-label="'+(types[t]||t)+'" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></span>'
  }
  for(const id in species){
    const img=frames[id]=new Image()
    const key='walk'+(id==='hero'?'':'-'+id)
    img.src=Mochi.images?.[key]||'assets/'+key+'.webp'
  }
  const pic=id=>'<img alt="" class="portrait" src="'+(Mochi.images?.[id]||'assets/'+id+'.webp')+'">'
  const board=document.querySelector('#board'),screen=board.getContext('2d',{alpha:false})
  const backdrop=document.createElement('canvas'),paper=backdrop.getContext('2d',{alpha:false})
  let c=screen
  const unit=80
  function rect(x,y,w,h,f,r=0){c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  function oval(x,y,w,h,f,t=0){c.fillStyle=f;c.beginPath();c.ellipse(x,y,w,h,t,0,Math.PI*2);c.fill()}
  function path(d,f){c.fillStyle=f;c.fill(new Path2D(d))}
  function label(s,x,y,f,size){
    c.font='900 '+size+'px "Yu Gothic UI",sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#413126'
    c.strokeText(s,x,y);c.fillStyle=f;c.fillText(s,x,y)
  }
  function sprite(type,left,top,size){
    if(!atlas.naturalWidth)return
    const i=sheets.indexOf(type),w=atlas.naturalWidth/4,h=atlas.naturalHeight/4
    c.drawImage(atlas,i%4*w,Math.floor(i/4)*h,w,h,left,top,size,size)
  }
  function warning(p,u,g){
    const ch=u.charge
    const enemy=u.enemy
    if(ch?.type==='rush'){
      const {path:cells,land}=g.rushPreview(u,ch.dir)
      if(!cells.includes(p)&&land!==p)return
      const isLand=land===p&&!cells.includes(p)
      rect(0,0,80,80,enemy?'#ef381450':isLand?'#ffcf4850':'#00abbd58')
      c.strokeStyle=enemy?'#ff5026':isLand?'#ffbe2e':'#008998';c.lineWidth=4
      c.strokeRect(3,3,74,74)
      if(land===p)label('着',40,50,'#fff9d0',26)
      return
    }
    if(ch?.type==='rumble'){
      const up=g.pos(u),room=g.room[up]
      if(p===up)return
      const inside=q=>room>=0?g.room[q]===room:dist(q,up)<=1
      if(!inside(p))return
      rect(0,0,80,80,enemy?'#ef381428':'#00abbd28')
      const line=enemy?'#ff5026':'#008998'
      for(const [d,angle] of [[-W,0],[1,1],[W,2],[-1,3]]){
        if(inside(p+d)||p+d===up)continue
        c.save();c.translate(40,40);c.rotate(angle*Math.PI/2)
        rect(-40,-40,80,6,line);rect(-40,-34,80,2,'#ffffdf')
        path('M-8 -26L0 -36L8 -26L0 -29Z',line)
        c.restore()
      }
      return
    }
    const isLeap=ch?.type==='leap'
    const center=isLeap?ch.center:g.pos(u)
    const r=isLeap?1:ch?.type==='blizzard'?R.blizzardRadius:R.windRadius
    const dx=x(p)-x(center),dy=y(p)-y(center)
    if((!isLeap&&p===center)||dist(p,center)>r)return
    rect(0,0,80,80,enemy?'#ef381450':ch?.type==='blizzard'?'#15a4de55':'#00abbd55')
    const line=enemy?'#ff5026':ch?.type==='blizzard'?'#1495d6':'#008998'
    for(const [side,angle] of [[dy===-r,0],[dx===r,1],[dy===r,2],[dx===-r,3]]){
      if(!side)continue
      c.save();c.translate(40,40);c.rotate(angle*Math.PI/2)
      rect(-40,-40,80,6,line);rect(-40,-34,80,2,'#ffffdf')
      path('M-8 -26L0 -36L8 -26L0 -29Z',line)
      c.restore()
    }
  }
  // Some sheet columns extend across a nominal cell boundary. Use the
  // transparent gutter between poses, preserving the original foot position.
  function walkFrame(ctx,kind,step,row,l,t,z,tall=false){
    const img=frames[kind],s=img.naturalWidth/3,sh=img.naturalHeight/4
    if(!s||!sh)return
    if(sh>s*1.1){
      const dw=tall?z*.94:z*1.18*s/sh
      const dh=dw*sh/s
      ctx.drawImage(img,step*s,row*sh,s,sh,l+(z-dw)/2,t+z-dh,dw,dh)
      return
    }
    const wide=['fox','snail','fairy'].includes(kind)
    const first=wide&&row===1?9:kind==='snail'&&row===0?2:0
    const second=wide&&row===2?-15:kind==='shrimp'&&row===3?-5:0
    const cuts=[0,s+first,2*s+second,3*s]
    const start=cuts[step],width=cuts[step+1]-start
    ctx.drawImage(img,start,row*sh,width,sh,l+(start-step*s)*z/s,t,width*z/s,z)
  }
  function cabin(g,f){
    const bed=f.type==='bed'||f.type==='quilt',phase=(g.turn+f.p)%4
    oval(40,68,37,10,'#65321d58')
    if(bed){
      rect(4,4,72,74,'#6b361e',10);rect(7,7,66,58,'#c67238',8)
      rect(9,10,62,55,'#fff6da',10);rect(14,12,52,24,'#efc68b',9)
      rect(14,10,52,22,'#ffffec',9)
    }
    if(f.kind){
      const look=dist(f.p,g.p)===1?Mochi.toward(f.p,g.p):0
      const row=look?xDir(look)<0?1:xDir(look)>0?2:look>0?0:3:bed?0:f.type==='stove'?2:1
      c.save()
      c.translate(bed?39:f.type==='stove'?29:51,bed?29:38)
      if(bed)c.rotate(-.24)
      walkFrame(c,f.kind,1,row,-34,-36+(phase===0?2:0),68)
      c.restore()
    }
    if(bed){
      rect(8,36,64,34,'#276f77',7);rect(9,35,62,30,'#57b2aa',7)
      for(let i=0;i<3;i++)rect(15+19*i,40,9,22,'#a7e0b581',4)
      rect(7,33,66,9,'#ffedb9',4)
      if(!f.kind)label('Zz',40,30,'#fff7bd',23)
    }else if(f.type==='fire'){
      rect(1,29,39,39,'#793d2a',6);rect(4,33,33,30,'#411f22',9)
      rect(0,27,42,8,'#c87848',3)
      path('M19 64Q4 62 10 43L15 50L24 '+(35+phase*2)+'Q41 59 19 64','#ff7629')
      oval(20,57,6,8,'#fff693')
    }else{
      rect(37,60,40,12,'#7b402b',5)
      rect(37,42,42,22,'#374357',[3,3,11,11])
      oval(58,42,21,6,'#a0c6bc');oval(58,42,17,4,'#f6ad33')
      for(let j=0;j<3;j++)oval(46+11*j,31-(phase+j)%4*5,4,7,'#fff9e5d9',.3)
    }
    if(f.kind){
      oval(13,12,15,15,'#174746');oval(13,12,13,13,'#38a299')
      path('M2 12L13 3L24 12H21V20H15V14H11V20H5V12Z','#fff5cb')
    }
    if(!f.used)label('✦',68,75,'#fff684',21)
  }
  function feature(g,p){
    if(g.treat===p){
      oval(40,63,29,9,'#5d203857')
      rect(10,26,60,40,'#832550',10);rect(13,26,54,36,'#f77c99',8)
      rect(8,21,64,16,'#a7265c',6);rect(10,22,60,11,'#ffb2c2',4)
      rect(34,22,12,41,'#ffe674')
      for(const m of [-1,1]){
        oval(40+m*11,17,14,9,'#ac632a',-.55*m);oval(40+m*11,15,12,6,'#ffda59',-.55*m)
      }
      label('？',40,54,'#fff',28)
    }else{
      oval(40,64,32,10,'#3a614a99')
      rect(25,27,30,39,'#753825',12);rect(28,29,24,34,'#fff2b0',10)
      path('M6 41Q12 2 40 2Q69 2 74 41Q45 55 6 41','#782921')
      path('M10 38Q18 6 40 6Q65 6 70 38Q45 49 10 38','#ee4032')
      for(const dx of [-19,19])oval(40+dx,31,5,6,'#fff2b6')
      label('↑',40,36,'#ffffde',31)
    }
  }
  function tile(g,p,ground,casters){
    const t=g.tiles[p],wall=t==='#'||t==='X'
    if(ground){
      const size=ground.width/W
      c.drawImage(ground,size*x(p),size*y(p),size,size,0,0,80,80)
    }else rect(0,0,80,80,wall?'#376d52':'#efcc92')
    if(wall){
      // Feather the edge facing unexplored forest without peeking into the next room.
      for(const [d,angle] of [[-W,0],[1,1],[W,2],[-1,3]]){
        const right=[1,W,-1,-W][angle]
        if(g.seen.has(p+d)){
          if(g.seen.has(p+right)&&!g.seen.has(p+d+right)){
            c.save();c.translate(40,40);c.rotate(angle*Math.PI/2)
            const corner=c.createRadialGradient(40,-40,0,40,-40,53)
            corner.addColorStop(0,'#143536');corner.addColorStop(1,'#14353600')
            rect(-40,-40,80,80,corner);c.restore()
          }
          continue
        }
        c.save();c.translate(40,40);c.rotate(angle*Math.PI/2)
        const mist=c.createLinearGradient(0,-40,0,12)
        mist.addColorStop(0,'#143536');mist.addColorStop(1,'#14353600')
        rect(-40,-40,80,52,mist);c.restore()
      }
    }
    for(const u of casters)warning(p,u,g)
    if(wall)return
    if(t==='H')cabin(g,g.residentAt(p))
    if(g.landmark(p))feature(g,p)
    if(t==='>'&&g.def.ruin){
      rect(1,1,78,78,'#313c4f',13)
      for(let j=0;j<4;j++){
        rect(9-j*2,6+j*17,62+j*4,15,'#667587',4)
        rect(9-j*2,6+j*17,62+j*4,8,'#c8bfa8',3)
      }
      for(const dx of [9,71]){oval(dx,11,6,6,'#92c97a');oval(dx,11,3,3,'#fff4b8')}
      label('↓',40,59,'#fff',51)
    }else if(t==='>'&&g.def.snow){
      rect(1,1,78,78,'#274263',13)
      for(let j=0;j<4;j++){
        rect(9-j*2,6+j*17,62+j*4,15,'#577fa3',4)
        rect(9-j*2,6+j*17,62+j*4,8,'#cfe8fa',3)
      }
      for(const dx of [9,71]){oval(dx,11,6,6,'#ffc65c');oval(dx,11,3,3,'#fff9d6')}
      label('↓',40,59,'#fff',51)
    }else if(t==='>'&&g.def.autumn){
      rect(1,1,78,78,'#542c24',13)
      for(let j=0;j<4;j++){
        rect(9-j*2,6+j*17,62+j*4,15,'#a95329',4)
        rect(9-j*2,6+j*17,62+j*4,8,'#ffbe55',3)
      }
      for(const dx of [8,72])oval(dx,11,7,9,'#da4619')
      label('↓',40,59,'#fff',51)
    }else if(t==='>'){rect(1,1,78,78,'#4a302a',12);sprite('stairs',0,0,80);label('↓',62,34,'#fff',34)}
    if(t==='*'){
      // A stone plinth and a standing arch, with a return arrow on the glass.
      rect(1,4,78,75,'#423659',12);rect(4,4,72,66,'#948bbb',10)
      rect(7,6,66,60,'#57507b',9)
      rect(11,-8,58,73,'#392f5d',[28,28,6,6])
      rect(15,-5,50,65,'#f8d68a',[25,25,4,4])
      rect(19,0,42,56,'#6693d5',[20,20,2,2])
      path('M19 21Q20 0 44 1L19 40ZM19 48L58 11L61 18L22 56H19Z','#d0ffffb3')
      path('M20 32L36 17V27H43Q62 27 55 49H47Q50 36 42 36H36V46Z','#2c3562')
      path('M24 32L34 22V29H43Q57 29 53 47H50Q53 34 42 34H34V41Z','#fff')
      rect(8,60,64,6,'#ffdfa3',3)
    }
    if(t==='^'){
      rect(1,1,78,78,'#92382c',10);rect(4,4,72,72,'#f57c3c',8)
      for(let k=0;k<5;k++){
        const dx=6+14*k
        path('M'+dx+' 6h8l-4 7h-7Z M'+(dx+4)+' 67h8l-4 7h-8Z','#ffed92')
      }
      rect(6,14,68,51,'#743732',5)
      for(const [a,b] of [[13,39],[40,39],[67,39],[26,59],[54,59]]){
        c.save();c.translate(a,b)
        path('M-13 0L0 -32L13 0L0 6Z','#4f3031')
        path('M-10 -1L0 -27L10 -1L0 3Z','#fff5d8')
        path('M0 3V-23L10 -1Z','#ef9870');c.restore()
      }
    }
    if(g.traps.get(p)?.seen)sprite('trap',6,4,68)
    const coin=g.piles?.get(p)
    if(coin&&g.visible.has(p)){
      oval(40,58,20,7,'#3d240845')
      oval(40,42,22,22,'#7c4c15');oval(40,40,20,20,'#ffcf48')
      oval(40,40,15,15,'#e5a324');oval(40,39,13,13,'#ffe274')
      oval(34,33,5,3,'#fffbe0cc',-.5)
      label('G',40,47,'#7d450c',20)
      path('M61 12L64 18L70 21L64 24L61 30L58 24L52 21L58 18Z','#fff7ba')
    }
    const obj=g.items.get(p)
    if(obj&&g.visible.has(p)){
      if(obj.prize)rect(3,3,74,74,'#ffa300c9',18)
      oval(40,59,24,8,'#67390940')
      oval(40,40,31,31,g.def.snow?'#2e547844':'#fff3c484')
      path('M64 4L67 12L75 15L67 18L64 26L61 18L53 15L61 12Z','#fffcec')
      sprite(obj.type,9,8,62)
      if(obj.unpaid){
        const tag=(obj.shopPrice||g.buyPrice?.(obj)||0)+'G'
        rect(12,58,56,19,'#542516e0',8)
        label(tag,40,73,'#ffe98c',14)
      }
    }
  }
  function traveler(g,m){
    const look=dist(m.p,g.p)===1?Mochi.toward(m.p,g.p):0
    const row=look?xDir(look)<0?1:xDir(look)>0?2:look>0?0:3:0
    oval(40,66,31,10,'#1b3c5460')
    oval(40,64,34,11,'#53bce655')
    c.save()
    c.shadowColor='#1c384ea8';c.shadowBlur=4;c.shadowOffsetY=2
    walkFrame(c,m.kind,1,row,-3,-9,86,true)
    c.restore()
    // Travel party emblem ("旅の印")
    oval(66,13,15,15,'#19496b');oval(66,13,13,13,'#3ca8dc')
    label('旅',66,19,'#fffef0',15)
    if(m.leader&&!g.travel?.used)label('★',14,18,'#ffe357',22)
  }
  function actor(g,u,step,lift){
    const player=u===g.active,s=u.status,asleep=s.sleep||u.asleep
    const d=player?g.face:u.face
    const row=asleep?3:xDir(d)<0?1:xDir(d)>0?2:d>0?0:3
    const inWall=g.tiles[g.pos(u)]==='#'
    if(inWall){
      // Luminous ghost aura ensures unmistakable visibility inside ruin/forest walls.
      const halo=c.createRadialGradient(40,40,8,40,40,42)
      halo.addColorStop(0,'#e8fbffcc');halo.addColorStop(.62,'#82e4ff77');halo.addColorStop(1,'#82e4ff00')
      rect(0,0,80,80,halo)
      c.strokeStyle='#d6f8ffcc';c.lineWidth=3
      c.beginPath();c.roundRect(4,4,72,72,18);c.stroke()
    }
    oval(40,66,31,10,g.def.snow?'#1c325270':'#69431a4d')
    if(player){
      oval(40,64,38,14,'#fff8bb');oval(40,64,34,11,'#28ad88')
    }else if(u.allyClone){
      oval(40,64,30,10,'#b8ffe0');oval(40,64,26,8,'#2cb87c')
    }
    if(u.shell>0){
      oval(40,42,39,37,'#5c677366');oval(40,42,34,32,'#dce4eb55')
    }
    c.save()
    if(u.title){
      const color=Mochi.titles[u.title][2]
      const aura=c.createRadialGradient(40,38,5,40,38,41)
      aura.addColorStop(0,'#fffcd1');aura.addColorStop(.78,color);aura.addColorStop(1,color+'00')
      rect(0,0,80,80,aura)
      c.translate(-5,-6);c.scale(1.125,1.125)
    }
    if(u.allyClone){
      c.translate(9,16);c.scale(.78,.78)
    }
    if(s.hide)c.globalAlpha=.53
    else if(inWall)c.globalAlpha=.88
    if(s.stone)c.filter='saturate(45%) hue-rotate(170deg) brightness(1.06)'
    c.shadowColor=inWall?'#c5f5ff':g.def.snow?'#1a3354b0':'#5e3e2988';c.shadowBlur=inWall?10:g.def.snow?5:3;c.shadowOffsetY=inWall?0:2
    walkFrame(c,u.kind,step,row,-3,-9-lift-(s.float?6:0),86,true)
    c.restore()
    const topY=u.kind==='long'?-54:0
    if(s.stone){
      // Translucent ice crystal block framing a frozen mochi.
      rect(10,12+topY,60,58-topY,'#7ce2ff42',12)
      c.strokeStyle='#d6f8ffdd';c.lineWidth=3;c.beginPath();c.roundRect(10,12+topY,60,58-topY,12);c.stroke()
      path('M18 18L30 14L20 30ZM54 52L66 44L62 64Z','#ffffff99')
    }
    if(!player){
      rect(11,69,58,10,inWall?'#e8fbff':'#5a4837',5)
      rect(12,70,56,8,'#3a2f28',4)
      rect(14,72,52*u.hp/u.max,4,u.allyClone?'#66f0b0':u.hostile?'#ff7866':'#95ec7a',2)
      if(u.allyClone){
        oval(67,15,13,13,'#1a5c44');oval(67,15,11,11,'#38c98a')
        label('分',67,20,'#fff',14)
      }else if(u.shopkeeper){
        // Shop emblem ("店の印"), parallel to the resident house emblem.
        oval(67,13,15,15,'#6b231e');oval(67,13,13,13,'#e8a735')
        label('店',67,19,'#fffbe4',16)
      }else if(u.title){
        c.save();c.translate(0,topY)
        path('M21 1L33 6L40 -3L47 6L59 1L55 19H25Z','#793e24')
        path('M25 5L34 10L40 2L46 10L55 5L52 16H28Z','#ffdf4a')
        oval(40,12,3,3,'#e7472e')
        c.restore()
      }
      if(!u.allyClone&&!u.shopkeeper&&u.bond>=R.friendly)label('♥',66,15+topY,'#ff91af',27)
      else if(u.asleep)label('Zz',63,12+topY,'#cfe7ff',22)
      else if(u.hostile)label(u.kind==='worker'&&g.bells||g.speed(u)===2?'×2':'!',u.shopkeeper?52:66,15+topY,'#ffac64',23)
    }
    const st=Object.keys(s)[0]
    if(u.charge||u.shell>0||st){
      oval(10,10+topY,16,16,'#fff7d7')
      const badgeColor=u.charge?(u.charge.type==='blizzard'?'#1b8bd6':u.charge.type==='rush'?'#1d8f9e':'#df7418'):u.shell>0?'#59697a':Mochi.status[st][4]?'#177453':'#79429c'
      const badgeMark=u.charge?(u.charge.type==='leap'?'⤴':u.charge.type==='blizzard'?'❄':u.charge.type==='rush'?'⇒':u.charge.type==='rumble'?'⚡':'彡'):u.shell>0?'⛨':marks[st]
      oval(10,10+topY,14,14,badgeColor)
      label(badgeMark,10,18+topY,'#fff',21)
    }
  }
  const xDir=d=>Math.sign(Math.abs(d)>1?d-Math.sign(d)*W:d)
  // Build a viewport-sized background once per scene. During a step only
  // the camera offset and moving sprites change. Keep one extra tile for panning.
  const zoom={levels:[100,115,130,150,175],default:130}
  zoom.value=zoom.default
  let camera,cached
  function background(g,left,top,cols,height,motion){
    const ground=Mochi.landscape(g,tiles,snowTiles,ruinTiles)
    const prev=motion?.prev.get(g.active.id)??g.p
    const reach=dist(prev,g.p),pad=reach<=5?Math.max(1,reach):1
    const width=cols*unit
    const ver=g.terrainVersion||0
    if(!motion||cached?.motion!==motion||cached.ground!==ground||cached.width!==width||cached.height!==height||cached.ver!==ver){
      const originX=Math.floor(x(g.p)+.5-cols/2)-pad,originY=Math.floor(y(g.p)+.5-height/160)-pad
      const w=Math.ceil(cols)+pad*2+1,h=Math.ceil(height/unit)+pad*2+1
      if(backdrop.width!==w*unit)backdrop.width=w*unit
      if(backdrop.height!==h*unit)backdrop.height=h*unit
      const casters=[g.active,...g.foes].filter(u=>u.charge&&(g.visible.has(g.pos(u))||u.charge.center!=null&&g.visible.has(u.charge.center)))
      c=paper
      rect(0,0,w*unit,h*unit,'#143536')
      for(let row=0;row<h;row++)for(let col=0;col<w;col++){
        const xx=originX+col,yy=originY+row,p=xx+yy*W
        if(xx<0||xx>=W||yy<0||yy>=H)continue
        c.save();c.translate(unit*col,unit*row)
        if(g.seen.has(p)){
          tile(g,p,ground,casters)
          if(!g.visible.has(p)&&!['#','X'].includes(g.tiles[p]))rect(0,0,80,80,'#10293299')
        }else{
          oval(32,47,4,2,'#85d9a410')
          if(p%5===0)oval(52,12,2,2,'#87dba925')
          for(const u of casters)warning(p,u,g)
        }
        c.restore()
      }
      c=screen
      cached={motion,originX,originY,ground,width,height,ver}
    }
    c.drawImage(backdrop,(cached.originX-left)*unit,(cached.originY-top)*unit)
  }
  function draw(g,motion=null){
    const progress=motion?.progress??1
    function phase(u){
      const delay=motion?.delays?.get(u.id)
      if(!delay)return progress
      const t=Math.max(0,(progress-delay)/(1-delay))
      return t*t*(3-2*t)
    }
    function coord(u,p,axis){
      const leap=motion?.leaps?.get(u.id)
      if(leap)return axis(leap.from)+(axis(leap.to)-axis(leap.from))*progress
      const prev=motion?.prev.get(u.id)
      return prev==null||dist(prev,p)>5?axis(p):axis(prev)+(axis(p)-axis(prev))*phase(u)
    }
    const ratio=board.clientWidth/Math.max(1,board.clientHeight)
    const base=ratio<1.12?9:ratio<1.4?11:ratio<1.6?13:ratio<2?15:17
    // A fractional number of tiles can fit. Center on the sprite, including at the edges.
    const width=Math.round(unit*base*100/zoom.value),height=Math.round(width/ratio)
    const cols=width/unit
    if(!Number.isFinite(height)||height<=0)return
    if(board.width!==width||board.height!==height){board.width=width;board.height=height}
    const left=coord(g.active,g.p,x)+.5-cols/2,top=coord(g.active,g.p,y)+.5-height/160
    camera={left,top,cols}
    background(g,left,top,cols,height,motion)
    const travelers=(g.travel?.members||[]).map(m=>({...m,_travel:true}))
    const ordered=[...g.foes,...(g.clones||[]),...travelers,g.active].sort((a,b)=>
      (a._travel?y(a.p):coord(a,g.pos(a),y))-(b._travel?y(b.p):coord(b,g.pos(b),y)))
    for(const u of ordered){
      if(u._travel){
        if(!g.visible.has(u.p))continue
        c.save();c.translate((x(u.p)-left)*80,(y(u.p)-top)*80)
        traveler(g,u)
        c.restore()
        continue
      }
      const p=g.pos(u)
      if(!g.visible.has(p))continue
      const invisible=u.enemy&&u.status.hide
      const leap=motion?.leaps?.get(u.id)
      const walking=!leap&&motion&&motion.prev.has(u.id)&&motion.prev.get(u.id)!==p
      const step=phase(u),wave=Math.sin(Math.PI*step)
      const strike=motion?.strikes.get(u.id)
      const thrust=strike?Math.sin(Math.PI*progress)*20:0
      const d=strike||(u===g.active?g.face:u.face)
      c.save();c.translate((coord(u,p,x)-left)*80+xDir(d)*thrust,(coord(u,p,y)-top)*80+Math.sign(d-xDir(d))*thrust)
      const isCritHit=motion?.crit?.has(p)
      if(motion?.hit.has(p))c.translate(Math.sin(progress*19)*wave*(isCritHit?8:4),0)
      if(u===g.active&&motion?.changing){
        oval(40,42,42,42,'#fff2a68c')
        c.translate(40,70);c.scale(.78+progress*.22,.78+progress*.22);c.translate(-40,-70)
      }
      if(!invisible){
        const lift=leap?Math.sin(Math.PI*progress)*76:walking?wave*4:0
        actor(g,u,walking&&step>=.12&&step<.84?motion.steps.get(u.id):1,lift)
      }
      if(isCritHit&&progress<1){
        const danger=u===g.active
        const ringR=14+progress*56
        c.save()
        c.globalAlpha=Math.max(0,1-progress*.85)
        c.strokeStyle=danger?'#ff4a2e':'#ffe64d';c.lineWidth=7*(1-progress*.5)
        c.beginPath();c.arc(40,40,ringR,0,Math.PI*2);c.stroke()
        c.strokeStyle='#ffffff';c.lineWidth=3.5
        c.beginPath();c.moveTo(6,12);c.lineTo(74,68);c.moveTo(74,12);c.lineTo(6,68);c.stroke()
        path('M40 -4L47 26L78 24L53 42L64 74L40 53L16 74L27 42L2 24L33 26Z',danger?'#ff5c38':'#fff36e')
        c.restore()
      }else if(motion?.hit.has(p)&&wave>.45){
        c.globalAlpha=wave
        path('M51 5L54 18L69 12L61 26L75 33L59 34L64 47L51 39L43 51L42 35L28 35L39 23L34 15L46 17Z',invisible?'#c9f2ff':'#ffdf77')
      }
      c.restore()
    }
    if(motion&&g.blasts?.length&&progress<1){
      for(const center of g.blasts){
        const cx=(x(center)-left+.5)*80,cy=(y(center)-top+.5)*80
        const rad=(.45+progress*.85)*128
        c.save()
        c.globalAlpha=Math.max(0,1-progress*.95)
        const burst=c.createRadialGradient(cx,cy,10,cx,cy,rad)
        burst.addColorStop(0,'#fff9d6');burst.addColorStop(.5,'#ff9e38cc');burst.addColorStop(1,'#e6401400')
        c.fillStyle=burst;c.beginPath();c.arc(cx,cy,rad,0,Math.PI*2);c.fill()
        c.restore()
      }
    }
    if(motion&&g.roomFx?.length&&progress<1){
      for(const rfx of g.roomFx){
        const cx=(x(rfx.p)-left+.5)*80,cy=(y(rfx.p)-top+.5)*80
        const maxR=rfx.type==='meteor'?Math.max(width,height)*.72:Math.max(width,height)*.65
        const rad=40+progress*maxR
        c.save()
        if(rfx.type==='meteor'){
          c.globalAlpha=Math.max(0,(.85-progress*.8))
          const grad=c.createRadialGradient(cx,cy,20,cx,cy,rad)
          grad.addColorStop(0,'#fffbe0cc');grad.addColorStop(.55,'#ffd84d88');grad.addColorStop(1,'#ff8c3800')
          c.fillStyle=grad;c.beginPath();c.arc(cx,cy,rad,0,Math.PI*2);c.fill()
          for(let i=0;i<10;i++){
            const ang=i*Math.PI/5+progress*1.2,sr=rad*.78
            oval(cx+Math.cos(ang)*sr,cy+Math.sin(ang)*sr,9*(1-progress*.5),9*(1-progress*.5),'#fff9b8')
          }
        }else{
          const col=rfx.type==='clean'?'#7effc4':rfx.type==='sense'?'#ffe46b':'#e38cff'
          c.globalAlpha=Math.max(0,1-progress*.95)
          c.strokeStyle=col;c.lineWidth=14*(1-progress*.6)
          c.beginPath();c.arc(cx,cy,rad,0,Math.PI*2);c.stroke()
          c.strokeStyle='#ffffffbb';c.lineWidth=4
          c.beginPath();c.arc(cx,cy,rad*.72,0,Math.PI*2);c.stroke()
        }
        c.restore()
      }
    }
    if(motion&&g.projectile&&progress<1){
      const {type,from,to,landing}=g.projectile
      const contact=landing!=null&&landing!==to ? .7 : 1
      const bounce=progress>=contact
      const t=bounce?(progress-contact)/(1-contact):progress/contact
      const a=bounce?to:from,b=bounce?landing:to
      const px=x(a)+(x(b)-x(a))*t,py=y(a)+(y(b)-y(a))*t
      sprite(type,(px-left)*80+14,(py-top)*80+14-Math.sin(t*Math.PI)*(bounce?16:30),52)
    }
    c.save();c.translate(width/2,height/2);c.rotate(dirs.indexOf(g.face)*Math.PI/4)
    path('M-15 -37L0 -55L15 -37L0 -40Z','#48401c')
    path('M-10 -40L0 -51L10 -40L0 -43Z','#ffeb54')
    c.restore()
    const dark=g.active.status.dark||g.shadow()
    const shade=c.createRadialGradient(width/2,height/2,80,width/2,height/2,dark?310:width*.64)
    shade.addColorStop(0,'#061e2700');shade.addColorStop(1,dark?'#1913379e':'#021f345a')
    rect(0,0,width,height,shade)
  }
  function position(p){return [(x(p)-camera.left+.5)*80/board.width,(y(p)-camera.top+.5)*80/board.height]}
  function select(ev){
    const a=board.getBoundingClientRect(),xx=Math.floor(camera.left+(ev.clientX-a.left)/a.width*camera.cols)
    const yy=Math.floor(camera.top+(ev.clientY-a.top)/a.height*board.height/80)
    return xx<0||xx>=W||yy<0||yy>=H?-1:xx+yy*W
  }
  function mini(g,canvas){
    canvas.width=W*10;canvas.height=H*10
    const ctx=canvas.getContext('2d')
    const wallCol=g.def.ruin?'#39485e':g.def.snow?'#355476':'#436561'
    const floorCol=g.def.ruin?'#beb49b':g.def.snow?'#9cb8d4':'#b1b694'
    for(const p of g.seen){
      const t=g.tiles[p]
      ctx.fillStyle=({H:'#53eee7','#':wallCol,X:wallCol,'~':'#45c9f1','o':'#13263a','>':'#ffc347','*':'#ca91ff','^':'#fb7831'})[t]||floorCol
      if(g.isCarpet?.(p))ctx.fillStyle='#e5a446'
      ctx.fillRect(x(p)*10,y(p)*10,10,10)
      if(g.traps?.get(p)?.seen){ctx.fillStyle='#ff9c42';ctx.fillRect(x(p)*10+2,y(p)*10+2,6,6)}
      if(g.landmark(p)){ctx.fillStyle=g.treat===p?'#ff68ac':'#ff393b';ctx.fillRect(x(p)*10,y(p)*10,10,10)}
      if(t==='>'){ctx.fillStyle='#ffe872';ctx.fillRect(x(p)*10-3,y(p)*10-3,16,16)}
    }
    for(const m of g.travel?.members||[]){
      if(!g.seen.has(m.p))continue
      ctx.fillStyle='#5cd6ff';ctx.beginPath()
      ctx.arc(x(m.p)*10+5,y(m.p)*10+5,6,0,Math.PI*2);ctx.fill()
    }
    for(const e of [...g.foes,...(g.clones||[]),g.active]){
      const p=g.pos(e)
      if(!g.visible.has(p)||e.enemy&&e.status.hide)continue
      ctx.fillStyle=e.allyClone?'#7dffb8':e.shopkeeper&&!g.robbery?'#ffd54f':e.enemy?'#ff7568':'#fff';ctx.beginPath()
      ctx.arc(x(p)*10+5,y(p)*10+5,e.enemy||e.allyClone?6:9,0,Math.PI*2);ctx.fill()
    }
  }
  Object.assign(Mochi,{zoom,draw,mini,position,select,icon,pic,itemIcon,walkFrame,frames,marks,atlas,tiles,snowTiles,ruinTiles})
})()
