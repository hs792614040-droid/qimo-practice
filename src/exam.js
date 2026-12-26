// 套卷单独保存固定的题号顺序和作答，不改写平时练习的答案和成绩。
const inExam = () => mode==='exam'
const examPoints = () => 100 / db.exam.ids.length
const examSizes = [10,25,50]
const examDuration = 100*60*1000
const examPlans = {
  vue:{10:[4,1,2,2,1],25:[9,2,5,6,3],50:[18,2,12,13,5]},
  ai:{10:[4,2,3,1],25:[9,5,8,3],50:[18,10,17,5]}
}
const examEligible = q => objective(q) || (q.type==='short' && q.rubric?.length>0)
// 旧版套卷没有计时和标记，仍可按原题号恢复。
function validExam(paper, questions) {
  if (!paper || !Array.isArray(paper.ids) || !examSizes.includes(paper.ids.length) ||
      !paper.ids.includes(paper.current) || typeof paper.submitted!=='boolean' ||
      !paper.answers || typeof paper.answers!=='object' || Array.isArray(paper.answers)) return false
  const keys=['ids','answers','submitted','current','flags','targeted','startedAt','deadline','autoSubmitted']
  if (Object.keys(paper).some(key=>!keys.includes(key))) return false
  if ('startedAt' in paper && (!Number.isSafeInteger(paper.startedAt) || paper.startedAt<0)) return false
  if ('deadline' in paper && (!Number.isSafeInteger(paper.deadline) || paper.deadline-paper.startedAt!==examDuration)) return false
  if ('autoSubmitted' in paper && (!paper.submitted || !paper.deadline || paper.autoSubmitted!==true)) return false
  if ('targeted' in paper && typeof paper.targeted!=='boolean') return false
  if ('flags' in paper && (!Array.isArray(paper.flags) || paper.flags.length>paper.ids.length ||
      !paper.flags.every(id=>paper.ids.includes(id)) || new Set(paper.flags).size!==paper.flags.length)) return false
  const seen = new Set()
  for (const id of paper.ids) {
    const q = questions.get(id)
    if (!q || !examEligible(q) || seen.has(normal(q.q))) return false
    seen.add(normal(q.q))
  }
  return Object.entries(paper.answers).every(([id,v])=>paper.ids.includes(id) && validBackupAnswer(questions.get(id),v))
}
function examGroups(size) {
  return examPlans[bank.id][size].map((n,i)=>({n,name:bank.sections[i].name,section:i}))
}
function remainingExamTime(paper) {
  const seconds=Math.ceil(Math.max(0,Math.min(examDuration,paper.deadline-Date.now()))/1000)
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
}
function examHeader() {
  const paper=db.exam
  if (!paper) return `<b>${icon('exam',20)}随机组卷</b><span class="examTotal">交卷后自动批改</span>`
  const done=paper.submitted
  const status=done ? (paper.autoSubmitted?'到时已交卷':'已交卷') : paper.deadline
    ? `<time id="mockClock" role="timer" aria-live="off" aria-label="模拟考试剩余时间">${remainingExamTime(paper)}</time>`
    : paper.targeted?'错题强化卷':'不限时'
  return `<div class="readScope mockTools">
    <strong>${icon('examTime',17)}${status}</strong>
    ${btn('examFlags',icon('examFlag',16)+'不确定 <span id="examFlagCount">'+(paper.flags?.length||0)+'</span>','flagList')}
    ${btn('examFocus',icon('examExpand',17)+'全屏','paperFocus','aria-label="全屏考试"')}
  </div>
  <div class="readBar paperBar">
    ${btn('board',icon('grid',17)+'答题卡','readIndex')}
    <span id="paperLocation"></span>
    <strong id="paperProgress">${done?examStats().score+' 分':''}</strong>
    ${btn('examNew',done?'再出一套':'换一套','readOrder')}
    ${btn('examFinish',done?'查看成绩':'交卷','paperSubmit')}
  </div>`
}
// Errors and partial credit in the submitted paper come before older mistakes.
// Unanswered and flagged items follow. Fill each section's remaining quota randomly.
function retryPriorities() {
  const ranks=new Map(Object.keys(db.wrong).map(id=>[id,2]))
  if (db.exam?.submitted) {
    for (const id of db.exam.ids) {
      const q=byID.get(id)
      const status=examMark(q,db.exam.answers[id]).status
      if (status==='miss'||status==='partial') ranks.set(id,3)
      else if ((!status||isFlagged(q)) && !ranks.has(id)) ranks.set(id,1)
    }
  }
  for (const id of ranks.keys()) if (caveats[bank.id].has(id) || !byID.has(id) || !examEligible(byID.get(id))) ranks.delete(id)
  return ranks
}
function examOptions(size, timed=false, targeted=false) {
  const plan = examGroups(size)
  const available=retryPriorities().size
  const choices = examSizes.map((n,i)=>btn('examLength',
    `<strong>${n} 题</strong><small>${['快速测验','标准套卷','综合套卷'][i]}</small>`,
    'examSize',`data-length="${n}" aria-pressed="${size===n}"`)).join('')
  const mix = plan.map(({n,name},i)=>`<span><i class="mix${i}"></i>${name} <b>${n}</b></span>`).join('')
  const bar = plan.map(({n},i)=>`<i class="mix${i}" style="flex:${n}"></i>`).join('')
  return `<div class="examOptions" data-size="${size}" data-timed="${timed}" data-targeted="${targeted}">
    <div class="paperIntro"><div><h2>${db.exam?esc(bank.title):'选择套卷题量'}</h2>
    <p>满分 <b>100</b> 分 · 每题 ${100/size} 分</p></div>${art('score')}</div>
    <div class="examSizes" role="group" aria-label="选择题量">${choices}</div>
    <div class="examMix"><div class="mixBar">${bar}</div><div class="mixLabels">${mix}</div></div>
    <div class="segments mockKinds" role="group" aria-label="考试时长">
      ${btn('examTiming','不限时','','data-clock-mode="free" aria-pressed="'+!timed+'"')}
      ${btn('examTiming',icon('examTime',17)+'模拟 · 100 分钟','','data-clock-mode="timed" aria-pressed="'+timed+'"')}
    </div>
    ${available?btn('examTarget',icon(targeted?'check':'target',18)+'错题优先 <span>可强化 '+available+' 题</span>','examTarget',`aria-pressed="${targeted}"`):''}
    <p class="paperRules">${timed?'开始后计时 100 分钟，切出页面继续计时，到时自动交卷。':'随时离开，作答自动保存。'}${targeted?'优先选失分题、历史错题和待检查题，按题型随机补足。':'随机抽题，同卷不重复。'}多选和填空须全部答对，简答题按关键词估分。</p>
    ${db.exam?`<p class="replaceNotice">开始新卷将替换当前${db.exam.submitted?'答卷':'未提交的套卷和作答'}。</p>`:''}
    ${btn('startExam',icon(timed?'examTime':'shuffle',18)+(timed?'开始模拟':targeted?'开始强化':'随机出卷')+' · '+size+' 题','primary',`data-length="${size}"`)}
  </div>`
}
function examNew() {
  showDialog('再出一套',examOptions(db.exam.ids.length,!!db.exam.deadline),'paperDialog')
}
function openTimedExam() {
  if (!inExam()) return
  if (db.exam?.deadline && !db.exam.submitted) {
    refreshExamTimer()
    if (!db.exam.submitted) toast('已继续计时中的模拟考试')
    return
  }
  if (db.exam) showDialog('模拟考试',examOptions(db.exam.ids.length,true),'paperDialog')
  else $('#question .examOptions').outerHTML=examOptions(25,true)
}
function changeExamOption(data,el) {
  const options=el.closest('.examOptions')
  const {size,timed,targeted}=options.dataset
  const next=examOptions(+data.length||+size,data.clockMode?data.clockMode==='timed':timed==='true',
    data.action==='examTarget'?targeted!=='true':targeted==='true')
  options.outerHTML=next
  const search=data.length?'[data-length="'+data.length+'"]':data.clockMode?'[data-clock-mode="'+data.clockMode+'"]':''
  $(`[data-action="${data.action}"]${search}`)?.focus({preventScroll:true})
}
function startExam(size,timed=false,targeted=false) {
  if (!inExam() || !examSizes.includes(size)) return
  const ids = [], seen = new Set()
  const ranks=targeted?retryPriorities():null
  for (const {n,section} of examGroups(size)) {
    const candidates = all.filter(q=>q.s===section && examEligible(q) && !caveats[bank.id].has(q.id))
    for(let i=candidates.length-1;i>0;i--){
      const pick=Math.floor(Math.random()*(i+1))
      ;[candidates[i],candidates[pick]]=[candidates[pick],candidates[i]]
    }
    if (ranks) candidates.sort((a,b)=>(ranks.get(b.id)||0)-(ranks.get(a.id)||0))
    let left = n
    for (const q of candidates) {
      const key = normal(q.q)
      if (seen.has(key)) continue
      seen.add(key)
      ids.push(q.id)
      if (!--left) break
    }
    if (left) return showDialog('暂时无法出卷','<p>本题库可用题目不足，请选择较短的套卷。</p>')
  }
  const startedAt=Date.now()
  db.exam = {ids,current:ids[0],answers:{},submitted:false,startedAt,flags:[],targeted}
  if (timed) db.exam.deadline=startedAt+examDuration
  modal.close()
  changeMode('exam')
  refreshExamTimer()
}
const isFlagged=q=>db.exam.flags?.includes(q.id)
function examArticle(q,i) {
  const v=answer(q), done=db.exam.submitted
  return `<article class="paperRow body" tabindex="-1" data-read="${q.id}" aria-labelledby="stem-${q.id}">
    <div class="stem"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
      <h3 id="stem-${q.id}">${questionHTML(q)}</h3></div>
    ${fields(q,v,done)}
    ${done?(isFlagged(q)?'<p class="examFlagNote">作答时标记为不确定</p>':'')+explanation(q,v,grade(q,v)):
      btn('flagQuestion',icon('examFlag',16)+'不确定','examFlag',`data-id="${q.id}" aria-pressed="${!!isFlagged(q)}" aria-label="第 ${i+1} 题不确定"`)}
  </article>`
}
function renderExam() {
  const done=db.exam.submitted
  // Use the actual saved paper so legacy papers retain their original questions and points.
  const html=renderParts(examArticle,count=>`${count} 题 · 每题 ${examPoints()} 分 · 共 ${count*examPoints()} 分`)
  $('#question').innerHTML=html+`<div class="readEnd">
    ${btn('readingTop',icon('toTop',17)+'回顶部','link')}
    ${btn('examFinish',done?'查看成绩':'提交试卷','primary')}</div>`
  $('#hints').innerHTML=''
  renderBoard()
  bindReadingRows()
  if (db.exam.deadline && !done) queueMicrotask(refreshExamTimer)
}
function updateExamProgress(count) {
  if(!db.exam.submitted) $('#paperProgress').textContent='已答 '+count+'/'+pool.length
  $('#tabs').style.setProperty('--position',count/pool.length)
}
function examMark(q, v) {
  const full = examPoints()
  if (objective(q)) {
    const correct = grade(q,v)
    return {status:correct===null?'':correct?'good':'miss', earned:correct?full:0}
  }
  return shortMark(q,v,full)
}
function shortMark(q,v,full) {
  const text = normal(v)
  // 成对概念在同一条回答内匹配，其他要点允许分行作答。
  const parts = String(v??'').split(/[。；;\n]|[,，](?=\s*\.?[a-z])/i).map(normal).filter(Boolean)
  const hits = q.rubric.map(({groups,paired})=>{
    const phrases = paired ? parts : [text]
    return phrases.some(phrase=>groups.every(group=>group.some(word=>phrase.includes(word))))
  })
  const count = hits.filter(Boolean).length
  const earned = Math.round(full*10*count/hits.length)/10
  return {hits,count,earned,status:!text?'':count===hits.length?'good':count?'partial':'miss'}
}
function examStats() {
  const right=[], partial=[], errors=[], skipped=[]
  const totals = bank.sections.map(()=>0)
  for (const q of pool) {
    const {status,earned}=examMark(q,answer(q))
    totals[q.s]+=Math.round(earned*10)
    if (!status) skipped.push(q)
    else if (status==='good') right.push(q)
    else if (status==='partial') partial.push(q)
    else errors.push(q)
  }
  const score=totals.reduce((a,b)=>a+b,0)/10
  return {right,partial,errors,skipped,score,totals:totals.map(n=>n/10)}
}
function examFinish() {
  if (!inExam() || !db.exam) return
  if (db.exam.submitted) return examReport()
  const missing=pool.filter(q=>!complete(q,answer(q)))
  const pending = missing.length
  const total = pool.length
  const tip = pending ? `还有 <strong class="bad">${pending} 题</strong>未答完，交卷后这些题计 0 分。` :
    `已答完全部 ${total} 题，满分 100 分。`
  showDialog('确认交卷？',`<p>${tip}提交后将自动批改，不能再修改答案。</p>
    ${db.exam.flags?.length?btn('examFlags',icon('examFlag',16)+'检查 '+db.exam.flags.length+' 道不确定的题','link flagList'):''}
    <div class="dialogButtons">${pending?btn('jump','继续未答题','secondary',`data-id="${missing[0].id}"`):btn('close','继续检查','secondary')}
    ${btn('examSubmit','确认交卷','primary')}</div>`)
}
// Freeze once, and apply only graded objective answers to the matching course's mistake history.
function sealPaper(record,questions,expired) {
  const paper=record.exam
  if (paper.submitted) return
  paper.submitted=true
  if (expired) paper.autoSubmitted=true
  for (const id of paper.ids) {
    const q=questions.get(id)
    if (!objective(q)) continue
    const right=grade(q,paper.answers[id])
    if (right!==null) trackMistake(q,right,record)
  }
}
function examSubmit(expired=false) {
  if (!inExam() || !db.exam || db.exam.submitted) return
  sealPaper(db,byID,expired===true || Date.now()>=db.exam.deadline)
  saveDB()
  render()
  locateReading(item.id)
  examReport()
}
function examReport() {
  const {right,partial,errors,skipped,score,totals}=examStats()
  const hasShort=pool.some(q=>q.type==='short')
  const rows=examGroups(pool.length).map(({name,section})=>{
    const total=pool.filter(q=>q.s===section).length
    if (!total) return ''
    const max=total*examPoints()
    const lost=Math.round((max-totals[section])*10)/10
    return `<div class="metric"><span>${sectionNumber(section)}　${name}</span><div class="track"><div style="width:${totals[section]/max*100}%"></div></div><b>${totals[section]} / ${max} 分</b><small>${lost?'失 '+lost+' 分':'满分'}</small></div>`
  }).join('')
  const list=(label,questions,cls)=>questions.length?`<div class="examIssues"><span>${label}</span><div>${
    questions.map(q=>btn('jump',pool.indexOf(q)+1,'cell '+cls,`data-id="${q.id}" aria-label="查看第 ${pool.indexOf(q)+1} 题解析"`)).join('')}</div></div>`:''
  showDialog(art('score')+'套卷成绩',`<div class="result">
    <div class="ring" style="--percent:${score}%"><b>${score} 分</b></div>
    <div><h3>答对 ${right.length} / ${pool.length} 题</h3>
    <p>满分 100 分 · 每题 ${examPoints()} 分</p>
    ${db.exam.autoSubmitted?'<p class="examAuto">时间到，已自动交卷</p>':''}</div></div>
    ${rows}
    ${list('部分得分',partial,'partial')}${list('未得分',errors,'miss')}${list('未答完',skipped,'')}${list('不确定',pool.filter(isFlagged),'examFlagged')}
    <p class="muted">${errors.some(objective)?'答错的客观题已收入错题本。':''}${hasShort?'简答题按关键词估分，可对照参考要点核对。':''}${score===100?'全部答对！':'点击题号查看作答和解析。'}</p>
    ${retryPriorities().size?btn('examRetry',icon('target',17)+'按错题重新组卷','secondary retryExam'):''}
    <div class="dialogButtons">${btn('jump','查看答卷','secondary',`data-id="${pool[0].id}"`)}${btn('examNew','再出一套','primary')}</div>`,'examReport')
}
function toggleExamFlag({id},el) {
  if (!inExam()||!db.exam||db.exam.submitted||!db.exam.ids.includes(id)) return
  const flags=new Set(db.exam.flags)
  if (flags.has(id)) flags.delete(id)
  else flags.add(id)
  db.exam.flags=[...flags]
  el.setAttribute('aria-pressed',flags.has(id))
  $('#examFlagCount').textContent=flags.size
  setReadingItem(byID.get(id))
  saveDB()
  renderBoard()
}
function showExamFlags() {
  const flagged=pool.filter(isFlagged)
  const buttons=flagged.map(q=>btn('jump',
    `<b>${pool.indexOf(q)+1}</b><span>${esc(q.q)}</span>${icon('next',16)}`,
    'flagJump',`data-id="${q.id}"`)).join('')
  showDialog('不确定的题目',buttons||'<p>暂时没有标记。点击试题下方的「不确定」，就能从这里快速回看。</p>')
}

