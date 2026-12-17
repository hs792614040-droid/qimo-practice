// A pop-up landscape. Coordinates in book space are measured up from the spine.
// Expensive illustration details are painted once, then lifted on separate hinges.
const introDuration=3.03
function folioScene(root) {
  const canvas=root.querySelector('canvas')
  const screen=canvas.getContext('2d',{alpha:false})
  if(!screen) return null
  let c=screen
  const title=root.querySelector('strong'),skip=root.querySelector('.skip')
  const glyphs=Array.from(title.textContent,ch=>{
    const g=document.createElement('span')
    g.textContent=ch
    return g
  })
  title.replaceChildren(...glyphs)
  const {sin,cos,PI,min,max,abs,pow,sqrt,exp}=Math, tau=PI*2
  const dark=document.documentElement.dataset.theme==='dark'
  const clamp=x=>min(1,max(0,x))
  const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
  const out=(a,b,x)=>1-(1-clamp((x-a)/(b-a)))**3
  let seed=271
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  const field=n=>Array.from({length:n},()=>[rand(),rand(),rand(),rand()])
  const stars=field(355),embers=field(145),dust=field(118),rays=field(48)
  const warm='#ffb749',ice='#4beaf3',pearl='#fff8d9'
  let w,h,unit,top,font,height,sky,layers,skyPlate,ratio,limit=2
  function ramp(g,colors){
    for(let i=0;i<colors.length;i++) g.addColorStop(i/(colors.length-1),colors[i])
    return g
  }
  function gradient(x,y,X,Y,...colors){return ramp(c.createLinearGradient(x,y,X,Y),colors)}
  function line(points,color,size=1,fill=false){
    c.beginPath()
    for(const v of points)c.lineTo(...v)
    if(fill){c.closePath();c.fillStyle=color;c.fill()}
    else {c.strokeStyle=color;c.lineWidth=size;c.stroke()}
  }
  const shape=(points,color)=>line(points,color,1,true)
  function oval(x,y,a,b,color,width=0,from=0,to=tau){
    c.beginPath()
    c.ellipse(x,y,a,b,0,from,to)
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    else {c.fillStyle=color;c.fill()}
  }
  function cache(width,height,res,draw){
    const image=document.createElement('canvas')
    image.width=Math.ceil(width*res)
    image.height=Math.ceil(height*res)
    const prior=c
    c=image.getContext('2d')
    c.scale(image.width/width,image.height/height)
    draw()
    c=prior
    return image
  }
  // Pre-multiplied light sprites avoid expensive full-screen blurs on phones.
  const lights=new Map()
  function glow(x,y,a,b,col,p){
    if(p<=.002||a<.1||b<.1)return
    if(!lights.has(col))lights.set(col,cache(160,160,1,()=>{
      c.fillStyle=ramp(c.createRadialGradient(80,80,0,80,80,80),
        [col,col+'9d',col+'44',col+'0f',col+'00'])
      c.fillRect(0,0,160,160)
    }))
    const opacity=c.globalAlpha
    c.globalAlpha=opacity*min(1,p)
    c.drawImage(lights.get(col),x-a,y-b,2*a,2*b)
    c.globalAlpha=opacity
  }
  function flare(x,y,size,col=pearl){
    c.beginPath()
    c.moveTo(x,y+size)
    for(let j=0;j<4;j++){
      const a=j*PI/2,dx=cos(a)*size,dy=sin(a)*size
      c.quadraticCurveTo(x+.115*(dx+dy),y+.115*(dx-dy),x+dx,y-dy)
    }
    c.fillStyle=col
    c.fill()
  }
  function atmosphere(){
    c.fillStyle=gradient(0,0,0,h,'#030a1d','#081831','#0c2c45','#071831','#040c20')
    c.fillRect(0,0,w,h)
    glow(w*.49,h*.52,w*.62,h*.62,'#165971',.56)
    // The edge of each ribbon changes height along its length. Sample the
    // light falloff in columns to avoid banding from stacked transparent paths.
    const veil=cache(600,480,1,()=>{
      const pixels=c.createImageData(600,480)
      for(let i=0;i<600;i++){
        const x=i/600
        const arc=.19+.32*x+.081*sin(10*x-.85)+.033*sin(16*x)
        const arc2=.31+.114*sin(8*x-1)+.045*cos(15*x)
        const grain=.8+.16*rand()+.04*sin(i*.34)
        for(let j=0;j<480;j++){
          const y=j/480, d=arc-y,e=arc2-y
          const f=exp(-abs(d)*(d>0?8:43))*(.6+.4*cos(10*x-1))
          const k=exp(-abs(e)*(e>0?6:48))*(.5-.48*cos(9*x-1))
          const idx=(600*j+i)*4,alpha=(f+k)*110
          pixels.data[idx]=23
          pixels.data[idx+1]=(f*238+k*128)/(f+k)
          pixels.data[idx+2]=239
          pixels.data[idx+3]=alpha*grain*min(1,y*12)
        }
      }
      c.putImageData(pixels,0,0)
    })
    c.drawImage(veil,0,0,w,h)
    glow(w*.83,h*.33,w*.43,h*.4,'#435596',.44)
    for(let i=0;i<4200;i++){
      const x=rand()*w,y=rand()*h
      c.fillStyle=i%7?'#daeaff15':'#c5faff30'
      c.fillRect(x,y,.3+.48*rand(),.4+.65*rand())
    }
  }
  function cosmos(t,light){
    const drift=.02*t
    c.drawImage(sky,-drift*w/2,-drift*h/2,w*(1+drift),h*(1+drift))
    const u=max(.68,unit)
    glow(w*.5,top-180*unit,w*.58,h*.59,dark?'#1283a1':'#179798',.12+light*.22)
    // Distant falling stars cross the empty part of the sky as the pages open.
    for (const [delay,x0,y0] of [[-.12,.89,.02],[.16,.59,-.03],[.34,1.1,.2]]){
      const a=clamp((t-delay)/.94)
      if(a===0||a===1)continue
      const x=(x0-a*.45)*w,y=(y0+a*.36)*h
      const end=[x+w*.15,y-h*.12]
      c.globalAlpha=sin(PI*a)**2*.78
      line([[x,y],end],gradient(x,y,...end,'#ffffff','#79faf200'),1.4*u)
      glow(x,y,22*u,22*u,ice,.63)
      flare(x,y,4.5*u)
    }
    for(const [a,b,z,k] of stars){
      const x=a*w+(a-.5)*t*7*u,y=b*h-t*(1+6*k)*u
      const p=.5+.48*sin(1+z*11+t*(2+4*k)),s=u*(.5+z*1.2)
      c.globalAlpha=(.22+p*.78)*(1-.48*light)
      if(k>.94){
        glow(x,y,14*s,14*s,k>.97?warm:ice,.35)
        flare(x,y,(2+3*p)*s,k>.97?pearl:'#dcffff')
      } else {
        c.fillStyle=b<.42?'#d9fff9':'#ffe2a0'
        c.fillRect(x,y,s,s)
      }
    }
    c.globalAlpha=1
  }

  // Each cross section follows the curling edge of a leaf. The binding moves
  // very little while the outer corners sweep a longer arc into the light.
  function leaf(side,angle,lift,depth,span,camber,bend=0){
    const co=cos(angle),si=sin(angle)
    return (u,v)=>{
      const perspective=1-.205*v
      const x=u*span
      const a=camber*(sin(u*PI)*(.97+.38*cos(u*PI))+u*.31)+bend*sin(u*PI+.12*v)
      const y=a+lift
      return [side*(x*co-y*si)*perspective,depth*v+(x*si+y*co)*perspective]
    }
  }
  function edge(p,v,a=0,b=1,n=18){
    const points=[]
    for(let j=0;j<=n;j++)points.push(p(a+(b-a)*j/n,v))
    return points
  }
  function sheet(p,colors,border){
    const a=edge(p,0),b=edge(p,1,1,0)
    shape([...a,...b],gradient(...p(0,.5),...p(1,.5),...colors))
    line([...a,b[0]],border,1.2)
  }
  function binding(side,angle,t){
    const cover=leaf(side,angle,-46,160,419,46)
    const bottom=leaf(side,angle,-57,160,420,46)
    const coverShade=gradient(...bottom(0,.5),...bottom(1,.5),'#10203f','#336b81','#1d5074','#0c263e','#40747a')
    const lip=[...edge(bottom,0),bottom(1,1),cover(1,1),...edge(cover,0,1,0)]
    shape(lip,coverShade)
    line(lip.slice(0,20),'#61d5ca',1.4)
    line(edge(bottom,0),'#ffce7f',1)
    sheet(cover,['#113552','#237489','#18486b','#0d3650','#2c7d88'],'#fff2bc')
    line(edge(cover,.038,.06,.976).concat([cover(.976,.96)]),'#ebc179',2)
    const block=leaf(side,angle,-39,155,398,46)
    const rim=leaf(side,angle,-8,155,398,48)
    shape([...edge(block,0),block(1,1),rim(1,1),...edge(rim,0,1,0)],
      gradient(...rim(0,0),...rim(1,0),'#6f3d35','#dc995a','#fff0a8','#c67f50','#ffe5a2','#cc8a4e'))
    for(let i=0;i<9;i++){
      const p=leaf(side,angle,-38+3.6*i,155,398+i%2,46+.36*i)
      line(edge(p,0).concat([p(1,1)]),i%2?'#fff4bd97':'#79362260',1)
    }
    for(let j=0;j<6;j++){
      const wing=angle+(j*j*.0019+.009*j)*(.4+.6*(1-ease(.43,1.22,t)))
      const p=leaf(side,wing,-9+j*1.9,155,399-j,47+j*.9)
      sheet(p,['#875234','#ffcc78','#fff1bd','#f2c280','#ffeda9'],'#fff4bc')
    }
    const face=leaf(side,angle+.044,0,155,395,55)
    sheet(face,['#dd9347','#ffe59c','#fffbd8','#fff5cb','#ffdc8e','#fff5c5','#e8bb6e'],'#ffffde')
    line(edge(face,.06,.04,.958).concat([face(.958,.916)]),'#ba783f8c',1.35)
    // Fine engraved rules follow the curvature of the paper.
    for(let j=0;j<8;j++){
      const v=.13+j*.084
      line(edge(face,v,.18,.46),'#a44a3133',1.1)
      line(edge(face,v,.51,j%4===3?.82:.90),'#b562363d',1.1)
    }
    line(edge(face,0),'#fffcdc',2.4)
    if(side===1){
      const [x,y]=face(.48,0)
      const drift=sin(t*3)*7
      c.beginPath()
      c.moveTo(x,y)
      c.bezierCurveTo(x+15,y-23,x-4,y-72,x+8+drift,y-104)
      c.lineTo(x+24+drift,y-89); c.lineTo(x+41+drift,y-101)
      c.bezierCurveTo(x+26,y-46,x+47,y-18,x+29,y)
      c.closePath()
      c.fillStyle=gradient(x,y,x,y-105,'#ffcd74','#da5a36','#9a2c23','#e76335')
      c.fill()
      c.lineWidth=1;c.strokeStyle='#ffcf91';c.stroke()
    }
  }
  function book(t){
    const open=out(-.02,1.13,t)
    const angle=(1-open)*1.03
    // Rounded spine between the two cover boards, with a thin gold inlay.
    const radius=58*sin(angle)+.08
    if(radius>2)oval(0,-48*cos(angle),radius,15,'#193956')
    if(radius>2)oval(0,-49*cos(angle),radius,13,'#ffd797',1.5,PI,tau)
    shape([[-radius,-48*cos(angle)],[0,68],[radius,-48*cos(angle)]],
      gradient(-radius,0,radius,0,'#f2b56d','#ffeeb8','#a96338','#ffdb8f'))
    for(const side of [-1,1])binding(side,angle,t)
    // A fan of individual sheets turns in sequence from right to left.
    for(let i=0;i<7;i++){
      const p=ease(-.39+i*.092,.44+i*.091,t)
      if(p<=0||p>=1)continue
      const k=sin(PI*p)
      const a=angle+.04+p*(PI-.08-angle*2)
      const curl=leaf(1,a,0,151,390-32*k,52*cos(p*PI),-60*k)
      const page=(u,v)=>{
        const [x,y]=curl(u,v)
        return [x-94*k*u*v,y+18*k*sin(PI*u)*v]
      }
      sheet(page,p<.5?['#ffc765','#fff4b0','#fffae6','#fff1b9']:['#c67632','#ffc963','#fff6bd','#ffe7a1'],'#fff8cb')
      for(let j=1;j<6;j++)line(edge(page,j*.15,.22,.86),'#c67a3e4a',1)
    }
    glow(0,21,128,96,warm,.55)
    glow(0,7,28,27,pearl,.76)
  }

  // Sky, paper-cut ridges and a valley with a winding stream. A fixed seed
  // keeps individual trees in place when the viewport changes orientation.
  function sunrise(){
    c.save()
    c.beginPath(); c.arc(0,104,239,0,tau); c.clip()
    c.fillStyle=gradient(0,8,0,346,'#ffb250','#ffe299','#ffae64','#d58669','#616a89','#173d60','#0b2446')
    c.fillRect(-240,0,480,348)
    for(const [a,b,z] of rays){
      const angle=.06+a*(PI-.12)
      const p=k=>[cos(angle+k)*285,100+sin(angle+k)*285]
      shape([[0,100],p(-b*.03),p(b*.06)],gradient(0,128,0,320,'#fff9b922','#ffd57900'))
    }
    glow(0,131,253,215,'#ffb341',.92)
    for(let i=0;i<34;i++){
      const x=(rand()-.5)*500,y=110+rand()*159,len=6+rand()*97
      const streak=gradient(x-len,y,x+len,y,'#ffe9b200','#ffdb91ab','#ffeeab00')
      oval(x,y,len,.6+rand()*2.1,streak)
    }
    c.restore()
  }
  function pine(x,y,s,col,lit){
    c.beginPath();c.moveTo(x,y+s)
    for(const sign of [1,-1]){
      for(let i=1;i<=7;i++){
        const k=sign===1?i:8-i, a=s*k*.031*sign
        c.lineTo(x+a*(.89+.35*rand()),y+s*(1-k*.125))
        c.lineTo(x+a*.46,y+s*(1-k*.125+.057*sign))
      }
      if(sign===1){c.lineTo(x+s*.028,y);c.lineTo(x-s*.028,y)}
    }
    c.closePath();c.fillStyle=col;c.fill()
    if(lit){
      const dx=x>0?-1:1
      for(let i=2;i<8;i++){
        const a=i*.027*s*dx,b=y+s*(1-i*.125)
        shape([[x+a*.23,b+.12*s],[x+a,b],[x+a*.4,b+.04*s]],'#ffe7a883')
      }
    }
  }
  function ridge(points,base,edgeColor,shade,trees=0,snow=false){
    const outline=[]
    function segment(a,b,count){
      if(count===0){outline.push(a);return}
      const m=[(a[0]+b[0])*.5,(a[1]+b[1])*.5+(rand()-.5)*min(15,(b[0]-a[0])*.27)]
      segment(a,m,count-1);segment(m,b,count-1)
    }
    points.slice(1).forEach((b,i)=>segment(points[i],b,4))
    outline.push(points.at(-1))
    const topY=max(...points.map(p=>p[1]))
    const polygon=[[points[0][0],0],...outline,[points.at(-1)[0],0]]
    shape(polygon,gradient(0,0,0,topY,base,shade,edgeColor))
    c.save();c.clip()
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i], [u,v]=points[i-1], bright=x>0?z>v:z<v
      const rock=outline.slice((i-1)*16,i*16+1)
      const foot=[(u+x)*.5+(x>0?-1:1)*(30+rand()*54),0]
      shape([...rock,foot],bright?'#ffe19537':'#062b4b42')
      if(!trees){
        for(let j=0;j<16;j++){
          const [a,b]=rock[j], [cx,cy]=rock[j+1]
          const p=rand()*.68
          shape([[a,b],[cx,cy],[a+(foot[0]-a)*p,b*(1-p)]],bright?'#ffd98439':'#07185229')
          if(snow&&b>topY*.62){
            const k=pow((b-topY*.62)/(topY*.38),.62)*(.07+rand()*.25)
            shape([[a,b],[cx,cy],[a+(foot[0]-a)*k,b*(1-k)]],bright?'#fff3c1':'#ffdaa369')
          }
        }
      }
    }
    c.restore()
    line(outline,trees?'#ffd88a8e':'#ffdeb8',trees?1.25:1.7)
    if(trees){
      for(let j=1;j<outline.length-1;j++){
        const [x,z]=outline[j]
        if(z<12)continue
        const s=trees*(.2+.8*rand())*min(1,abs(x)/165)
        pine(x,z-4,s,j%2?edgeColor:shade,j%5===1)
      }
    }
  }
  function peaks(){
    ridge([[-254,0],[-225,107],[-196,166],[-181,141],[-134,208],[-92,151],[-70,166],[-46,142],[-14,115],[35,137],[62,129],[108,177],[136,153],[188,213],[260,0]],'#ffbf74','#b66f65','#de8c6a',0,true)
    ridge([[-296,0],[-259,121],[-241,156],[-210,149],[-172,228],[-145,181],[-125,188],[-79,131],[-39,105],[-20,67],[38,110],[57,103],[104,165],[135,144],[178,226],[217,171],[246,186],[286,65],[292,0]],'#ffc775','#68668a','#8f6c77',0,true)
  }
  function pines(){
    ridge([[-319,0],[-297,72],[-260,104],[-229,179],[-210,162],[-190,153],[-137,112],[-109,120],[-44,74],[4,50],[49,86],[81,80],[143,109],[161,133],[186,123],[226,159],[272,104],[308,40],[315,0]],'#ffa759','#125274','#286181',0,true)
    ridge([[-328,0],[-304,37],[-246,117],[-205,121],[-140,96],[-82,51],[-58,55],[-4,28],[85,72],[129,68],[161,81],[213,111],[266,89],[332,0]],'#388d94','#0b4c5e','#0c6371',32)
    glow(0,70,198,88,'#ffbb59',.7)
  }
  function valley(){
    const water=gradient(0,0,0,55,'#3ee3e0','#ffcb78','#fffed2')
    shape([[-92,0],[-62,52],[0,58],[68,52],[104,0]],water)
    for(let sign of [-1,1]){
      c.save();c.scale(sign,1)
      const outline=Array.from({length:50},(_,i)=>{
        const v=i/49
        return [9+v*34+sign*(sin(v*10)*16+4-v*4),56*(1-v)]
      })
      const side=[[360,0],[312,35],[271,79],[224,84],[179,54],[147,64],[100,55],...outline]
      shape(side,gradient(0,0,0,84,'#071b3d','#0b374d','#145166'))
      line(side.slice(6),'#fff1ac',1.65)
      for(let i=0;i<99;i++){
        const x=58+rand()*270
        const z=5+sin((x-54)*PI/288)*35
        const s=8+rand()*34+rand()*x*.15
        pine(x,z,s,i%2?'#092e46':'#0b4654',i%3===1)
      }
      for(const [x,y,s] of [[154,14,78],[183,17,103],[222,23,86],[251,28,132],[293,13,107],[325,4,84]]){
        pine(x,y,s*(.84+rand()*.34),'#062034',true)
      }
      c.restore()
    }
  }
  function resize(){
    const rescale=w===root.clientWidth && h===root.clientHeight
    w=max(root.clientWidth,1);h=max(root.clientHeight,1)
    ratio=min(limit,devicePixelRatio||1,sqrt(1820000/(w*h)))
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    if(rescale)return
    unit=min(w/953,h/862)
    const portrait=ease(.85,1.96,h/w)
    height=1+portrait*.26
    top=h*(.81-.128*portrait)
    font=min(w*.139,h*.078,85)
    title.style.fontSize=font+'px'
    title.style.top=(top-max(552*unit,unit*(116+height*370)+font*1.42)-portrait*.047*h)+'px'
    seed=719
    sky=cache(w,h,min(ratio,1),atmosphere)
    const dpi=min(2.4,unit*ratio*height*1.36)
    skyPlate=cache(480,346,dpi,()=>{c.translate(240,0);sunrise()})
    layers=[peaks,pines,valley].map((draw,i)=>{
      const H=[245,203,186][i]
      return {H,image:cache(724,H,dpi,()=>{c.translate(362,0);draw()})}
    })
  }

  function dial(t){
    const k=out(.37,1.75,t)
    if(k<=0)return
    const y=104*height
    const r=252+(height-1)*255
    c.save(); c.translate(0,y)
    for(const dir of [-1,1]){
      c.save()
      c.scale(dir,1)
      const a=PI/2*(1-k)
      oval(0,0,r,r,'#ffdf9aaa',1.3,a,PI/2)
      oval(0,0,r+10,r+10,'#fff6b853',.85,a,PI/2)
      const x=r*cos(a),z=r*sin(a)
      glow(x,z,48,48,warm,1-k*.7)
      flare(x,z,6+9*(1-k))
      for(let j=1;j<25;j++){
        const f=j*PI/50
        if(f<a)continue
        const len=j%5===0?9:3
        line([[(r+14)*cos(f),(r+14)*sin(f)],[(r+14+len)*cos(f),(r+14+len)*sin(f)]],'#ffe39a99',1.3)
      }
      c.restore()
    }
    c.restore()
  }
  function sun(t){
    const day=out(.37,1.59,t), y=(48+day*115)*height
    if(!day)return
    const r=72*sqrt(day)
    glow(0,y,322,220,'#fca949',.78)
    glow(0,y,1.84*r,1.84*r,'#fff5a6',1)
    oval(0,y,r,r,gradient(0,y-r,0,y+r,'#ffb558','#fff7bc','#fffef0'))
    oval(0,y,r+8,r+8,'#ffffcf98',1.25)
    glow(-5,y,273,3,'#fffebf',.65)
  }
  function stream(t){
    const f=out(.95,1.76,t)
    if(!f)return
    c.save()
    c.translate(0,-5)
    c.globalAlpha=f
    // The reflection runs along the centre fold and dissolves into the paper.
    const bed=gradient(0,0,0,-83,'#41e0df','#45c6caad','#a7fff148','#fff5b300')
    c.beginPath()
    c.moveTo(-51,1);c.bezierCurveTo(-36,-24,-3,-21,-14,-49)
    c.quadraticCurveTo(-17,-73,0,-86)
    c.bezierCurveTo(-4,-47,55,-37,34,1)
    c.closePath();c.fillStyle=bed;c.fill()
    for(const [a,z,b,k] of dust){
      const d=(a+t*.13)%1
      const y=(1-d)*55*height
      const x=sin(d*10)*16+4*(1-d)+(z-.5)*(13+d*58)
      const pulse=sin(PI*(b*2+t))**2
      const len=(k+.3)*(1+6*d)
      c.globalAlpha=f*(.22+.72*pulse)
      line([[x-len,y],[x+len,y]],'#fffdda',1.3)
      if(d>.86 && k>.76) flare(x,y,4*pulse)
    }
    for(const [z,a,b] of rays){
      const d=(z+t*.61)%1
      const x=sin(d*4-2)*9+(a-.5)*(56-44*d),y=-d*82
      c.globalAlpha=f*(1-d)
      line([[x-2,y],[x+1,y+6*b]],'#fffcc0',1.2)
      if(b>.58)flare(x,y,b*3.6)
    }
    c.restore()
  }
  function swallows(t){
    c.save()
    for(const [i,a,b,z] of [[0,0,0,1],[1,-40,19,.74],[2,-55,-8,.65],[3,36,25,.68],[4,74,39,.5]]){
      const x=-163+79*t+a, y=(125+b+32*t+12*sin(t*2+i))*height
      const wing=sin(t*9+i)*8
      c.save()
      c.translate(x,y);c.scale(z*1.3,z*1.3)
      c.rotate(.29+.18*sin(i+t*4))
      c.fillStyle='#4a2b34'
      c.beginPath()
      c.moveTo(-9,wing)
      c.quadraticCurveTo(-3,wing*.63,0,-.6)
      c.quadraticCurveTo(4,wing*.8,10,wing+1)
      c.quadraticCurveTo(5,wing*.2,0,-3)
      c.quadraticCurveTo(-6,wing*.25,-9,wing)
      c.fill()
      c.restore()
    }
    c.restore()
  }
  function story(t){
    if(t<.34)return
    const p=out(.34,1.53,t)
    c.save()
    c.translate(0,98)
    c.globalAlpha=p
    c.drawImage(skyPlate,-240*height,0,480*height,346*height*p)
    dial(t)
    sun(t)
    if(t>.96)swallows(t)
    for(const [i,layer] of layers.entries()){
      const phase=ease(.38+i*.115,1.29+i*.135,t)
      const angle=phase*PI/2
      const lift=sin(angle)
      if(lift<.003)continue
      c.save()
      // The ridges pivot on successively nearer folds of the page.
      c.translate(0,21-i*13)
      c.scale(.60+.4*openWidth(t),height*lift)
      c.globalAlpha=clamp(phase*3)
      c.drawImage(layer.image,-362,0,724,layer.H)
      c.restore()
    }
    stream(t)
    const burst=exp(-((t-1.16)**2)/.068)
    glow(0,77*height,180,87,'#ffb745',.52+burst*.48)
    glow(0,86*height,340,3.5,'#ffffbc',burst*.9)
    glow(0,8,264,30,'#ffab44',.49)
    glow(0,-5,185,12,'#fff9bb',.62)
    for(const sign of [1,-1])glow(sign*218,-4,171,13,'#ffd579',.55)
    c.restore()
  }
  function openWidth(t){return out(.08,1.12,t)}

  // Light trails wrap behind the book and reappear in front of the binding.
  function orbit(t,front){
    const p=clamp((t+.1)/1.62), life=1-ease(1.04,1.74,t)
    if(!life)return
    const head=p*(1.36-.36*p)
    for(const side of [1,-1]){
      const col=side===1?warm:ice
      function point(k,spread=0){
        const a=k*tau*1.11-2.36
        const radius=635-120*k-439*ease(.65,1,k)
        return [side*radius*cos(a),95+sin(a)*(136-85*k)+side*radius*cos(a)*.17+210*k*k+spread*sin(PI*k),sin(a)<0]
      }
      for(const lane of [0,-11,8]){
        for(let i=0;i<48;i++){
          const k=head-i*.009
          const [x,y,near]=point(k,lane)
          if(k<0||near!==front)continue
          const [x2,y2]=point(k-.0095,lane)
          const intensity=life*(1-i/48)**2
          c.globalAlpha=intensity*(lane?.57:.99)
          line([[x,y],[x2,y2]],lane?col:pearl,lane?1.4:2.8)
          if(!lane)glow(x,y,34,27,col,.36)
        }
      }
      for(const [a,b,z,k] of dust){
        const pct=head-a*.44
        const [x,y,near]=point(pct)
        if(near!==front||pct<0)continue
        c.globalAlpha=life*(1-a)
        flare(x+a*(k-.5)*111,y+a*(b-.5)*150,z*5+1,b>.5?col:pearl)
      }
      c.globalAlpha=1
      const [x,y,near]=point(head)
      if(near===front){
        glow(x,y,90,75,col,life)
        glow(x,y,22,22,pearl,life)
        flare(x,y,life*21)
      }
    }
  }
  function sparks(t){
    for(const [a,b,z,d] of embers){
      const age=(z+t*(.17+.11*b))%1
      const x=(a-.5)*(560+670*age)+sin(t*2+b*18)*age*47
      const y=age*(185+470*b)-26+38*cos(10*a+3*t)
      if(abs(x)<142 && y>190)continue
      const life=sin(PI*age)**1.5
      const r=(.8+2.4*d)*(.93+sin(t*5+b*45)*.44)
      const color=a>.5?'#89ffef':'#ffbc5b'
      c.globalAlpha=life
      if(z>.68)glow(x,y,6*r,6*r,color,.59)
      if(d>.83)flare(x,y,r*1.9,pearl)
      else oval(x,y,r*.57,r*.57,z>.5?color:pearl)
    }
    c.globalAlpha=1
  }
  function lettering(t){
    const y=parseFloat(title.style.top)
    glyphs.forEach((g,i)=>{
      const k=out(.81+i*.066,1.42+i*.066,t)
      g.style.opacity=k
      g.style.transform='translateY('+((1-k)*.42)+'em) scale('+(1.28-.28*k)+')'
    })
    const p=out(1.03,1.92,t)
    if(!p)return
    c.save()
    c.translate(w*.5,y+.93*font)
    c.scale(font,font)
    c.globalAlpha=p
    for(const side of [1,-1]){
      c.scale(side,1)
      line([[.22,0],[2.34*p+.22,0]],gradient(.22,0,2.56,0,'#ffde93','#ffe89f00'),.012)
      oval(.235+1.82*p,0,.025,.025,'#fff2bd')
      c.scale(side,1)
    }
    glow(0,0,1,.26,warm,.6)
    flare(0,0,.16*p)
    c.restore()
    const sweep=ease(1.22,2.08,t)
    glow(w*.5+(sweep*2-1)*font*2.85,y-font*.26,1.15*font,.78*font,'#ffdd96',sin(sweep*PI)*.3)
  }
  let slow=0,previous=0
  function paint(t){
    slow=t-previous>.042?slow+1:0
    previous=t
    // Keep the original plates and text crisp. Reduce only the compositing
    // canvas on devices that cannot sustain the frame rate at full resolution.
    if(slow===3 && limit>1.25 && ratio>1.25){limit=1.25;resize()}
    else if(w!==root.clientWidth || h!==root.clientHeight)resize()
    screen.setTransform(ratio,0,0,ratio,0,0)
    const light=out(.43,1.77,t)
    cosmos(t,light)
    c.save()
    const exit=ease(2.58,introDuration,t)
    root.classList.toggle('reveal',t>2.18)
    const opening=1-out(0,1.03,t)
    const scale=unit*(.98+.03*t+.17*opening+.22*exit)
    const pivot=top+unit*(8+sin(t*2.5)*6-52*opening)
    c.translate(w*.5,pivot)
    c.scale(scale,-scale)
    c.transform(1,opening*.17,-.24*opening,1,0,0)
    c.translate(0,-exit*56)
    glow(0,-108,447,36,ice,.16)
    glow(0,128,593,319,'#12c7d9',.46)
    glow(0,128,440,292,warm,.3+.3*light)
    orbit(t,false)
    book(t)
    story(t)
    sparks(t)
    orbit(t,true)
    c.restore()
    const iris=1-ease(2.39,2.7,t)
    title.style.opacity=iris
    skip.style.opacity=iris
    if(iris>0) lettering(t)
    const y=pivot-(98+163*height-exit*56)*scale
    const far=Math.hypot(w/2,max(y,h-y))
    const edge=far*.18
    const radius=exit*(far+edge)
    const mask='radial-gradient(circle at 50% '+y+'px, transparent '+(radius-edge)+'px, black '+radius+'px)'
    if('maskImage' in root.style) root.style.maskImage=exit?mask:''
    else if('webkitMaskImage' in root.style) root.style.webkitMaskImage=exit?mask:''
    else root.style.opacity=1-exit
  }
  resize()
  return {paint}
}
