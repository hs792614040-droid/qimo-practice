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
  if(reviewing() && mistakesView.sort){
    return `<section class="paperPart" aria-labelledby="rankTitle">
      <h2 class="paperHeading" id="rankTitle">错题排行<small>${summary(deck.length)}</small></h2>
      ${deck.map(article).join('')}</section>`
  }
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
  const folded=readingView.fold && state(q)==='known'
  const fast=speedDeck()
  const quick=cardSource==='short'
  const next=quick && deck[i+1] ? btn('jump','下一题'+icon('next',15),'quickNext',`data-id="${deck[i+1].id}"`) : ''
  const options=!fast && q.opts?.length ? choices(q,null,true,true) : ''
  return `<article class="readRow${folded?' isFolded':''}${fast?' fastRow':''}" data-read="${q.id}" aria-labelledby="stem-${q.id}">
    <div class="readMeta"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
    <span>${q.name} · ${esc(q.topic)}</span>
    ${btn('readOpen','已掌握 · 展开'+icon('next',14),'foldOne',`aria-expanded="${!folded}"`)}</div>
    <div class="stem"><h3 id="stem-${q.id}" tabindex="-1">${questionHTML(q)}</h3></div>
    ${quick?shortMemory(q):''}
    ${fast?renderQuickAnswer(q):options+explanation(q,null,null)}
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
  if(reviewing() && mistakesView.answers) return mistakeAnswer(q,i)
  const v=answer(q), locked=checked(q)||shownAnswers.has(q.id)||isMissing(q)
  return `<div class="readMeta"><span class="readNum">${String(i+1).padStart(2,'0')}</span>
      <span>${esc(q.topic)} · 原卷${q.name}第 ${q.n+1} 题</span>${reviewing()?mistakeTag(q):''}</div>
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
function reviewScope(){ return mistakeScope() }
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
  const again=deck.filter(q=>retry?db.wrong[q.id]&&db.mistakes[q.id]?.streak===1:state(q)==='again').length
  const pct=Math.round(n/deck.length*100)
  const label=n+' / '+deck.length
  $('#readProgress').innerHTML=`<div class="progressRow"><span>${retry?'已掌握':'已记住'} <b>${label}</b></span><strong>${pct}%</strong></div>
    <div class="track"><div style="width:${pct}%"></div></div>
    <div class="readCounts"><span>${retry?'已答对一次':'待复习'} ${again}</span><span>${retry?'待巩固':'未标记'} ${deck.length-n-(retry?0:again)}</span></div>`
  $('#readTotal').textContent=label
}
function readingDirectory(){
  if(reviewing() && mistakesView.sort){
    return btn('jump','错题排行<small>'+deck.length+' 题</small>','current',`data-id="${deck[0].id}"`)
  }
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
  const orderButton=retry
    ? btn('sortMistakes',icon('list',17)+(mistakesView.sort?'高频':db.shuffled.wrong?'随机':'原序'),'readOrder',
       'aria-label="切换错题顺序，可按原序、高频或随机排列"')
    : btn('order',icon(order?'shuffle':'list',17)+(order?'随机':'顺序'),'readOrder',
       `aria-label="切换为${order?'顺序':'随机'}${practice?'练习':'背题'}"`)
  if (!cardMode() || !sectioned()) readingView.fast=false
  const fullCards=cardMode() && (sectioned()||quickDeck())
  const prefix=fullCards
    ? readerSegment()+readerButtons()
    : retry?reviewScope():sectioned()?'':tabs.innerHTML
  tabs.className='readerTools'
  tabs.innerHTML=(prefix?'<div class="readScope">'+prefix+'</div>':'')+
    `<div class="readBar">
      ${btn('board',icon('contents',18)+'目录','readIndex')}
      <span id="readLocation"></span>
      ${orderButton}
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
  document.querySelectorAll('.readOutline button[data-part]').forEach(b=>b.classList.toggle('current',+b.dataset.part===q.s))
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
  pauseReader()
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
  applyFold(row,q)
  row.querySelectorAll('.readMark').forEach(b=>b.setAttribute('aria-pressed',state(q)===b.dataset.action))
  readingProgress()
  $('#announce').textContent=state(q)==='known'?'已记住':state(q)==='again'?'已加入待复习':'已取消标记'
}

// Quick recall always displays the complete answer. Cues are keyed by the original
// question so shuffling and bank changes cannot associate them with another item.
const recallTerms = {
  "请简述Vue的特性。": ["轻量级|数据驱动|双向数据绑定|插件化", "轻、驱、绑、扩，四点说清 Vue。"],
  "请简述MVVM的组成部分及基本工作原理。": ["Model|View|ViewModel", "数据在 M，显示看 V，双向联动靠 VM。"],
  "请简述常见的事件修饰符。": [".stop|.prevent|.capture|.self|.once|.passive", "停冒泡，阻默认，捕获、自身、一次、被动。"],
  "请简述v-if和v-show指令的区别。": ["v-if|v-show|display", "少切用 if，常切用 show。"],
  "请简述组件之间的数据共享有哪几种方式。": ["props|emit|provide|inject|Pinia|Vuex", "父传属性，子发事件，跨级注入，全局共享。"],
  "请简述如何解决组件之间的样式冲突。": ["scoped|CSS Modules|命名空间", "作用域、模块化、类名加前缀。"],
  "请简述自定义指令的分类。": ["app.directive|directives", "全局挂 app，局部归组件。"],
  "请简述KeepAlive组件的作用。": ["缓存|状态|性能", "留实例，存状态，少重建。"],
  "请简述如何实现路由重定向。": ["redirect|目标路径|命名路由", "原路写转向，目标用名或路径。"],
  "请简述router.push()和router.go()的区别。": ["push|go|历史记录", "push 添一页，go 翻旧页。"],
  "请简述导航守卫中全局前置守卫参数to、from、next的含义。": ["to|from|next", "去哪里，从哪来，放不放行。"],
  "请简述使用yarn安装Element Plus组件库的命令。": ["yarn|add|element-plus", "先 yarn 再 add，包名中间一横。"],
  "请简述使用npm安装Ant Design Vue组件库的命令。": ["npm|install|ant-design-vue", "npm 接 install，包名三段两横。"],
  "请简述Axios的主要特性。": ["Promise|请求拦截|响应拦截|Node", "基于 Promise，请求响应可拦截，浏览器和 Node 都能用。"],
  "请简述Vuex中state、mutations、getters、actions和modules的作用。": ["state|getters|mutations|actions|modules", "数据存、派生算、同步改、异步办、模块分。"],
  "请简述Pinia的主要优点。": ["mutations|TypeScript|组合式|Devtools", "少一层，强类型，能组合，好调试。"],
  "请简述如何使用Pinia实现数据持久化局部存储。": ["persist|paths|localStorage", "装插件，开保存，选字段，落本地。"],
  "简述 AI 直线段工具、矩形工具的规范用法，以及绘制规整几何图形的辅助设置。": ["Shift|Alt|智能参考线|对齐网格", "Shift 规整，Alt 居中，参考线来对齐。"],
  "简述【编组】和【锁定】的区别以及各自使用场景。": ["编组|锁定|单独编辑", "图文一起走，底图锁住留。"],
  "简述路径查找器面板中【形状模式】与【路径查找器模式】的区别。": ["联集|交集|差集|分割|修边", "上排算形状，下排拆路径。"],
  "简述宽度工具的功能特点与实操使用技巧。": ["宽度点|双击|Alt", "拖改粗，双击准，Alt 只调一边。"],
  "简述 AI 画笔工具禁止、斑点画笔正常的故障原因与完整解决步骤。": ["锁定|画笔库|首选项", "先查锁定，再恢复首选项，重置画笔库。"],
  "简述点文本与区域文本的区别，并举出各自适合的使用场景。": ["点文本|区域文本|自动换行", "标题用点，正文用框，框内自动换行。"],
  "请说明实时上色组和普通图形填充相比，在插画填色工作流中的优势与局限。": ["独立区块|自动更新|扩展", "交叉分区，跟线变色，扩展断联。"],
  "对比剪切蒙版，简述不透明度蒙版的特点和渐隐海报场景的优势。": ["白色|黑色|灰色|渐变", "白显黑藏，灰度过渡。"],
  "使用 AI 图表工具制作信息海报图表时，简述美化图表而不破坏数据可编辑性的操作要点。": ["直接选择|编组|数据面板|单独图层", "样式点选，数值填表，装饰另放。"],
  "在 IP 形象海报设计中，说一说合理分层有什么实际意义，并举一个 IP 形象分层的例子。": ["修改|锁定|协作|线稿层", "线色光影分，表情背景独立调。"],
  "制作食品营养成分表时，简述制表符的工作原理，并说明为什么不直接用空格实现多列对齐。": ["停靠点|空格|字体", "Tab 定位置，空格随字体。"],
  "简述封套扭曲“释放”与“扩展封套”的区别，并分别给出适合的使用场景。": ["释放|扩展封套|普通路径", "释放找原稿，扩展留形状。"],
  "对比说明 AI 矢量效果与 PS 像素效果的差异，以及印刷稿件制作时的注意事项。": ["矢量|位图|分辨率|300 ppi", "矢量看拼合，位图看精度。"],
  "简述外观面板的作用，并解释为什么有时同样的图形添加多层描边只能依靠外观面板实现。": ["外观面板|填充|描边|堆叠", "一条路径多重边，下宽上窄露两边。"],
  "简述 Illustrator 3D【绕转】效果的实现原理、特点，并举出一个适合使用该效果的设计案例。": ["半剖面|360°|非破坏性|花瓶", "半边剖面转一周，杯瓶成形还能修。"]
}
function readerEmphasis(q, text) {
  const keywords=recallTerms[q.q]?.[0]
  if (!keywords) return esc(text)
  const parts=keywords.split('|').sort((a,b)=>b.length-a.length)
  const match=new RegExp('('+parts.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi')
  return text.split(match).map((value,i)=>i%2?'<mark>'+esc(value)+'</mark>':esc(value)).join('')
}
function shortMemory(q) {
  if(!recallTerms[q.q])return '<div class="shortCue">'+esc(q.cue)+'</div>'
  const [keywords, mnemonic]=recallTerms[q.q]
  return `<div class="shortCue"><strong>${icon('bolt',16)}口诀</strong><span>${esc(mnemonic)}</span></div>
    <div class="cueKeys" aria-label="关键词">${keywords.split('|').map(w=>'<b>'+esc(w)+'</b>').join('')}</div>
    <div class="cueSummary">${readerEmphasis(q,q.cue)}</div>`
}
function renderQuickAnswer(q) {
  if (isMissing(q)) return '<p class="quickAnswer">原卷缺少答案</p>'
  if (q.points) return '<ol class="quickAnswer">'+q.points.map(p=>'<li>'+readerEmphasis(q,p)+'</li>').join('')+'</ol>'
  const answers=q.opts?.length
    ? q.opts.flatMap((opt,i)=>q.ans.includes(letter(i))?[{key:letter(i),label:opt}]:[])
    : [{key:'',label:q.ans}]
  return `<div class="quickAnswer" aria-label="${q.referenceOnly?'参考答案':'原卷答案'}">${answers.map(a=>
    `<div><b>${a.key||icon('yes',16)}</b><span>${typeset(a.label)}</span></div>`).join('')}</div>`
}
const readingView={fast:false, fold:false, speed:1, frame:0, native:false}
const quickDeck=()=>cardSource==='short'&&!onlyAgain
const speedDeck=()=>sectioned()&&readingView.fast
function readerSegment() {
  const selected=quickDeck()?2:speedDeck()?1:0
  const entry=(action,txt,n,cls='')=>btn(action,txt,cls,`aria-pressed="${selected===n}"`)
  return `<div role="group" aria-label="背题模式" class="readSegment">
    ${entry(quickDeck()?'whole':'readFull','完整',0)}
    ${entry('readFast','极速',1)}
    ${entry('quickShort','简答速背',2,'quickShort')}
  </div>`
}
function readerButtons(){
  const control=(key,label,symbol,active=false)=>btn(key,icon(symbol,17)+'<span>'+label+'</span>','readTool',
      `title="${label}" aria-label="${label}" aria-pressed="${active}"`)
  return `<div class="readTools">
    ${control('readFold',readingView.fold?'展开已掌握':'折叠已掌握','foldKnown',readingView.fold)}
    ${control('readPlay','自动滚动','play')}
    ${control('readerFocus','沉浸阅读','expandRead',isFocusView())}
  </div>`
}
function refreshReader(fast) {
  if(!cardMode() || !item) return
  readingView.fast=fast
  if(quickDeck())return changeMode('cards')
  const id=item.id
  renderReading()
  locateReading(id)
}
function applyFold(row,q) {
  const active=readingView.fold && state(q)==='known'
  row.classList.toggle('isFolded',active)
  const toggle=row.querySelector('.foldOne')
  toggle.setAttribute('aria-expanded',String(!active))
  if(active && row.contains(document.activeElement)) toggle.focus({preventScroll:true})
}
function switchFold(){
  const current=readingRows[deck.indexOf(item)]
  if(!cardMode()||!current)return
  pauseReader()
  const before=current.getBoundingClientRect().top
  readingView.fold=!readingView.fold
  readingRows.forEach((row,i)=>applyFold(row,deck[i]))
  $('#tabs .readTools').outerHTML=readerButtons()
  $('#tabs [data-action=readFold]').focus({preventScroll:true})
  const desired=Math.max(before,$('#tabs').getBoundingClientRect().bottom)
  if(scrollY>0)window.scrollBy({top:current.getBoundingClientRect().top-desired,behavior:'instant'})
  alignedScroll=scrollY
  const count=deck.filter(q=>state(q)==='known').length
  toast(readingView.fold ? count?'已折叠 '+count+' 道已掌握的题目':'已开启折叠，标记「记住了」后自动收起':'已展开全部题目')
}
function syncPlayback(){
  const playing=!!readingView.frame
  const el=$('#tabs [data-action=readPlay]')
  if(el){
    const label=playing?'暂停滚动':'自动滚动'
    el.setAttribute('aria-pressed',String(playing))
    el.setAttribute('aria-label',label)
    el.title=label
    el.innerHTML=icon(playing?'pauseRead':'play',17)+'<span>'+label+'</span>'
  }
  const bar=$('#readPlayback')
  if(bar) bar.hidden=!playing
}
function pauseReader(){
  if(!readingView.frame)return
  cancelAnimationFrame(readingView.frame)
  readingView.frame=0
  syncPlayback()
}
function playReader(){
  if(readingView.frame)return pauseReader()
  if(!cardMode()||!readingRows.length||modal.open)return
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)window.scrollTo(0,0)
  let last=performance.now(),target=scrollY
  function tick(time){
    if(document.hidden||modal.open||!cardMode()||!readingRows.length)return pauseReader()
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-2){
      pauseReader()
      toast('本轮背题已读完')
      return
    }
    target+=Math.min(80,time-last)*readingView.speed*.032
    last=time
    if(Math.abs(target-scrollY)>.4)window.scrollTo({top:target,behavior:'instant'})
    readingView.frame=requestAnimationFrame(tick)
  }
  readingView.frame=requestAnimationFrame(tick)
  syncPlayback()
}
const isFocusView=()=>document.documentElement.classList.contains('focusStudy')
function setFocusView(active){
  if(isFocusView()===active)return
  pauseReader()
  const row=$('#question .readingNow')
  const offset=scrollY && row ? row.getBoundingClientRect().top-$('#tabs').getBoundingClientRect().bottom:null
  document.documentElement.classList.toggle('focusStudy',active)
  $('#studyFocusBar').hidden=!active
  $('#studyFocusBar b').textContent=bank.title
  const button=$('#tabs [data-action=readerFocus]')
  if(button){
    button.setAttribute('aria-pressed',String(active))
    button.setAttribute('aria-label',active?'退出沉浸':'沉浸阅读')
  }
  if(offset!==null){
    const delta=row.getBoundingClientRect().top-$('#tabs').getBoundingClientRect().bottom-offset
    window.scrollBy({top:delta,behavior:'instant'})
    alignedScroll=scrollY
  }
}
async function toggleFocusView(){
  const root=document.documentElement
  const active=!isFocusView()
  setFocusView(active)
  try{
    if(active){
      const request=root.requestFullscreen||root.webkitRequestFullscreen
      if(request)await request.call(root)
    }else if(document.fullscreenElement||document.webkitFullscreenElement){
      await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document)
    }
  }catch{} // An in-page reading view also works in iOS browsers without Fullscreen API access.
}
function registerReaderExtras(){
  Object.assign(icons,{
    expandRead:'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4',
    foldKnown:'M5 12h14M9 4l3 3 3-3M9 20l3-3 3 3',
    pauseRead:'M8 5v14M16 5v14'
  })
  document.body.insertAdjacentHTML('afterbegin',`<div id="studyFocusBar" hidden><b></b>
    ${btn('leaveFocus',icon('close',17)+'退出沉浸','link')}</div>
    <div id="readPlayback" role="group" aria-label="自动滚动速度" hidden>
      ${[.5,1,1.5,2].map(speed=>btn('readSpeed',speed+'×','',`data-speed="${speed}" aria-pressed="${readingView.speed===speed}"`)).join('')}
      ${btn('readStop',icon('pauseRead',16)+'暂停','')}
    </div>`)
  Object.assign(actions,{
    readFold:switchFold,readPlay:playReader,readStop:pauseReader,
    readerFocus:toggleFocusView,leaveFocus:toggleFocusView,
    readFull(){ refreshReader(false) },
    readFast(){ refreshReader(true) },
    readOpen(_,el){
      const row=el.closest('.readRow')
      row.classList.remove('isFolded')
      el.setAttribute('aria-expanded','true')
      row.querySelector('.stem h3').focus({preventScroll:true})
    },
    readSpeed({speed}){
      readingView.speed=Number(speed)
      $('#readPlayback').querySelectorAll('[data-speed]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.speed===speed))
    }
  })
  for(const type of ['pointerdown','wheel','keydown']){
    document.addEventListener(type,e=>{
      if(!readingView.frame||e.target.closest?.('#readPlayback,[data-action=readPlay]'))return
      pauseReader()
    },{capture:true,passive:true})
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseReader()})
  window.addEventListener('pagehide',pauseReader)
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||modal.open)return
    if(isFocusView())toggleFocusView()
    pauseReader()
  })
  const changed=()=>{
    const active=!!(document.fullscreenElement||document.webkitFullscreenElement)
    if(!active&&readingView.native)setFocusView(false)
    readingView.native=active
  }
  document.addEventListener('fullscreenchange',changed)
  document.addEventListener('webkitfullscreenchange',changed)
  new MutationObserver(()=>{
    if(isFocusView()&&(!item||(!cardMode()&&!inExam())))toggleFocusView()
  }).observe(document.body,{attributes:true,attributeFilter:['data-mode']})
}
