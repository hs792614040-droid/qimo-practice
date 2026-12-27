// Keep the open sections, search and reading position while visiting an original question.
let knowledgeScroll = 0
function knowledgeNote(text) {
  return text.split(/(Ctrl(?:\+[A-Za-z0-9]+)+|\b(?:v-[a-z]+|on[A-Z]\w+|toRefs?|reactive|KeepAlive|beforeEach|setup|defineEmits|provide|inject|router-link|router-view|paths|children|lazy-render|column-num)\b|{{ }}|<component [^>]+>)/g)
    .map((part,i)=>i%2 ? '<code>'+esc(part)+'</code>' : esc(part)).join('')
}
function knowledgeExample(q) {
  const context = caveats[bank.id].has(q.id) ? '<em>原卷与实操</em>' : ''
  const points = q.points ? '<ol>'+q.points.map(p=>`<li>${esc(p)}</li>`).join('')+'</ol>' : ''
  const id = `data-id="${q.id}"`
  return `<div class="kgExample" data-ref="${q.id}">
    <small>${q.name} · 第 ${q.n+1} 题 ${context}</small>
    <h5>${esc(q.figure[0])}</h5>
    ${points}<p>${esc(q.tip)}</p>${vueMore(q)}
    <div class="kgActions">${btn('questionFigure',icon('grid',15)+'原题图解','link',id)}
      ${btn('knowledgeJump','背原题','link',id+' data-kind="cards"')}
      ${btn('knowledgeJump','做原题'+icon('next',14),'link',id+' data-kind="practice"')}</div>
  </div>`
}
function knowledgeChapter({topic,groups},index) {
  const title = esc(topic)
  const figure = [...new Set(all.map(q=>q.topic))].indexOf(topic)
  const rows = groups.map(({title,note,ids})=>`<div class="kgGroup">
      <h4>${esc(title)}</h4><p>${knowledgeNote(note)}</p>
      <details>
        <summary>${icon('book',16)}<span>关联考题 · ${ids.length} 题</span>${icon('down',16)}</summary>
        ${ids.map(id=>knowledgeExample(byID.get(id))).join('')}
      </details>
    </div>`).join('')
  return `<section class="panel kgChapter" data-chapter="${index}" aria-label="${title}">
    <div class="kgHead">${art(topic)}<div><small>专题 ${String(index+1).padStart(2,'0')}</small><h3>${title}</h3></div>
      ${btn('diagram','看图解'+icon('next',15),'link',`data-index="${figure}"`)}</div>
    ${vueIntro(topic)}
    ${rows}
    <div class="kgFoot">${btn('openTopic','背本专题','secondary',`data-topic="${title}" data-kind="cards"`)}
      ${btn('openTopic','练本专题'+icon('next',16),'primary',`data-topic="${title}" data-kind="practice"`)}</div>
  </section>`
}
function knowledgeIndex() {
  return bank.chapters.map(({topic,groups},i)=>btn('knowledgeSection',
    `<span>${String(i+1).padStart(2,'0')}</span>${esc(topic)}<small>${groups.length} 组</small>`,
    'kgItem',`data-index="${i}"`)).join('')
}
function renderKnowledge() {
  const page = $('#knowledgePage')
  if (page.dataset.course===bank.id) {
    window.scrollTo(0,knowledgeScroll)
    trackKnowledge()
    return
  }
  knowledgeScroll = 0
  page.dataset.course = bank.id
  page.innerHTML = `<div class="kgIntro"><h2 id="knowledgeTitle">知识点</h2><span id="kgCount" role="status"></span></div>
    <div class="kgLayout"><div class="kgMain">
      <div class="panel kgBar">
        ${btn('knowledgeMenu',icon('list',17)+'目录','kgMenu')}
        <label>${icon('search',17)}<input type="search" id="knowledgeQuery" aria-label="搜索知识点或原题" placeholder="搜索知识点或原题" autocomplete="off"></label>
        ${btn('knowledgeExpand','全部展开','link')}
      </div>
      ${vueBasics()}
      <div id="kgChapters">${bank.chapters.map(knowledgeChapter).join('')}</div>
      <div class="panel kgEmpty" hidden>没有匹配的知识点${btn('knowledgeReset','清空搜索','link')}</div>
      ${btn('knowledgeTop',icon('toTop',16)+'回到顶部','kgTop link')}
    </div>
    <aside class="panel kgIndex"><h3>专题目录</h3><div class="kgEntries">${knowledgeIndex()}</div></aside></div>`
  $('#knowledgeQuery').addEventListener('input',()=>filterKnowledge(true))
  $('#kgChapters').addEventListener('toggle',syncExpandButton,true)
  filterKnowledge(false)
}
function visibleSections(){
  return [...document.querySelectorAll('.kgChapter:not([hidden])')]
}
function visibleDetails(){
  return [...document.querySelectorAll('.kgGroup:not([hidden]) > details')]
}
function syncExpandButton(){
  const nodes = visibleDetails()
  const button = $('.kgBar [data-action=knowledgeExpand]')
  const expanded = nodes.length>0 && nodes.every(el=>el.open)
  button.disabled = !nodes.length
  button.textContent = expanded?'全部收起':'全部展开'
}
function filterKnowledge(scroll) {
  const key = normal($('#knowledgeQuery').value)
  const basics=$('.vueBasics')
  if(basics)basics.hidden=!!key
  let topics=0, groups=0, count=0
  document.querySelectorAll('.kgChapter').forEach((section,i)=>{
    const chapter = bank.chapters[i]
    let matches = 0
    section.querySelectorAll('.kgGroup').forEach((row,j)=>{
      const {title,note} = chapter.groups[j]
      const matchGroup = !key || [chapter.topic,title,note].some(text=>normal(text).includes(key))
      let found = 0
      for (const ex of row.querySelectorAll('.kgExample')) {
        const q = byID.get(ex.dataset.ref)
        ex.hidden = !matchGroup && ![q.q,q.figure[0],q.tip,q.ans,...q.points||[],...q.opts||[],q.lesson?.example,q.lesson?.result,...q.lesson?.choices||[]]
          .some(value=>value && normal(value).includes(key))
        if (!ex.hidden) found++
      }
      row.hidden = !found
      row.querySelector('summary span').textContent = '关联考题 · '+found+' 题'
      const details = row.querySelector('details')
      if (key && !details.hasAttribute('data-was-open')) details.dataset.wasOpen=String(details.open)
      details.open = key ? !!found : details.dataset.wasOpen==='true'
      if (!key) delete details.dataset.wasOpen
      if (found) matches++
      count += found
    })
    section.hidden = !matches
    const entry = $('.kgIndex [data-index="'+i+'"]')
    entry.hidden = !matches
    entry.querySelector('small').textContent = matches+' 组'
    groups += matches
    if (matches) topics++
  })
  $('#kgCount').textContent = `${topics} 个专题 · ${groups} 组知识点 · ${count} 题`
  $('.kgEmpty').hidden = !!count
  $('.kgMenu').disabled = !count
  syncExpandButton()
  if (scroll) $('#knowledgePage').scrollIntoView({block:'start',behavior:'instant'})
  trackKnowledge()
}
function trackKnowledge() {
  if (mode!=='knowledge') return
  const sections = visibleSections()
  const boundary = $('.kgBar').getBoundingClientRect().bottom+28
  let current = sections[0]
  for (const section of sections) {
    if (section.getBoundingClientRect().top>boundary) break
    current=section
  }
  if (!current || $('.kgIndex .kgItem[aria-current]')?.dataset.index===current.dataset.chapter) return
  for (const entry of document.querySelectorAll('.kgIndex .kgItem')) {
    if (entry.dataset.index===current?.dataset.chapter) entry.setAttribute('aria-current','location')
    else entry.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll',trackKnowledge,{passive:true})
const knowledgeActions = {
  knowledgeJump({id,kind}){ changeMode(kind,id) },
  knowledgeMenu(){ showDialog('专题目录',$('.kgEntries').innerHTML,'kgDialog') },
  knowledgeSection({index}){
    if (modal.open) modal.close()
    const section = $('.kgChapter[data-chapter="'+index+'"]')
    section.scrollIntoView({block:'start',behavior:'instant'})
    trackKnowledge()
  },
  knowledgeExpand(){
    const nodes = visibleDetails()
    const expand = nodes.some(el=>!el.open)
    for (const el of nodes) el.open=expand
    syncExpandButton()
  },
  knowledgeReset(){ $('#knowledgeQuery').value=''; filterKnowledge(true); $('#knowledgeQuery').focus() },
  knowledgeTop(){ window.scrollTo(0,0) }
}
