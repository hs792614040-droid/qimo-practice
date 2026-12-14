// 套卷单独保存固定的题号顺序和作答，不读写平时练习的成绩。
const inExam = () => mode==='exam'
const examPoints = () => 100 / db.exam.ids.length
const examSizes = [10,25,50]
const examPlans = {
  vue:{10:[4,1,2,3],25:[10,2,6,7],50:[20,2,14,14]},
  ai:{10:[4,2,4],25:[10,5,10],50:[20,10,20]}
}
function validExam(paper, questions) {
  if (!paper || !Array.isArray(paper.ids) || !examSizes.includes(paper.ids.length) ||
      !paper.ids.includes(paper.current) || typeof paper.submitted!=='boolean' ||
      !paper.answers || typeof paper.answers!=='object' || Array.isArray(paper.answers)) return false
  const seen = new Set()
  for (const id of paper.ids) {
    const q = questions.get(id)
    if (!q || !objective(q) || seen.has(normal(q.q))) return false
    seen.add(normal(q.q))
  }
  return Object.entries(paper.answers).every(([id,v])=>paper.ids.includes(id) && validBackupAnswer(questions.get(id),v))
}
function examGroups(size) {
  return examPlans[bank.id][size].map((n,i)=>({n,name:bank.sections[i].name,section:i}))
}
function examHeader() {
  if (!db.exam) return `<b>${icon('exam',20)}随机组卷</b><span class="examTotal">交卷后自动批改</span>`
  const done = db.exam.submitted
  return `<b>${icon('exam',19)}${done?'本卷 '+examStats().score+' 分':'随机套卷 · 100 分'}</b>`+
    btn('examNew',icon('shuffle',16)+(done?'再出一套':'换一套'),'link accent')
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
    <p class="paperRules">从当前题库随机抽取客观题，同卷不重复。多选和填空须整题答对才得分。交卷前可修改答案。</p>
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
    const candidates = all.filter(q=>q.s===section && objective(q) && !caveats[bank.id].has(q.id))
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
function examFooter(first,last) {
  const done = db.exam.submitted
  const action = done?'查看成绩':'提交试卷'
  return btn('prev',icon('prev',17)+'上一题','secondary',first?'disabled':'')+
    (last?btn('board',icon('grid',16)+'答题卡','link'):btn('examFinish',action,'link accent'))+
    (last?btn('examFinish',action,'primary'):btn('next','下一题'+icon('next',17),'primary'))
}
function examStats() {
  const right=[], errors=[], skipped=[]
  for (const q of pool) {
    const result=grade(q,answer(q))
    if (result===null) skipped.push(q)
    else if (result) right.push(q)
    else errors.push(q)
  }
  return {right,errors,skipped,score:right.length*examPoints()}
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
  for (const q of examStats().errors) db.wrong[q.id] = true
  saveDB()
  render()
  examReport()
}
function examReport() {
  const {right,errors,skipped,score}=examStats()
  const rows=examGroups(pool.length).map(({name,section})=>{
    const total=pool.filter(q=>q.s===section).length
    if (!total) return ''
    const n=right.filter(q=>q.s===section).length
    return `<div class="metric"><span>${name}</span><div class="track"><div style="width:${n/total*100}%"></div></div><b>${n*examPoints()} / ${total*examPoints()} 分</b></div>`
  }).join('')
  const list=(label,questions,cls)=>questions.length?`<div class="examIssues"><span>${label}</span><div>${
    questions.map(q=>btn('jump',pool.indexOf(q)+1,'cell '+cls,`data-id="${q.id}" aria-label="查看第 ${pool.indexOf(q)+1} 题解析"`)).join('')}</div></div>`:''
  showDialog(art('score')+'套卷成绩',`<div class="result">
    <div class="ring" style="--percent:${score}%"><b>${score} 分</b></div>
    <div><h3>答对 ${right.length} / ${pool.length} 题</h3>
    <p>满分 100 分 · 每题 ${examPoints()} 分</p></div></div>
    ${rows}
    ${list('答错',errors,'miss')}${list('未答完',skipped,'')}
    <p class="muted">${score===100?'全部答对！可回看解析或再出一套。':
      (errors.length?'答错的题已收入错题本。':'')+'点击题号查看本题作答和解析。'}</p>
    <div class="dialogButtons">${btn('jump','查看答卷','secondary',`data-id="${pool[0].id}"`)}${btn('examNew','再出一套','primary')}</div>`,'examReport')
}
