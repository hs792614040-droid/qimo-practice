// 套卷单独保存固定的题号顺序和作答，不读写平时练习的成绩。
const inExam = () => mode==='exam'
const examPoints = () => 100 / db.exam.ids.length
const examSizes = [10,25,50]
const examPlans = {
  vue:{10:[4,1,2,2,1],25:[9,2,5,6,3],50:[18,2,12,13,5]},
  ai:{10:[4,2,3,1],25:[9,5,8,3],50:[18,10,17,5]}
}
const examEligible = q => objective(q) || (q.type==='short' && q.rubric?.length>0)
// 旧版套卷只含客观题，按原题号恢复，换卷时再应用新配比。
function validExam(paper, questions) {
  if (!paper || !Array.isArray(paper.ids) || !examSizes.includes(paper.ids.length) ||
      !paper.ids.includes(paper.current) || typeof paper.submitted!=='boolean' ||
      !paper.answers || typeof paper.answers!=='object' || Array.isArray(paper.answers)) return false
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
const examNumber = section => '第'+'一二三四五'[section]+'大题'
const examSection = q => examNumber(q.s)+'　'+q.name
function examHeader() {
  if (!db.exam) return `<b>${icon('exam',20)}随机组卷</b><span class="examTotal">交卷后自动批改</span>`
  const done = db.exam.submitted
  return `<div class="readBar paperBar">
    ${btn('board',icon('grid',17)+'答题卡','readIndex')}
    <span id="paperLocation"></span>
    <strong id="paperProgress">${done?examStats().score+' 分':''}</strong>
    ${btn('examNew',done?'再出一套':'换一套','readOrder')}
    ${btn('examFinish',done?'查看成绩':'交卷','paperSubmit')}
  </div>`
}
function examOptions(size) {
  const plan = examGroups(size)
  const choices = examSizes.map((n,i)=>btn('examLength',
    `<strong>${n} 题</strong><small>${['快速测验','标准套卷','综合套卷'][i]}</small>`,
    'examSize',`data-length="${n}" aria-pressed="${size===n}"`)).join('')
  const mix = plan.map(({n,name},i)=>`<span><i class="mix${i}"></i>${name} <b>${n}</b></span>`).join('')
  const bar = plan.map(({n},i)=>`<i class="mix${i}" style="flex:${n}"></i>`).join('')
  return `<div class="examOptions">
    <div class="paperIntro"><div><h2>${db.exam?esc(bank.title):'选择套卷题量'}</h2>
    <p>满分 <b>100</b> 分 · 每题 ${100/size} 分</p></div>${art('score')}</div>
    <div class="examSizes" role="group" aria-label="选择题量">${choices}</div>
    <div class="examMix"><div class="mixBar">${bar}</div><div class="mixLabels">${mix}</div></div>
    <p class="paperRules">随机抽题，同卷不重复。多选和填空须全部答对。简答题按关键词估分，可得部分分数。</p>
    ${db.exam?`<p class="replaceNotice">开始新卷将替换当前${db.exam.submitted?'答卷':'未提交的套卷和作答'}。</p>`:''}
    ${btn('startExam',icon('shuffle',18)+'随机出卷 · '+size+' 题','primary',`data-length="${size}"`)}
  </div>`
}
function examNew() {
  showDialog('再出一套',examOptions(db.exam.ids.length),'paperDialog')
}
function startExam(size) {
  if (!inExam() || !examSizes.includes(size)) return
  const ids = [], seen = new Set()
  for (const {n,section} of examGroups(size)) {
    // 先洗牌，再按题干去重。相同题干的两种选项顺序都有机会入卷。
    const candidates = all.filter(q=>q.s===section && examEligible(q) && !caveats[bank.id].has(q.id))
    let left = n
    while (left && candidates.length) {
      const i = Math.floor(Math.random()*candidates.length)
      const [q] = candidates.splice(i,1)
      const key = normal(q.q)
      if (seen.has(key)) continue
      seen.add(key)
      ids.push(q.id)
      left--
    }
    if (left) return showDialog('暂时无法出卷','<p>本题库可用题目不足，请选择较短的套卷。</p>')
  }
  db.exam = {ids,current:ids[0],answers:{},submitted:false}
  modal.close()
  changeMode('exam')
}
function examArticle(q,i) {
  const v=answer(q), done=db.exam.submitted
  return `<article class="paperRow body" tabindex="-1" data-read="${q.id}" aria-labelledby="stem-${q.id}">
    <div class="stem"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
      <h3 id="stem-${q.id}">${questionHTML(q)}</h3></div>
    ${fields(q,v,done)}
    ${done?explanation(q,v,grade(q,v)):''}
  </article>`
}
function renderExam() {
  const done=db.exam.submitted
  // Use the actual saved paper so legacy papers retain their original questions and points.
  const sections=[]
  for (const [i,q] of deck.entries()) {
    if (!i || deck[i-1].s!==q.s) sections.push({first:q,rows:[]})
    sections.at(-1).rows.push(examArticle(q,i))
  }
  const html=sections.map(({first,rows})=>`<section class="paperPart" aria-labelledby="part-${first.s}">
    <h2 class="paperHeading" id="part-${first.s}"><span>${examNumber(first.s)}</span>${first.name}
      <small>${rows.length} 题 · 每题 ${examPoints()} 分 · 共 ${rows.length*examPoints()} 分</small></h2>
    ${rows.join('')}
  </section>`).join('')
  $('#question').innerHTML=html+`<div class="readEnd">
    ${btn('readingTop',icon('toTop',17)+'回顶部','link')}
    ${btn('examFinish',done?'查看成绩':'提交试卷','primary')}</div>`
  $('#hints').innerHTML=''
  renderBoard()
  bindReadingRows()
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
    <div class="dialogButtons">${pending?btn('jump','继续未答题','secondary',`data-id="${missing[0].id}"`):btn('close','继续检查','secondary')}
    ${btn('examSubmit','确认交卷','primary')}</div>`)
}
function examSubmit() {
  if (!inExam() || !db.exam || db.exam.submitted) return
  db.exam.submitted = true
  for (const q of examStats().errors) if (objective(q)) db.wrong[q.id] = true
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
    return `<div class="metric"><span>${examNumber(section)}　${name}</span><div class="track"><div style="width:${totals[section]/max*100}%"></div></div><b>${totals[section]} / ${max} 分</b></div>`
  }).join('')
  const list=(label,questions,cls)=>questions.length?`<div class="examIssues"><span>${label}</span><div>${
    questions.map(q=>btn('jump',pool.indexOf(q)+1,'cell '+cls,`data-id="${q.id}" aria-label="查看第 ${pool.indexOf(q)+1} 题解析"`)).join('')}</div></div>`:''
  showDialog(art('score')+'套卷成绩',`<div class="result">
    <div class="ring" style="--percent:${score}%"><b>${score} 分</b></div>
    <div><h3>答对 ${right.length} / ${pool.length} 题</h3>
    <p>满分 100 分 · 每题 ${examPoints()} 分</p></div></div>
    ${rows}
    ${list('部分得分',partial,'partial')}${list('未得分',errors,'miss')}${list('未答完',skipped,'')}
    <p class="muted">${errors.some(objective)?'答错的客观题已收入错题本。':''}${hasShort?'简答题按关键词估分，可对照参考要点核对。':''}${score===100?'全部答对！':'点击题号查看作答和解析。'}</p>
    <div class="dialogButtons">${btn('jump','查看答卷','secondary',`data-id="${pool[0].id}"`)}${btn('examNew','再出一套','primary')}</div>`,'examReport')
}
