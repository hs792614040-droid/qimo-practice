const $ = selector => document.querySelector(selector)
const icons = {
  game:'M8 5h8q4 0 5 6l1 6q0 4-3 3l-4-4H9l-4 4q-3 1-3-3l1-6q1-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2.8-2h.1',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
  exam:'M5 3h10l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm9 0v5h5M8 11h5m-5 4 2 2 5-5',
  target:'M21 12a9 9 0 1 1-9-9m0 5a4 4 0 1 0 4 4m-4 0 6-6m-1-3v4h4',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload:'M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  practice:'M13 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-7M17.5 3.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z',
  cards:'M12 5v16 M16 13h2 M16 9h2 M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z M6 13h2 M6 9h2',
  contents:'M8 5h13 M13 12h8 M13 19h8 M3 10a2 2 0 0 0 2 2h3 M3 5v12a2 2 0 0 0 2 2h3',
  known:'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20 m9 9.5 2 2 4-4',
  again:'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8 M3 3v5h5',
  toTop:'M5 3h14 m18 13-6-6-6 6 M12 7v14',
  wrong:'M5 18V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12M10 8l4 4M14 8l-4 4',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  moon:'M21 13A9 9 0 0 1 11 3a9.1 9.1 0 1 0 10 10Z',
  sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.3 1.3m11.4 11.4L19 19M5 19l1.3-1.3M17.7 6.3 19 5',
  settings:'M9.4 4.6 10 2h4l.6 2.6 2 1.2 2.6-.8 2 3.5-2 1.9v3.2l2 1.9-2 3.5-2.6-.8-2 1.2L14 22h-4l-.6-2.6-2-1.2-2.6.8-2-3.5 2-1.9v-3.2l-2-1.9 2-3.5 2.6.8Z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0Z',
  swap:'M3 8h17l-4.5-4.5M21 16H4l4.5 4.5',
  book:'M12 6C9 4 6 4 2 4v15c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2Zm0 0v15',
  layers:'M2 7.5 12 2l10 5.5L12 13ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  shuffle:'M3 6h2c5.5 0 7 12 12 12h4l-3-3m0 6 3-3M3 18h2q2 0 4-3.5M14.5 8Q16 6 18 6h3l-3-3m0 6 3-3',
  next:'m9 5 7 7-7 7', prev:'m15 5-7 7 7 7', down:'m6 9 6 6 6-6',
  close:'m6 6 12 12M18 6 6 18', yes:'m4 12 5 5L20 6',
  eye:'M2 12q4-7 10-7t10 7q-4 7-10 7T2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  bulb:'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9ZM10 22h4M12 18v-6L9.5 9.5m2.5 2.5 2.5-2.5',
  report:'M6 4h3m6 0h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M9 2h6v4H9zM8 13l3 3 5-6',
  check:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM8 12l3 3 5-6',
  bolt:'M13 2 4 14h7l-1 8 10-13h-8z',
  keyboard:'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
  play:'M7 4v16l13-8Z'
}
function icon(name, size=18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
}
function esc(value) {
  return String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function btn(action, label, cls='', attrs='') {
  return `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`
}
const cache = new Map()
function read(key, fallback) {
  if (cache.has(key)) return cache.get(key)
  try { return JSON.parse(localStorage.getItem('shiti.' + key)) ?? fallback }
  catch { return fallback }
}
let canSave = true
function save(key, value, replace=false) {
  try {
    if(!replace)mergeBeforeSave(key,value)
    localStorage.setItem('shiti.' + key, JSON.stringify(value))
    syncSavedBank(key,value)
    cache.delete(key)
    canSave = !cache.size
    return true
  }
  catch {
    cache.set(key,value)
    if (canSave) toast('浏览器存储不可用，进度只能保留到关闭页面')
    canSave = false
    return false
  }
}
let toastTimer
function toast(message) {
  const el = $('#toast')
  el.textContent = message
  el.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('visible'), 1900)
}

