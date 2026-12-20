'use strict'
;(() => {
  const {W,H,x,y}=Mochi
  const unit=64
  const wall=t=>t==='#'||t==='X'
  const canvas=(w,h)=>{
    const a=document.createElement('canvas')
    a.width=w;a.height=h
    return a
  }

  // Trace only borders between materials. Keeping the interior on the right
  // gives islands and holes opposite windings. Turn right at diagonal contacts.
  function outline(tiles,test,radius){
    const edges=new Map(),stride=W+1,delta=[1,stride,-1,-stride]
    const add=(v,d)=>edges.set(v,(edges.get(v)||0)|(1<<d))
    tiles.forEach((t,p)=>{
      if(!test(t))return
      const v=x(p)+y(p)*stride
      if(!y(p)||!test(tiles[p-W]))add(v,0)
      if(x(p)===W-1||!test(tiles[p+1]))add(v+1,1)
      if(y(p)===H-1||!test(tiles[p+W]))add(v+stride+1,2)
      if(!x(p)||!test(tiles[p-1]))add(v+stride,3)
    })
    const path=new Path2D()
    while(edges.size){
      const start=edges.keys().next().value,points=[]
      let v=start,d=0
      do{
        const mask=edges.get(v)
        d=[(d+1)%4,d,(d+3)%4,(d+2)%4].find(a=>mask&(1<<a))
        const rest=mask^(1<<d)
        if(rest)edges.set(v,rest)
        else edges.delete(v)
        points.push([v%stride*unit,Math.floor(v/stride)*unit])
        v+=delta[d]
      }while(v!==start)
      const n=points.length
      points.forEach(([a,b],i)=>{
        const [u,v]=points[(i+n-1)%n],[s,t]=points[(i+1)%n]
        const left=a+(u-a)*radius,top=b+(v-b)*radius
        if(!i)path.moveTo(left,top)
        else path.lineTo(left,top)
        path.quadraticCurveTo(a,b,a+(s-a)*radius,b+(t-b)*radius)
      })
      path.closePath()
    }
    return path
  }

  // Reflect interior samples to join paper / foliage / rock without a bevel.
  function texture(ctx,img,sx,sy,sw,sh,w,h){
    const a=canvas(2*w,2*h),c=a.getContext('2d')
    c.imageSmoothingQuality='high'
    const scale=img.naturalWidth/1254
    for(const dx of [1,-1])for(const dy of [1,-1]){
      c.setTransform(dx,0,0,dy,w,h)
      c.drawImage(img,sx*scale,sy*scale,sw*scale,sh*scale,0,0,w,h)
    }
    return ctx.createPattern(a,'repeat')
  }
  function bake(g,img,snowImg,ruinImg,target){
    const layer=target||canvas(unit*W,unit*H),c=layer.getContext('2d')
    c.setTransform(1,0,0,1,0,0)
    c.clearRect(0,0,layer.width,layer.height)
    const {tiles}=g,autumn=g.def.autumn,snow=g.def.snow,ruin=g.def.ruin,deep=g.def.deepRuin
    const atlas=ruin&&ruinImg?.naturalWidth?ruinImg:snow&&snowImg?.naturalWidth?snowImg:img
    let seed=g.seed+g.floor*311
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    const dot=(x,y,w,h,color,angle=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
    }
    const maple=new Path2D('M0 7L-2 2L-11 1L-8 -3L-12 -8L-4 -6L0 -16L4 -6L12 -8L8 -2L11 1L2 3L1 9Z')
    function leaf(a,b,size,t,color,ctx=c){
      ctx.save();ctx.translate(a,b);ctx.rotate(t);ctx.scale(size,size)
      ctx.fillStyle='#6d29184d';ctx.translate(0,2);ctx.fill(maple)
      ctx.translate(0,-2);ctx.fillStyle=color;ctx.fill(maple)
      ctx.fillStyle='#fffbb66b';ctx.fillRect(-.65,-9,1.3,15);ctx.restore()
    }
    function canopyStamps(){
      const pals=[
        ['#893028','#c43f20','#ff7840'],
        ['#ad4424','#ee7620','#ffb431'],
        ['#bd671d','#f1a122','#ffdd56']
      ]
      const list=[]
      for(const [dark,mid,light] of pals)for(const size of [15,20]){
        const sc=canvas(64,64),scx=sc.getContext('2d')
        const sdot=(x,y,w,h,col,ang=0)=>{scx.fillStyle=col;scx.beginPath();scx.ellipse(x,y,w,h,ang,0,Math.PI*2);scx.fill()}
        const a=32,b=32
        sdot(a,b+5,size+1,size*.78,'#59231c80')
        sdot(a,b+2,size,size*.82,dark)
        for(let i=-1;i<=1;i++){
          const px=a+i*size*.48,py=b-3+Math.abs(i)*4
          sdot(px,py,size*.59,size*.57,mid)
          sdot(px-1,py-5,size*.44,size*.32,light,-.3)
          sdot(px-2,py-6,2.7,1.5,'#fff5ab70',-.4)
        }
        leaf(a+2,b+5,.76,size===15?-.4:.45,light,scx)
        list.push(sc)
      }
      return list
    }
    const autumnStamps=autumn?canopyStamps():null
    const fill=(path,style)=>{c.fillStyle=style;c.fill(path)}
    const edge=(path,style,w)=>{c.strokeStyle=style;c.lineWidth=w;c.stroke(path)}
    const pattern=(...args)=>texture(c,atlas,...args)
    c.fillStyle=pattern(484,68,270,235,155,139)
    c.fillRect(0,0,layer.width,layer.height)
    if(autumn){
      c.fillStyle='#ed9a5078';c.fillRect(0,0,layer.width,layer.height)
    }else if(snow){
      // Calm slate-blue wash keeps bright white characters and glowing items cleanly legible.
      c.fillStyle='#7896b828';c.fillRect(0,0,layer.width,layer.height)
    }else if(ruin){
      c.fillStyle=deep?'#3b304f22':'#5c566614';c.fillRect(0,0,layer.width,layer.height)
    }
    for(let p=0;p<tiles.length;p++){
      const l=x(p)*unit,t=y(p)*unit
      if(!wall(tiles[p])&&g.room[p]<0){
        c.fillStyle=ruin?'#2b2f4538':snow?'#28466e38':'#84402e30';c.fillRect(l,t,unit,unit)
      }
      if(autumn&&tiles[p]==='.'&&rand()<.35){
        const a=l+10+rand()*43,b=t+9+rand()*46
        leaf(a,b,.48+rand()*.21,rand()*5,rand()<.5?'#c65529a3':'#ffcb44c9')
        dot(a+8,b+5,4,2,'#af532559',-.7)
      }
      if(snow&&tiles[p]==='.'&&rand()<.26){
        const a=l+10+rand()*44,b=t+10+rand()*44
        dot(a,b,5+rand()*4,2.8,'#dcebf742',rand()-.5)
        dot(a+2,b+2,3.5,1.8,'#4f6e9128',rand()-.5)
      }
      if(ruin&&tiles[p]==='.'&&rand()<.22){
        const a=l+10+rand()*44,b=t+10+rand()*44
        dot(a,b,4.5,2.4,'#6d856038',rand()-.5)
        dot(a+5,b+2,2.2,1.5,'#554b3e30',rand()-.5)
      }
      // Sunlit patches and faint intersection marks retain a sense of scale.
      if(rand()<.28){
        const glow=c.createRadialGradient(l,t,0,l,t,95)
        glow.addColorStop(0,ruin?'#fff6d926':snow?'#e8f6ff34':'#fffbc469');glow.addColorStop(1,ruin?'#fff6d900':snow?'#e8f6ff00':'#fffbc400')
        c.fillStyle=glow;c.fillRect(l-95,t-95,190,190)
      }
      dot(l,t+1,2,1.8,ruin?'#fff7e266':snow?'#edf7ff7a':'#fff8c289');dot(l,t,1.8,1.8,ruin?'#453f3c55':snow?'#39577a58':'#97542a55')
      if(!snow&&!ruin&&rand()<.24){
        const a=l+rand()*unit,b=t+rand()*unit
        dot(a,b,3.4,2.2,'#a365313d',-.3);dot(a+6,b-4,1.6,1.2,'#91512049')
        dot(a,b+2,2.5,.9,'#fff5c18a',-.3)
      }
    }
    const hazards=ruin
      ?[['~',20,'#4f6d73','#a9f2eb'],['o',438,'#352b4a','#8d82c6'],['=',856,'#44738a','#e8ffff']]
      :snow
      ?[['~',20,'#466886','#b4ecff'],['o',438,'#3a4d75','#6faed8'],['=',856,'#2d6e8f','#ecffff']]
      :[['~',20,'#916333','#a6fff0'],['o',438,'#623f2b','#453d61'],['=',856,'#b8956c','#deffff']]
    for(const [type,sx,rim,inner] of hazards){
      if(!tiles.includes(type))continue
      const shape=outline(tiles,t=>t===type,.32)
      edge(shape,rim,(snow||ruin)&&type==='='?9:7)
      c.save();c.clip(shape)
      if(type==='~'){
        // Preserve ripples when a floor has several separate pools.
        const cells=tiles.flatMap((t,p)=>t===type?[p]:[])
        const xs=cells.map(x),ys=cells.map(y),k=atlas.naturalWidth/1254
        if(autumn||snow||ruin){
          fill(shape,pattern(sx,858,375,368,161,159))
          fill(shape,ruin?'#14667038':snow?'#0e4d7344':'#137a9866')
          for(const p of cells){
            const a=x(p)*unit+12+rand()*40,b=y(p)*unit+12+rand()*40
            dot(a,b,15,2,snow?'#d8f6ff8c':'#c9ffff9c');dot(a+8,b+5,10,1.2,'#edfff99c')
            if(autumn&&rand()<.39)leaf(a,b,.65,rand()*4,'#ff923c')
          }
        }else c.drawImage(atlas,sx*k,858*k,375*k,368*k,Math.min(...xs)*unit,Math.min(...ys)*unit,
          (Math.max(...xs)-Math.min(...xs)+1)*unit,(Math.max(...ys)-Math.min(...ys)+1)*unit)
      }else{
        fill(shape,pattern(sx,858,375,368,163,152))
        if((snow||ruin)&&type==='=')fill(shape,'#35d4ff28')
      }
      edge(shape,ruin?'#15213680':snow?'#0c2a4d78':'#09254664',19);edge(shape,inner,(snow||ruin)&&type==='='?7:6)
      c.restore()
    }
    const border=outline(tiles,wall,.31)
    c.save()
    c.shadowOffsetY=8;c.shadowBlur=14;c.shadowColor=ruin?'#141c2ba8':snow?'#1c3252a6':'#64301096'
    fill(border,ruin?'#1f2836':snow?'#1e3654':'#113c3b')
    c.restore()
    edge(border,ruin?'#45566e9e':snow?'#3554789e':'#77452f8a',4)
    c.save();c.clip(border)
    // Masonry lies under a raised, continuous canopy. Only south faces expose it.
    fill(border,pattern(38,699,330,125,107,49))
    if(autumn)fill(border,'#953b20a0')
    c.translate(0,-20)
    c.shadowOffsetY=6;c.shadowBlur=6;c.shadowColor=ruin?'#0c121edc':snow?'#0b1e36dc':'#092727dc'
    fill(border,ruin?'#2d3a4c':snow?'#1d454c':'#214a26')
    c.shadowColor='transparent'
    fill(border,autumn?'#97321f':pattern(60,441,289,222,119,93))
    if(ruin)fill(border,'#24314548')
    edge(border,ruin?'#243145cc':snow?'#1d3b52cc':'#20432dbc',5)
    c.restore()
    c.save();c.clip(border)
    edge(border,ruin?'#131c2b90':snow?'#132a4690':'#12363287',7)
    for(let p=0;p<tiles.length;p++){
      if(!wall(tiles[p]))continue
      const a=x(p)*unit,b=y(p)*unit
      const south=!wall(tiles[p+W])
      const depth=south?unit-24:unit
      if(ruin){
        // Subtle sage moss & tiny ruin blossoms along edges, keeping center slate dark & crisp for wall-ghosts!
        if(rand()<.24){
          const l=a+8+rand()*48,t=b+6+rand()*Math.max(10,depth-16)
          dot(l,t+2,7,3.5,'#25362855')
          dot(l,t,6,3,'#5c8256aa')
          if(rand()<.45)dot(l+2,t-1,2.2,2.2,'#fff0b5dd')
        }
        continue
      }
      if(autumn){
        for(let j=0;j<2;j++)for(let k=0;k<2;k++){
          const pal=rand()<.36?0:rand()<.76?1:2
          const stamp=autumnStamps[pal*2+(rand()<.5?0:1)]
          const cx=a+(k+.2+rand()*.6)*unit/2,cy=b+(j+.16+rand()*.56)*depth/2
          c.drawImage(stamp,cx-32,cy-32)
        }
        continue
      }
      if(snow){
        // Soft pine needle tufts, snow pillows and occasional red winter berries.
        for(let j=0;j<2;j++){
          const l=a+8+rand()*(unit-16),t=b+6+rand()*Math.max(10,depth-12)
          dot(l,t+4,14,7,'#122e3c55')
          dot(l,t+1,12,6.5,'#25575b')
          dot(l-1,t-2,10,5.2,'#d4e9f9')
          dot(l-3,t-3,5,2.4,'#f0f9ffaa')
        }
        if(rand()<.16){
          const l=a+14+rand()*36,t=b+12+rand()*Math.max(10,depth-20)
          dot(l,t,3.4,3.4,'#e34f3d');dot(l+5,t+2,2.8,2.8,'#cf3c2d');dot(l-3,t+3,2.5,2.5,'#f26d5b')
          dot(l-1,t-1,1.1,1.1,'#fff4e0')
        }
        continue
      }
      // Scattered leaf clusters soften the repeated moss texture.
      for(let j=0;j<3;j++){
        const l=a+rand()*unit,t=b+rand()*depth
        const light=rand()>.48
        dot(l,t+3,12,6,'#153a2357')
        for(let i=-1;i<=1;i++){
          const angle=i*.85-.25
          const cx=l+Math.sin(angle)*7,cy=t-Math.cos(angle)*4
          dot(cx,cy,4.5,8.5,light?'#7ca82c':'#397134',angle)
          dot(cx-1,cy-2,2.5,6,light?'#afcf39':'#578d32',angle)
        }
      }
      if(rand()<.2){
        const l=a+10+rand()*44,t=b+10+rand()*(depth-20)
        dot(l,t+2,10,9,'#163c306b')
        for(let k=0;k<5;k++){
          const angle=k*Math.PI*2/5
          dot(l+Math.sin(angle)*6,t+Math.cos(angle)*6,4,4.8,g.floor>3?'#c8e8fc':'#fff1b1',-angle)
        }
        dot(l,t,3.5,3.5,'#ffa72d')
      }
    }
    if(g.floor>3&&!autumn&&!snow&&!ruin)fill(border,'#0d426652')
    c.restore()
    if(g.floor>3&&!autumn&&!snow&&!ruin){
      c.fillStyle=g.floor>=8?'#6851ad36':g.floor>=6?'#36c9bf22':'#8075cc1c'
      c.fillRect(0,0,layer.width,layer.height)
    }
    if(g.floor>=6){
      for(let i=0;i<220;i++){
        const a=rand()*layer.width,b=rand()*layer.height
        if(tiles[Math.floor(b/unit)*W+Math.floor(a/unit)]!=='.')continue
        dot(a,b,snow?4.5:6,snow?4.5:6,deep?'#ffe49e2c':ruin?'#c8f4ff26':snow?'#e8f8ff2c':'#ffffaf30')
        dot(a,b,1.6,1.6,deep?'#ffe8a6':ruin?'#d6f8ff':snow?'#f4fbff':g.floor>=8?'#fff4b4':'#e3ffff')
      }
    }
    if(g.home){
      const room=g.rooms[g.home.room]
      for(const p of room.cells){
        const a=x(p)*unit,b=y(p)*unit
        for(let i=0;i<3;i++){
          const t=b+i*unit/3
          c.fillStyle='#975131';c.fillRect(a,t,unit,unit/3+1)
          c.fillStyle=['#f4bb77','#e9a967','#f8c384'][(p+i)%3];c.fillRect(a+1,t+1,unit-1,unit/3-2)
          c.fillStyle='#ffe4ac';c.fillRect(a+2,t+1,unit-3,2)
          dot(a+19,t+11,12,1.6,'#a8663738')
        }
      }
      const a=x(room.mid)*unit+32,b=y(room.mid)*unit+32
      for(const [r,col] of [[88,'#6d3024'],[85,'#b95740'],[78,'#f7d296'],[74,'#b15039']]){
        c.fillStyle=col;c.beginPath();c.roundRect(a-r,b-r,2*r,2*r,16);c.fill()
      }
      for(let i=0;i<8;i++){
        const t=i*Math.PI/4
        dot(a+Math.cos(t)*38,b+Math.sin(t)*38,8,16,'#f1ad6e',t+Math.PI/2)
      }
      dot(a,b,17,17,'#ffc66f')
    }
    if(g.shop){
      const room=g.rooms[g.shop.room]
      for(const p of room.cells){
        const a=x(p)*unit,b=y(p)*unit
        for(let i=0;i<3;i++){
          const t=b+i*unit/3
          c.fillStyle='#8c4a26';c.fillRect(a,t,unit,unit/3+1)
          c.fillStyle=['#eab06a','#dfa15c','#f0b975'][(p+i)%3];c.fillRect(a+1,t+1,unit-1,unit/3-2)
          c.fillStyle='#ffe1a3';c.fillRect(a+2,t+1,unit-3,2)
        }
      }
      // Merchant carpet (売り場エリア) with crisp golden border.
      const xs=g.shop.carpet.map(x),ys=g.shop.carpet.map(y)
      const l=Math.min(...xs)*unit+4,t=Math.min(...ys)*unit+4
      const w=(Math.max(...xs)-Math.min(...xs)+1)*unit-8,h=(Math.max(...ys)-Math.min(...ys)+1)*unit-8
      for(const [pad,col,rad] of [[0,'#6e2324',14],[3,'#c4443c',12],[9,'#f8d580',9],[13,'#b63733',7]]){
        c.fillStyle=col;c.beginPath();c.roundRect(l+pad,t+pad,w-pad*2,h-pad*2,rad);c.fill()
      }
      for(const p of g.shop.carpet){
        const cx=x(p)*unit+unit/2,cy=y(p)*unit+unit/2
        c.fillStyle='#f8d58026'
        c.beginPath();c.moveTo(cx,cy-12);c.lineTo(cx+12,cy);c.lineTo(cx,cy+12);c.lineTo(cx-12,cy);c.closePath();c.fill()
      }
    }
    if(g.travel&&g.rooms[g.travel.room]){
      const room=g.rooms[g.travel.room]
      const cx=x(room.mid)*unit+unit/2,cy=y(room.mid)*unit+unit/2
      dot(cx,cy,96,76,'#2458732a')
      dot(cx,cy,78,60,'#7bd6ff2e')
      dot(cx,cy,56,44,'#fff4be32')
    }
    return layer
  }
  let layout,ground,usedSnow=false,usedRuin=false,cachedVer=-1
  function landscape(g,img,snowImg,ruinImg){
    if(!img.naturalWidth)return null
    const wantSnow=!!(g.def.snow&&snowImg?.naturalWidth)
    const wantRuin=!!(g.def.ruin&&ruinImg?.naturalWidth)
    const ver=g.terrainVersion||0
    if(layout!==g.tiles||usedSnow!==wantSnow||usedRuin!==wantRuin||cachedVer!==ver){
      ground=bake(g,img,snowImg,ruinImg,ground)
      layout=g.tiles
      usedSnow=wantSnow
      usedRuin=wantRuin
      cachedVer=ver
    }
    return ground
  }
  Mochi.landscape=landscape
})()
