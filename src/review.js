// New mistakes stay in the active set until two consecutive correct attempts.
const mistakesView = {kind:'active', sort:false, answers:false}
function resetMistakeView(){
  Object.assign(mistakesView,{kind:'active',sort:false,answers:false})
}
function initMistakes(){
  for (const id of Object.keys(db.wrong)){
    db.mistakes[id] ??= {count:1,streak:0,last:0}
  }
}
function trackMistake(q,correct,record=db){
  if(!objective(q) || typeof correct!=='boolean')return
  record.wrong??={}
  const stats=record.mistakes??={}
  const prior=stats[q.id]||{count:record.wrong[q.id]?1:0,streak:0,last:0}
  if(correct && !record.wrong[q.id])return
  const streak=correct?Math.min(prior.streak+1,2):0
  stats[q.id]={count:prior.count+Number(!correct),streak,last:correct?prior.last:Date.now()}
  if(streak===2)delete record.wrong[q.id]
  else record.wrong[q.id]=true
}
function mostMissed(a,b){
  const x=db.mistakes[a.id],y=db.mistakes[b.id]
  return (y?.count||1)-(x?.count||1)||(y?.last||0)-(x?.last||0)||a.s-b.s||a.n-b.n
}
function mistakePool(){
  const {kind,sort}=mistakesView
  let list=all.filter(q=>objective(q)&&(!topic||q.topic===topic)&&(kind==='active'?db.wrong[q.id]:db.mistakes[q.id]))
  if(kind==='top')list=list.sort(mostMissed).slice(0,10)
  return sort?list.sort(mostMissed):list.sort((a,b)=>a.s-b.s||a.n-b.n)
}
function mistakeTag(q){
  const info=db.mistakes[q.id]
  return `<small class="mistakeTag">错 ${info?.count||1} 次${!db.wrong[q.id]?' · 已掌握':info?.streak?' · 连对 1 次':''}</small>`
}
function mistakeAnswer(q,i){
  return `<div class="readMeta"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
    <span>${q.name} · ${esc(q.topic)}</span>${mistakeTag(q)}</div>
    <div class="stem"><h3 id="stem-${q.id}">${questionHTML(q)}</h3></div>${renderQuickAnswer(q)}`
}
function mistakeScope(){
  const pending=deck.filter(q=>db.wrong[q.id]).length
  const title=topic||({active:'错题重练',history:'历史错题',top:'高频错题'})[mistakesView.kind]
  return `<b>${icon('wrong')}${esc(title)} · ${deck.length} 题</b>`+
    (pending ? btn('studyList',icon('cards',16)+'背错题','link accent') : btn('home','返回练习','link'))
}
function renderMistakeTools(){
  const bar=$('#mistakeTools')
  bar.hidden=!reviewing()
  if(bar.hidden){bar.replaceChildren();return}
  const view=mistakesView
  const tabs=[['active','待巩固'],['top','高频前十'],['history','历史错题']]
  bar.innerHTML=`<div class="mistakeBar"><div class="pillGroup" role="group" aria-label="筛选错题">
    ${tabs.map(([key,name])=>btn('mistakeFilter',name,'',`data-kind="${key}" aria-pressed="${key===view.kind}"`)).join('')}
    </div>${btn('answerOnly',icon('eye',17)+(view.answers?'返回作答':'只看答案'),'answerOnly',`aria-pressed="${view.answers}"`)}
    </div><div class="mistakeHint">${view.kind==='top'?'按累计答错次数选出前 10 题，次数相同优先最近答错的题。':view.kind==='history'?'保留练过的全部错题，包括已掌握的题。':'连续答对两次移入历史错题。答错后重新累计连对次数。'}
    ${topic?btn('allMistakes','取消考点筛选','link'):''}</div>`
}
function emptyMistakes(){
  const hasHistory=Object.keys(db.mistakes).length
  $('#question').innerHTML=`<div class="placeholder">${art('wrong')}<h2>${mistakesView.kind==='active'?'暂无待巩固的错题':'暂无错题记录'}</h2>
    <p>${hasHistory?'可切换到历史错题回顾，或继续练习。':'客观题答错后会自动记在这里。'}</p>
    ${btn('home','继续练习','primary')}</div>`
  $('#board').innerHTML=$('#hints').innerHTML=''
}
function redrawMistakes(){
  const current=item?.id
  // Sort a snapshot, so the question under the user's finger never moves on grading.
  if(!mistakesView.sort)pool.sort((a,b)=>a.s-b.s||a.n-b.n)
  deck=mistakesView.sort?pool.slice().sort(mostMissed):readingOrder()
  render()
  if(current)locateReading(current)
}

