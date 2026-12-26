// Keep the legacy stars keys in v1/v2 backups so existing files still round-trip.
const progressKeys = ['answers','checked','wrong','stars','memory','positions']
const backupLimit = 1024 * 1024
const backupPreviews = new WeakMap()

function validBackupAnswer(q, value) {
  if (!q || isMissing(q)) return false
  const option = key => q.opts.some((_,i) => key === letter(i))
  switch (q.type) {
    case 'single': return option(value)
    case 'judge': return value === '对' || value === '错'
    case 'multi': return Array.isArray(value) && value.length <= q.opts.length &&
      new Set(value).size === value.length && value.every(option)
    case 'fill': return Array.isArray(value) && value.length <= q.fields.length &&
      value.every(part => part === null || typeof part === 'string')
    case 'short': return typeof value === 'string'
    default: return false
  }
}

function parseBackup(text) {
  const data = JSON.parse(text)
  const ids = Object.keys(BANKS)
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  const exact = (value,keys) => record(value) && Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value,key))
  const verify = ok => { if (!ok) throw Error('备份格式不匹配') }
  verify(exact(data,['format','version','exportedAt','active','banks']))
  verify(data.format === 'shiti-progress' && [1,2,3].includes(data.version) && ids.includes(data.active))
  verify(typeof data.exportedAt === 'string' && new Date(data.exportedAt).toISOString() === data.exportedAt)
  verify(exact(data.banks,ids))
  for (const id of ids) {
    const saved = data.banks[id]
    const questions = new Map(getQuestions(BANKS[id]).map(q => [q.id,q]))
    const keys = data.version===1?progressKeys:[...progressKeys,'exam']
    if (data.version===3) keys.push('mistakes','resume')
    verify(exact(saved,keys) && progressKeys.every(key => record(saved[key])))
    if (data.version>=2 && saved.exam!==null) {
      verify(validExam(saved.exam,questions))
    }
    if(data.version===3){
      verify(record(saved.mistakes))
      for(const [key,entry] of Object.entries(saved.mistakes)){
        const q=questions.get(key)
        verify(q && objective(q) && exact(entry,['count','streak','last']))
        verify(Number.isSafeInteger(entry.count) && entry.count>0 && [0,1,2].includes(entry.streak))
        verify(Number.isSafeInteger(entry.last) && entry.last>=0 && !!saved.wrong[key]===(entry.streak<2))
      }
      const r=saved.resume
      verify(exact(r,['mode','topic','cardSource']) && ['practice','cards','exam'].includes(r.mode))
      verify(['','wrong','short'].includes(r.cardSource) && (!r.topic || [...questions.values()].some(q=>q.topic===r.topic)) && typeof r.topic==='string')
    }
    for (const [key,value] of Object.entries(saved.answers)) {
      verify(validBackupAnswer(questions.get(key),value))
    }
    for (const flag of ['checked','wrong','stars']) {
      for (const [key,value] of Object.entries(saved[flag])) {
        const q = questions.get(key)
        verify(value === true && q && (flag === 'stars' || objective(q)))
        if (flag === 'checked') verify(complete(q,saved.answers[key]))
      }
    }
    for (const [key,value] of Object.entries(saved.memory)) {
      verify(questions.has(key) && (value === 'known' || value === 'again'))
    }
    for (const [key,value] of Object.entries(saved.positions)) {
      const q = questions.get(value)
      if (key==='cards-short') { verify(q?.type==='short'); continue }
      const prefixes = [...Object.keys(modes),'stars','cards-stars','cards-wrong']
      verify(q && prefixes.some(prefix=>key===prefix || key===prefix+'-'+q.topic))
    }
  }
  return data
}

function backupError(title,detail) {
  showDialog(title,`<p>${esc(detail)}</p><div class="dialogButtons">${btn('close','知道了','primary')}</div>`)
  $('#modalTitle').focus()
}

