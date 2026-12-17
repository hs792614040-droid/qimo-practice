// The reading list is rendered once per scope. Scrolling only changes the bookmark.
let readingRows = [], readingFrame = 0, bookmarkTimer = 0
function readingOrder() {
  if (!db.shuffled.cards) return pool.slice()
  const groups = sectioned() ? bank.sections.map((s,i)=>pool.filter(q=>q.s===i)) : [pool]
  return groups.flatMap((group,i)=>{
    const key = positionKey() + (sectioned()?i:onlyAgain?'-again':'-all')
    const available = new Map(group.map(q=>[q.id,q]))
    const ids = (db.orders[key]||[]).filter(id=>available.has(id))
    if (ids.length!==group.length) {
      ids.push(...group.filter(q=>!ids.includes(q.id)).map(q=>q.id))
      for(let j=ids.length-1;j>0;j--){
        const k = Math.floor(Math.random()*(j+1))
        ;[ids[j],ids[k]]=[ids[k],ids[j]]
      }
      if(available.has(item.id)) ids.unshift(...ids.splice(ids.indexOf(item.id),1))
    }
    db.orders[key]=ids
    return ids.map(id=>available.get(id))
  })
}
function readingArticle(q,i){
  const favorite=!!db.stars[q.id], ref=`data-id="${q.id}"`
  const markButton=(key,name)=>btn(key,icon(key,16)+name,'readMark',
    `${ref} aria-pressed="${state(q)===key}"`)
  const options=q.opts?.length ? choices(q,null,true,true) : ''
  return `<article class="readRow" data-read="${q.id}" aria-labelledby="stem-${q.id}">
    <div class="readMeta"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
    <span>${q.name} · ${esc(q.topic)}</span>
    ${btn('star',icon('stars',18),favorite?'starred':'',`${ref} aria-label="${favorite?'取消收藏':'收藏本题'}" aria-pressed="${favorite}"`)}</div>
    <div class="stem"><h2 id="stem-${q.id}">${questionHTML(q)}</h2></div>
    ${options}${explanation(q,null,null)}
    <div class="readMarks">${markButton('again','再复习')}${markButton('known','记住了')}</div>
  </article>`
}
function readingProgress(){
  const n=deck.filter(q=>state(q)==='known').length
  const again=deck.filter(q=>state(q)==='again').length
  const pct=Math.round(n/deck.length*100)
  const label=n+' / '+deck.length
  $('#readProgress').innerHTML=`<div class="progressRow"><span>已记住 <b>${label}</b></span><strong>${pct}%</strong></div>
    <div class="track"><div style="width:${pct}%"></div></div>
    <div class="readCounts"><span>待复习 ${again}</span><span>未标记 ${deck.length-n-again}</span></div>`
  $('#readTotal').textContent=label
}
function readingDirectory(){
  return bank.sections.map((section,i)=>{
    const list=deck.filter(q=>q.s===i)
    if(!list.length)return ''
    const label=section.name+'<small>'+list.length+'</small>'
    return btn('jump',label,'',`data-id="${list[0].id}" data-part="${i}"`)
  }).join('')
}
function renderReading(){
  clearReading()
  const tabs=$('#tabs')
  const order=db.shuffled.cards
  const prefix=sectioned()?'':tabs.innerHTML
  tabs.className='readerTools'
  tabs.innerHTML=(prefix?'<div class="readScope">'+prefix+'</div>':'')+
    `<div class="readBar">
      ${btn('board',icon('contents',18)+'目录','readIndex')}
      <span id="readLocation"></span>
      ${btn('order',icon(order?'shuffle':'list',17)+(order?'随机':'顺序'),'readOrder',`aria-label="切换为${order?'顺序':'随机'}背题"`)}
      ${btn('cardReport',icon('known',17)+'<span id="readTotal"></span>','readStats','aria-label="查看记忆进度"')}
    </div>`
  $('#question').innerHTML=deck.map(readingArticle).join('')+
    `<div class="readEnd">${btn('readingTop',icon('toTop',17)+'回顶部','link') }
    ${btn('cardReport','查看记忆进度'+icon('next',16),'primary')}</div>`
  readingRows=[...document.querySelectorAll('#question [data-read]')]
  $('#board').innerHTML=`<div class="readTitle">${icon('cards',22)}背题进度</div><div id="readProgress"></div>
    <div class="readOutline">${readingDirectory()}</div>
    <div class="readLinks">${btn('board',icon('contents',17)+'按题号跳转','link') }
    ${btn('readingTop',icon('toTop',17)+'回顶部','link')}</div>
    ${btn('cardReport','查看记忆进度','secondary wide')}`
  $('#hints').innerHTML=''
  readingProgress()
  setReadingItem(item)
}
function setReadingItem(q){
  if(!q||!readingRows.length)return
  const index=deck.indexOf(q)
  item=q
  $('#question .readingNow')?.classList.remove('readingNow')
  readingRows[index].classList.add('readingNow')
  $('#tabs').style.setProperty('--position',(index+1)/deck.length)
  $('#readLocation').textContent=q.name+' · '+(index+1)
  document.querySelectorAll('.readOutline button').forEach(b=>b.classList.toggle('current',+b.dataset.part===q.s))
  if(!onlyAgain && db.positions[positionKey()]!==q.id){
    db.positions[positionKey()]=q.id
    clearTimeout(bookmarkTimer)
    // Capture this bank so a fast subject change cannot write the other course's state.
    const key=bank.id,data=db
    bookmarkTimer=setTimeout(()=>{bookmarkTimer=0;save(key,data)},200)
  }
}
function flushReading(){
  if(bookmarkTimer){clearTimeout(bookmarkTimer);bookmarkTimer=0;saveDB()}
}
function clearReading(){
  cancelAnimationFrame(readingFrame)
  readingFrame=0
  readingRows=[]
}
function locateReading(id){
  const q=byID.get(id),index=deck.indexOf(q)
  if(index<0 || !readingRows[index])return
  setReadingItem(q)
  flushReading()
  if(!index)window.scrollTo(0,0)
  else readingRows[index].scrollIntoView({block:'start',behavior:'instant'})
  $('#announce').textContent=q.name+'，第 '+(index+1)+' 题'
}
function trackReading(){
  readingFrame=0
  if(!readingRows.length||!cardMode()||modal.open)return
  const line=$('#tabs').getBoundingClientRect().bottom+28
  let lo=0,hi=readingRows.length-1
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)lo=hi
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2)
    if(readingRows[mid].getBoundingClientRect().top<=line)lo=mid
    else hi=mid-1
  }
  if(deck[lo]!==item)setReadingItem(deck[lo])
}
window.addEventListener('scroll',()=>{
  if(readingRows.length && !readingFrame)readingFrame=requestAnimationFrame(trackReading)
},{passive:true})
window.addEventListener('pagehide',flushReading)
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushReading()})
function updateReadingMark(q){
  const row=readingRows[deck.indexOf(q)]
  row.querySelectorAll('.readMark').forEach(b=>b.setAttribute('aria-pressed',state(q)===b.dataset.action))
  readingProgress()
  $('#announce').textContent=state(q)==='known'?'已记住':state(q)==='again'?'已加入待复习':'已取消标记'
}
function readingStar(id){
  const index=deck.findIndex(q=>q.id===id)
  if(index<0)return
  if(db.stars[id])delete db.stars[id]
  else db.stars[id]=true
  saveDB()
  if(cardSource==='stars'&&!db.stars[id]){
    const next=deck[index+1]||deck[index-1]
    if(!next)return changeMode('stars')
    return changeMode('cards',next.id,onlyAgain,topic,cardSource)
  }
  const el=readingRows[index].querySelector('[data-action=star]')
  el.classList.toggle('starred',!!db.stars[id])
  el.setAttribute('aria-label',db.stars[id]?'取消收藏':'收藏本题')
  el.setAttribute('aria-pressed',!!db.stars[id])
  renderCounts()
  toast(db.stars[id]?'已加入我的收藏':'已取消收藏')
}
