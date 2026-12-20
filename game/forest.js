'use strict'
// Layered woodland illustration, drawn once at the viewport aspect ratio.
;(() => {
  const canvas=document.querySelector('#forest'),c=canvas.getContext('2d')
  function paint(){
    let seed=184
    const r=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
    const color=a=>a[Math.floor(r()*a.length)]
    const h=900,w=h*innerWidth/innerHeight
    canvas.width=w*1.5;canvas.height=h*1.5
    c.scale(1.5,1.5);c.translate(w/2,0)
    function grad(y,h,...colors){
      const g=c.createLinearGradient(0,y,0,y+h)
      colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
      return g
    }
    function rect(x,y,a,b,f,k=0){
      c.fillStyle=f;c.beginPath();c.roundRect(x,y,a,b,k);c.fill()
    }
    function oval(x,y,a,b,f,t=0){
      c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,t,0,Math.PI*2);c.fill()
    }
    function path(d,f){
      c.fillStyle=f;c.fill(new Path2D(d))
    }
    function flower(x,y,s,f){
      for(let i=0;i<5;i++)oval(x+s*Math.sin(i*1.257),y+s*Math.cos(i*1.257),s*.78,s,f,-i*1.257)
      oval(x,y,s*.67,s*.65,'#ffbd4d')
    }
    function bush(x,y,s,pal){
      oval(x,y,s,s*.78,pal[0])
      for(let i=0;i<30;i++){
        const a=Math.PI*r(),k=s*r()
        oval(x+Math.cos(a)*k,y-Math.sin(a)*k,s*(.12+r()*.25),s*(.18+r()*.2),color(pal),1-r()*2)
      }
      for(let i=0;i<18;i++)oval(x+(r()-.5)*s*1.7,y-r()*s,s*.09,s*.035,'#fff5b040',r()*3)
    }
    function sprig(x,y,s,angle,pal){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
      rect(-1,-65,2,67,pal[0])
      for(let j=0;j<4;j++)for(const side of [-1,1])
        oval(10*side,-12-j*13,8,15,color(pal),side*.85)
      oval(0,-67,8,14,pal[1]);c.restore()
    }
    const mint=['#6cbf94','#8ad2a0','#aadfa3','#c6e6a0']
    const green=['#399778','#5db57b','#83c568','#98d36b']
    const deep=['#175f5c','#237b69','#2c8965','#4cac68']
    const fg=['#164d50','#17675d','#25806b','#479760']
    rect(-w/2,0,w,h,grad(0,670,'#76d3cc','#ffefaf','#fff3bd'))
    for(let i=0;i<200;i++){
      const x=(r()-.5)*w
      rect(x,-50,r()*25+4,650,'#50968918')
      oval(x,r()*520,r()*37+6,r()*50+5,'#fff9c32c')
    }
    for(let i=0;i<3;i++)for(let x=-w/2;x<w/2+150;x+=50+r()*70){
      if(Math.abs(x)>w*.23*i)bush(x,440+i*63+r()*120,70+r()*130,[mint,green,deep][i])
    }
    rect(-w/2,570,w,330,grad(570,340,'#b7d977','#ddec8c','#5ead69'))
    oval(0,820,Math.max(w*.39,360),254,grad(565,420,'#ffe19a','#ffefbc','#e8ad63'))
    for(let i=0;i<400;i++){
      const x=(r()-.5)*w,y=r()*320+575
      oval(x,y,3+r()*36,2+r()*5,color(['#fff7b950','#fffcd460','#a688481c']))
    }
    // Weathered gateway and steps behind the cast.
    c.save();c.translate(0,570)
    const scale=Math.min(1,w/720);c.scale(scale,scale)
    rect(-246,-345,492,355,grad(-345,340,'#297270','#183b4c','#418b83'),[236,236,0,0])
    for(let i=0;i<6;i++){
      rect(-174-i*19,-72+i*19,348+i*38,26,'#598e80',5)
      rect(-174-i*19,-72+i*19,348+i*38,10,'#b6d29c',5)
    }
    function stone(x,y,a,b){
      rect(x,y+5,a,b,'#44756b',10)
      rect(x,y,a,b,grad(y,b,'#ebdda0','#91b584','#6e9980'),10)
      rect(x+5,y+3,a-10,6,'#fff2b4a0',4)
      for(let j=0;j<6;j++)oval(x+8+r()*(a-16),y+8+r()*(b-16),r()*4+1,r()*4+1,'#48675238')
    }
    for(const side of [-1,1]){
      for(let j=0;j<4;j++)stone(240*side-53,-180+49*j,106,46)
      stone(240*side-66,-182,132,27)
      stone(240*side-66,-9,132,42)
    }
    for(let i=-5;i<=5;i++){
      c.save();c.translate(0,-160);c.rotate(i*.285)
      stone(-34,-294,68,109);c.restore()
    }
    for(let i=0;i<18;i++){
      const a=r()*3.14;bush(268*Math.cos(a),-140-278*Math.sin(a),27+r()*39,green)
    }
    for(let i=0;i<18;i++)oval(r()*360-180,-r()*170,2,3,'#fff8a5')
    c.restore()
    // Framing trunks, hanging vines, leafy edges.
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      const x=w*.45
      c.save();c.translate(x,0);c.scale(Math.min(1,w/1000),1)
      path('M-106 0 Q-5 300 -113 534 Q-144 590 -248 649 Q-144 641 -80 617 L-116 651 Q20 627 147 636 L150 0Z',grad(10,630,'#3d7161','#704f45','#ac7346'))
      path('M-104 0 Q-5 300 -113 534 L-156 602 Q-46 548 -35 338 Q0 225 -54 0Z','#d5985659')
      path('M47 0 Q-13 300 18 526 L-29 632 Q55 577 61 506Z','#533f394d')
      c.restore()
      for(let j=0;j<9;j++)bush(x+(r()-.5)*w*.18,610+r()*130,50+100*r(),green)
      for(let j=0;j<4;j++){
        const ax=w*(.22+r()*.2),l=140+r()*270
        rect(ax,0,3,l,'#53946a')
        for(let k=0;k<l;k+=24)oval(ax+(k%48?8:-8),k,8,16,color(green),k%48?-.6:.6)
        if(j%2===0)flower(ax,l,7,'#ffdf91')
      }
      for(let j=0;j<20;j++)bush(r()*w*.56,-80+130*r(),50+110*r(),j%3?green:deep)
      for(let i=0;i<32;i++){
        const k=r();bush(w*(.23+.31*k),945-210*k+r()*70,42+90*r(),k>.6?deep:green)
      }
      for(let i=0;i<30;i++){
        const k=r(),y=923-160*k+r()*120
        sprig(w*(.22+.28*k),y,.4+1.1*r(),r()*2-1,i%2?fg:green)
      }
      for(let i=0;i<42;i++){
        const k=r();flower(w*(.24+.27*k),917-k*166+r()*116,3+r()*7,color(['#fff9ce','#ff9e79','#ffdc67','#fffce5']))
      }
      for(let i=0;i<3;i++){
        c.save();c.translate(w*(.33+i*.042),810+i*10);c.rotate(.3-i*.36);let f=(i===1?1:.6)*Math.min(w/1000,1);c.scale(f,f)
        rect(-15,-42,30,57,'#ffedb5',10)
        rect(-49,-85,98,58,grad(-85,58,'#ffab51','#e95e40'),[60,60,18,18])
        oval(-19,-65,11,7,'#ffedc8',-.6);oval(18,-55,10,8,'#ffedc8')
        c.restore()
      }
      c.restore()
    }
    for(let i=0;i<110;i++){
      const x=w*(r()-.5),y=r()*850,s=r()*4+1
      oval(x,y,s*2,s*2,'#fffdb625');oval(x,y,s,s,'#fff9b59e')
      if(r()<.16){oval(x,y,2,11,'#fffcd9');oval(x,y,8,2,'#fffcd9')}
    }
    const sun=c.createRadialGradient(-w*.2,0,0,-w*.2,0,w*.58)
    sun.addColorStop(0,'#fffcb092');sun.addColorStop(1,'#fffcb000')
    rect(-w/2,0,w,h,sun)
  }
  paint()
  let timeout
  addEventListener('resize',()=>{clearTimeout(timeout);timeout=setTimeout(paint,120)})
})()