const expandedSlots=new Set()
function syncSchedule(now){
  const grid=$('.slotGrid')
  const phase=timetable.map(slot=>now>=slot.ends?'done':now>=slot.opens?'live':slot.opens-now<86400000?'soon':'wait')
  if(grid.dataset.phase===phase.join())return
  grid.dataset.phase=phase.join()
  for(const slot of [...timetable].sort((a,b)=>Number(now>=a.ends)-Number(now>=b.ends)||a.opens-b.opens)){
    const card=grid.querySelector('[data-slot="'+slot.id+'"]')
    const end=now>=slot.ends,expanded=expandedSlots.has(slot.id)
    const trigger=card.querySelector('.finishedSlot')
    trigger.hidden=!end
    trigger.setAttribute('aria-expanded',String(end&&expanded))
    card.classList.toggle('folded',end&&!expanded)
    card.classList.toggle('urgent',now<slot.ends && slot.opens-now<86400000)
    grid.append(card)
  }
}

const reviewActions={
  expandSlot({slotId}){
    if(expandedSlots.has(slotId))expandedSlots.delete(slotId)
    else expandedSlots.add(slotId)
    $('.slotGrid').dataset.phase=''
    syncSchedule(Date.now())
  },
  mistakeFilter({kind}){
    if(kind===mistakesView.kind)return
    // Switching filters must not discard a half-typed answer or grade it again.
    flushReading()
    mistakesView.kind=kind
    mistakesView.sort=kind==='top'
    pool=mistakePool()
    buildDeck(pool[0]?.id)
    if(!deck.length)window.scrollTo(0,0)
  },
  answerOnly(){mistakesView.answers=!mistakesView.answers;redrawMistakes()},
  sortMistakes(){
    const shuffle=mistakesView.sort
    mistakesView.sort=!shuffle&&!db.shuffled.wrong
    db.shuffled.wrong=shuffle
    if(shuffle)delete db.orders[positionKey()+'-all']
    redrawMistakes()
    if(mistakesView.sort)locateReading(deck[0].id)
    saveDB()
    toast(shuffle?'已在各题型内打乱题序':mistakesView.sort?'按答错次数从多到少排列':'已恢复原卷题序')
  },
  allMistakes(){ changeMode('wrong') }
}
function registerTabletControls(){
  const root=$('#question')
  let start=null, blockClick=0
  root.addEventListener('pointerdown',e=>{
    start=null
    if(mode!=='practice'||!item||!e.isPrimary||e.pointerType==='mouse'||e.target.closest('input:not(.tapInput),textarea,a,pre,select,[contenteditable]'))return
    blockClick=0
    start={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,item}
  })
  root.addEventListener('pointercancel',()=>{start=null})
  window.addEventListener('pointerup',e=>{
    const s=start
    start=null
    if(!s||e.pointerId!==s.id||s.item!==item||modal.open||mode!=='practice')return
    const dx=e.clientX-s.x,dy=e.clientY-s.y
    if(e.timeStamp-s.t>850||Math.abs(dx)<60||Math.abs(dx)<1.65*Math.abs(dy))return
    blockClick=performance.now()+400
    move(dx<0?1:-1)
  })
  root.addEventListener('click',e=>{
    if(e.detail && performance.now()<blockClick){
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  },true)
  window.addEventListener('beforeunload',e=>{
    flushReading()
    const inProgress=inExam()&&db.exam?.deadline&&!db.exam.submitted&&db.exam.deadline>Date.now()
    const draft=reviewing() && deck.some(q=>!checked(q) && answer(q)?.length)
    if(!isUpdatingSite() && (!canSave || inProgress || draft)){
      e.preventDefault()
      e.returnValue=true
    }
  })
}
