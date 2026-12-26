// Share practice data across tabs without taking over the active subject or reading position.
// Read-modify-write against our last snapshot: unrelated answers and marks in another tab survive.
const bankSnapshots = new WeakMap()
const sameValue = (a,b) => JSON.stringify(a)===JSON.stringify(b)
function syncLoadedBank(key,value) {
  if (Object.hasOwn(BANKS,key)) bankSnapshots.set(value,JSON.parse(JSON.stringify(value)))
}
function syncSavedBank(key,value) {
  if (Object.hasOwn(BANKS,key)) syncLoadedBank(key,value)
}
function mergeMap(base={},draft={},latest={}) {
  const output={...latest}
  for (const key of new Set([...Object.keys(base),...Object.keys(draft)])) {
    if (sameValue(base[key],draft[key])) continue
    if (Object.hasOwn(draft,key)) output[key]=draft[key]
    else delete output[key]
  }
  return output
}
const samePaper=(a,b)=>a?.startedAt===b?.startedAt && sameValue(a?.ids,b?.ids)
function mergePaper(base,draft,latest) {
  if (!samePaper(base,draft)) return draft
  // A tab with an older exam must never resurrect it or reopen a submitted paper.
  if (!samePaper(base,latest) || latest?.submitted || !draft) return latest
  const merged={...latest,...draft,answers:mergeMap(base.answers,draft.answers,latest.answers)}
  if (draft.current===base.current) merged.current=latest.current
  if (draft.flags || latest.flags) {
    const flags=list=>Object.fromEntries((list||[]).map(id=>[id,true]))
    merged.flags=Object.keys(mergeMap(flags(base.flags),flags(draft.flags),flags(latest.flags)))
  }
  return merged
}
const pendingWrites=new Map()
const progressMaps=['answers','checked','wrong','mistakes','memory']
// Separate Chromium processes can both read the same value before either sees the
// other's write. Remember the start of our write burst and stamp the parent each
// time. Only the displaced writer repairs a fork, never an ordinary reset/restore.
function stampWrite(key,value,latest) {
  const parent=latest?.revision?.id || ''
  const previous=pendingWrites.get(key)
  const start=previous && previous.id===parent ? previous.start : (latest || {})
  const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
  value.revision={id,parent}
  pendingWrites.set(key,{id,start})
}
function reconcileFork(key,event,latest) {
  const run=pendingWrites.get(key)
  if (!run || !event.oldValue || !event.newValue || !latest.revision) return
  const lost=JSON.parse(event.oldValue)
  if (lost.revision?.id!==run.id) return
  const incoming=JSON.parse(event.newValue)
  if (!incoming.revision || incoming.revision.parent===run.id) return
  const base=run.start
  const combined={...latest}
  for (const map of progressMaps) combined[map]=mergeMap(base[map],latest[map],lost[map])
  if (!latest.exam?.submitted && lost.exam) {
    if (samePaper(base.exam,latest.exam) && !samePaper(base.exam,lost.exam)) combined.exam=lost.exam
    else if (samePaper(base.exam,lost.exam) && samePaper(lost.exam,latest.exam)) {
      combined.exam=mergePaper(base.exam,latest.exam,lost.exam)
    }
  }
  if (sameValue(combined,latest)) return
  syncLoadedBank(key,latest)
  Object.assign(latest,combined)
  save(key,latest)
}
function mergeBeforeSave(key,value,incoming) {
  const base=bankSnapshots.get(value)
  if (!base || cache.has(key)) return
  const latest=incoming || read(key,null)
  // Reopening an unchanged course should not notify other tabs or advance its revision.
  if (!incoming && !sameValue(value,latest)) stampWrite(key,value,latest)
  if (!latest || sameValue(base,latest)) return
  const next=mergeMap(base,value,latest)
  for (const map of [...progressMaps,'positions','orders','shuffled']) {
    if (Object.hasOwn(next,map)) next[map]=mergeMap(base[map],value[map],latest[map])
  }
  const paper=mergePaper(base.exam,value.exam,latest.exam)
  if (paper && validExam(paper,byID)) next.exam=paper
  else delete next.exam
  for (const k of Object.keys(value)) if (!Object.hasOwn(next,k)) delete value[k]
  Object.assign(value,empty(),next)
}
function listenForProgress() {
  const changedRows=new Set()
  let pending=false
  function refresh(){
    if (!pending || document.hidden || modal.open ||
        document.activeElement?.matches('textarea,input:not(.tapInput),[contenteditable=true]')) return
    pending=false
    if (mode==='schedule') {
      renderSchedule()
      updateCountdown()
    } else if (inExam() && db.exam && item) {
      // Patch only changed answers. Rebuilding the entire paper would move the
      // cursor, drop input focus and write this tab's location into the other tab.
      deck.forEach((q,i)=>{
        if (!changedRows.has(q.id) || !readingRows[i]) return
        const article=document.createElement('template')
        article.innerHTML=examArticle(q,i)
        readingRows[i].replaceChildren(...article.content.firstElementChild.childNodes)
      })
      $('#examFlagCount').textContent=db.exam.flags?.length || 0
      renderBoard()
    } else if (cardMode() && item) {
      for (const [i,q] of deck.entries()) {
        if (!readingRows[i]) continue
        const mark=readingRows[i].querySelector('.readMark[aria-pressed=true]')
        if ((mark?.dataset.action || '')!==state(q)) updateReadingMark(q)
      }
    } else if (mode==='practice' && item) {
      if (changedRows.has(item.id)) {
        renderPracticeItem(item,deck.indexOf(item))
        mountedRow(item)?.classList.add('readingNow')
      }
      renderBoard()
    } else if (reviewing()) {
      // Keep an ongoing review in its original order. Populate a previously empty list.
      if (!item) {
        pool=mistakePool()
        item=pool[0]
        deck=mistakesView.sort?pool.slice():readingOrder()
        render()
      } else if ($('#readProgress')) {
        deck.forEach((q,i)=>{
          const tag=readingRows[i]?.querySelector('.mistakeTag')
          if (tag) tag.outerHTML=mistakeTag(q)
        })
        readingProgress()
        const bar=$('#tabs .readScope')
        if(bar) bar.innerHTML=reviewScope()
      }
    }
    changedRows.clear()
  }
  function receive(event){
    if (!bank || !event.key?.startsWith('shiti.')) return
    const id=event.key.slice(6)
    if (!Object.hasOwn(BANKS,id) || cache.has(id)) return
    const latest=read(id,null)
    if (!latest) return
    reconcileFork(id,event,latest)
    const base=bankSnapshots.get(db)
    if (id===bank.id && base) {
      const changed=keys=>keys.some(key=>!sameValue(base[key],latest[key]))
      const examChanged=!samePaper(base.exam,latest.exam) || base.exam?.submitted!==latest.exam?.submitted
      if (inExam() || mode==='practice') {
        const a=inExam()?base.exam:base, b=inExam()?latest.exam:latest
        for (const {id:key} of deck) {
          if (!sameValue(a?.answers?.[key],b?.answers?.[key]) ||
              a?.checked?.[key]!==b?.checked?.[key] ||
              !!a?.flags?.includes(key)!==!!b?.flags?.includes(key)) changedRows.add(key)
        }
        if (changedRows.size) pending=true
      }
      if ((cardMode() && changed(['memory'])) || (reviewing() && changed(['wrong','mistakes']))) pending=true
      mergeBeforeSave(id,db,latest)
      bankSnapshots.set(db,JSON.parse(JSON.stringify({...empty(),...latest})))
      initMistakes()
      renderCounts()
      // A replaced or submitted paper invalidates the old form even in a hidden tab.
      // Set its questions before refreshing the timer in case the deadline just passed.
      if (inExam() && examChanged) {
        if (modal.querySelector('.examOptions,[data-action=examSubmit],.examIssues')) modal.close()
        pool=deck=(db.exam?.ids || []).map(key=>byID.get(key))
        const current=db.exam?.current
        if (!deck.includes(item) || !samePaper(base.exam,db.exam)) item=byID.get(current)||deck[0]
        pending=false
        changedRows.clear()
        render()
        if (db.exam) db.exam.current=current
      }
    }
    if (mode==='schedule') pending=true
    refreshExamTimer()
    refresh()
  }
  window.addEventListener('storage',receive)
  window.addEventListener('pageshow',refresh)
  document.addEventListener('visibilitychange',refresh)
  document.addEventListener('focusout',()=>{if(pending) requestAnimationFrame(refresh)})
  modal.addEventListener('close',refresh)
}