// A single absolute deadline per paper survives background throttling, reloads and course changes.
let examTimer
function refreshExamTimer() {
  clearTimeout(examTimer)
  if (!bank) return
  const now=Date.now()
  let next=Infinity
  for (const id of Object.keys(BANKS)) {
    const current=id===bank.id
    const record=current?db:read(id,{})
    const paper=record?.exam
    if (!paper?.deadline || paper.submitted) continue
    const visible=current && inExam()
    const left=paper.deadline-now
    if (left>0) {
      next=Math.min(next,left)
      if (visible && !document.hidden) {
        const clock=$('#mockClock')
        if (clock) {
          clock.textContent=remainingExamTime(paper)
          clock.classList.toggle('urgent',left<=5*60*1000)
        }
        next=Math.min(next,left%1000 || 1000)
      }
      continue
    }
    if (visible) examSubmit(true)
    else {
      const questions=current?byID:new Map(getQuestions(BANKS[id]).map(q=>[q.id,q]))
      if (!validExam(paper,questions)) continue
      sealPaper(record,questions,true)
      if (current) { saveDB(); renderCounts() }
      else save(id,record)
      if (mode==='schedule') { renderSchedule(); updateCountdown() }
      toast((id==='vue'?'Vue':'图形设计')+'模拟考试已到时，已自动交卷')
    }
  }
  if (Number.isFinite(next)) examTimer=setTimeout(refreshExamTimer,Math.min(next,examDuration))
}
function registerExamExtras() {
  Object.assign(icons,{
    examTime:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
    examFlag:'M5 22V4c5-5 9 4 15 0v10c-6 4-10-5-15 0',
    examExpand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
  })
  Object.assign(actions,{
    examLength:changeExamOption,examTiming:changeExamOption,examTarget:changeExamOption,
    startExam(data,el) {
      const config=el.closest('.examOptions').dataset
      startExam(+data.length,config.timed==='true',config.targeted==='true')
    },
    examRetry() { showDialog('错题强化卷',examOptions(db.exam.ids.length,false,true),'paperDialog') },
    flagQuestion:toggleExamFlag,examFlags:showExamFlags,
    examFocus(){toggleFocusView()}
  })
  // Lock responses arriving in the same task as the deadline, before the delegated answer handlers.
  function guardDeadline(event) {
    if (!inExam() || !db?.exam?.deadline || db.exam.submitted || Date.now()<db.exam.deadline) return
    if (event.cancelable) event.preventDefault()
    event.stopImmediatePropagation()
    refreshExamTimer()
  }
  for (const name of ['click','keydown','input']) document.addEventListener(name,guardDeadline,true)
  window.addEventListener('pageshow',refreshExamTimer)
  window.addEventListener('focus',refreshExamTimer)
  document.addEventListener('visibilitychange',refreshExamTimer)
  queueMicrotask(refreshExamTimer)
}
