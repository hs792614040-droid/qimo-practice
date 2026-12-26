// One persistent lens. Retarget from the visible shape, even halfway through a previous jump.
const tabMotion=(()=>{
  const nav=document.querySelector('#modes'), root=document.documentElement
  let lens, slide, bounce, bounds, animations=[]
  const index=key=>Object.keys(modes).indexOf(key==='game'?'exam':key)
  function align(animate=false,force=false) {
    const target=nav.querySelector('.active')
    if(!lens || !target?.offsetWidth)return
    const x=target.offsetLeft, width=target.offsetWidth
    const height=target.offsetHeight
    if(!force && bounds?.x===x && bounds.width===width && bounds.height===height)return
    const last=bounds
    bounds={x,width,height}
    lens.style.setProperty('--tab-h',height+'px')
    // The nav itself shrinks while scrolling. Read in local coordinates.
    const transform=getComputedStyle(lens).transform
    const matrix=transform==='none'||!window.DOMMatrixReadOnly?null:new DOMMatrixReadOnly(transform)
    const oldWidth=last?.width||width
    const start=(matrix?.m41??last?.x??x)+(oldWidth-width)/2
    const scale=(matrix?.m11||1)*oldWidth/width
    const frame=(left,sx=1,sy=1)=>({transform:`translate3d(${left}px,0,0) scale(${sx},${sy})`})
    slide?.cancel()
    lens.classList.remove('inTransit')
    lens.style.width=width+'px'
    lens.style.transform=frame(x).transform
    if(!last || !animate || !motion() || !lens.animate) return
    const distance=x-start, direction=Math.sign(distance), stretch=Math.min(.32,Math.abs(distance)/width*.15)
    const overshoot=direction*Math.min(3.5,Math.abs(distance)*.038)
    lens.classList.toggle('back',distance<0)
    lens.classList.add('inTransit')
    slide=lens.animate([
      {...frame(start,scale,matrix?.m22||1),offset:0,easing:'cubic-bezier(.26,0,.7,.9)'},
      {...frame(start+distance*.39,1+stretch,.935),offset:.23,easing:'cubic-bezier(.15,.67,.24,1)'},
      {...frame(x+overshoot,.977,1.035),offset:.68,easing:'ease-out'},
      frame(x)
    ],{duration:440})
    slide.onfinish=()=>lens.classList.remove('inTransit')
    bounce?.cancel()
    const glyph=target.querySelector('svg')
    bounce=glyph?.animate([{transform:'scale(.92)'},{transform:'scale(1.13) translateY(-1px)',offset:.52},
      {transform:'scale(1)'}],{duration:390,easing:'ease-out'})
  }
  // Slide along the dock to preview a tab. Commit only on release.
  let drag, suppressTap=false
  nav.addEventListener('pointerdown',e=>{
    suppressTap=false
    if(!e.isPrimary || e.pointerType!=='touch' || !bounds)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  })
  nav.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    if(!drag.target) {
      const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y)
      if(dy>dx && dy>6) {drag=null;return}
      if(dx<8)return
      nav.setPointerCapture(e.pointerId)
      slide?.cancel()
      lens.classList.remove('inTransit')
      nav.classList.add('scrubbing')
    }
    const box=nav.getBoundingClientRect()
    const x=(e.clientX-box.left)*nav.offsetWidth/box.width-nav.clientLeft
    const tabs=[...nav.querySelectorAll('button')]
    const center=tab=>tab.offsetLeft+tab.offsetWidth/2
    const next=tabs.reduce((a,b)=>Math.abs(center(b)-x)<Math.abs(center(a)-x)?b:a)
    if(drag.target!==next) {
      drag.target?.classList.remove('preview')
      drag.target=next
      next.classList.add('preview')
    }
    const mid=motion()?Math.max(center(tabs[0]),Math.min(center(tabs.at(-1)),x)):center(next)
    lens.style.transform=`translate3d(${mid-bounds.width/2}px,0,0) scale(${next.offsetWidth/bounds.width*1.03},1.04)`
  })
  function release(e) {
    if(drag?.id!==e.pointerId)return
    const {target}=drag
    drag=null
    if(!target)return
    nav.classList.remove('scrubbing')
    target.classList.remove('preview')
    const box=nav.getBoundingClientRect()
    const commit=e.type==='pointerup' && e.clientY>=box.top-24 && e.clientY<=box.bottom+24
    suppressTap=e.type==='pointerup'
    if(commit&&!target.classList.contains('active'))actions.mode(target.dataset)
    else align(true,true)
  }
  nav.addEventListener('pointerup',release)
  nav.addEventListener('pointercancel',release)
  // Moving capture from a child icon also fires a bubbling lostpointercapture.
  nav.addEventListener('lostpointercapture',e=>{ if(e.target===nav)release(e) })
  nav.addEventListener('click',e=>{
    if(suppressTap && e.detail) {
      e.preventDefault()
      e.stopPropagation()
      suppressTap=false
    }
  },true)
  function update() {
    if (!lens) {
      nav.innerHTML=Object.keys(modes).map(key=>btn('mode',
        icon(key==='schedule'?'calendar':key==='knowledge'?'bulb':key,19)+'<span>'+modes[key]+'</span>'+(key==='wrong'?'<small class="count"></small>':''),'',
        `data-mode="${key}"`)).join('')+'<span class="modeLens" aria-hidden="true"></span>'
      lens=nav.lastElementChild
      if ('ResizeObserver' in window) {
        const observer=new ResizeObserver(()=>align())
        observer.observe(nav)
        nav.querySelectorAll('button').forEach(tab=>observer.observe(tab))
      } else window.addEventListener('resize',()=>align())
    }
    const previous=nav.querySelector('.active')
    for(const button of nav.querySelectorAll('button')){
      const active=button.dataset.mode===(mode==='game'?'exam':mode)
      button.classList.toggle('active',active)
      button.setAttribute('aria-pressed',active)
    }
    renderCounts()
    align(previous!==nav.querySelector('.active'))
  }
  function cancel(){
    animations.forEach(a=>a.cancel())
    animations=[]
    delete root.dataset.travel
  }
  function visit(next,apply) {
    cancel()
    if(!motion() || mode===next || !Element.prototype.animate)return apply()
    const backwards=index(next)<index(mode) || mode==='game'&&next==='exam'
    root.dataset.travel=backwards?'back':'forward'
    // Render and restore the saved question synchronously. The header stays live
    // and keeps its own animation timeline, even on a second tap.
    apply()
    const distance=Math.min(36,innerWidth*.07)*(backwards?-1:1)
    const targets=mode==='schedule'?'.scheduleHeading,.examSlot,#sprint':
      mode==='game'?'#gamePage':
      mode==='knowledge'?'.hero,.kgIntro,.kgBar,.kgChapter,.kgIndex':
      '.hero,#examGame,#workspace .practice,#board,#hints'
    const visible=[...document.querySelectorAll(targets)].filter(el=>{
      const r=el.getBoundingClientRect()
      return r.bottom>0&&r.top<innerHeight&&r.height>0
    })
    // A continuous answer sheet can be tens of thousands of pixels tall.
    // Animate its visible rows instead of rasterizing a page-sized layer.
    const layers=visible.flatMap(el=>{
      if(!el.matches('.reading .practice') || el.offsetHeight<innerHeight*2)return [el]
      const rows=[...el.querySelectorAll('.paperHeading,[data-read],.readEnd')].filter(row=>{
        const r=row.getBoundingClientRect()
        return r.bottom>0&&r.top<innerHeight
      })
      return [el.querySelector('.readBar'),...rows].filter(Boolean)
    })
    const batch=animations=layers.map(el=>el.animate([
      {opacity:.22,transform:`translate3d(${distance}px,0,0)`,easing:'cubic-bezier(.18,.73,.23,1)'},
      {opacity:1,transform:`translate3d(${-distance*.035}px,0,0)`,offset:.74,easing:'ease-out'},
      {opacity:1,transform:'translate3d(0,0,0)'}
    ],{duration:390}))
    Promise.allSettled(batch.map(a=>a.finished)).then(()=>{ if(animations===batch)cancel() })
  }
  function reduce() {
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)return
    cancel()
    slide?.cancel()
    bounce?.cancel()
    lens?.classList.remove('inTransit')
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',reduce)
  return {update,visit,cancel}
})()
