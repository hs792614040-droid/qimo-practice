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

const comparisons={
  vue:[
    ['v-if','条件为假时移除元素，适合偶尔切换。','v-show','保留元素，用 display 切换，适合频繁开关。'],
    ['ref','返回一个 ref，脚本里用 .value 读写。','reactive','返回对象的响应式代理，用属性名读写。'],
    ['toRef','把对象的一个属性转为关联的 ref。','toRefs','把可枚举属性分别转为 ref，便于解构。'],
    ['computed','计算派生值，依赖不变时可以复用缓存。','watch','监听变化，执行请求、保存等操作。'],
    ['props','父组件向子组件传数据。','emit','子组件发事件，父组件监听处理。'],
    ['.stop','阻止事件继续传播。','.prevent','阻止默认行为，例如链接跳转。'],
    ['push','去新地址，新增历史记录。','go','在已有记录间移动，go(-1) 后退一步。'],
    ['Vuex','用 mutation 同步改状态，action 可异步。','Pinia','不需要 mutation，action 可直接修改状态。']
  ],
  ai:[
    ['编组','整体移动多个对象，组内仍可编辑。','锁定','防止误选误改，适合固定底图。'],
    ['点文本','单击输入，手动换行，适合标题。','区域文本','在文本框内自动换行，适合长段正文。'],
    ['剪切蒙版','用路径轮廓限定可见范围，边界清楚。','不透明度蒙版','用灰度控制透明度，白显黑隐，适合渐隐。'],
    ['普通画笔','沿路径应用画笔描边，可调整路径。','斑点画笔','形成填充形状，符合合并条件时可连成一片。'],
    ['释放封套','恢复封套和原内容，方便重新调整。','扩展封套','把变形结果固定成路径，适合定稿。'],
    ['联集','合并重叠的图形，保留整体轮廓。','交集','只保留重叠区域。'],
    ['矢量效果','按路径计算，放大后轮廓依然清晰。','栅格效果','按像素显示，印刷前检查栅格效果分辨率。'],
    ['Shift','画矩形时限制比例，得到正方形。','Alt / Option','从中心向外画，配合 Shift 可从中心画正方形。']
  ]
}
let sprintId='',schedulePhase=''
const expandedSlots=new Set()
function upcoming(now){
  return timetable.find(slot=>now<slot.ends)?.id || bank.id
}
function syncSchedule(now){
  const grid=$('.slotGrid')
  const phase=timetable.map(slot=>now>=slot.ends?'done':now>=slot.opens?'live':slot.opens-now<86400000?'soon':'wait')
  if(grid.dataset.phase===phase.join())return
  const previous=schedulePhase
  schedulePhase=grid.dataset.phase=phase.join()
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
  if(previous && previous!==schedulePhase && timetable.some(s=>s.id===sprintId && now>=s.ends)){
    sprintId=upcoming(now)
    paintSprint()
  }
}
function isMastered(q,saved){
  return !saved.wrong[q.id] && (saved.memory[q.id]==='known' || saved.mistakes?.[q.id]?.streak===2 ||
    (saved.checked[q.id] && grade(q,saved.answers[q.id])===true))
}
function paintSprint(){
  const panel=$('#sprint')
  if(!panel)return
  const id=sprintId||upcoming(Date.now())
  sprintId=id
  panel.dataset.id=id
  const b=BANKS[id],{saved,total,known,done}=courseProgress(b)
  const list=getQuestions(b)
  const graded=list.filter(q=>objective(q)&&saved.checked[q.id]&&complete(q,saved.answers[q.id]))
  const hit=graded.filter(q=>grade(q,saved.answers[q.id])).length
  const accuracy=graded.length?Math.round(100*hit/graded.length)+'%':'—'
  const mastered=list.filter(q=>isMastered(q,saved)).length
  const pct=Math.round(mastered/total*100)
  const wrongN=Object.keys(saved.wrong).length
  const choices=[['wrong','wrong','错题突击',wrongN?wrongN+' 道待巩固':'查看错题本'],
    ['short','cards','简答速背',list.filter(q=>q.type==='short').length+' 道简答题'],
    ['contrast','search','易混知识点',comparisons[id].length+' 组对照'],
    ['timed','score','模拟考试',saved.exam?.deadline&&!saved.exam.submitted?'继续答题':'100 分钟']]
  panel.innerHTML=`<div class="sprintHead"><h2>考前冲刺</h2>
    <div role="group" aria-label="冲刺科目" class="pillGroup">${timetable.map(s=>btn('sprintSubject',s.id==='ai'?'图形设计':'Vue 3','',`data-subject="${s.id}" aria-pressed="${s.id===id}"`)).join('')}</div></div>
    <div class="sprintBody">
      ${btn('sprintStats',`<span class="mastery" style="--pct:${pct}%"><b>${pct}%</b></span>
        <span class="sprintNumbers"><strong>掌握率 ${icon('next',14)}</strong><span>正确率 ${accuracy}</span><span>剩余 ${total-done} 题</span></span>`,'sprintMeter',`aria-label="查看各题型掌握情况，掌握率 ${pct}%，已记住 ${known} 题"`)}
      <div class="sprintLinks">${choices.map(([key,image,title,sub])=>btn('sprintOpen',art(image)+`<span><strong>${title}</strong><small>${sub}</small></span>`,'sprintAction',`data-kind="${key}"`)).join('')}</div>
    </div>`
}
function sprintStats(){
  const b=BANKS[sprintId],{saved}=courseProgress(b)
  const list=getQuestions(b)
  const lines=b.sections.map(s=>{
    const group=list.filter(q=>q.type===s.key)
    const got=group.filter(q=>isMastered(q,saved)).length
    return `<div class="metric"><span>${s.name}</span><div class="track"><div style="width:${100*got/group.length}%"></div></div><b>${got} / ${group.length}</b></div>`
  }).join('')
  showDialog('各题型掌握情况',`<h3>${b.title}</h3>${lines}<p class="muted">已掌握包括原卷答对、标记记住及错题连续答对两次的题目，重复只算一次。待巩固的错题暂不计入。正确率按原卷已批改的客观题计算，剩余题数按原卷未作答统计。</p>`,'sprintDetail')
}
function showComparisons(){
  const title=sprintId==='vue'?'Vue 3':'图形设计'
  const rows=comparisons[sprintId].map(pair=>`<div class="comparePair">${[0,2].map(i=>`<div><b>${esc(pair[i])}</b><p>${esc(pair[i+1])}</p></div>`).join('')}</div>`).join('')
  showDialog(title+' · 易混知识点',rows+btn('sprintOpen','查看全部知识点'+icon('next',16),'secondary wide','data-kind="knowledge"'),'contrastSheet')
}

const sprintActions={
  expandSlot({slotId}){
    if(expandedSlots.has(slotId))expandedSlots.delete(slotId)
    else expandedSlots.add(slotId)
    $('.slotGrid').dataset.phase=''
    syncSchedule(Date.now())
  },
  sprintSubject({subject}){
    sprintId=subject
    paintSprint()
    $('#sprint [aria-pressed=true]').focus({preventScroll:true})
  },
  sprintStats,
  sprintOpen({kind}){
    if(kind==='contrast')return showComparisons()
    modal.close()
    const dest=({short:'cards',wrong:'wrong',timed:'exam',knowledge:'knowledge'})[kind]
    tabMotion.visit(dest,()=>{
      loadBank(sprintId,dest,kind==='short'?'short':'')
      if(kind==='timed')openTimedExam()
    })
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
