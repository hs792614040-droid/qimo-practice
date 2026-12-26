// Practice mounts one question. Other decks track the current row while scrolling.
const reviewing = () => mode === 'wrong'
const continuous = () => !['schedule','knowledge','game'].includes(mode)
const shownAnswers = new Set()
let readingRows = [], readingFrame = 0, bookmarkTimer = 0
function readingOrder() {
  if (!pool.length || !db.shuffled[mode]) return pool.slice()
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
  }).sort((a,b)=>a.s-b.s) // Keep shuffled topic and review lists together by question type.
}
const sectionNumber = section => '第'+'一二三四五'[section]+'大题'
const sectionLabel = q => sectionNumber(q.s)+'　'+q.name
function renderParts(article,summary){
  const sections=[]
  for (const [i,q] of deck.entries()) {
    if (!i || deck[i-1].s!==q.s) sections.push({first:q,rows:[]})
    sections.at(-1).rows.push(article(q,i))
  }
  return sections.map(({first,rows})=>`<section class="paperPart" aria-labelledby="part-${first.s}">
    <h2 class="paperHeading" id="part-${first.s}"><span>${sectionNumber(first.s)}</span>${first.name}
      <small>${summary(rows.length)}</small></h2>
    ${rows.join('')}
  </section>`).join('')
}
function readingArticle(q,i){
  const markButton=(key,name)=>btn(key,icon(key,16)+name,'readMark',
    `data-id="${q.id}" aria-pressed="${state(q)===key}"`)
  const quick=cardSource==='short'
  const next=quick && deck[i+1] ? btn('jump','下一题'+icon('next',15),'quickNext',`data-id="${deck[i+1].id}"`) : ''
  const options=q.opts?.length ? choices(q,null,true,true) : ''
  return `<article class="readRow" data-read="${q.id}" aria-labelledby="stem-${q.id}">
    <div class="readMeta"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
    <span>${q.name} · ${esc(q.topic)}</span></div>
    <div class="stem"><h3 id="stem-${q.id}">${questionHTML(q)}</h3></div>
    ${quick?`<div class="shortCue"><strong>${icon('bolt',16)}速记</strong><span>${esc(q.cue)}</span></div>`:''}
    ${options}${explanation(q,null,null)}
    <div class="readMarks">${next}${markButton('again','再复习')}${markButton('known','记住了')}</div>
  </article>`
}
function exerciseControls(q){
  if(isMissing(q))return ''
  if(q.type==='short')return btn('reveal',icon('eye',16)+(shownAnswers.has(q.id)?'收起要点':'参考要点'),'link')
  if(checked(q) || shownAnswers.has(q.id))
    return btn('retry',icon('reset',16)+(checked(q)?'重新作答':'返回作答'),'link')
  if(!practiceNow())return ''
  const confirm=q.type==='multi'||q.type==='fill'
  const enabled=confirm && complete(q,answer(q))
  const control=nativeTap && enabled ? tapControl : btn
  return btn('reveal',icon('eye',16)+'查看答案','link')+
    (confirm?control('check','确认答案','primary',enabled?'':'disabled'):'')
}
function exerciseBody(q,i){
  const v=answer(q), locked=checked(q)||shownAnswers.has(q.id)||isMissing(q)
  return `<div class="readMeta"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
      <span>${esc(q.topic)} · 原卷${q.name}第 ${q.n+1} 题</span></div>
    <div class="stem"><h3 id="stem-${q.id}">${questionHTML(q)}</h3></div>
    ${isMissing(q)?'':fields(q,v,locked)}
    ${locked?explanation(q,v,checked(q)?grade(q,v):null):''}
    <div class="exerciseControls">${exerciseControls(q)}</div>`
}
function exerciseArticle(q,i){
  return `<article class="paperRow exerciseRow body" tabindex="-1" data-read="${q.id}" aria-labelledby="stem-${q.id}">
    ${exerciseBody(q,i)}
  </article>`
}
function renderPracticeItem(q,index){
  const advance=index+1<deck.length
    ? btn('next','下一题'+icon('next',17),'primary')
    : btn('score',icon('report',17)+'提交评分','primary')
  $('#question').innerHTML=exerciseArticle(q,index)+
    `<div class="practicePager">
      ${btn('prev',icon('prev',17)+'上一题','secondary',index===0?'disabled':'')}
      <span aria-label="第 ${index+1} 题，共 ${deck.length} 题"><b>${index+1}</b> / ${deck.length}</span>
      ${advance}
    </div>`
}
function mountedRow(q){
  return mode==='practice' ? $('#question .exerciseRow') : readingRows[deck.indexOf(q)]
}
function reviewScope(){
  const remaining=deck.filter(q=>db.wrong[q.id]).length
  const action=remaining ? btn('studyList',icon('cards',16)+'背错题','link accent') : btn('home','返回练习','link')
  return `<b>${icon(topic?'target':'wrong')}${esc(topic||'本轮错题')} · ${deck.length} 题</b>${action}`
}
function visibleBottom(){
  const nav=$('#modes')
  return getComputedStyle(nav).position==='fixed' ? nav.getBoundingClientRect().top : innerHeight
}
function updateExercise(q,advance=false){
  const i=deck.indexOf(q), row=mountedRow(q)
  renderCounts()
  if(mode==='practice' && advance && deck[i+1]){
    renderBoard()
    return locateReading(deck[i+1].id)
  }
  setReadingItem(q)
  row.innerHTML=exerciseBody(q,i)
  if(reviewing()){
    readingProgress()
    $('#tabs .readScope').innerHTML=reviewScope()
  }else{
    renderBoard()
  }
  // Resolve the next row in the displayed order, after the explanation has expanded.
  if(advance && deck[i+1])return locateReading(deck[i+1].id)
  const note=row.querySelector('.explanation')
  if(note){
    row.focus({preventScroll:true})
    const top=note.getBoundingClientRect().top
    const space=visibleBottom()-24
    if(top>space-80) window.scrollBy({top:top-space+140,behavior:motion()?'smooth':'instant'})
  }else{
    row.querySelector('input,button.option,button[data-action=reveal]')?.focus({preventScroll:true})
    if(row.getBoundingClientRect().top<$('#tabs').getBoundingClientRect().bottom){
      const target=reviewing()?readingTarget(i):row
      target.scrollIntoView({block:'start'})
    }
  }
}
function exerciseAction(data,el){
  const q=questionAt(el)
  if(!q || !deck.includes(q) || inExam() || cardMode())return
  if(data.action==='check')return check(q)
  if(data.action==='reveal' && !shownAnswers.has(q.id))shownAnswers.add(q.id)
  else {
    shownAnswers.delete(q.id)
    if(checked(q)){
      delete values().answers[q.id]
      delete values().checked[q.id]
      saveDB()
    }
  }
  updateExercise(q)
}
function readingProgress(){
  const retry=reviewing()
  const n=deck.filter(q=>retry ? !db.wrong[q.id] : state(q)==='known').length
  const again=deck.filter(q=>state(q)===(retry?'miss':'again')).length
  const pct=Math.round(n/deck.length*100)
  const label=n+' / '+deck.length
  $('#readProgress').innerHTML=`<div class="progressRow"><span>${retry?'已掌握':'已记住'} <b>${label}</b></span><strong>${pct}%</strong></div>
    <div class="track"><div style="width:${pct}%"></div></div>
    <div class="readCounts"><span>${retry?'答错':'待复习'} ${again}</span><span>${retry?'待作答':'未标记'} ${deck.length-n-again}</span></div>`
  $('#readTotal').textContent=label
}
function readingDirectory(){
  return bank.sections.map((section,i)=>{
    const list=deck.filter(q=>q.s===i)
    if(!list.length)return ''
    const label=sectionLabel(list[0])+'<small>'+list.length+' 题</small>'
    return btn('jump',label,'',`data-id="${list[0].id}" data-part="${i}"`)
  }).join('')
}
function renderReading(){
  clearReading()
  const tabs=$('#tabs')
  const order=db.shuffled[mode]
  const retry=reviewing()
  const practice=mode==='practice'
  const report=practice?'score':retry?'reviewReport':'cardReport'
  const reportLabel=practice?'提交评分':retry?'查看重练进度':'查看记忆进度'
  const fullCards=cardMode() && sectioned()
  const prefix=fullCards
    ? `<b>${icon('cards',17)}全卷背题 · ${pool.length} 题</b>`+btn('quickShort',icon('bolt',16)+'快速背简答题','quickShort')
    : retry?reviewScope():sectioned()?'':tabs.innerHTML
  tabs.className='readerTools'
  tabs.innerHTML=(prefix?'<div class="readScope">'+prefix+'</div>':'')+
    `<div class="readBar">
      ${btn('board',icon('contents',18)+'目录','readIndex')}
      <span id="readLocation"></span>
      ${btn('order',icon(order?'shuffle':'list',17)+(order?'随机':'顺序'),'readOrder',`aria-label="切换为${order?'顺序':'随机'}${practice?'练习':retry?'重练':'背题'}"`)}
      ${practice?btn('score',reportLabel,'readStats'):btn(report,icon('known',17)+'<span id="readTotal"></span>','readStats',`aria-label="${reportLabel}"`)}
    </div>`
  $('#hints').innerHTML=''
  if(practice){
    renderPracticeItem(item,deck.indexOf(item))
    renderBoard()
    setReadingItem(item)
    return
  }
  $('#question').innerHTML=renderParts(cardMode()?readingArticle:exerciseArticle,count=>'共 '+count+' 题')+
    `<div class="readEnd">${btn('readingTop',icon('toTop',17)+'回顶部','link') }
    ${btn(report,reportLabel+icon('next',16),'primary')}</div>`
  $('#board').innerHTML=`<div class="readTitle">${icon(mode,22)}${retry?'重练':'背题'}进度</div><div id="readProgress"></div>
    <div class="readOutline">${readingDirectory()}</div>
    <div class="readLinks">${btn('board',icon('contents',17)+'按题号跳转','link') }
    ${btn('readingTop',icon('toTop',17)+'回顶部','link')}</div>
    ${btn(report,reportLabel,'secondary wide')}`
  readingProgress()
  bindReadingRows()
}
function bindReadingRows(){
  clearReading()
  readingRows=[...document.querySelectorAll('#question [data-read]')]
  setReadingItem(item)
}
function readingTarget(index){
  const row=readingRows[index]
  return row.previousElementSibling?.matches('.paperHeading') ? row.previousElementSibling : row
}
function setReadingItem(q){
  const index=deck.indexOf(q)
  if(index<0)return
  if(mode==='practice' && item!==q)renderPracticeItem(q,index)
  const row=mountedRow(q)
  if(!row)return
  item=q
  $('#question .readingNow')?.classList.remove('readingNow')
  row.classList.add('readingNow')
  if(inExam() || mode==='practice'){
    const active=$('#board .here')
    const cell=$('#board .cell[data-id="'+q.id+'"]')
    if(cell!==active){
      active?.classList.remove('here')
      active?.removeAttribute('aria-current')
      cell.classList.add('here')
      cell.setAttribute('aria-current','true')
      centerBoardItem()
    }
  }
  if(inExam()){
    $('#paperLocation').innerHTML=`<span>${sectionNumber(q.s)}　</span>${q.name}`
    if(db.exam.current===q.id)return
    db.exam.current=q.id
    queueBookmark()
    return
  }
  $('#tabs').style.setProperty('--position',(index+1)/deck.length)
  $('#readLocation').innerHTML=`<span>${sectionNumber(q.s)}　</span>${q.name} · ${index+1}`
  document.querySelectorAll('.readOutline button').forEach(b=>b.classList.toggle('current',+b.dataset.part===q.s))
  if(!onlyAgain && db.positions[positionKey()]!==q.id){
    db.positions[positionKey()]=q.id
    queueBookmark()
  }
}
function queueBookmark(){
  clearTimeout(bookmarkTimer)
  // A quick course change must not write to the other course's record.
  const key=bank.id,data=db
  bookmarkTimer=setTimeout(()=>{bookmarkTimer=0;save(key,data)},200)
}
function flushReading(){
  if(bookmarkTimer){clearTimeout(bookmarkTimer);bookmarkTimer=0;saveDB()}
}
function clearReading(){
  cancelAnimationFrame(readingFrame)
  readingFrame=0
  readingRows=[]
  alignedScroll=null
}
let alignedScroll=null
function locateReading(id){
  const q=byID.get(id),index=deck.indexOf(q)
  if(index<0 || (mode!=='practice' && !readingRows[index]))return
  setReadingItem(q)
  const row=mountedRow(q)
  if(!cardMode())row.focus({preventScroll:true})
  flushReading()
  if(mode==='practice'){
    // Reveal the pager when possible, but keep the stem above long answers.
    const top=$('#workspace').getBoundingClientRect().top
    const room=top-document.querySelector('body>header').getBoundingClientRect().bottom-10
    const overflow=$('.practicePager').getBoundingClientRect().bottom-visibleBottom()+6
    if(room<0 || overflow>0)window.scrollBy({top:Math.min(room,Math.max(0,overflow)),behavior:'instant'})
  }else if(!index)window.scrollTo(0,0)
  else readingTarget(index).scrollIntoView({block:'start',behavior:'instant'})
  alignedScroll=scrollY
  $('#announce').textContent=sectionLabel(q)+'，第 '+(index+1)+' 题'
}
// Reflowing from one to two columns changes every row's height. Keep the reading anchor.
let readingWidth=innerWidth
window.addEventListener('resize',()=>{
  const previous=readingWidth
  readingWidth=innerWidth
  if(!readingRows.length||!item||modal.open||!scrollY||Math.abs(previous-readingWidth)<80)return
  if(!matchMedia('(any-pointer:coarse)').matches || Math.max(previous,readingWidth)<760)return
  const target=item
  cancelAnimationFrame(readingFrame)
  readingFrame=requestAnimationFrame(()=>{
    readingFrame=0
    if(item===target && readingRows.length && !modal.open) locateReading(target.id)
  })
})
function trackReading(){
  readingFrame=0
  if(!readingRows.length||!continuous()||modal.open)return
  // At the end of a short list several targets may share the same scroll limit.
  if(alignedScroll!==null && Math.abs(scrollY-alignedScroll)<1)return
  alignedScroll=null
  const line=$('#tabs').getBoundingClientRect().bottom+28
  let lo=0,hi=readingRows.length-1
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)lo=hi
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2)
    if(readingTarget(mid).getBoundingClientRect().top<=line)lo=mid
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