// An updated worker prepares the next visit. Never reload a live page automatically.
const siteVersion=document.querySelector('meta[name=qimo-version]')?.content
const standaloneFile=location.protocol==='file:' || location.hostname==='qimo.example'
const canCacheSite=!standaloneFile && isSecureContext && 'serviceWorker' in navigator
let offlineRegistration, lastVersionCheck=0, updatingSite=false
let offlineReady=false, checkingSite=false, newerRelease=false, checkFailed=false
function isUpdatingSite(){return updatingSite}
function offlinePanel(){
  if(standaloneFile) return '<p class="muted">当前为离线版，题库与图片已随文件保存。</p>'
  if(!canCacheSite) return '<p class="muted">当前浏览器不支持离线缓存。</p>'
  return '<section id="offlinePanel" aria-label="离线与更新">'+offlineStatus()+'</section>'
}
function offlineStatus(){
  const message=newerRelease?'新版已备好，更新后将重新打开首页。':
    !navigator.onLine?(offlineReady?'当前离线，仍可刷题和背题。':'请联网完成首次缓存。'):
    checkingSite?'正在检查版本…':checkFailed?(offlineReady?'可离线使用，暂时无法检查更新。':'缓存失败，请联网重试。'):
    offlineReady?'题库和图片已缓存，可离线使用。':'联网后可缓存题库和图片。'
  return `<div><b>${newerRelease?'发现新版本':'离线与更新'}</b><small role="status">${message}</small></div>`+
    btn(newerRelease?'applySiteUpdate':'checkSiteUpdate',newerRelease?'更新并刷新':'检查更新','link accent',checkingSite?'aria-disabled="true"':'')
}
function refreshOfflineUI(){
  const panel=$('#offlinePanel')
  if (panel) {
    const focused=panel.contains(document.activeElement)
    panel.innerHTML=offlineStatus()
    if(focused) panel.querySelector('button').focus({preventScroll:true})
  }
  const setting=$('.utilities [data-action=settings]')
  setting?.classList.toggle('updateAvailable',newerRelease)
}
function inspectOfflineCache(worker){
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel()
    const timeout=setTimeout(()=>{channel.port1.close();reject(Error('缓存状态超时'))},12000)
    channel.port1.onmessage=({data})=>{
      clearTimeout(timeout)
      channel.port1.close()
      if (data) resolve(data)
      else reject(Error('缺少缓存'))
    }
    worker.postMessage('offline-status',[channel.port2])
  })
}
async function checkSiteUpdate(manual=false){
  if (!canCacheSite || checkingSite) return
  checkingSite=true
  checkFailed=false
  lastVersionCheck=Date.now()
  refreshOfflineUI()
  try {
    const sw=navigator.serviceWorker
    const registration=offlineRegistration
      ? (navigator.onLine ? await offlineRegistration.update() : offlineRegistration)
      : await sw.register('./sw.js',{scope:'./',updateViaCache:'none'})
    offlineRegistration=registration
    const worker=registration.installing || registration.waiting || registration.active
    if (!worker) throw Error('未注册离线服务')
    if (worker.state!=='activated') await new Promise((resolve,reject)=>{
      const stop=()=>{
        clearTimeout(timeout)
        worker.removeEventListener('statechange',changed)
      }
      const timeout=setTimeout(()=>{stop();reject(Error('缓存超时'))},30000)
      function changed(){
        if (worker.state==='activated') {stop();resolve()}
        else if (worker.state==='redundant') {stop();reject(Error('下载中断'))}
      }
      worker.addEventListener('statechange',changed)
      changed()
    })
    const version=await inspectOfflineCache(worker)
    offlineReady=true
    const notify=!newerRelease && version!==siteVersion
    newerRelease=version!==siteVersion
    if (notify && !manual && mode==='schedule') toast('新版已备好，可在练习设置中更新')
    if (manual && !newerRelease) toast(navigator.onLine?'已是最新版本':'当前离线，可继续练习')
  } catch {
    checkFailed=true
    if (!offlineReady && offlineRegistration?.active) {
      try { offlineReady=!!await inspectOfflineCache(offlineRegistration.active) } catch {}
    }
  } finally {
    checkingSite=false
    refreshOfflineUI()
  }
}
function registerOfflineExtras(){
  listenForProgress()
  Object.assign(actions,{
    checkSiteUpdate(){checkSiteUpdate(true)},
    applySiteUpdate(){
      if (checkingSite) return
      if (reviewing() && deck.some(q=>!checked(q) && answer(q)?.length)) return toast('请先提交正在重练的答案，再更新')
      flushReading()
      if (!canSave) return toast('进度尚未保存，请先导出备份')
      updatingSite=true
      location.reload()
    }
  })
  if(!canCacheSite) return
  const checkIfNeeded=()=>{
    if (!document.hidden && Date.now()-lastVersionCheck>=5*60000) checkSiteUpdate()
  }
  document.addEventListener('visibilitychange',checkIfNeeded)
  window.addEventListener('online',()=>checkSiteUpdate())
  window.addEventListener('offline',refreshOfflineUI)
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if (offlineRegistration) checkSiteUpdate()})
  setInterval(checkIfNeeded,5*60000)
  checkSiteUpdate()
}