function exportProgress() {
  try {
    flushReading()
    const banks = {}
    for (const id of Object.keys(BANKS)) {
      const saved = id === bank.id ? db : read(id,{})
      banks[id] = Object.fromEntries(progressKeys.map(key => [key,saved[key] ?? {}]))
      banks[id].exam = saved.exam || null
      banks[id].mistakes = saved.mistakes || {}
      banks[id].resume = {mode:['cards','exam'].includes(saved.mode)?saved.mode:'practice',topic:saved.topic||'',
        cardSource:['wrong','short'].includes(saved.cardSource)?saved.cardSource:''}
    }
    const now = new Date()
    const text = JSON.stringify({format:'shiti-progress',version:3,exportedAt:now.toISOString(),active:bank.id,banks})
    const file = new Blob([text],{type:'application/json'})
    if (file.size > backupLimit) return backupError('无法导出进度','备份超过 1 MB，请检查作答内容是否过长。')
    try { parseBackup(text) } catch {
      return backupError('无法导出进度','当前记录与题库不匹配。原进度已保留。')
    }
    const link = document.createElement('a')
    const stamp = new Date(now - now.getTimezoneOffset()*60000).toISOString().slice(0,19).replace('T','_').replaceAll(':','-')
    link.download = '期末练习进度_' + stamp + '.json'
    const url = URL.createObjectURL(file)
    link.href = url
    modal.append(link)
    try { link.click() } finally {
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url),60000)
    }
    modal.close()
    toast('已生成两科进度备份')
  } catch {
    backupError('无法导出进度','请检查浏览器是否允许下载文件。当前进度已保留。')
  }
}

function pickProgress() {
  modal.querySelector('input[type=file]')?.remove()
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.hidden = true
  input.addEventListener('cancel',() => input.remove())
  input.addEventListener('change',async () => {
    try {
      const file = input.files[0]
      if (!file) return
      if (file.size > backupLimit) return backupError('文件太大','请选择不超过 1 MB 的进度备份。当前进度已保留。')
      const data = parseBackup(await file.text())
      if (!modal.open || !input.isConnected) return
      const rows = Object.values(BANKS).map(b => {
        const saved = data.banks[b.id]
        const done = getQuestions(b).filter(q => complete(q,saved.answers[q.id])).length
        const memory = Object.values(saved.memory)
        const known = memory.filter(value => value === 'known').length
        return `<div class="bank"><img class="subjectCover" src="${b.cover}" alt="" width="56" height="56">
          <span>${esc(b.title)}<small>已答 ${done} · 错题 ${Object.keys(saved.wrong).length}<br>
          已记住 ${known} · 待复习 ${memory.length-known}</small></span></div>`
      }).join('')
      const time = new Date(data.exportedAt).toLocaleString('zh-CN')
      showDialog('恢复两科进度？',`<p>备份时间 ${esc(time)}</p>${rows}
        <p class="muted">恢复会覆盖本机两科的作答、错题、背题记录${data.version>=2?'和当前套卷':''}，无法撤销。练习设置保持不变。</p>
        <div class="dialogButtons">${btn('close','取消','secondary')}${btn('restoreProgress','确认恢复','primary')}</div>`)
      backupPreviews.set(modal.querySelector('[data-action="restoreProgress"]'),data)
      $('#modalTitle').focus()
    } catch {
      if (modal.open && input.isConnected) backupError('无法读取备份','请选择本练习导出的完整 JSON 备份文件。当前进度已保留。')
    } finally {
      input.remove()
    }
  },{once:true})
  modal.append(input)
  input.click()
}

function restoreProgress() {
  flushReading()
  const button = modal.querySelector('[data-action="restoreProgress"]')
  const data = backupPreviews.get(button)
  if (!modal.open || !data) return
  backupPreviews.delete(button)
  const undo = []
  try {
    const changes = Object.keys(BANKS).map(id => {
      const {resume,...saved}=data.banks[id]
      return [id,{...empty(),exam:read(id,{}).exam,...saved,...resume}]
    })
    changes.push(['active',data.active])
    for (const [key,value] of changes) {
      const raw = localStorage.getItem('shiti.' + key)
      const oldCache = cache.get(key)
      const previous = key === bank.id ? db : read(key,{})
      if (!save(key,value,true)) {
        if (oldCache === undefined) cache.delete(key)
        else cache.set(key,oldCache)
        throw Error('写入失败')
      }
      undo.push({key,raw,oldCache,previous})
    }
  } catch {
    // Reverse the successful writes, including any newer in-memory progress.
    let restored = true
    for (const {key,raw,oldCache,previous} of undo.reverse()) {
      if (oldCache !== undefined) cache.set(key,oldCache)
      try {
        if (raw === null) localStorage.removeItem('shiti.' + key)
        else localStorage.setItem('shiti.' + key,raw)
      } catch {
        restored = false
        cache.set(key,previous)
      }
    }
    return backupError('无法恢复进度',restored ? '浏览器无法保存备份，请检查可用空间或存储权限。当前进度已保留。' :
      '浏览器存储异常。原进度仅保留在当前页面，请在关闭前先导出备份。')
  }
  modal.close()
  loadBank(data.active)
  refreshExamTimer()
  toast('已恢复两科进度')
}