const modal = $('#modal')
const prefs = {instant:true, autoNext:true, sound:true, vibration:true, dark:false, large:false, ...read('prefs', {})}
prefs.followSystem ??= !prefs.dark
// 旧版两个开关彼此独立，可能显示自动跳题已开启，实际却没有判分。
if (prefs.feedbackVersion!==2) {
  Object.assign(prefs,{feedbackVersion:2, instant:true, autoNext:true})
  save('prefs',prefs)
}
const modes = {schedule:'考试时间', practice:'刷题练习', cards:'背题', knowledge:'知识点', wrong:'错题本', exam:'出套卷'}
const empty = () => ({answers:{}, checked:{}, wrong:{}, mistakes:{}, memory:{}, positions:{}, shuffled:{}, orders:{}})
let bank, all, db, byID, mode, item, pool, deck, review
let onlyAgain = false, topic = '', cardSource = ''
const saveDB = () => save(bank.id, db)
const sectioned = () => !topic && !cardSource && !onlyAgain && (mode === 'practice' || mode === 'cards')
const positionKey = () => [mode,cardSource,topic].filter(Boolean).join('-')
const cardMode = () => mode === 'cards'
const practiceNow = () => !inExam() && (prefs.instant || mode === 'wrong')
const isMissing = q => q.ans === null
const objective = q => !isMissing(q) && q.type !== 'short'
const valid = q => !isMissing(q)
const values = () => inExam() ? db.exam : mode === 'wrong' ? review : db
const answer = q => values().answers[q.id]
const checked = q => inExam() ? db.exam.submitted : Boolean(values().checked[q.id])
const normal = value => String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,'')
function equivalent(value, expected) {
  const actual = normal(value)
  const canonical = normal(expected)
  if (!actual) return false
  if (actual === canonical) return true
  if (canonical.includes('+') && actual.includes('+')) {
    const keys = s => s.replace(/control/g,'ctrl').split('+').sort().join('+')
    return keys(actual) === keys(canonical)
  }
  const variants = canonical.match(/^([^()]+)\(([^()]+)\)$/)
  if (variants && [variants[1], variants[2], variants[1]+variants[2]].includes(actual)) return true
  const aliases = {
    'component()':['component','app.component','app.component()'],
    'component':['<component>'], 'a-layout-header':['<a-layout-header>'],
    '首字母大写':['大驼峰','pascalcase'], '自定义事件':['emit','$emit','emit()'],
    'v-bind':[':'], 'v-slot':['#'], 'xmlhttprequest':['xhr'],
    '路径':['混合轴'], 'ctrl+enter':['|']
  }
  return Object.hasOwn(aliases,canonical) && aliases[canonical].includes(actual)
}
function complete(q, v) {
  if (isMissing(q)) return false
  if (q.type === 'fill') return q.fields.every((_, i) => v?.[i]?.trim())
  return Array.isArray(v) ? v.length > 0 : Boolean(v?.trim())
}
// The two blanks in these questions list independent concepts in either order.
const unorderedPairs = new Set(['模板；样式', '线性渐变；径向渐变', '闭合路径；复合路径'])
function matchFields(q, v) {
  const match = q.fields.map((key,i) => equivalent(v?.[i],key))
  if (unorderedPairs.has(q.ans) && q.fields.every((key,i)=>equivalent(v?.[1-i],key))) return [true,true]
  return match
}
function grade(q, v) {
  if (!objective(q) || !complete(q, v)) return null
  if (q.type === 'multi') return [...v].sort().join('') === [...q.ans].sort().join('')
  if (q.type === 'fill') return matchFields(q,v).every(Boolean)
  return v === q.ans
}
function mark(q, v) {
  const right = grade(q,v)
  if (right === null) return
  // 重练的判分只更新错题本，保留原卷作答和成绩。
  values().checked[q.id] = true
  trackMistake(q,right)
  return right
}
function getQuestions(b) {
  return b.sections.flatMap((s,i) => s.items.map((q,n) => ({
    ...q, type:s.key, name:s.name, s:i, n, id:i+'-'+n,
    fields:s.key === 'fill' ? q.ans.split('；') : undefined
  })))
}
function loadBank(id, initialMode='', source='') {
  flushReading()
  bank = BANKS[id]
  save('active', id)
  db = {...empty(), ...read(id,{})}
  syncLoadedBank(id,db)
  all = getQuestions(bank)
  byID = new Map(all.map(q => [q.id,q]))
  if (db.exam && !validExam(db.exam,byID)) delete db.exam
  initMistakes()
  updateTheme()
  $('#subject').textContent = bank.title
  $('#meta').innerHTML = `<span>${icon('book')}${bank.id==='ai'?'<span class="appName">Illustrator ·</span>':''}${bank.scope}</span><span>${icon('layers')}共 ${all.length} 题</span><span>${icon('grid')}${bank.sections.length} 种题型</span>`
  if (initialMode) return changeMode(initialMode,null,false,'',source)
  if (db.mode==='exam') return changeMode('exam')
  const resume = db.mode==='cards'?'cards':'practice'
  changeMode(resume, null, false, db.topic, db.cardSource)
}
function scopedQuestions() {
  if (cardSource==='short') return all.filter(q=>q.type==='short')
  if (reviewing()) return mistakePool()
  const wrongOnly = cardSource==='wrong'
  return all.filter(q=>(!topic||q.topic===topic) && (!wrongOnly||db.wrong[q.id]))
}
function changeMode(nextMode, id, again=false, selectedTopic='', source='') {
  flushReading()
  if (mode==='knowledge') knowledgeScroll=scrollY
  const leavingOverview = !continuous()
  if(nextMode!=='wrong'||!reviewing()||topic!==selectedTopic) resetMistakeView()
  mode = nextMode
  shownAnswers.clear()
  if (leavingOverview || !continuous() || $('#workspace').classList.contains('reading')) window.scrollTo(0,0)
  onlyAgain = again
  topic = all.some(q=>q.topic===selectedTopic) ? selectedTopic : ''
  cardSource = cardMode() && ['wrong','short'].includes(source) ? source : ''
  // 浏览考试时间、知识点和小游戏不覆盖答题进度。
  if (!continuous()) {
    pool = deck = []
    item = null
    render()
    $('#announce').textContent = mode==='game'?'做题小游戏':modes[mode]
    return
  }
  if (inExam()) {
    db.mode = mode
    pool = db.exam ? db.exam.ids.map(key=>byID.get(key)) : []
    return buildDeck(db.exam?.current)
  }
  if (cardSource && !scopedQuestions().length) cardSource = ''
  if (mode==='practice' || mode==='cards') {
    db.mode = mode
    db.topic = topic
    db.cardSource = cardSource
  }
  if (reviewing()) review = {answers:{},checked:{}}
  pool = scopedQuestions().filter(q=>!onlyAgain || db.memory[q.id]==='again')
  buildDeck(id || db.positions[positionKey()])
}
function buildDeck(id) {
  item = pool.find(q => q.id === id) || pool[0]
  deck = inExam() || (reviewing() && mistakesView.sort) ? pool.slice() : readingOrder()
  if (item) {
    if (inExam()) db.exam.current = item.id
    else if (!onlyAgain) db.positions[positionKey()] = item.id
  }
  saveDB()
  render()
  if (item) locateReading(item.id)
  else $('#announce').textContent = modes[mode]
}
function move(step) {
  const next = deck[deck.indexOf(item)+step]
  if (next) locateReading(next.id)
}
function toggleOrder() {
  db.shuffled[mode] = !db.shuffled[mode]
  for (const name of Object.keys(db.orders)) if (name.startsWith(mode)) delete db.orders[name]
  buildDeck(item.id)
  toast(db.shuffled[mode] ? '已在各题型内打乱题序' : '已恢复原卷题序')
}
function renderCounts() {
  const n = Object.keys(db.wrong).length
  $('#modes [data-mode="wrong"] .count').textContent = n>99?'99+':n||''
}
// Only animate a row's contents, keeping navigation and scroll targets stationary.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
let entrances
function observePage(){
  entrances?.disconnect()
  if(reduceMotion.matches || !('IntersectionObserver' in window))return
  entrances ??= new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue
      entrances.unobserve(target)
      if(!target.isConnected || target.matches('.readingNow') || document.documentElement.dataset.travel)continue
      target.classList.add('glassEnter')
    }
  })
  const targets = mode==='schedule' ? '#schedulePage .examSlot' :
    mode==='knowledge' ? '#studyPage .hero, .kgChapter' :
    '#studyPage .hero, #board:not(:empty), #question article, #question .examOptions, #question .placeholder'
  document.querySelectorAll(targets).forEach(el=>{
    el.classList.remove('glassEnter')
    entrances.observe(el)
  })
}
document.addEventListener('animationend',e=>{
  if(e.animationName==='glassIn')e.target.closest('.glassEnter')?.classList.remove('glassEnter')
})
function syncHeader(){
  document.querySelector('body>header').classList.toggle('compact',scrollY>22)
}
window.addEventListener('scroll',syncHeader,{passive:true})
function render() {
  renderPage()
  syncHeader()
  observePage()
}
function renderPage() {
  const home = mode==='schedule', guide = mode==='knowledge'
  document.body.dataset.mode = mode
  $('#workspace').classList.toggle('reading',continuous() && !!item)
  $('#board').setAttribute('aria-label',cardMode()?'背题目录':'题号导航')
  if (!continuous() || !item) clearReading()
  document.title = home?'考试时间 · 期末练习题':(mode==='game'?'做题小游戏':modes[mode])+' · '+bank.title
  $('#schedulePage').hidden = !home
  $('#studyPage').hidden = home || mode==='game'
  $('#gamePage').hidden = mode!=='game'
  if (mode!=='game') {
    courier.leave()
    $('#gamePage').replaceChildren()
  }
  $('#examGame').hidden=!(inExam() && item)
  $('#examGame').innerHTML=inExam() && item ? courier.invite() : ''
  $('#knowledgePage').hidden = !guide
  $('#workspace').hidden = $('#hints').hidden = guide
  renderMistakeTools()
  tabMotion.update()
  if (home) {
    $('#question').replaceChildren()
    $('#board').replaceChildren()
    renderSchedule()
    updateCountdown()
    return
  }
  $('#schedulePage').replaceChildren()
  updateCountdown()
  if (mode==='game') {
    $('#question').replaceChildren()
    $('#board').replaceChildren()
    return courier.enter()
  }
  if (guide) {
    $('#question').replaceChildren()
    $('#board').replaceChildren()
    return renderKnowledge()
  }
  const tabs = $('#tabs')
  tabs.setAttribute('aria-label',inExam()?'套卷操作':cardMode()?'背题操作':reviewing()?'错题重练操作':'刷题练习操作')
  $('#workspace').classList.toggle('examMode',inExam())
  $('#workspace').classList.toggle('empty', !item)
  if (inExam()) {
    tabs.className = item ? 'readerTools' : 'collection'
    tabs.innerHTML = examHeader()
  } else if (!item || (!sectioned() && !reviewing())) {
    tabs.className = 'collection'
    const quick=cardSource==='short'
    const caption = quick?(onlyAgain?'简答待复习':'简答速背'):onlyAgain?'待复习':cardSource?'背错题':topic||modes[mode]
    const back = quick?(onlyAgain?'返回速背':'全部题型'):onlyAgain && cardSource?'返回背错题':onlyAgain && topic?'回到考点':mode==='wrong'?'返回练习':'返回全卷'
    tabs.innerHTML = `<b>${icon(quick?'bolt':topic?'target':mode)}${esc(caption)} · ${pool.length} 题</b>` +
      (topic||onlyAgain||cardSource ? btn('whole',icon('prev',15)+back,'link') :
        btn('home','返回练习','link'))
  }
  if (inExam() && !item) {
    $('#question').innerHTML = examOptions(25) + courier.invite()
    $('#board').innerHTML = $('#hints').innerHTML = ''
    return
  }
  if (!item) {
    if (reviewing()) return emptyMistakes()
    const msg = onlyAgain ? '背题时选择「再复习」，就能把题目放在这里。' : '答错的客观题会自动加入这里，连续答对两次后移出。'
    $('#question').innerHTML = `<div class="placeholder">${art(onlyAgain?'cards':mode)}<h2>暂无待复习的题目</h2><p>${msg}</p>${btn(onlyAgain?'allCards':'home',onlyAgain?'查看全部题目':'继续练习','primary')}</div>`
    $('#board').innerHTML = $('#hints').innerHTML = ''
    return
  }
  if (inExam()) return renderExam()
  renderReading()
}
const letter = i => String.fromCharCode(65+i)
function typeset(text) {
  return esc(text.replace(/([\u4e00-\u9fff])([a-zA-Z0-9])/g,'$1 $2')
    .replace(/([a-zA-Z0-9])([\u4e00-\u9fff])/g,'$1 $2'))
}
function questionHTML(q) {
  const text = q.q.replace(/（多选）$/,'').replace(/（\s*）/g, '（　）')
  let html = typeset(text).replace(/________/g,'<span class="gap">____</span>')
  if (q.opts) html = html.replace(/错误|不属于|不正确|不会破坏/g,'<mark>$&</mark>')
  return html
}
// A real tap on a WebKit switch can produce a system tick. Keep the native
// control rendered and let the label activate it; only the input owns the action.
function tapControl(action, content, cls, attrs='') {
  return `<label class="tapControl ${cls}"><input type="checkbox" role="button" class="tapInput"
    ${prefs.vibration?'switch':''} data-action="${action}" ${attrs}>${content}</label>`
}
function choices(q, v, show, staticOnly=false, action='choose') {
  const letters = q.type === 'judge' ? ['对','错'] : q.opts.map((_,i)=>letter(i))
  return `<div class="choices ${q.type}">` + letters.map((key,i) => {
    const selected = v?.includes(key)
    const correct = show && q.ans.includes(key)
    const style = correct ? 'right' : selected ? (show ? 'incorrect' : 'selected') : ''
    const leading = q.type === 'judge' ? icon(i?'close':'yes',21) : key
    const title = q.type === 'judge' ? ['正确','错误'][i] : typeset(q.opts[i])
    const content = `<span class="letter">${leading}</span><span class="optionText">${title}</span>` +
      (correct||selected ? icon(show&& !correct?'close':'yes',20) : '')
    if (staticOnly) return `<div class="option ${style}">${content}</div>`
    const control = nativeTap && !show && practiceNow() && q.type!=='multi' ? tapControl : btn
    return control(action,content,'option '+style,`data-key="${key}" aria-pressed="${!!selected}" ${show?'disabled':''}`)
  }).join('') + '</div>'
}
function fields(q, v, locked) {
  if (q.type === 'short') {
    const done = inExam() && locked
    const hint = mode==='game' ? (locked?'你的作答':`共 ${q.points.length} 个要点 · 命中 ${Math.ceil(q.points.length/2)} 个过关`) : inExam() ? (done?'你的作答':`共 ${q.points.length} 个要点 · 交卷后自动估分`) : '简答题请对照参考要点自评'
    return `<textarea aria-label="简答题答案" placeholder="${done?'本题未作答':'试着用自己的话写下要点…'}" rows="5" ${done?'readonly':''}>${esc(v)}</textarea>
      <div class="counter"><span>${hint}</span><span class="written">${v?.length || 0} 字</span></div>`
  }
  if (q.type === 'fill') return matchFields(q,v).map((result,i)=>{
    const style = !locked || !v?.[i] ? '' : result?'right':'incorrect'
    return `<label class="field ${style}"><span>第 ${i+1} 空</span><input type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="${q.fields[i+1]?'next':'done'}" data-pos="${i}" placeholder="请输入答案" value="${esc(v?.[i])}" ${locked?'readonly':''}></label>`
  }).join('')
  return choices(q,v,locked)
}
// Preserve the source key while flagging questions with version-specific or ambiguous wording.
const caveats = {
  vue:new Set(['0-1','0-18','0-20','0-24','0-28','2-6','2-7','2-33']),
  ai:new Set(['0-12','0-29','1-6','2-1','2-23','2-34'])
}
function explanation(q, v, result) {
  const caveat = caveats[bank.id].has(q.id)
  const mark = inExam() && q.type==='short' ? examMark(q,v) : null
  const verdict = inExam() ? (result===null?'未答完 · 0 分':result?'答对 · +'+examPoints()+' 分':'答错 · 0 分') :
    result === null ? '' : caveat && q.opts ? (result?'符合原卷':'与原卷不同') : result ? '回答正确' : '回答错误'
  const mine = Array.isArray(v) ? v.join(q.type==='fill'?'、':'') : v
  const head = mark ? `<strong class="${mark.status==='good'?'ok':mark.status==='partial'?'partScore':'bad'}">${mark.status?'估分':'未作答'} · ${mark.earned} / ${examPoints()} 分</strong><span>识别到 ${mark.count} / ${q.points.length} 个要点</span>` :
    q.points ? '<strong>参考要点</strong>' : isMissing(q) ? '<strong>本题不计分</strong>' :
    `${verdict ? `<strong class="${result?'ok':'bad'}">${icon(result?'check':'close')}${verdict}</strong>`:''}
    <span>${q.referenceOnly?'参考答案':'原卷答案'} <b>${esc(q.ans)}</b></span>${result===false?`<span>你的答案 <b>${esc(mine)}</b></span>`:''}`
  const points = mark ? `<ul class="pointReview">${q.points.map((p,i)=>
    `<li><b class="${mark.hits[i]?'ok':'muted'}">${mark.hits[i]?'已识别':'未识别'}</b>${esc(p)}</li>`).join('')}</ul>
    <small>按关键词估分，同义表达可能漏判，请对照以上参考要点核对。</small>` :
    q.points ? '<ol>'+q.points.map(p=>'<li>'+(cardMode()?readerEmphasis(q,p):esc(p))+'</li>').join('')+'</ol>' : ''
  return `<section class="explanation"${cardMode()?'':' aria-live="polite"'}><div class="verdict">${head}</div>${points}
    <div class="note"><div class="noteHead"><b>${art(q.topic)}${caveat?'注意原卷与实操的差异':inExam()?'记忆要点':'答案解析'}</b>
    ${btn('questionFigure','本题图解'+icon('next',14),'diagramLink',`data-id="${q.id}"`)}</div>${esc(q.tip)}${vueMore(q,v,result===false)}</div>
    ${mode==='wrong'&&result===true?`<small>${db.wrong[q.id]?'已答对一次，再连续答对一次即可掌握。':'已掌握，仍可在历史错题中回看。'}</small>`:''}</section>`
}
function state(q) {
  if (cardMode()) return db.memory[q.id] || ''
  if (isMissing(q)) return 'missing'
  if (inExam()) return checked(q) ? examMark(q,answer(q)).status : complete(q,answer(q))?'done':''
  if (checked(q)) return grade(q,answer(q)) ? 'good' : 'miss'
  return complete(q,answer(q)) ? 'done' : ''
}
const boardTitle = () => reviewing()?'错题目录':cardMode()?'背题目录':'答题卡'
function boardHTML(mobile=false) {
  const reset = mode==='practice' ? btn(topic?'resetTopic':'reset',icon('reset',15)+(topic?'重做考点':'重做'),'link') : ''
  const header = mobile ? '' : `<div class="boardTitle"><h3>${icon('grid',19)}${boardTitle()}</h3>${reset}</div>`
  const tally = cardMode() ? pool : pool.filter(valid)
  const count = tally.filter(q=>cardMode()?state(q)==='known':complete(q,answer(q))).length
  if (inExam() && !mobile) updateExamProgress(count)
  const pct = Math.round(count/(tally.length||1)*100)
  const grid = deck.map((q,i) => {
    const status = state(q)
    const flags = {known:'已记住', again:'待复习', done:'已答', good:'答对', partial:'部分得分', miss:inExam()?'未得分':'答错',missing:'缺题'}
    let label = (!inExam()?q.name+' · 第 '+(i+1)+' 题':'套卷第'+(i+1)+'题，'+q.name)+'，'+(flags[status] || (cardMode()?'未标记':'未答'))
    const flagged = inExam() && db.exam.flags?.includes(q.id)
    if(flagged) label += '，不确定'
    const group = continuous() && !(reviewing() && mistakesView.sort) && deck[i-1]?.s!==q.s
    const heading = group ? `<b class="readGroup">${sectionLabel(q)}</b>` : ''
    return heading+btn('jump', i+1,'cell '+status+(item===q?' here':'')+(flagged?' examFlagged':''),
      `data-id="${q.id}" title="${label}" aria-label="${label}" ${item===q?'aria-current="true"':''}`)
  }).join('')
  const legend = inExam() ? (db.exam.submitted?[['good','全对'],['partial','部分得分'],['miss','未得分'],['','未答完']]:[['done','已答'],['','未答完']]) :
    cardMode() ? [['good','记住了'],['miss','待复习'],['','未标记']] :
    [['good','答对'],['miss','答错'],['done','已答'],['','未答']]
  let footer = btn('score',icon('report')+'提交评分','secondary wide')
  if (inExam()) footer = btn('examFinish',icon('report')+(db.exam.submitted?'查看成绩':'提交试卷'),'secondary wide')
  else if (cardMode()) footer = btn('cardReport',icon('cards')+'查看记忆进度','secondary wide')
  else if (mode==='wrong') footer = btn('reviewReport','查看重练进度','secondary wide')
  const hasMissing = deck.some(isMissing)
  const next = inExam() && db.exam.submitted ? null : nextUnfinished()
  const resume = next && tally.some(q=>state(q)) ? btn('jump', (cardMode()?'定位未标记':'定位未答题')+icon('next',14),'link accent',`data-id="${next.id}"`) : ''
  return `${header}<div class="progressRow">
      <span>${sectioned()?'全卷':''}${cardMode()?'已记住':'已作答'} <b>${count}</b> / ${tally.length}</span><strong>${pct}%</strong></div>
    <div class="track"><div style="width:${pct}%"></div></div>
    <div class="legend">${legend.map(([cls,x])=>`<span><i class="${cls}"></i>${x}</span>`).join('')}</div>
    <div class="cells">${grid}</div>
    ${hasMissing && !cardMode()?'<p class="muted">划线题缺选项，不计入进度和评分。</p>':''}
    <div class="boardFooter">${mobile?reset:''}${resume}${footer}</div>`
}
function nextUnfinished() {
  const pending = q => valid(q) && !(cardMode()?db.memory[q.id]:complete(q,answer(q)))
  const remaining = deck.slice(deck.indexOf(item)+1).find(pending)
  return remaining || deck.find(q=>q!==item && pending(q))
}
function renderBoard() {
  $('#board').innerHTML = boardHTML()
  centerBoardItem()
}
function centerBoardItem() {
  const grid = $('#board .cells'), current = grid.querySelector('.here')
  if (current && grid.scrollHeight > grid.clientHeight) {
    grid.scrollTop += current.getBoundingClientRect().top - grid.getBoundingClientRect().top - (grid.clientHeight-current.offsetHeight)/2
  }
}
function showDialog(title,content,css='') {
  modal.className = css
  modal.innerHTML = `<div class="modalHead"><h2 id="modalTitle" tabindex="-1" autofocus>${title}</h2>${btn('close',icon('close',21),'tool','aria-label="关闭"')}</div>
    <div class="modalBody">${content}</div>`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
// 考试时刻固定为北京时间，倒计时基于绝对时间，切回前台时重新计算。
const timetable = [
  {id:'ai',name:'图形设计与制作',date:'2026-12-27',start:'13:30',end:'15:10'},
  {id:'vue',name:'Vue 3 前端开发实战',date:'2026-12-28',start:'08:30',end:'10:10'}
].map(slot=>{
  const time = hhmm=>Date.parse(slot.date+'T'+hhmm+':00+08:00')
  const [year,month,day] = slot.date.split('-').map(Number)
  const week = '日一二三四五六'[new Date(Date.UTC(year,month-1,day)).getUTCDay()]
  return {...slot,day:`${year}年${month}月${day}日 星期${week}`,opens:time(slot.start),ends:time(slot.end)}
})
function countdown(slot,now) {
  if (now>=slot.ends) return {phase:'考试已结束',digits:[]}
  const before = now<slot.opens
  const seconds = Math.ceil(((before?slot.opens:slot.ends)-now)/1000)
  const digits = [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
  return {phase:before?'距开考':'距结束',digits:digits.map((n,i)=>i?String(n).padStart(2,'0'):String(n))}
}
function paintClock(el,slot,now) {
  const {phase,digits}=countdown(slot,now)
  const label=el.querySelector('[data-phase]')
  const clock=el.querySelector('[data-clock]')
  if (label.textContent!==phase) {
    label.textContent=phase
    clock.hidden=!digits.length
    clock.innerHTML=digits.map((_,i)=>`<span><b></b>${'天时分秒'[i]}</span>`).join('')
  }
  digits.forEach((digit,i)=>{
    const field=clock.children[i].firstChild
    if(field.textContent===digit)return
    const tick=field.textContent && el.classList.contains('urgent') && motion()
    field.textContent=digit
    if(tick)field.animate?.([{transform:'perspective(90px) rotateX(-46deg)',opacity:.5},{transform:'none',opacity:1}],{duration:265,easing:'cubic-bezier(.32,.72,0,1)'})
  })
}
let countdownTimer
function updateCountdown() {
  clearTimeout(countdownTimer)
  const now=Date.now()
  if (mode==='schedule') {
    const clock=$('#beijingNow')
    const stamp=new Date(now+8*3600000).toISOString().slice(0,19)
    clock.dateTime=stamp+'+08:00'
    clock.textContent=stamp.slice(0,4)+'年'+stamp.slice(5,7)+'月'+stamp.slice(8,10)+'日 '+stamp.slice(11)
    syncSchedule(now)
    timetable.forEach(slot=>paintClock($('#schedulePage [data-slot="'+slot.id+'"]'),slot,now))
  } else paintClock($('.examTicker'),timetable.find(slot=>slot.id===bank.id),now)
  if (!document.hidden && (mode==='schedule'||timetable.some(slot=>now<slot.ends))) {
    countdownTimer=setTimeout(updateCountdown,1000-now%1000)
  }
}
document.addEventListener('visibilitychange',updateCountdown)
window.addEventListener('pageshow',updateCountdown)
function courseProgress(b) {
  const saved = bank===b ? db : {...empty(),...read(b.id,{})}
  const list = getQuestions(b)
  const done = list.filter(q=>complete(q,saved.answers[q.id])).length
  const known = list.filter(q=>saved.memory[q.id]==='known').length
  return {saved,total:list.length,done,known}
}
function renderSchedule() {
  const cards=timetable.map(slot=>{
    const b=BANKS[slot.id]
    const {saved,total,done,known}=courseProgress(b)
    const shortcut=saved.mode==='cards'?'practice':'cards'
    const shortcutText=shortcut==='practice'?'练习':'背题'
    const hasPractice = done>0 || Object.entries(saved.positions).some(([key,id])=>key.startsWith('practice')&&id!=='0-0')
    const resume = saved.mode==='exam' && saved.exam ? (saved.exam.submitted?'查看答卷':'继续套卷') :
      saved.mode==='cards'?'继续背题':hasPractice?'继续练习':'开始练习'
    return `<article class="examSlot" data-slot="${slot.id}">
      ${btn('expandSlot',`<span>${icon('check',17)}${slot.name}</span><small>考试已结束 ${icon('next',16)}</small>`,'finishedSlot',`data-slot-id="${slot.id}" aria-expanded="false" hidden`)}
      <div class="slotHeading">
        <h2>${slot.name}</h2>
        <time datetime="${slot.date}">${icon('calendar',16)}${slot.day}</time>
        <div class="slotTime"><span>${slot.start} – ${slot.end}</span><small>${(slot.ends-slot.opens)/60000} 分钟</small></div>
      </div>
      <div class="slotBody">
        <div class="slotRemaining"><span data-phase></span><span data-clock role="timer"></span></div>
        <div class="slotFooter">
          <div class="slotProgress"><img src="${b.cover}" width="36" height="36" alt="">
            <div><span>已答 <b>${done}</b> / ${total}</span><span>已记住 ${known} 题</span></div></div>
          ${btn('courseShortcut',icon(shortcut,17)+shortcutText,'readCourse',`data-course-id="${slot.id}" data-kind="${shortcut}" aria-label="${slot.name}，${shortcutText}"`)}
          ${btn('enterCourse',resume+icon('next',16),'slotAction',`data-bank="${slot.id}" aria-label="${slot.name}，${resume}"`)}
        </div>
      </div>
    </article>`
  }).join('')
  $('#schedulePage').innerHTML=`<div class="scheduleHeading"><h1 id="scheduleTitle">考试时间</h1>
    <div class="beijingClock"><span>北京时间 · UTC+8</span><time id="beijingNow" role="timer" aria-live="off"></time></div></div><div class="slotGrid">${cards}</div>`
}
function score() {
  const questions = deck.filter(objective)
  const done = questions.filter(q => complete(q,db.answers[q.id]))
  done.filter(q=>!db.checked[q.id]).forEach(q=>mark(q,db.answers[q.id]))
  const correct = q => grade(q,db.answers[q.id]) === true
  const right = done.filter(correct).length
  const errors = done.length - right
  const percent = Math.round(right/(questions.length||1)*100)
  const misses = new Map()
  for (const q of questions) {
    if (db.wrong[q.id]) misses.set(q.topic,(misses.get(q.topic)||0)+1)
  }
  const weakest = [...misses].sort((a,b)=>b[1]-a[1])[0]
  const reviewLink = weakest ? btn('studyErrors',
    `${icon('cards')}<span>背错题 · ${esc(weakest[0])}</span><small>${weakest[1]} 题</small>${icon('next',15)}`,
    'reviewLink',`data-topic="${esc(weakest[0])}"`) : ''
  saveDB()
  render()
  locateReading(item.id)
  const rows = bank.sections.filter(s=>s.key!=='short').map(s=>{
    const section = questions.filter(q=>q.type===s.key)
    if (!section.length) return ''
    const good = section.filter(correct).length
    return `<div class="metric"><span>${s.name}</span><div class="track"><div style="width:${good/section.length*100}%"></div></div><b>${good} / ${section.length}</b></div>`
  }).join('')
  const next = questions.find(q => !complete(q,db.answers[q.id]))
  showDialog(art(topic||'score')+(topic?esc(topic)+' · 成绩':'练习成绩'),`<div class="result">
    <div class="ring" style="--percent:${percent}%"><b>${percent}%</b></div>
    <div><h3>答对 ${right} / ${questions.length} 道客观题</h3><p>答错 ${errors} 题　未答 ${questions.length-done.length} 题</p></div>
    </div>${rows}${reviewLink}
    <p class="muted">按${topic?'本考点':'整卷'}的全部客观题计分。未答题不进错题本，简答题不计分。错题重练保留原卷成绩。</p>
    <div class="dialogButtons">${misses.size?btn('review','重练错题','secondary'):''}
    ${next?btn('jump','继续未答题','primary',`data-id="${next.id}"`):btn('close','查看答卷','primary')}</div>`)
}
function reviewReport() {
  const mastered = pool.filter(q=>!db.wrong[q.id]).length
  const pending = deck.find(q=>db.wrong[q.id]&&!checked(q))
  const left = pool.length-mastered
  showDialog(art(left?'wrong':'score')+'错题重练',`<div class="result">
    <div class="ring" style="--percent:${100*mastered/pool.length}%"><b>${mastered}/${pool.length}</b></div>
    <div><h3>${left?'本轮已掌握 '+mastered+' 题':'本轮错题全部掌握'}</h3><p>${left?'还有 '+left+' 题需要重练':'仍可在历史错题中回看'}</p></div></div>
    <p class="muted">连续答对两次后移入历史错题。重练不会改动原卷成绩。</p>
    <div class="dialogButtons">${btn('home','返回练习','secondary')}
    ${pending?btn('jump','继续重练','primary',`data-id="${pending.id}"`):left?btn('refresh','再练剩余题','primary'):btn('close','回顾本轮','primary')}</div>`)
}
function cardReport() {
  const scope = scopedQuestions()
  const count = key => scope.filter(q=>db.memory[q.id]===key).length
  const known = count('known'), again = count('again')
  const next = scope.find(q => !db.memory[q.id])
  const name = cardSource==='short'?'简答速背':cardSource?modes[cardSource]:topic
  showDialog(art('cards')+(name?esc(name)+' · 记忆进度':'记忆进度'),`<div class="result"><div class="ring" style="--percent:${known/scope.length*100}%"><b>${Math.round(known/scope.length*100)}%</b></div>
    <div><h3>记住了 ${known} / ${scope.length} 题</h3><p>待复习 ${again} 题　未标记 ${scope.length-known-again} 题</p></div></div>
    <p class="muted">背题时答案和解析始终显示。标记「记住了」或「再复习」不影响练习成绩。</p>
    <div class="dialogButtons">${again?btn('onlyAgain','只看待复习','secondary'):''}
    ${btn('allCards',next?'继续背题':'从头回顾','primary',`data-id="${next?.id||scope[0].id}"`)}</div>`)
}
function subjects() {
  showDialog('切换题库', Object.values(BANKS).map(b=>{
    const selected = b===bank
    const {total,done,known}=courseProgress(b)
    return btn('bank',`<span class="bankTitle"><img class="subjectCover" src="${b.cover}" width="60" height="60" alt="">
      <span><strong>${b.title}</strong><small>${b.id==='ai'?'Illustrator · ':''}${b.scope} · ${total} 题</small></span>
      ${icon(selected?'check':'next',20)}</span>
      <span class="bankStats"><span>已答 <b>${done}</b></span><span class="track"><span style="width:${100*done/total}%"></span></span><span>已记住 <b>${known}</b></span></span>`,
      'bank'+(selected?' current':''),`data-bank="${b.id}"`)
  }).join('') + `<p class="muted">${canSave?'两科进度分别保存在此浏览器，下次打开可继续。':'当前浏览器无法保存，请在关闭前导出进度。'}</p>`,'bankDialog')
}
function topics(selected=cardMode()?'cards':'practice') {
  const cards = selected==='cards'
  const tab = key=>btn('topicMode',icon(key,17)+(key==='cards'?'背题':'刷题练习'),'',
    `data-kind="${key}" aria-pressed="${key===selected}"`)
  const list = [...new Set(all.map(q=>q.topic))]
  const rows = list.map(name=>{
    const group = all.filter(q=>q.topic===name)
    const n = group.filter(q=>cards?db.memory[q.id]==='known':complete(q,db.answers[q.id])).length
    const weak = group.filter(q=>cards?db.memory[q.id]==='again':db.wrong[q.id]).length
    const sign = weak?`<em>${weak} ${cards?'待复习':'错题'}</em>`:icon(n===group.length?'check':'next',15)
    return btn('openTopic',`<span class="topicLabel">${art(name)}<strong>${esc(name)}</strong></span>
      <span class="progressRow"><span>${cards?'记住':'已答'} ${n}/${group.length}</span>${sign}</span>
      <span class="track"><span style="width:${100*n/group.length}%"></span></span>`,
      'topicCard'+(name===topic?' current':''),`data-topic="${esc(name)}" data-kind="${selected}"`)
  }).join('')
  showDialog('考点专练',`<div class="segments">${tab('practice')}${tab('cards')}${btn('diagram',icon('book',17)+'看图速记','','data-index="0"')}</div>
    <div class="topicGrid">${rows}</div>
    <p class="muted">${cards?'答案常显，背题标记与全卷同步。':'点击考点开始练习，作答同步，成绩单独统计。'}</p>`,'topicDialog')
}
function setDark(value){
  prefs.dark=value
  prefs.followSystem=value===systemDark.matches
  save('prefs',prefs)
  updateTheme()
}
function syncSystemTheme(){
  updateTheme()
  modal.querySelector('[data-pref="dark"]')?.setAttribute('aria-checked',prefs.dark)
}
if(systemDark.addEventListener)systemDark.addEventListener('change',syncSystemTheme)
else systemDark.addListener(syncSystemTheme)
function updateTheme() {
  prefs.dark=themeIsDark(prefs)
  const root = document.documentElement
  root.dataset.course = bank.id
  root.dataset.theme = prefs.dark?'dark':'light'
  document.body.classList.toggle('large',prefs.large)
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--theme-color').trim()
  $('#theme').innerHTML = icon(prefs.dark?'sun':'moon',21)
  $('#theme').ariaLabel = $('#theme').title = prefs.dark?'切换浅色模式':'切换深色模式'
}
const touchDevice = navigator.maxTouchPoints>0 || matchMedia('(any-pointer: coarse)').matches
const canVibrate = () => typeof navigator.vibrate==='function'
const nativeTap = touchDevice && !canVibrate() && 'switch' in HTMLInputElement.prototype
function settings() {
  const toggle = (key,title,detail) => btn('setting',`<span>${title}<small>${detail}</small></span><i></i>`,'setting',
    `role="switch" aria-checked="${prefs[key]}" data-pref="${key}"`)
  showDialog('练习设置',toggle('instant','即时反馈','关闭后停止自动跳题，提交时统一评分。') +
    toggle('autoNext','答对自动下一题','开启时同步打开即时反馈。刷题答对立即跳转，答错停留看解析。') +
    toggle('sound','答题音效','逐题判分时，答对播放上行音，答错播放低音。') +
    (touchDevice ? toggle('vibration','答题振动',canVibrate()
      ? '答对轻振一次，答错振两次。'
      : nativeTap ? '点按判分时由系统提供轻触感，答对和答错的触感相同。'
      : motion() ? '浏览器不支持振动，改用亮边提示。答对一次，答错两次。'
        : '浏览器不支持振动，减弱动态效果已关闭亮边提示。') : '') +
    (nativeTap ? tapControl('testTap','<span>试试触感</span>','tapTest',prefs.vibration?'':'disabled') : '') +
    toggle('large','大号文字','放大题目、选项和解析。') +
    toggle('dark','深色模式','使用深色背景，适合夜间复习。') +
    offlinePanel() +
    `<div class="dialogButtons backups">${btn('exportProgress',icon('download',17)+'一键备份','secondary')}${btn('pickProgress',icon('upload',17)+'恢复备份','secondary')}</div>` +
    `<div class="settingRow">${btn('replay',icon('play',16)+'重播开屏','link')}${!continuous()?'':inExam()?
      (db.exam?btn('examNew',icon('shuffle',16)+'换一套卷','link'):''):btn('reset',icon('reset',16)+'重做本卷','link danger')}</div>` +
    `<p class="muted">${canSave?'进度保存在当前浏览器。换设备或清理浏览器前，可导出两科进度备份。':'浏览器限制了存储，请在关闭前导出进度备份。'}</p>`)
}
function search() {
  if (mode==='knowledge') {
    $('#knowledgeQuery').focus({preventScroll:true})
    return
  }
  showDialog(art('search')+'搜索本题库',`<label class="searchBox">${icon('search',20)}<input id="query" type="search" placeholder="搜索题干、选项、考点或答案" aria-label="关键词" autocomplete="off" autofocus></label>
    <div id="results"></div>`,'searchDialog')
  $('#query').focus()
  searchResults('')
}
function searchResults(value) {
  const key = normal(value)
  $('#results').scrollTop=0
  if (!key) {
    const presets = bank.id==='vue'?['v-model','生命周期','组件','路由','axios','Vuex']:['快捷键','钢笔','文字','蒙版','混合','样式']
    $('#results').innerHTML = `<p class="muted">常用关键词</p><div class="presets">${presets.map(t=>btn('queryTerm',t,'',`data-term="${t}"`)).join('')}</div>`
    return
  }
  const matches = all.filter(q => [q.q, q.topic, q.ans, q.tip, ...q.opts||[], ...q.points||[]].some(text=>normal(text).includes(key)))
  $('#results').innerHTML = `<p class="muted">${matches.length?'找到 '+matches.length+' 道题':'没有匹配的题目，试试更短的关键词。'}</p>` +
    matches.map(q=>btn('found',`${art(q.topic)}<span><small>${q.name} · 第 ${q.n+1} 题　${esc(q.topic)}</small>${esc(q.q)}</span>`, 'found', `data-id="${q.id}"`)).join('')
}
// Synthesise a short two-note cue on the answer gesture, including offline.
let feedbackAudio, activeCue
function playAnswerSound(right) {
  if (!prefs.sound || typeof right !== 'boolean') return
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  try {
    if (!feedbackAudio || feedbackAudio.state==='closed') feedbackAudio = new Audio()
    const ctx = feedbackAudio
    if (ctx.state!=='running') ctx.resume().catch(()=>{})
    const now = ctx.currentTime
    // Fade out the previous cue when answering several questions rapidly.
    if (activeCue) activeCue.gain.setTargetAtTime(0,now,.006)
    activeCue = ctx.createGain()
    activeCue.connect(ctx.destination)
    const tones = right ? [659.26,987.77] : [329.63,246.94]
    tones.forEach((hz,i)=>{
      const start = now + i*.095
      const end = start + (i ? .23 : .15)
      const note = ctx.createOscillator()
      const envelope = ctx.createGain()
      note.frequency.value = hz
      envelope.gain.setValueAtTime(0,start)
      envelope.gain.linearRampToValueAtTime(right ? .085 : .075,start+.012)
      envelope.gain.exponentialRampToValueAtTime(.0001,end)
      note.connect(envelope)
      envelope.connect(activeCue)
      note.start(start)
      note.stop(end+.01)
    })
  } catch {
    // Audio may be unavailable in embedded browsers. Grading remains independent.
  }
}
let answerPulse
function vibrateAnswer(right) {
  if (!touchDevice || !prefs.vibration || typeof right!=='boolean') return
  if (canVibrate()) {
    try {
      if (navigator.vibrate(right ? 28 : [48,70,48])) return
    } catch { /* Some embedded browsers block vibration. */ }
  }
  // Safari lacks the Vibration API. Keep the cue visible even after auto-advance.
  const bar = $('#tabs .readBar')
  if (!motion() || !bar?.animate) return
  answerPulse?.cancel()
  const edge = 'inset 0 -3px ' + (right ? 'var(--green)' : 'var(--bad)')
  answerPulse = bar.animate({boxShadow:['inset 0 -3px transparent',edge,'inset 0 -3px transparent']},
    {duration:right ? 300 : 220,iterations:right ? 1 : 2,easing:'ease-in-out'})
}
function check(q) {
  if (!q || checked(q) || shownAnswers.has(q.id)) return
  if (!complete(q,answer(q))) return toast('请先完成本题')
  const right = mark(q,answer(q))
  const advance = right && (reviewing() || (mode==='practice' && prefs.autoNext))
  updateExercise(q,advance)
  saveDB()
  playAnswerSound(right)
  vibrateAnswer(right)
}
function questionAt(el) {
  return byID.get(el.closest('[data-read]')?.dataset.read)
}
function choose(key,q=item) {
  if (!q || checked(q) || shownAnswers.has(q.id) || cardMode() || isMissing(q) || (reviewing() && mistakesView.answers)) return
  if (q!==item) setReadingItem(q)
  const data = values().answers
  const v = answer(q)
  if (q.type==='multi') {
    data[q.id] = v?.includes(key)?v.filter(k=>k!==key):[...(v||[]),key].sort()
  } else {
    data[q.id] = key
    if (practiceNow()) return check(q)
  }
  saveDB()
  const row=mountedRow(q)
  row.querySelector('.choices').outerHTML=choices(q,answer(q),false)
  if (!inExam()) row.querySelector('.exerciseControls').innerHTML=exerciseControls(q)
  if (!reviewing()) renderBoard()
  row.querySelector('[data-key="'+key+'"]').focus({preventScroll:true})
}
function rate(key,id=item.id) {
  const q = byID.get(id)
  if (!cardMode() || !deck.includes(q)) return
  if (db.memory[id]===key) delete db.memory[id]
  else db.memory[id]=key
  saveDB()
  updateReadingMark(q)
}
function motion() { return !matchMedia('(prefers-reduced-motion: reduce)').matches }
const intro = $('#intro')
const examEnd = $('#examEnd')
let endShown = false
let introFrame, introTimer, scene, stalledFrame
function finishIntro() {
  cancelAnimationFrame(introFrame)
  clearTimeout(introTimer)
  clearTimeout(stalledFrame)
  const wasPlaying=intro.classList.contains('playing')
  intro.hidden = true
  intro.classList.remove('playing','reveal')
  scene=null
  intro.querySelector('canvas').width=0
  if(wasPlaying)observePage()
  // This release closes the term even if the visitor's clock is wrong.
  // Replaying the opening animation from settings must not interrupt review.
  if (!endShown) {
    endShown = true
    examEnd.showModal()
  }
  try { sessionStorage.setItem('shiti.folio','1') } catch {}
}
function playIntro() {
  if (!motion()) return finishIntro()
  document.documentElement.classList.remove('visited')
  intro.hidden = false
  intro.classList.add('playing')
  try {
    scene=folioScene(intro)
  } catch {
    return finishIntro()
  }
  if (!scene) return finishIntro()
  const startTime=performance.now()
  introTimer=setTimeout(finishIntro,introDuration*1000)
  function frame(){
    clearTimeout(stalledFrame)
    const t=(performance.now()-startTime)/1000
    if (t>=introDuration || !motion()) return finishIntro()
    scene.paint(t)
    introFrame=requestAnimationFrame(frame)
    // WebKit may pause animation frames during orientation changes.
    stalledFrame=setTimeout(()=>{
      cancelAnimationFrame(introFrame)
      if (scene) frame()
    },160)
  }
  frame()
}

const actions = {
  ...reviewActions,
  ...courier.actions,
  openGame(){ tabMotion.visit('game',()=>changeMode('game')) },
  ...knowledgeActions,
  courseShortcut(data){ tabMotion.visit(data.kind,()=>loadBank(data.courseId,data.kind)) },
  enterCourse(data){ tabMotion.visit('practice',()=>loadBank(data.bank)) },
  skipIntro:finishIntro,
  replay(){ modal.close(); playIntro() },
  close(){ modal.close() },
  home(){ modal.close(); changeMode('practice',null,false,topic) },
  whole(){
    if (mode==='wrong') return changeMode('practice',null,false,topic)
    changeMode(mode,null,false,onlyAgain?topic:'',onlyAgain?cardSource:'')
  },
  quickShort(){ changeMode('cards',null,false,'','short') },
  studyList(){ changeMode('cards',item.id,false,topic,mode) },
  studyErrors(data){ modal.close(); changeMode('cards',null,false,data.topic,'wrong') },
  mode(data){
    if (data.mode===mode) {
      tabMotion.cancel()
      if (cardMode() && (onlyAgain||topic||cardSource)) changeMode('cards')
      else if (mode==='knowledge'||mode==='game') window.scrollTo(0,0)
      else if (continuous()) actions.readingTop()
      return
    }
    tabMotion.visit(data.mode,()=>changeMode(data.mode))
  },
  subjects(){ subjects() },
  bank(data){ modal.close(); if (bank.id!==data.bank) loadBank(data.bank,mode==='game'?'game':mode==='knowledge'?'knowledge':inExam()?'exam':cardMode()?'cards':'',cardSource==='short'?'short':'') },
  examNew, examFinish, examSubmit,
  settings, search, score, cardReport, reviewReport,
  reveal:exerciseAction, retry:exerciseAction, check:exerciseAction,
  exportProgress, pickProgress, restoreProgress,
  topics(){ topics() },
  diagram(data){ diagram(data) },
  labStep:changeExample,
  tryConcept,
  viewLesson,
  labJump(){
    const panel=modal.querySelector('.lab')
    panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
    revealExample(panel)
  },
  labTopic({group},button){
    const chapter=bank.chapters.find(c=>c.topic===button.closest('[data-chapter-name]').dataset.chapterName)
    const nav=button.parentElement
    nav.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===button)))
    nav.nextElementSibling.innerHTML=examplePanel(chapter.groups[Number(group)])
    revealExample(nav.parentElement)
  },
  questionFigure(data){ const q=byID.get(data.id); if (q && (mode==='knowledge'||deck.includes(q))) questionFigure(q) },
  topicMode(data){ topics(data.kind) },
  openTopic(data){
    modal.close()
    const key = data.kind+'-'+data.topic
    const group = all.filter(q=>q.topic===data.topic)
    const last = group.find(q=>q.id===db.positions[key])
    const pending = q => data.kind==='cards'?!db.memory[q.id]:!complete(q,db.answers[q.id])
    const start = last && pending(last) ? last : group.find(pending) || last || group[0]
    changeMode(data.kind,start.id,false,data.topic)
  },
  queryTerm(data){
    $('#query').value = data.term
    $('#query').blur()
    searchResults(data.term)
  },
  theme(){ setDark(!prefs.dark) },
  testTap(data,el){
    el.nextElementSibling.textContent = '再试一次'
  },
  setting(data) {
    const key = data.pref
    if (key==='dark') {
      setDark(!prefs.dark)
      modal.querySelector('[data-pref="dark"]').setAttribute('aria-checked',prefs.dark)
      return
    }
    const wasInstant = prefs.instant
    prefs[key] = !prefs[key]
    if (key==='vibration' && nativeTap) {
      document.querySelectorAll('.tapInput').forEach(input=>input.toggleAttribute('switch',prefs.vibration))
      modal.querySelector('.tapTest input').disabled = !prefs.vibration
    }
    if (key==='autoNext' && prefs.autoNext) prefs.instant = true
    if (key==='instant' && !prefs.instant) prefs.autoNext = false
    save('prefs',prefs)
    updateTheme()
    modal.querySelectorAll('[data-pref]').forEach(toggle=>toggle.setAttribute('aria-checked',prefs[toggle.dataset.pref]))
    if (mode==='practice' && wasInstant!==prefs.instant) {
      shownAnswers.clear()
      render()
      locateReading(item.id)
    }
  },
  resetTopic(){
    showDialog('重做这个考点？',`<p>清空「${esc(topic)}」${pool.length} 题在本考点和原卷中的作答与成绩。其他考点、错题本和背题标记都会保留。</p>
      <div class="dialogButtons">${btn('close','取消','secondary')}${btn('confirmTopic','确认重做','primary')}</div>`)
  },
  confirmTopic(){
    if (!topic || mode!=='practice') return
    modal.close()
    for (const q of pool) {
      delete db.answers[q.id]
      delete db.checked[q.id]
    }
    delete db.positions[positionKey()]
    delete db.orders[positionKey()+'-all']
    changeMode('practice',null,false,topic)
    toast('已重新开始本考点')
  },
  reset(){
    showDialog('重新练习本卷？',`<p>将清空「${bank.title}」的作答和成绩，保留错题和记忆标记。</p>
      <div class="dialogButtons">${btn('close','取消','secondary')}${btn('confirmReset','确认重做','primary')}</div>`)
  },
  confirmReset(){
    modal.close()
    db.answers = {}
    db.checked = {}
    for (const key of Object.keys(db.positions)) if (key.startsWith('practice')) delete db.positions[key]
    for (const key of Object.keys(db.orders)) if (key.startsWith('practice')) delete db.orders[key]
    delete db.shuffled.practice
    changeMode('practice')
    toast('已重新开始')
  },
  readingTop(){ window.scrollTo({top:0,behavior:motion()?'smooth':'instant'}) },
  board(){
    showDialog(boardTitle(),boardHTML(true),'sheet')
    const current = modal.querySelector('.here')
    if (current && current.offsetTop > modal.clientHeight-60) modal.scrollTop = current.offsetTop - modal.clientHeight/2
  },
  prev(){ move(-1) },
  next(){ move(1) },
  jump(data){ modal.close(); locateReading(data.id) },
  order:toggleOrder,
  choose(data,el){ choose(data.key,questionAt(el)) },
  known(data){ rate('known',data.id) }, again(data){ rate('again',data.id) },
  allCards(data){ modal.close(); changeMode('cards',data.id,false,topic,cardSource) },
  onlyAgain(){ modal.close(); changeMode('cards',null,true,topic,cardSource) },
  review(){ modal.close(); changeMode('wrong',null,false,topic) },
  refresh(){ modal.close(); changeMode('wrong',null,false,topic) },
  found(data){
    modal.close()
    if (pool.some(q=>q.id===data.id)) locateReading(data.id)
    else changeMode(cardMode()?'cards':'practice',data.id,false,byID.get(data.id)?.topic===topic?topic:'')
  }
}
document.addEventListener('click', e => {
  const target = e.target.closest('[data-action]')
  if (target && !target.disabled) actions[target.dataset.action](target.dataset,target)
})
modal.addEventListener('click', e => {
  if (e.target !== modal) return
  const rect = modal.getBoundingClientRect()
  if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) modal.close()
})
document.addEventListener('input', e => {
  const el = e.target
  if (el.id==='query') return searchResults(el.value)
  if (mode==='game' && el.closest('#gamePage')) return courier.input(el)
  if (!el.matches('#question input[data-pos], #question textarea')) return
  if (inExam() && db.exam.submitted) return
  if (questionAt(el)!==item) setReadingItem(questionAt(el))
  const data = values().answers
  const wasComplete = complete(item, data[item.id])
  if (el.tagName==='TEXTAREA') {
    data[item.id] = el.value
    el.closest('.body').querySelector('.written').textContent = el.value.length + ' 字'
  } else {
    if (!data[item.id]) data[item.id]=[]
    data[item.id][+el.dataset.pos] = el.value
  }
  saveDB()
  if (wasComplete !== complete(item,data[item.id])) {
    if (!inExam()) el.closest('.body').querySelector('.exerciseControls').innerHTML=exerciseControls(item)
    if (!reviewing()) renderBoard()
  }
})
document.addEventListener('keydown', e => {
  if (!intro.hidden) {
    e.preventDefault()
    if (['Escape','Enter',' '].includes(e.key)) finishIntro()
    return
  }
  if (examEnd.open || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || modal.open) return
  const el = e.target
  if (el.matches('.tapInput') && e.key==='Enter') {
    e.preventDefault()
    if (!e.repeat && !el.disabled) actions[el.dataset.action](el.dataset,el)
    return
  }
  if (mode==='game') return courier.keyboard(e)
  if (el.matches('input:not(.tapInput),textarea')) {
    if (el.matches('.field input') && e.key==='Enter') {
      e.preventDefault()
      const next = el.closest('.body').querySelector('.field input[data-pos="'+(+el.dataset.pos+1)+'"]')
      if (next) next.focus()
      else {
        const q=questionAt(el)
        el.blur()
        if (practiceNow()) check(q)
      }
    }
    return
  }
  if (!item || e.repeat) return
  if(reviewing() && mistakesView.answers && !e.key.startsWith('Arrow'))return
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    e.preventDefault()
    move(e.key==='ArrowRight'?1:-1)
  } else if (cardMode() && (e.key==='1'||e.key==='2')) rate(e.key==='1'?'again':'known')
  else if (e.key==='Enter' && !cardMode() && practiceNow() && (!el.closest('button') || el.closest('.multi .option'))) {
    const q=questionAt(el)||item
    if (q.type==='multi') {
      e.preventDefault()
      check(q)
    }
  }
  else if (!cardMode()) {
    const q = el.matches('.option:focus-visible,.option .tapInput:focus-visible') ? questionAt(el) : item
    if (!q?.opts && q?.type!=='judge') return
    const index = /^[1-9]$/.test(e.key)?Number(e.key)-1:e.key.toUpperCase().charCodeAt(0)-65
    if (e.key.length===1 && index>=0 && index<(q.opts?.length??2)) choose(q.type==='judge'?['对','错'][index]:letter(index),q)
  }
})
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon,el.closest('.switchBank')?15:21))
registerOfflineExtras()
registerReaderExtras()
registerExamExtras()
registerTabletControls()
const lastBank = read('active', read('active.vue', read('active.ai', null)))
loadBank(Object.hasOwn(BANKS,lastBank) ? lastBank : 'vue','schedule')
if (!motion() || document.documentElement.classList.contains('visited')) finishIntro()
else playIntro()

