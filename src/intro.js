// Keep the painted landscape stationary. All moving elements live in the transparent foreground.
function dawnScene(root) {
  const canvas=root.querySelector('canvas')
  const c=canvas.getContext('2d')
  if (!c) return null
  const title=root.querySelector('strong')
  const glyphs=Array.from(title.textContent,ch=>{
    const span=document.createElement('span')
    span.textContent=ch
    return span
  })
  title.replaceChildren(...glyphs)
  const dark=document.documentElement.dataset.theme==='dark'
  const {sin,cos,PI,exp,pow,min,max,sqrt}=Math
  const tau=PI*2
  const smooth=(a,b,x)=>{
    const p=min(1,max(0,(x-a)/(b-a)))
    return p*p*(3-2*p)
  }
  let seed=43
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const field=n=>Array.from({length:n},()=>[random(),random(),random(),random()])
  const stars=field(165), waves=field(270), sparks=field(85), pollen=field(54)
  const lights = new Map()
  let w,h,u,shore,sunX,sunY,r,night,ty,font
  let pixelLimit=2
  function resize(){
    w=root.clientWidth
    h=root.clientHeight
    const ratio=min(pixelLimit,window.devicePixelRatio||1,sqrt(1600000/(w*h)))
    canvas.width=Math.round(w*ratio)
    canvas.height=Math.round(h*ratio)
    c.setTransform(ratio,0,0,ratio,0,0)
    u=min(1.65,max(.72,min(w/440,h/610)))
    // Project the sun and shoreline from their coordinates in lake.webp.
    const sw=max(w,min(3.05*w,max(1.45*w,2.42*h)))
    const sh=sw/3
    shore=.744*h
    const sy=shore-sh*520/724
    const sx=min(0,max(w-sw,.84*w-sw*1755/2172))
    sunX=sx+sw*1350/2172
    sunY=sy+sh*301/724
    r=sw*24.5/2172
    for(const [k,x] of Object.entries({sw,sh,sx,sy})) root.style.setProperty('--'+k,x+'px')
    ty=max(h*.17,min(h*.306,sunY*.54))
    title.style.top=ty+'px'
    font=parseFloat(getComputedStyle(title).fontSize)
    night=document.createElement('canvas')
    night.width=8
    night.height=h
    const sky=night.getContext('2d'), gradient=sky.createLinearGradient(0,0,0,h)
    for(const [p,col] of [[0,'#030e24'],[.36,'#072541f9'],[.62,'#103650d5'],[.75,'#103552d0'],[1,'#04182ef2']]) gradient.addColorStop(p,col)
    sky.fillStyle=gradient
    sky.fillRect(0,0,8,h)
  }
  function glow(x,y,rx,ry,rgb,alpha){
    if(alpha<=.001||rx<.1||ry<.1) return
    if(!lights.has(rgb)){
      const tile=document.createElement('canvas')
      tile.width=tile.height=128
      const ctx=tile.getContext('2d')
      const hue='rgba('+rgb+','
      const g=ctx.createRadialGradient(64,64,0,64,64,64)
      g.addColorStop(0,hue+'1)')
      g.addColorStop(.34,hue+'.52)')
      g.addColorStop(1,hue+'0)')
      ctx.fillStyle=g
      ctx.fillRect(0,0,128,128)
      lights.set(rgb,tile)
    }
    c.globalAlpha=min(1,alpha)
    c.drawImage(lights.get(rgb),x-rx,y-ry,2*rx,2*ry)
  }
  function glint(x,y,size,alpha,col='#fff9d7'){
    c.globalAlpha=alpha
    c.fillStyle=col
    c.beginPath()
    c.moveTo(x,y-size)
    for(let i=0;i<4;i++){
      const dx=sin(i*PI/2),dy=-cos(i*PI/2)
      c.quadraticCurveTo(x+(dx-dy)*size*.08,y+(dy+dx)*size*.08,x-dy*size,y+dx*size)
    }
    c.fill()
  }
  function twilight(t,day){
    const shade=1-day*(dark?.26:1)
    c.globalAlpha=shade
    if(shade>0) c.drawImage(night,0,0,w,h)
    if(shade>.01) {
      glow(sunX,shore*.75,w*.88,h*.38,'56,196,205',shade*.27)
      for(const [x,y,a,b] of stars){
        const k=shade*(.48+.46*sin(t*(2+4*b)+a*tau))*(1-y*.62)
        const px=x*w+3*b*t,py=y*sunY*1.12
        if(a>.88) glint(px,py,u*(2.8+3*b),k)
        else {
          c.globalAlpha=k
          c.fillStyle='#defffb'
          c.fillRect(px,py,(.7+a)*u,(.7+a)*u)
        }
      }
    }
    const mist=1-smooth(.45,2.52,t)*.94
    for(let j=0;j<6;j++){
      const side=j%2?1:-1
      const x=w*(.5+side*(.06+.095*j+t*.155))
      glow(x,shore-(.04+j*.024)*h,w*.54,h*.086,'209,245,235',mist*(.15+.52*day))
    }
  }
  function comet(t){
    if(t>1.52)return
    const p=min(1,t/.91)
    const fromRight=sunX<w*.48
    const origin=fromRight ? 1.035*w : -.035*w
    function point(f){
      const angle=PI*f
      return [origin+(sunX-origin)*f,
        sunY+h*.088*(1-f)-h*.235*sin(angle)]
    }
    const strength=1-smooth(.89,1.51,t)
    const path=point(p)
    // Split the wake into ribbons, with a small spread of embers falling behind.
    for(let j=0;j<3;j++){
      const begin=max(0,p-.72+.38*smooth(.91,1.52,t))
      const start=point(begin)
      const g=c.createLinearGradient(start[0],start[1],...path)
      g.addColorStop(0,'#ffeab000');g.addColorStop(.7,'#ffd383bd');g.addColorStop(1,'#fffee8')
      c.globalAlpha=strength*(j?.55:1)
      c.lineWidth=(j?.9:2.6)*u
      c.strokeStyle=g
      c.beginPath()
      for(let i=0;i<=70;i++){
        const f=begin+(p-begin)*i/70
        const [x,y]=point(f)
        c.lineTo(x,y+(j===0?0:j===1?1:-1)*u*15*sin((p-f)*4)*cos(f*4))
      }
      c.stroke()
    }
    for(const [a,b,z,k] of sparks){
      const age=a*.61
      if(age>p) continue
      const [x,y]=point(p-age)
      glint(x+age*26*(z-.5),y+age*u*(b*82-35+age*28),u*(1.3+k*3.9),strength*(1-a))
    }
    glow(...path,66*u,63*u,'255,177,83',.75*strength)
    glow(...path,20*u,20*u,'255,241,190',strength)
    glint(...path,19*u,strength,'white')
  }
  function sunlight(t,day){
    const burst=exp(-pow((t-1.02)/.21,2))
    const color=dark?'188,241,255':'255,207,115'
    const white=dark?'245,255,255':'255,250,200'
    const R=r*(1.02+day*.24)
    const halo=min(w,h)*(.1+day*.36)
    glow(sunX,sunY,halo*1.6,halo,color,.14+.28*day+burst*.38)
    glow(sunX,sunY,R*4,R*4,white,.36+.4*day)
    c.globalAlpha=1
    const disc=c.createLinearGradient(0,sunY-R,0,sunY+R)
    disc.addColorStop(0,'#fffef3')
    const warmth=dark?0:day
    disc.addColorStop(1,'rgb('+(184+71*warmth)+','+(230-24*warmth)+','+(238-123*warmth)+')')
    c.fillStyle=disc
    c.beginPath()
    c.arc(sunX,sunY,R,0,tau)
    c.fill()
    glow(sunX,sunY,w*.7,8*u,white,burst*.95)
    glow(sunX,sunY,w*.45,1.8*u,'255,255,249',burst)
    if(t>.86 && t<1.83){
      const p=(t-.86)/.97
      c.strokeStyle='#fff5c5'
      c.lineWidth=1.3*u
      c.globalAlpha=.63*(1-p)*(1-p)
      c.beginPath()
      c.arc(sunX,sunY,R+min(w,h)*.65*(1-(1-p)**2),0,tau)
      c.stroke()
    }
  }
  function lake(t,day){
    const depth=h-shore
    const warm=dark?'187,244,255':'255,231,147'
    const light=dark?'#ccf4ff':'#fffddc'
    glow(sunX,shore+.53*depth,r*4,depth*.63,warm,.17+.4*day)
    for(const [a,b,z,f] of waves){
      const q=a*a
      const y=shore+q*depth
      const offset=(b-.5)*(2.5+q*7)*r
      const pulse=.5+.5*sin(t*(2+z*5)+a*40+f*12)
      const highlight=f>.35
      const x=(highlight?sunX+offset:b*w)+u*(q*8+3)*sin(4*t*z+q*30)
      const len=(2+q*18)*u*(.3+z)*(.6+pulse)
      c.fillStyle=highlight?light:'#c4f9f5'
      c.globalAlpha=highlight ? (.22+.68*day)*pulse**2*(1-1.9*Math.abs(b-.5)) : .22*pulse
      c.fillRect(x-len/2,y,len,.65+u*q*.9)
      if(highlight&&pulse>.88&&z>.65) glint(x,y,(pulse-.88)*u*(30+q*28),c.globalAlpha)
    }
    // Concentric rings contract in perspective toward the distant shore.
    for(const [x,y,delay] of [[.64,.90,.96],[.15,.81,1.35],[.89,.96,1.72]]){
      for(let j=0;j<3;j++){
        const age=t-delay-j*.16
        if(age<0||age>1.8)continue
        const radius=(1-exp(-age*1.5))*w*.20
        c.globalAlpha=.65*(1-age/1.8)**2
        c.strokeStyle=light;c.lineWidth=.85*u
        c.beginPath()
        c.ellipse(x*w,h*y,radius,radius*.112,0,0,tau)
        c.stroke()
      }
    }
  }
  function flight(t,day){
    c.fillStyle=dark?'#d4f7f5':'#21514e'
    c.globalAlpha=day*.85
    for(const [i,dx,dy] of [[0,0,0],[1,-.045,-.035],[2,-.08,-.017],[3,-.115,-.042],[4,-.075,.024]]){
      const x=w*(.58+dx+.1*(t-1)), y=sunY-h*(.061+dy+.04*(t-1))+3*sin(t*3+i)
      const size=(11-i)*u
      const wing=(.42+.4*cos(9*t+i*2))*size
      c.beginPath()
      c.moveTo(x-size,y-wing)
      c.quadraticCurveTo(x-size*.38,y-wing*.86,x,y)
      c.quadraticCurveTo(x+size*.3,y-wing*.95,x+size,y-wing*.86)
      c.quadraticCurveTo(x+size*.45,y-wing*.62,x,y+size*.21)
      c.quadraticCurveTo(x-size*.53,y-wing*.75,x-size,y-wing)
      c.fill()
    }
    for(const [a,b,z,k] of pollen){
      const x=w*a+sin(t*1.5+b*10)*12*u, y=h*(b*.88+.23)-t*(.4+k)*31*u
      const strength=(.5+.5*sin(t*3+a*tau))*(.18+.65*day)
      if(k>.78) glow(x,y,9*u,9*u,'255,236,143',strength*.57)
      glint(x,y,(2+4*z)*u,strength)
    }
  }
  function lettering(t){
    glyphs.forEach((g,i)=>{
      const p=smooth(1.03+i*.078,1.57+i*.078,t)
      g.style.opacity=p
      g.style.transform='translateY('+((1-p)*.55)+'em) scale('+(1.14-.14*p)+')'
    })
    const k=smooth(1.34,2.12,t)
    if(!k)return
    const y=ty+font*.98
    const ink=dark?'#ffe3a0':'#b17624'
    c.lineWidth=u
    c.strokeStyle=ink
    c.globalAlpha=k*.72
    c.beginPath()
    for (const side of [-1,1]) {
      c.moveTo(w/2+side*font*.33,y)
      c.lineTo(w/2+side*font*(.33+k*1.29),y)
    }
    c.stroke()
    glint(w/2,y,k*font*.205,k,ink)
    for(const side of [-1,1]) glint(w/2+side*font*(.33+k*1.29),y,u*3,k,ink)
  }
  let slowFrames=0,previous=0
  function paint(t){
    if(t-previous>.05) slowFrames++
    else slowFrames=0
    previous=t
    if(slowFrames===3 && pixelLimit>1) {
      pixelLimit=1
      resize()
    } else if(w!==root.clientWidth || h!==root.clientHeight) resize()
    c.clearRect(0,0,w,h)
    const day=smooth(.53,1.36,t)
    twilight(t,day)
    comet(t)
    sunlight(t,day)
    lake(t,day)
    flight(t,day)
    lettering(t)
    root.style.opacity=1-smooth(2.58,3.03,t)
  }
  resize()
  return {paint}
}
