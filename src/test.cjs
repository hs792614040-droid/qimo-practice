// node src/test.cjs  （本机需安装 Chrome 和 Playwright，无需启动服务）
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { homedir } = require('node:os')
const { pathToFileURL } = require('node:url')
const runtime = join(homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'node')
const { chromium } = require(require.resolve('playwright', {paths:[__dirname, runtime]}))
const url = pathToFileURL(join(__dirname, '..', '期末练习题.html')).href

function questions(bank) {
  const notes = require('./' + bank + '-notes.json')
  return require('./' + bank + '.json').sections.flatMap((section, i) =>
    section.items.map((q, j) => ({...q, id:i + '-' + j, type:section.key, tip:notes[i][j]})))
}

async function withBank(browser, bank, test, {blockStorage=false, startAt} = {}) {
  const context = await browser.newContext({
    viewport:{width:402, height:874}, isMobile:true, hasTouch:true, deviceScaleFactor:3,
    locale:'zh-CN', reducedMotion:'reduce', offline:true
  })
  const errors = []
  context.on('request', request => {
    if (request.url() !== url && !request.url().startsWith('data:')) errors.push(request.url())
  })
  try {
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(4000)
    if (startAt) await page.clock.setFixedTime(new Date(startAt))
    if (blockStorage) await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('浏览器禁用存储', 'SecurityError') }
      })
    })
    await page.goto(url)
    await assertHome(page)
    assert.equal(await page.locator('#intro').isVisible(), false)
    const covers = page.locator('#schedulePage img')
    assert.equal(await covers.count(), 2)
    await covers.evaluateAll(images => Promise.all(images.map(image => image.decode())))
    await enterCourse(page,bank)
    await test(page, () => page.evaluate(id => JSON.parse(localStorage.getItem('shiti.' + id)), bank))
    assert.deepEqual(errors, [], '存在脚本错误或单文件外部依赖')
  } finally {
    await context.close()
  }
}

const mode = (page, key) => page.locator('#modes [data-mode="' + key + '"]').click()
const action = (page, key) => page.locator('#question [data-action="' + key + '"]').click()
const choose = (page, key) => page.locator('#question .readingNow [data-key="' + key + '"]').click()
const goToQuestion = async (page,id) => {
  await page.locator('#tabs [data-action=board]').click()
  await page.locator('#modal .cell[data-id="'+id+'"]').click()
  assert.equal(await page.locator('.readingNow').getAttribute('data-read'),id)
}
const enterCourse = async (page,bank) => {
  const card=page.locator('.examSlot[data-slot="'+bank+'"]')
  if(!await card.locator('.slotAction').isVisible())await card.locator('.finishedSlot').click()
  await card.locator('.slotAction').click()
}

async function assertHome(page) {
  if(await page.locator('#examEnd').isVisible())await page.locator('#examEnd button').click()
  assert.equal(await page.locator('#sprint').count(),0)
  assert(await page.locator('#modes [data-mode=schedule]:first-child[aria-pressed=true]').isVisible())
  assert.deepEqual(await page.locator('#modes [data-mode]').evaluateAll(nodes=>nodes.map(el=>el.dataset.mode)),
    ['schedule','practice','cards','knowledge','wrong','exam'])
  assert.equal(await page.locator('#schedulePage .examSlot:visible').count(),2)
  assert.equal(await page.locator('#modal[open],#studyPage:visible').count(),0)
}

async function reloadAndResume(page,bank) {
  await page.reload()
  await assertHome(page)
  await enterCourse(page,bank)
}

async function switchBank(page, bank) {
  await page.locator('[data-action="subjects"]').first().click()
  await page.locator('#modal [data-bank="' + bank + '"]').click()
}

async function assertCard(page, q) {
  assert(await page.locator('#modes [data-mode="cards"][aria-pressed="true"]').isVisible())
  const row = page.locator('[data-read="'+q.id+'"].readingNow')
  const stem = await row.locator('.stem h3').innerText()
  assert(await row.evaluate(el=>el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0))
  const compact=text=>text.replace(/\s/g,'').replace(/_+/g,'_')
  assert.equal(compact(stem),compact(q.q),'未恢复背题位置')
  const key = row.locator('.verdict b').first()
  assert(await key.isVisible(), '背题应直接显示答案')
  assert.equal(await key.innerText(), q.ans)
}

async function checkReview(page, read) {
  const list = questions('vue')
  const correct = list[0].ans
  const mistake = correct === 'A' ? 'B' : 'A'
  await choose(page, mistake)
  assert(await page.locator('#question .verdict .bad').isVisible())
  await reloadAndResume(page,'vue')
  const saved = await read()
  assert(saved.wrong['0-0'])
  assert.equal(saved.answers['0-0'], mistake)
  assert(await page.locator('#question .verdict .bad').isVisible())
  await mode(page, 'wrong')
  assert.equal(await page.locator('#question .explanation').count(), 0)
  await choose(page, correct)
  assert(await page.locator('#question .verdict .ok').isVisible())
  assert.equal((await read()).mistakes['0-0'].streak,1)
  assert((await read()).wrong['0-0'])
  await action(page,'retry')
  await choose(page,correct)
  const reviewed = await read()
  assert.equal(reviewed.mistakes['0-0'].streak,2)
  assert.deepEqual(reviewed.wrong, {})
  assert.equal(reviewed.answers['0-0'], mistake, '错题重练改写了原卷作答')
  await mode(page, 'practice')
  assert(await page.locator('#question .verdict .bad').isVisible())
  for (let i = 0; i < 2; i++) {
    await page.locator('#tabs [data-action=board]').click()
    await page.locator('#modal[open] [data-action="score"]').click()
    const score = await page.locator('#modal[open]').innerText()
    assert.match(score, /0\s*\/\s*104/, '错题重练改写了原卷成绩')
    assert.deepEqual((await read()).wrong, {}, '重复评分重新加入了已掌握的错题')
    await page.locator('#modal[open] [data-action="close"]').first().click()
  }
  await mode(page, 'wrong')
  assert(await page.locator('#question .placeholder').isVisible())
  await mode(page, 'cards')
  await assertCard(page, list[0])
  const again=page.locator('[data-read="0-0"] [data-action="again"]')
  await again.scrollIntoViewIfNeeded()
  const before=await page.evaluate(()=>scrollY)
  await again.click()
  assert.equal(await page.evaluate(()=>scrollY),before,'标记不应跳题')
  await assertCard(page,list[0])
  await page.locator('[data-read="0-1"] [data-action="known"]').click()
  const target = list[5]
  await page.locator('[data-action="search"]').first().click()
  await page.locator('input#query').fill(target.q)
  await page.locator('[data-action="found"][data-id="' + target.id + '"]').click()
  await assertCard(page, target)
  // A pointer click on the offscreen banner first scrolls to question 1,
  // changing the bookmark before this test can check course switching.
  await page.locator('[data-action=subjects]').evaluate(button=>button.click())
  await page.locator('#modal [data-bank=ai]').click()
  await switchBank(page, 'vue')
  await assertCard(page, target)
  await reloadAndResume(page,'vue')
  await assertCard(page, target)
  const db = await read()
  assert.deepEqual(db.wrong, {})
  assert.equal(db.answers['0-0'], mistake)
  assert.equal(db.answers['0-1'], undefined, '背题标记不应代替作答')
  assert.equal(db.memory['0-0'], 'again')
  assert.equal(db.memory['0-1'], 'known')
  console.log('通过 · 错题重练保留原卷、重复评分、背题标记、搜索、跨科切换、刷新恢复')
}

async function checkReader(page) {
  const list=questions('vue')
  const rows=page.locator('#question [data-read]')
  const shortcut=page.locator('[data-course-id="vue"]')
  const order=page.locator('#tabs [data-action="order"]')
  await mode(page,'schedule')
  if(!await shortcut.isVisible()) await page.locator('.examSlot[data-slot=vue] .finishedSlot').click()
  assert.equal(await shortcut.innerText(),'背题')
  await shortcut.click()
  assert.equal(await rows.count(),list.length)
  const target=list[92]
  await rows.nth(92).evaluate(el=>el.scrollIntoView({block:'start'}))
  await assertCard(page,target)
  await mode(page,'schedule')
  assert.equal(await shortcut.innerText(),'练习')
  await shortcut.click()
  assert(await page.locator('#modes [data-mode=practice][aria-pressed=true]').isVisible())
  await mode(page,'cards')
  await assertCard(page,target)
  await order.click()
  const ids=await rows.evaluateAll(els=>els.map(el=>el.dataset.read))
  assert.deepEqual(new Set(ids),new Set(list.map(q=>q.id)))
  assert.equal(ids.length,list.length)
  await assertCard(page,target)
  await order.click()
  assert.deepEqual(await rows.evaluateAll(els=>els.map(el=>el.dataset.read)),list.map(q=>q.id))
  await page.locator('#tabs [data-action=board]').click()
  await page.locator('#modal .cell').last().click()
  assert(await rows.last().evaluate(el=>el.getBoundingClientRect().top<innerHeight))
  await mode(page,'cards')
  await assertCard(page,list[0])
  console.log('通过 · 首页背题与练习入口、滚动续读、乱序不重不漏、目录定位末题与回顶部')
}

async function checkAutoNext(page, read) {
  const list=questions('vue')
  const answer=id=>list.find(q=>q.id===id).ans
  const expectPosition=async id=>{
    assert.equal((await read()).positions.practice,id)
    assert.equal(await page.locator('.readingNow').getAttribute('data-read'),id)
    assert(await page.locator('.readingNow').evaluate(el=>{
      const top=el.getBoundingClientRect().top
      return top>=document.getElementById('tabs').getBoundingClientRect().bottom-1 && top<innerHeight
    }),'当前题被顶栏遮挡或未跳转 '+id)
  }
  await choose(page,answer('0-0'))
  await expectPosition('0-1')
  const pager=await page.locator('.practicePager').boundingBox()
  assert(pager.y+pager.height<=(await page.locator('#modes').boundingBox()).y+1,'长题切换后翻页按钮被导航遮挡')
  await choose(page,answer('0-1')==='A'?'B':'A')
  await expectPosition('0-1')
  assert(await page.locator('#question .verdict .bad').isVisible())
  await page.locator('.readingNow [data-action=retry]').click()
  await choose(page,answer('0-1'))
  await expectPosition('0-2')
  await page.keyboard.press('ArrowLeft')
  assert(await page.locator('.readingNow .verdict .ok').isVisible())
  await page.keyboard.press('ArrowRight')
  await expectPosition('0-2')
  await goToQuestion(page,'1-0')
  for (const key of answer('1-0')) await choose(page,key)
  await expectPosition('1-0')
  await page.locator('.readingNow [data-action=check]').click()
  await expectPosition('1-1')
  for (const key of answer('1-1')) await choose(page,key)
  await page.locator('.readingNow [data-action=check]').click()
  await expectPosition('2-0')
  await choose(page,answer('2-0'))
  await expectPosition('2-1')
  await goToQuestion(page,'3-0')
  await page.locator('.readingNow input').fill(answer('3-0'))
  await page.keyboard.press('Enter')
  await expectPosition('3-1')
  await page.locator('[data-action=settings]').click()
  await page.locator('[data-pref=autoNext]').click()
  await page.locator('#modal [data-action=close]').click()
  await goToQuestion(page,'2-1')
  await choose(page,answer('2-1'))
  await expectPosition('2-1')
  const remain=page.locator('[data-read="2-1"]')
  assert(await remain.locator('.verdict .ok').isVisible())
  await page.locator('[data-action=settings]').click()
  await page.locator('[data-pref=instant]').click()
  await page.locator('#modal [data-action=close]').click()
  await goToQuestion(page,'0-3')
  await choose(page,answer('0-3'))
  await expectPosition('0-3')
  assert.equal(await page.locator('[data-read="0-3"] .explanation').count(),0)
  await page.locator('#tabs [data-action=score]').click()
  await page.locator('#modal [data-action=close]').first().click()
  assert(await page.locator('[data-read="0-3"] .verdict .ok').isVisible())
  console.log('通过 · 答对立即前进、答错停留、确认多选和填空、跨题型、回看解析及设置开关')
}

async function checkAnswerFeedback(page) {
  const [first,second]=questions('vue')
  await page.evaluate(()=>{
    window.played=[]
    window.pulses=[]
    Object.defineProperty(navigator,'vibrate',{value:pattern=>{ window.pulses.push(pattern); return true }})
    const start=OscillatorNode.prototype.start
    OscillatorNode.prototype.start=function(...args){
      window.played.push(this.frequency.value)
      return start.apply(this,args)
    }
  })
  const played=()=>page.evaluate(()=>window.played)
  const pulses=()=>page.evaluate(()=>window.pulses)
  await choose(page,first.ans)
  const up=await played()
  assert(up.length===2 && up[1]>up[0],'答对时应播放一次上行音')
  await choose(page,second.ans==='A'?'B':'A')
  const down=(await played()).slice(2)
  assert(down.length===2 && down[1]<down[0],'答错时应播放一次下行音')
  await mode(page,'wrong')
  await choose(page,second.ans)
  assert.deepEqual((await played()).slice(4),up,'错题重练的正确提示应一致')
  await mode(page,'practice')
  await page.locator('[data-action=settings]').click()
  await page.locator('[data-pref=sound]').click()
  await page.locator('#modal [data-action=close]').click()
  await goToQuestion(page,'0-2')
  await choose(page,questions('vue')[2].ans)
  assert.equal((await played()).length,6,'关闭音效后仍然播放')
  assert.deepEqual(await pulses(),[28,[48,70,48],28,28],'答题和错题重练应分别振动，静音不影响振动')
  await page.locator('[data-action=settings]').click()
  await page.locator('[data-pref=vibration]').click()
  await page.locator('[data-pref=sound]').click()
  await page.locator('#modal [data-action=close]').click()
  await choose(page,questions('vue')[3].ans)
  assert.equal((await pulses()).length,4,'关闭振动后仍有振动')
  assert.equal((await played()).length,8,'关闭振动不应静音')
  await reloadAndResume(page,'vue')
  await page.locator('[data-action=settings]').click()
  assert.equal(await page.locator('[data-pref=sound]').getAttribute('aria-checked'),'true')
  assert.equal(await page.locator('[data-pref=vibration]').getAttribute('aria-checked'),'false')
  console.log('通过 · 答对、答错、错题重练音效、振动节奏与独立开关')
}

// Emulate the WebKit switch interface. Physical haptics require an iPhone.
async function checkTapControls(page,read) {
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'vibrate',{value:undefined})
    Object.defineProperty(HTMLInputElement.prototype,'switch',{get(){return this.hasAttribute('switch')}})
    window.tapLog=[]
    document.addEventListener('click',e=>{
      if (e.target.matches('input[switch]')) tapLog.push([e.isTrusted,e.target.dataset.action])
    },true)
  })
  await reloadAndResume(page,'vue')
  const tap=selector=>page.locator(selector).tap()
  const list=questions('vue')
  await tap('[data-action=settings]')
  await tap('.tapTest')
  assert.equal(await page.locator('.tapTest').textContent(),'再试一次')
  await tap('#modal [data-action=close]')
  await tap('.readingNow [data-key="'+list[0].ans+'"]')
  assert.equal((await read()).positions.practice,'0-1')
  await tap('.readingNow [data-key="'+(list[1].ans==='A'?'B':'A')+'"]')
  assert(await page.locator('.readingNow .bad').isVisible())
  await mode(page,'wrong')
  await tap('.readingNow [data-key="'+list[1].ans+'"]')
  await mode(page,'practice')
  await goToQuestion(page,'1-0')
  for(const key of list.find(q=>q.id==='1-0').ans) await choose(page,key)
  await tap('.readingNow [data-action=check]')
  await goToQuestion(page,'3-0')
  await page.locator('.readingNow input[data-pos]').first().fill(list.find(q=>q.id==='3-0').ans)
  await tap('.readingNow [data-action=check]')
  assert.deepEqual(await page.evaluate(()=>tapLog),
    ['testTap','choose','choose','choose','check','check'].map(action=>[true,action]))
  await tap('[data-action=settings]')
  await tap('[data-pref=vibration]')
  assert.equal(await page.locator('input[switch]').count(),0)
  assert(!await page.locator('.tapTest').isVisible())
  await tap('#modal [data-action=close]')
  await goToQuestion(page,'2-0')
  await tap('.readingNow [data-key="'+list.find(q=>q.id==='2-0').ans+'"]')
  assert.equal((await read()).positions.practice,'2-1')
  await mode(page,'cards')
  assert.equal(await page.locator('.tapInput').count(),0)
  console.log('通过 · 原生开关点按、单次判分、错题重练、多选填空确认及关闭触感')
}

async function checkKnowledge(page,read) {
  const before=await read()
  await mode(page,'knowledge')
  const guide=page.locator('#knowledgePage')
  for(const id of ['vue','ai']){
    if(id==='ai')await switchBank(page,id)
    const list=questions(id)
    assert(await guide.isVisible())
    assert.equal(await guide.locator('.kgChapter').count(),10)
    assert.equal(await guide.locator('.kgGroup').count(),32)
    const refs=await guide.locator('.kgExample').evaluateAll(nodes=>nodes.map(el=>[el.dataset.ref,el.textContent]))
    assert.deepEqual(refs.map(([id])=>id).sort(),list.map(q=>q.id).sort())
    for(const q of list){
      const text=refs.find(([key])=>key===q.id)[1]
      assert(text.includes(q.tip) && (q.points||[]).every(point=>text.includes(point)),q.id+' 知识点内容缺失')
    }
    if(id==='vue')assert.deepEqual(await read(),before,'浏览知识点不应改动答题记录')
    await guide.locator('.kgMenu').click()
    await page.locator('#modal .kgItem').last().click()
    const last=guide.locator('.kgChapter').last()
    assert((await last.boundingBox()).y<250,'专题定位失败')
    await last.locator('[data-action=diagram]').click()
    assert(await page.locator('#modal .learningFig').isVisible())
    await page.locator('#modal [data-action=close]').click()
    const filter=guide.locator('#knowledgeQuery')
    await filter.fill('no-match-404')
    assert(await guide.locator('.kgEmpty').isVisible())
    await filter.fill(id==='vue'?'toRefs':'封套')
    assert(await guide.locator('.kgExample:visible').count()>0)
    await filter.fill('')
    await guide.locator('[data-action=knowledgeExpand]').click()
    assert.equal(await guide.locator('details[open]').count(),32)
    const ref=guide.locator('.kgExample').first()
    const key=await ref.getAttribute('data-ref')
    await ref.locator('[data-action=questionFigure]').click()
    assert.equal(await page.locator('#modal .questionFig').getAttribute('data-question'),key)
    await page.locator('#modal [data-action=close]').click()
    for(const kind of ['cards','practice']){
      await ref.locator('[data-kind='+kind+']').click()
      assert.equal(await page.locator('.readingNow').getAttribute('data-read'),key)
      await mode(page,'knowledge')
      assert(await ref.isVisible())
    }
    await guide.locator('.kgFoot [data-kind=practice]').first().click()
    assert.equal(await page.locator('.exerciseRow').count(),1)
    assert.equal(await page.locator('#board .cell').count(),require('./topics.json')[id].flat().filter(t=>t===require('./topics.json')[id][0][0]).length)
    await mode(page,'knowledge')
  }
  console.log('通过 · 两科知识点逐题覆盖、简答要点、搜索、图解、跳转和专题练习')
}

async function checkPhoneNavigation(page) {
  await goToQuestion(page,questions('vue').at(-1).id)
  for (const [width,height] of [[402,874],[844,390],[600,900],[320,667]]) {
    await page.setViewportSize({width,height})
    assert(await page.locator('.utilities').evaluate(bar=>{
      const [search,...tools]=[...bar.querySelectorAll('button')].map(el=>el.getBoundingClientRect())
      return Math.abs(search.left-bar.getBoundingClientRect().left)<1 &&
        tools[0].left-search.right>=Math.min(90,innerWidth*.14) &&
        tools.every((rect,i)=>rect.left-(tools[i-1]||search).right>=7)
    }),'搜索应靠左，工具按钮之间应保留间距')
    const nav=page.locator('#modes')
    const box=await nav.boundingBox()
    assert(box.y+box.height<=height && box.y>=height-90,'手机导航应悬浮于底部')
    assert(await nav.evaluate(el=>getComputedStyle(el).backdropFilter.includes('blur')),'导航应保留玻璃模糊')
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
    const end=await page.locator('.practicePager [data-action=score]').boundingBox()
    assert(end.y+end.height<box.y,'末尾提交按钮被导航遮挡')
    assert.equal((await nav.boundingBox()).y,box.y,'滚动后导航离开底部')
    assert(await nav.locator('button').evaluateAll(list=>list.length===6 && list.every(el=>{
      const r=el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })),'导航按钮被遮挡')
  }
  console.log('通过 · 手机横竖屏底部玻璃导航、滚动固定及末题提交按钮')
}

async function checkDesktop(browser) {
  const page=await browser.newPage({viewport:{width:1237,height:760},reducedMotion:'reduce'})
  try {
    await page.goto(url)
    for (const [bank,flags] of [['ai',{instant:false}],['vue',{instant:true,autoNext:false}]]) {
      await page.evaluate(({bank,flags})=>{
        localStorage.setItem('shiti.active',JSON.stringify(bank))
        localStorage.setItem('shiti.prefs',JSON.stringify({...flags,dark:true}))
      },{bank,flags})
      await page.reload()
      await assertHome(page)
      assert.equal(await page.locator('html').getAttribute('data-theme'),'dark')
      assert((await page.locator('#modes').boundingBox()).y<40,'桌面导航应留在顶部')
      // Finished exams move below upcoming ones. checkSchedule tests the order at fixed dates.
      const slots=page.locator('#schedulePage .examSlot')
      const first=await slots.first().boundingBox()
      const last=await slots.last().boundingBox()
      assert(first.y+first.height<=last.y && first.x===last.x && first.width===last.width,'桌面考试时间应上下排列')
      await enterCourse(page,bank)
      const list=questions(bank)
      await choose(page,list[0].ans)
      const current=()=>page.locator('#board .here').getAttribute('data-id')
      assert.equal(await current(),list[1].id)
      await page.locator('[data-action=settings]').click()
      const instant=page.locator('[data-pref=instant]')
      const auto=page.locator('[data-pref=autoNext]')
      await instant.click()
      assert.equal(await auto.getAttribute('aria-checked'),'false')
      await auto.click()
      assert.equal(await instant.getAttribute('aria-checked'),'true')
      await page.locator('#modal [data-action=close]').click()
      await choose(page,list[1].ans)
      assert.equal(await current(),list[2].id)
      await page.locator('[data-action=settings]').click()
      await auto.click()
      await reloadAndResume(page,bank)
      await choose(page,list[2].ans)
      assert.equal(await current(),list[2].id,'新版用户关闭自动跳题后应保留选择')
    }
    console.log('通过 · 桌面上下排版、两科旧设置升级、立即跳题、开关联动和偏好保留')
  } finally {
    await page.close()
  }
}

async function checkKeyboard(page, read) {
  // 这道题的完整答案是 ABCD，故意漏选，用于验证确认和判错。
  const multi = questions('vue').find(q => q.type === 'multi')
  await goToQuestion(page,multi.id)
  await page.keyboard.press('A')
  await page.keyboard.press('B')
  assert.deepEqual((await read()).answers[multi.id], ['A', 'B'])
  assert(!await page.locator('#question .explanation').isVisible())
  await page.keyboard.press('Enter')
  assert(await page.locator('#question .verdict .bad').isVisible(), '按 Enter 未确认多选答案')
  const db = await read()
  assert(db.checked[multi.id] && db.wrong[multi.id])
  assert.deepEqual(db.answers[multi.id], ['A','B'], '按 Enter 改变了已选项')
  console.log('通过 · 多选键盘 A、B、Enter 确认及漏选判错')
}

async function checkVolatileStorage(page) {
  await choose(page, questions('vue')[0].ans)
  await switchBank(page, 'ai')
  assert(!await page.locator('#question .explanation').isVisible(), '两科作答混淆')
  await choose(page, questions('ai')[0].ans)
  await switchBank(page, 'vue')
  await page.keyboard.press('ArrowLeft')
  assert(await page.locator('#question .verdict .ok').isVisible(), '禁用存储后切科丢失作答')
  assert.equal(await page.locator('#question .verdict b').first().innerText(), questions('vue')[0].ans)
  console.log('通过 · 禁用 localStorage 后切科保留本页作答')
}

async function checkLegacyProgress(page,read) {
  const legacy = {
    answers:{'0-0':'A'}, checked:{'0-0':true}, wrong:{'0-0':true}, memory:{'0-1':'known'},
    stars:{'0-2':true}, positions:{stars:'0-2','cards-stars':'0-2'}, exam:null
  }
  await page.evaluate(saved=>{
    localStorage.setItem('shiti.vue',JSON.stringify({...saved,mode:'cards',cardSource:'stars'}))
  },legacy)
  await reloadAndResume(page,'vue')
  assert.equal(await page.locator('#question [data-read]').count(),questions('vue').length,'旧版背收藏应回到全卷背题')
  for (const key of ['cards','practice','wrong']) {
    if (key!=='cards') await mode(page,key)
    assert.equal(await page.locator('[data-action=star],[data-mode=stars],[aria-label*="收藏"]').count(),0)
    assert.doesNotMatch(await page.locator('#studyPage').innerText(),/收藏|星标/)
    await page.keyboard.press('f')
    assert.deepEqual((await read()).stars,legacy.stars,'旧快捷键不应改变历史数据')
  }
  const restored = {...legacy,memory:{'0-5':'again'}}
  const backup = {
    format:'shiti-progress',version:2,exportedAt:new Date().toISOString(),active:'vue',
    banks:{vue:restored,ai:{answers:{},checked:{},wrong:{},memory:{},stars:{},positions:{},exam:null}}
  }
  await page.locator('[data-action=settings]').click()
  const picker=page.waitForEvent('filechooser')
  await page.locator('#modal [data-action=pickProgress]').click()
  await (await picker).setFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))})
  const restore=page.locator('#modal [data-action=restoreProgress]')
  await restore.waitFor()
  assert.doesNotMatch(await page.locator('#modal').innerText(),/收藏|星标/)
  await restore.click()
  const saved=await read()
  for (const key of ['answers','checked','wrong','memory','stars']) assert.deepEqual(saved[key],restored[key])
  console.log('通过 · 移除收藏入口与快捷键，旧存档恢复全卷，兼容旧版进度备份')
}

// 批量操作仅通过 DOM 事件，预期值来自源题库，避免复用页面的判题逻辑。
function traverse({bank, list, cards}) {
  let root = document.querySelector('#question')
  const rows = root.querySelectorAll('[data-read]')
  if (!cards && (rows.length!==1 || !root.querySelector('[data-action=prev]:disabled'))) throw Error('练习首题应单独展示且不可后退')
  if (cards && (rows.length!==list.length || root.querySelector('details,[data-action="next"],[data-action="prev"],[data-action="choose"]'))) throw Error('背题应全卷展开，直接连续阅读')
  const get = sel => root.querySelector(sel)
  const all = sel => Array.from(root.querySelectorAll(sel))
  const compact = text => text.replace(/\s+/g, '').replace(/（多选）$/, '').replace(/_+/g, '_')
  const visible = el => !!el?.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'
  const write = (input, value) => {
    input.value = value
    input.dispatchEvent(new Event('input', {bubbles:true}))
  }
  for (const [index, q] of list.entries()) {
    const check = (pass, reason) => {
      if (!pass) throw Error([bank, cards ? '背题' : '练习', q.id, q.q, reason].join(' · '))
    }
    const click = selector => {
      const el = get(selector)
      check(visible(el) && !el.disabled, '控件不可用 ' + selector)
      el.click()
    }
    if (!cards) check(document.querySelectorAll('#question [data-read]').length===1,'刷题只能显示当前一题')
    root=cards ? rows[index] : document.querySelector('#question .exerciseRow.readingNow')
    check(root.dataset.read===q.id,'题号不符')
    check(compact(get('.stem h3').textContent) === compact(q.q), '题干或顺序不匹配')
    const options = q.opts || (q.type === 'judge' && !cards ? ['正确','错误'] : [])
    if (cards) {
      check(visible(get('.explanation')), '进入背题未直接显示答案')
      check(!get('[data-action="reveal"]'), '背题不应需要翻面')
    }
    const rendered = all('.choices .optionText')
    check(rendered.length === options.length, '选项数量不正确')
    options.forEach((option, i) => {
      check(visible(rendered[i]) && compact(rendered[i].textContent) === compact(option), '选项 ' + (i+1) + ' 不符')
    })
    if (!cards) {
      check(!visible(get('.explanation')), '练习提前显示答案')
      if (q.type === 'short') {
        write(get('textarea'), '自评 ' + q.id + ' <b>原文</b>')
        click('[data-action="reveal"]')
      } else if (q.type === 'fill') {
        const values = q.ans.split('；')
        const fields = all('input[data-pos]')
        check(fields.length === values.length, '填空数量不符')
        fields.forEach((el, i) => write(el, values[i]))
        click('[data-action="check"]')
      } else {
        for (const letter of [...q.ans].reverse()) click('[data-action="choose"][data-key="' + letter + '"]')
        if (q.type === 'multi') {
          check(!visible(get('.explanation')), '多选未确认就判分')
          click('[data-action="check"]')
        }
      }
      if (!q.points) {
        check(document.querySelector('#board .here')?.dataset.id===list[index+1].id, '答对后没有立即进入下一题')
        check(document.querySelector('.readingNow')?.dataset.read===list[index+1].id,'下一题定位错误')
        document.querySelector('.practicePager [data-action=prev]').click()
        root=document.querySelector('#question .readingNow')
        check(root.dataset.read===q.id,'上一题未返回已答题目')
        check(visible(get('.verdict .ok')), '正确答案未通过')
      }
    }
    const explanation = get('.explanation')
    check(visible(explanation), '答案不可见')
    const text = compact(explanation.innerText)
    if (q.points) {
      check(q.points.every(p => text.includes(compact(p))), '参考要点缺失')
    } else {
      const key = get('.verdict b')
      check(visible(key) && compact(key.innerText) === compact(q.ans), '答案与题库不一致')
      if (cards && q.opts) check(all('.option.right .letter').map(el=>el.textContent).join('')===q.ans,'正确选项标注有误')
    }
    if (cards) {
      const box = explanation.getBoundingClientRect()
      for (const el of all('.explanation .verdict, .verdict b, .explanation ol, .explanation .note')) {
        const rect = el.getBoundingClientRect()
        check(rect.left >= box.left + 6 && rect.right <= box.right - 6 &&
          rect.top >= box.top + 6 && rect.bottom <= box.bottom - 6 &&
          el.scrollWidth <= el.clientWidth + 1, '答案或解析超出卡片内边距')
      }
    }
    check(text.includes(compact(q.tip)), '记忆要点缺失')
    if (!cards) {
      const pager=document.querySelector('.practicePager')
      check(compact(pager.querySelector('span').textContent)===(index+1)+'/'+list.length,'单题进度错误')
      if(index<list.length-1) pager.querySelector('[data-action=next]').click()
      else check(!!pager.querySelector('[data-action=score]') && !pager.querySelector('[data-action=next]'),'末题应显示提交评分')
    }
    check(document.documentElement.scrollWidth <= innerWidth + 1, '横向溢出')
  }
}

async function checkReviewList(page, read, bank) {
  const sections = require('./'+bank+'.json').sections.filter(s=>s.key!=='short')
  const last = sections.length-1
  const ids = ['0-0','0-1','1-0',...(bank==='vue'?['2-0']:[]),last+'-0',last+'-1']
  const original = {'0-0':'A'}
  await page.evaluate(({bank,ids,original})=>{
    localStorage.setItem('shiti.'+bank,JSON.stringify({
      answers:original,checked:{'0-0':true},wrong:Object.fromEntries(ids.map(id=>[id,true]))
    }))
  },{bank,ids,original})
  await reloadAndResume(page,bank)
  await mode(page,'wrong')
  const labels=sections.map((s,i)=>'第'+'一二三四'[i]+'大题'+s.name)
  const text=async sel=>(await page.locator(sel).allTextContents()).map(t=>t.replace(/\s/g,''))
  const row=id=>page.locator('.exerciseRow[data-read="'+id+'"]')
  const press=(id,action)=>row(id).locator('[data-action='+action+']').click()
  const pick=(id,key)=>row(id).locator('[data-key="'+key+'"]').click()
  assert.deepEqual(await text('.paperHeading'), labels.map((s,i)=>s+'共'+ids.filter(id=>id.startsWith(i+'-')).length+'题'))
  assert.equal(await page.locator('.exerciseRow').count(),ids.length)
  assert.equal(await page.locator('#question .explanation, #question .qFooter').count(),0)
  await page.locator('#tabs [data-action=board]').click()
  assert.deepEqual(await text('#modal .readGroup'),labels)
  const fill=last+'-0', other=last+'-1'
  await page.locator('#modal [data-id="'+fill+'"]').click()
  await page.waitForFunction(id=>document.querySelector('.readingNow')?.dataset.read===id,fill)
  assert(await page.evaluate(i=>document.getElementById('part-'+i).getBoundingClientRect().top >= document.getElementById('tabs').getBoundingClientRect().bottom-1,last))
  await row(fill).locator('input').fill(sections[last].items[0].ans)
  await row(other).locator('input').fill('测试')
  await press(fill,'check')
  assert.equal(await page.locator('.readingNow').getAttribute('data-read'),other)
  assert(await row(fill).locator('.verdict .ok').isVisible())
  await row(other).locator('input').press('Enter')
  assert.equal(await page.locator('.readingNow').getAttribute('data-read'),other)
  assert(await row(other).locator('.verdict .bad').isVisible())
  await press(other,'retry')
  await row(other).locator('input').fill('保留此处输入')
  await press('0-1','reveal')
  assert(await row('0-1').locator('.explanation').isVisible())
  assert((await read()).wrong['0-1'])
  await pick('0-0',sections[0].items[0].ans)
  assert.equal((await read()).positions.wrong,'0-1','答对错题后应立即跳题')
  await press('0-1','retry')
  assert.equal(await row('0-1').locator('.explanation').count(),0)
  for(const key of sections[1].items[0].ans)await pick('1-0',key)
  assert((await read()).wrong['1-0'])
  await press('1-0','check')
  assert.equal((await read()).positions.wrong,'2-0','确认多选后应跨大题跳转')
  if(bank==='vue')await pick('2-0','错')
  const sort=page.locator('#tabs [data-action=sortMistakes]')
  await sort.click()
  assert.equal(await page.locator('#question [data-read]').first().getAttribute('data-read'),other)
  await sort.click()
  assert.equal(await row(other).locator('input').inputValue(),'保留此处输入')
  assert.deepEqual(await text('.paperHeading span'),labels.map(label=>label.slice(0,4)))
  assert.deepEqual((await read()).answers,original)
  assert.equal(Object.keys((await read()).wrong).length,ids.length)
  await mode(page,'practice')
  await mode(page,'wrong')
  await sort.click()
  await pick('0-0',sections[0].items[0].ans)
  for(const key of sections[1].items[0].ans)await pick('1-0',key)
  await press('1-0','check')
  if(bank==='vue')await pick('2-0','错')
  await row(fill).locator('input').fill(sections[last].items[0].ans)
  await press(fill,'check')
  assert.deepEqual((await read()).wrong,{'0-1':true,[other]:true})
  await mode(page,'practice')
  await mode(page,'wrong')
  assert.deepEqual(await text('.paperHeading span'),['第一大题','第'+'一二三四'[last]+'大题'])
  assert.equal(await page.locator('.exerciseRow').count(),2)
  console.log('通过 · '+bank+' 错题连续重练、目录定位、题内独立操作、乱序和大题跳号')
}

async function checkWrongReview(page, read) {
  const q = questions('vue')[0]
  const click = name=>page.locator('[data-action="'+name+'"]:visible').first().click()
  await choose(page, q.ans==='A'?'B':'A')
  await mode(page,'wrong')
  await click('studyList')
  await assertCard(page,q)
  await reloadAndResume(page,'vue')
  await assertCard(page,q)
  await click('again')
  await click('cardReport')
  await click('onlyAgain')
  await assertCard(page,q)
  await click('known')
  await click('cardReport')
  await click('close')
  assert((await read()).wrong[q.id], '背题不应移出错题本')
  await mode(page,'wrong')
  await choose(page,q.ans)
  assert((await read()).wrong[q.id])
  await action(page,'retry')
  await choose(page,q.ans)
  await action(page,'reviewReport')
  assert.match(await page.locator('#modal[open]').innerText(),/全部掌握/)
  assert.deepEqual((await read()).wrong,{})
  await click('close')
  assert.equal(await page.locator('#tabs [data-action=studyList]').count(),0)
  await action(page,'retry')
  await choose(page, q.ans==='A'?'B':'A')
  assert(await page.locator('#tabs [data-action=studyList]').isVisible())
  assert((await read()).wrong[q.id])
  console.log('通过 · 背错题、待复习、重练报告')
}

function checkTopics({list, topics}) {
  const get = sel=>document.querySelector(sel)
  const click = key=>get('[data-action="'+key+'"]').click()
  const groups = [...new Set(topics)]
  if (groups.length!==10 || topics.length!==list.length) throw Error('考点数量有误')
  for (const [index,topic] of groups.entries()) {
    diagram({index})
    const chapter=bank.chapters.find(ch=>ch.topic===topic)
    const choices=[...document.querySelectorAll('.labChoices button')]
    if (chapter.groups.length!==choices.length) throw Error('专题图解缺失 '+topic)
    for (const [i,choice] of choices.entries()) {
      choice.click()
      const demo=chapter.groups[i].demo
      const buttons=[...document.querySelectorAll('.labSteps button')]
      if (buttons.length!==demo.steps.length) throw Error('演示选项数量不符 '+demo.title)
      for (const [k,button] of buttons.entries()) {
        button.click()
        const svg=get('.labArt')
        if (button.getAttribute('aria-pressed')!=='true' || get('.labReason span').textContent!==demo.steps[k].at(-1) ||
            !svg?.childElementCount || /undefined|NaN/.test(svg.innerHTML) || modal.scrollWidth>modal.clientWidth+1)
          throw Error('演示切换错误 '+demo.title+' '+k)
      }
    }
    click('close')
  }
  for (const label of groups) {
    const subset = list.filter((_,i)=>topics[i]===label)
    click('topics')
    const art = get('[data-topic="'+label+'"] .studyArt')
    if (!art?.clientWidth || !getComputedStyle(art).backgroundImage.includes('data:image/webp')) throw Error(label+' 缺少插画')
    get('[data-topic="'+label+'"]').click()
    const exerciseRows=[...document.querySelectorAll('#question .exerciseRow')]
    if(exerciseRows.length!==1 || !subset.some(q=>q.id===exerciseRows[0].dataset.read)) throw Error(label+' 专练应只显示当前题')
    const cells = [...document.querySelectorAll('#board .cell')]
    if (cells.map(el=>el.dataset.id).join()!==subset.map(q=>q.id).join()) throw Error(label+' 题目归类或次序不符')
    const count = subset.filter(q=>q.type!=='short').length
    click('score')
    if (!get('#modal .result h3').textContent.includes(count+' / '+count)) throw Error(label+' 专项计分错误')
    click('close')
    click('topics')
    get('[data-action="topicMode"][data-kind="cards"]').click()
    get('[data-topic="'+label+'"]').click()
    const rows=document.querySelectorAll('#question [data-read]')
    if(rows.length!==subset.length) throw Error(label+' 专项范围错误')
    for (const [i,q] of subset.entries()) {
      if (!rows[i].querySelector('.explanation') || rows[i].dataset.read!==q.id) throw Error(label+' 背题跳转或答案错误')
      const trigger=rows[i].querySelector('.note [data-action=questionFigure]')
      if (trigger?.dataset.id!==q.id) throw Error(label+' 图解关联错误')
      trigger.click()
      const fig=get('#modal[open] .questionFig')
      if (!fig?.querySelector('svg')?.clientWidth || fig.dataset.question!==q.id ||
        fig.querySelector('figcaption').textContent!==q.tip) throw Error(q.q+' 题图未对应')
      if (!q.points && !fig.querySelector('.figureAnswer strong').textContent.endsWith(q.ans)) throw Error(q.q+' 图解答案不符')
      if (q.points && fig.querySelectorAll('.figureAnswer li').length!==q.points.length) throw Error('简答要点缺失 '+q.id)
      const example=exampleFor(byID.get(q.id))
      if (!fig.querySelector('.lab h4')?.textContent.includes(example.demo.title) ||
          !fig.querySelector('.labSteps [aria-pressed=true]') ||
          fig.querySelector('.lab').scrollWidth>fig.clientWidth+1) throw Error('关联演示不符 '+q.id)
      if (q.q.includes('关于单文件组件') && !fig.querySelector('svg').textContent.includes('两个同级根节点')) throw Error('根节点示例缺失')
      click('close')
    }
    click('cardReport')
    if (!get('#modal .result h3').textContent.includes('0 / '+subset.length+' 题')) throw Error(label+' 记忆进度范围错误')
    click('close')
    click('whole')
    get('[data-mode="practice"]').click()
  }
}

async function checkAll(browser, bank, count, objective) {
  const list = questions(bank)
  assert.equal(list.length, count)
  await withBank(browser, bank, async (page, read) => {
    const parts=require('./'+bank+'.json').sections
    const headings=parts.map((s,i)=>'第'+'一二三四五'[i]+'大题'+s.name)
    assert.equal(await page.locator('#question .exerciseRow').count(),1)
    assert((await page.locator('#readLocation').textContent()).replace(/\s/g,'').startsWith(headings[0]))
    assert.deepEqual((await page.locator('#board .readGroup').allTextContents()).map(t=>t.replace(/\s/g,'')),headings)
    await page.evaluate(traverse, {bank, list, cards:false})
    await page.keyboard.press('ArrowRight')
    assert(!await page.locator('#modal[open]').isVisible(), '末题按右方向键不应交卷')
    assert.equal(await page.locator('#question textarea').last().inputValue(), '自评 ' + list.at(-1).id + ' <b>原文</b>')
    await page.locator('#tabs [data-action=score]').click()
    const score = (await page.locator('#modal[open]').innerText()).replace(/\s/g, '')
    assert(score.includes('100%') && score.includes(objective + '/' + objective), score)
    await page.locator('#modal[open] [data-action="close"]').first().click()
    const before = await read()
    assert.equal(Object.keys(before.answers).length, count)
    assert.equal(Object.keys(before.checked).length, objective)
    assert.deepEqual(before.wrong, {})
    await reloadAndResume(page,bank)
    assert.equal(await page.locator('#question textarea').last().inputValue(), '自评 ' + list.at(-1).id + ' <b>原文</b>')
    await mode(page, 'cards')
    const sections=require('./'+bank+'.json').sections
    const labels=sections.map((s,i)=>'第'+'一二三四五'[i]+'大题'+s.name)
    const compactLabels=async selector=>(await page.locator(selector).allTextContents()).map(t=>t.replace(/\s/g,''))
    assert.deepEqual(await compactLabels('.paperHeading'),labels.map((l,i)=>l+'共'+sections[i].items.length+'题'))
    assert.deepEqual(await compactLabels('.readOutline button'),labels.map((l,i)=>l+sections[i].items.length+'题'))
    await page.locator('#tabs [data-action="board"]').click()
    assert.deepEqual(await compactLabels('#modal .readGroup'),labels)
    await page.locator('#modal [data-action="close"]').first().click()
    await page.evaluate(traverse, {bank, list, cards:true})
    const after = await read()
    for (const key of ['answers','checked','wrong']) assert.deepEqual(after[key], before[key], '背题改变了 ' + key)
    await mode(page,'practice')
    await page.evaluate(checkTopics,{list,topics:require('./topics.json')[bank].flat()})
    console.log('通过 · '+bank+' 全部考点的专练题序、成绩、背题与记忆进度')
    console.log('通过 · ' + bank + ' 共 ' + count + ' 题，' + objective + ' 道客观题全部判对，逐题检查选项、背题答案和记忆要点')
  })
}

async function checkExam(browser,bank) {
  await withBank(browser,bank,async (page,read)=>{
    const list=questions(bank)
    const first=list[0]
    await choose(page,first.ans)
    const practice=(await read()).answers
    await mode(page,'exam')
    await action(page,'startExam')
    assert.equal(await page.locator('#question [data-action=star]').count(),0)
    const draft=(await read()).exam
    assert.equal(draft.ids.length,25)
    assert.deepEqual(draft.answers,{})
    const q=list.find(q=>q.id===draft.ids[0])
    const paper=page.locator('.paperRow')
    const titles=require('./'+bank+'.json').sections.map((g,i)=>'第'+'一二三四五'[i]+'大题'+g.name)
    const headings=await page.locator('.paperHeading').allTextContents()
    assert.deepEqual(headings.map(t=>t.replace(/\s/g,'').split(/\d/)[0]),titles)
    assert.equal(await paper.count(),25)
    assert.equal(await page.locator('#question [data-action=next],#question [data-action=prev]').count(),0)
    const pick=ch=>paper.first().locator('[data-key="'+ch+'"]').click()
    await pick(q.ans)
    await pick(q.ans==='B'?'A':'B')
    assert.equal(await page.locator('#paperProgress').textContent(),'已答 1/25')
    await page.locator('#tabs [data-action=board]').click()
    assert.deepEqual((await page.locator('#modal .readGroup').allTextContents()).map(t=>t.replace(/\s/g,'')),titles)
    await page.locator('#modal .cell').nth(1).click()
    await reloadAndResume(page,bank)
    assert.equal((await read()).exam.current,draft.ids[1])
    assert.deepEqual((await read()).exam.ids,draft.ids)
    assert.equal(await page.locator('#question .explanation').count(),0)
    await page.locator('#tabs [data-action=examFinish]').click()
    assert.match(await page.locator('#modal').innerText(),/24 题/)
    await page.locator('#modal [data-action=jump]').click()
    assert.equal((await read()).exam.submitted,false)
    await page.locator('#tabs [data-action=examFinish]').click()
    await page.locator('[data-action=examSubmit]').click()
    assert.equal(await page.locator('#modal .ring b').innerText(),'0 分')
    assert((await read()).wrong[q.id])
    assert.deepEqual((await read()).answers,practice)
    await page.locator('#modal .cell.miss').first().click()
    assert(await paper.first().locator('.verdict .bad').isVisible())
    assert.equal(await paper.locator('.explanation').count(),25)
    await paper.nth(4).locator('[data-action=questionFigure]').click()
    assert.equal(await page.locator('#modal .questionFig').getAttribute('data-question'),draft.ids[4])
    await page.locator('#modal [data-action=close]').click()
    assert.equal(await page.locator('.option:not(:disabled)').count(),0)
    assert.equal(await page.locator('[data-action=retry]').count(),0)
    await mode(page,'practice')
    await page.keyboard.press('ArrowLeft')
    assert(await page.locator('#question .verdict .ok').isVisible())
    await mode(page,'exam')
    await page.evaluate(list=>{
      const get=s=>document.querySelector(s)
      const press=s=>get(s).click()
      const saved=()=>JSON.parse(localStorage.getItem('shiti.'+JSON.parse(localStorage.getItem('shiti.active')))).exam
      const click=a=>press('#question [data-action="'+a+'"]')
      for (const q of all.filter(q=>q.type==='short')) {
        if (examMark(q,'  ').status!=='' || examMark(q,'不知道').earned || examMark(q,q.q).earned) throw Error('无效作答计分 '+q.q)
        q.points.forEach((point,i)=>{
          const grade=examMark(q,point)
          if (grade.status!=='partial' || grade.count!==1 || !grade.hits[i] ||
              grade.earned!==Math.round(40/q.points.length)/10) throw Error('单个要点判分错误 '+point)
        })
        if (examMark(q,q.points.join('\n')).earned!==4) throw Error('完整要点判分错误 '+q.q)
      }
      for (const size of [25,10,50]) {
        const old=saved()
        press('#tabs [data-action=examNew]')
        press('#modal [data-action=examLength][data-length="'+size+'"]')
        press('#modal [data-action=startExam]')
        const exam=saved()
        const items=exam.ids.map(id=>list.find(q=>q.id===id))
        if (exam.submitted || Object.keys(exam.answers).length || new Set(items.map(q=>q.q)).size!==size ||
          JSON.stringify(old.ids)===JSON.stringify(exam.ids)) throw Error('新卷状态异常')
        if(items.filter(q=>q.type==='short').length!==({10:1,25:3,50:5})[size]) throw Error('简答题配比错误')
        for (const [i,q] of items.entries()) {
          const row=document.querySelectorAll('.paperRow')[i]
          if(row.dataset.read!==q.id) throw Error('题序不符')
          if(q.type==='short') {
            const el=row.querySelector('textarea')
            el.value=q.points.join('\n')
            el.dispatchEvent(new Event('input',{bubbles:true}))
          } else if(q.type==='fill') {
            q.ans.split('；').forEach((value,n)=>{
              const field=row.querySelector('[data-pos="'+n+'"]')
              field.value=value
              field.dispatchEvent(new Event('input',{bubbles:true}))
            })
          } else {
            for (const ch of q.ans) row.querySelector('[data-key="'+ch+'"]').click()
          }
          if(get('#question .explanation, #question .right, #question .incorrect, #question [data-action=reveal], #board .cell.good')) throw Error('提前批改')
          if(saved().current!==q.id || !complete(pool[i],saved().answers[q.id])) throw Error('作答未保存到对应题号')
          if(q.type==='short' && row.querySelector('.written').textContent!==q.points.join('\n').length+' 字') throw Error('字数错误')
        }
        click('examFinish')
        press('#modal [data-action=examSubmit]')
        if(get('#modal .ring b').textContent!=='100 分'||!saved().submitted) throw Error('满分判分错误')
        if(!get('#question textarea').readOnly || document.querySelectorAll('.pointReview .ok').length!==items.filter(q=>q.type==='short').reduce((sum,q)=>sum+q.points.length,0)) throw Error('简答题锁定或解析异常')
        press('#modal [data-action=close]')
      }
      press('#tabs [data-action=examNew]')
      press('#modal [data-action=examLength][data-length="10"]')
      press('#modal [data-action=startExam]')
      const last=pool.at(-1)
      press('#board .cell[data-id="'+last.id+'"]')
      const el=get('#question textarea')
      el.value=last.points[0]
      el.dispatchEvent(new Event('input',{bubbles:true}))
      click('examFinish')
      press('#modal [data-action=examSubmit]')
      const expected=Math.round(100/last.points.length)/10
      if(get('#modal .ring b').textContent!==expected+' 分' || db.wrong[last.id]) throw Error('部分分或错题本异常')
      press('#modal .cell.partial')
      if(!get('.verdict .partScore') || document.querySelectorAll('.pointReview .ok').length!==1) throw Error('部分得分解析异常')
    },list)
    await reloadAndResume(page,bank)
    assert.equal((await read()).exam.submitted,true)
    assert.deepEqual((await read()).answers,practice)
    console.log('通过 · '+bank+' 三种卷长、简答题配比、逐项估分、无重复、续答、漏答提醒、错题与百分制批改')
  })
}

async function checkQuickShorts(page) {
  await page.setViewportSize({width:834,height:1194})
  await mode(page,'cards')
  await page.locator('.quickShort').click()
  const rows=page.locator('.readRow')
  assert.equal(await rows.count(),17)
  assert.equal(await page.locator('.shortCue').count(),17)
  assert.equal(await page.locator('.readRow .explanation ol').count(),17)
  await rows.first().locator('[data-action=again]').click()
  await rows.first().locator('.quickNext').click()
  await rows.nth(1).locator('[data-action=known]').click()
  await page.locator('#tabs .readStats').click()
  await page.locator('#modal [data-action=onlyAgain]').click()
  assert.equal(await rows.count(),1)
  await page.locator('#tabs [data-action=whole]').click()
  assert.equal(await rows.count(),17)
  await page.evaluate(()=>locateReading(deck[11].id))
  for (const [width,height] of [[1194,834],[834,1210],[1210,834],[834,1194]]) {
    await page.setViewportSize({width,height})
    await page.waitForFunction(()=>Math.abs(document.querySelector('.readingNow').getBoundingClientRect().top-
      document.querySelector('#tabs').getBoundingClientRect().bottom)<2)
    assert.equal(await page.locator('.readingNow').getAttribute('data-read'),'4-11')
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await page.locator('#tabs [data-action=whole]').click()
  assert.equal(await rows.count(),121)
  assert.equal(await page.locator('.readRow[data-read="4-1"] [data-action=known]').getAttribute('aria-pressed'),'true')
  await page.locator('.quickShort').click()
  assert.equal(await page.locator('.readingNow').getAttribute('data-read'),'4-11')
  await page.evaluate(()=>document.querySelector('.switchBank').click())
  await page.locator('#modal [data-bank=ai]').click()
  assert.equal(await page.locator('.shortCue').count(),15)
  assert.equal(await page.locator('.readRow .explanation ol').count(),15)
  assert.equal(await page.locator('#readTotal').textContent(),'0 / 15')
  console.log('通过 · 两科简答速背、完整答案、复习标记、独立续读及平板旋转定位')
}

async function checkSchedule(page) {
  const palette=()=>page.locator('meta[name=theme-color]').getAttribute('content')
  const at=async time=>{
    await page.clock.setFixedTime(new Date('2026-12-'+time+'+08:00'))
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
  }
  const ticker=async ()=>(await page.locator('.examTicker').textContent()).trim()
  await page.emulateMedia({colorScheme:'dark'})
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
  await page.emulateMedia({colorScheme:'light'})
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light')
  await at('26T12:27:56')
  assert.equal(await palette(),'#e8e7e4')
  assert.equal(await ticker(),'距开考1天01时02分04秒')
  await mode(page,'schedule')
  await assertHome(page)
  assert.equal(await page.locator('#beijingNow').textContent(),'2026年12月26日 12:27:56')
  const ai=page.locator('[data-slot=ai]'), vue=page.locator('[data-slot=vue]')
  assert.equal(await ai.locator('time').textContent(),'2026年12月27日 星期日')
  assert.equal(await vue.locator('time').textContent(),'2026年12月28日 星期一')
  assert.equal(await ai.locator('.slotTime span').textContent(),'13:30 – 15:10')
  assert.equal(await vue.locator('.slotTime span').textContent(),'08:30 – 10:10')
  assert.equal(await page.locator('.examSlot.urgent').count(),0)
  await at('27T13:29:59')
  assert(await ai.evaluate(el=>el.classList.contains('urgent')))
  assert.equal(await ai.locator('.slotRemaining').textContent(),'距开考0天00时00分01秒')
  await at('27T13:30:00')
  assert.equal(await ai.locator('.slotRemaining').textContent(),'距结束0天01时40分00秒')
  await at('27T15:10:00')
  assert.equal(await page.locator('.examSlot').first().getAttribute('data-slot'),'vue')
  assert.equal(await page.locator('#sprint').count(),0)
  assert(!await ai.locator('.slotHeading').isVisible())
  await ai.locator('.finishedSlot').click()
  assert(await ai.locator('.slotHeading').isVisible())
  await ai.locator('.finishedSlot').click()
  assert.equal(await ai.locator('.slotRemaining').textContent(),'考试已结束')
  assert.equal(await vue.locator('.slotRemaining').textContent(),'距开考0天17时20分00秒')
  await page.locator('#theme').click()
  assert.equal(await palette(),'#151518')
  const title = await vue.locator('h2').boundingBox()
  await page.touchscreen.tap(title.x+15,title.y+8)
  assert.equal(await palette(),'#101319')
  await at('28T08:30:00')
  assert.equal(await ticker(),'距结束0天01时40分00秒')
  await at('28T10:10:00')
  assert.equal(await ticker(),'考试已结束')
  await page.locator('.examTicker').click()
  await assertHome(page)
  assert.equal(await page.locator('.slotRemaining [data-clock]:visible').count(),0)
  console.log('通过 · 两科配色、考试日期与星期、开考和结束时刻、倒计时与切科')
}

async function checkOpening(browser) {
  const page=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true,offline:true,reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const intro=page.locator('#intro')
  const replay=async()=>{
    await page.locator('[data-action=settings]').click()
    await page.locator('#modal [data-action=replay]').click()
    assert(await intro.isVisible())
  }
  try {
    await page.goto(url)
    assert(await intro.isVisible())
    assert(await page.locator('#intro canvas').evaluate(c=>c.width>0 && c.height>0))
    assert.equal(await page.evaluate(()=>introDuration),3.03)
    await intro.waitFor({state:'hidden',timeout:5500})
    await assertHome(page)
    await page.reload()
    assert(await intro.isHidden(),'同一标签页刷新不应重复播放开屏')
    await page.locator('#examEnd button').click()
    await replay()
    await page.keyboard.press('Escape')
    assert(await intro.isHidden())
    await replay()
    await page.touchscreen.tap(150,360)
    assert(await intro.isHidden())
    assert.equal(await page.locator('#intro canvas').evaluate(c=>c.width),0)
    await assertHome(page)
    assert.deepEqual(errors,[])
    console.log('通过 · 3.03 秒开屏、刷新免重播、设置重播、键盘及点按跳过')
  } finally {
    await page.close()
  }
}

async function checkTabMotion(browser) {
  const page=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true,offline:true,reducedMotion:'no-preference'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(6200)
  const checkPosition=async key=>{
    await page.waitForFunction(key=>{
      const tab=document.querySelector('#modes .active')
      const rect=tab.getBoundingClientRect()
      const lens=document.querySelector('.modeLens').getBoundingClientRect()
      return tab.dataset.mode===key && document.body.dataset.mode===key && !document.documentElement.dataset.travel &&
        Math.abs(rect.left-lens.left)<1.1 && Math.abs(rect.right-lens.right)<1.1 && Math.abs(rect.y-lens.y)<1.1
    },key)
  }
  try {
    await page.goto(url)
    await page.keyboard.press('Escape')
    await page.locator('#examEnd button').click()
    await checkPosition('schedule')
    const session=await page.context().newCDPSession(page)
    const touch=async (type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
    const start=await page.locator('#modes .active').boundingBox()
    const end=await page.locator('#modes [data-mode=exam]').boundingBox()
    const y=start.y+start.height/2, x=start.x+start.width/2
    await touch('touchStart',x,y)
    await touch('touchMove',x+58,y)
    await touch('touchMove',end.x+end.width/2,y)
    assert.equal(await page.locator('body').getAttribute('data-mode'),'schedule')
    await touch('touchEnd')
    await checkPosition('exam')
    const visited=await page.evaluate(async()=>{
      const lens=document.querySelector('.modeLens')
      const steps=[]
      for(const key of ['practice','cards','knowledge','wrong','schedule','exam']){
        const tab=document.querySelector('#modes [data-mode="'+key+'"]')
        const b=tab.getBoundingClientRect()
        const el=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)
        if(!tab.contains(el)) throw Error('切换时入口被遮挡 '+key)
        el.dispatchEvent(new MouseEvent('click',{bubbles:true}))
        if(lens!==document.querySelector('.modeLens')||!lens.getAnimations().length)throw Error('缺少连续的滑动高光')
        steps.push(document.body.dataset.mode)
        await new Promise(requestAnimationFrame)
      }
      return steps
    })
    assert.deepEqual(visited,['practice','cards','knowledge','wrong','schedule','exam'])
    await checkPosition('exam')
    await page.setViewportSize({width:874,height:402})
    await checkPosition('exam')
    await mode(page,'cards')
    await checkPosition('cards')
    await page.evaluate(()=>window.scrollTo(0,3000))
    await mode(page,'knowledge')
    await checkPosition('knowledge')
    await page.emulateMedia({reducedMotion:'reduce'})
    await mode(page,'schedule')
    await checkPosition('schedule')
    assert.equal(await page.locator('.modeLens').evaluate(el=>el.getAnimations().length),0)
    assert.deepEqual(errors,[])
    console.log('通过 · 导航跟手滑动、快速切换、长页滚动、旋转对齐与减弱动态效果')
  } finally {
    await page.close()
  }
}

async function checkCourier(page,read) {
  const game=page.locator('#gamePage')
  const button=key=>game.locator('[data-action="'+key+'"]').first()
  const fire=key=>button(key).click()
  const state=()=>page.evaluate(()=>read('courier.'+bank.id))
  const answer=async right=>{
    const q=await page.evaluate(()=>{
      const r=read('courier.'+bank.id).run
      return byID.get(r.ids[r.turn])
    })
    if (q.type==='fill') {
      for(const [i,value] of q.fields.entries())await game.locator('.field input').nth(i).fill(right?value:'不会')
    } else if (q.type==='short') {
      await game.locator('textarea').fill(right?q.points.join('\n'):'不知道')
    } else {
      const keys=right?[...q.ans]:[q.type==='judge'?(q.ans==='对'?'错':'对'):q.type==='multi'?'A':q.ans==='A'?'B':'A']
      for(const key of keys)await game.locator('[data-key="'+key+'"]').click()
    }
    if(['fill','short','multi'].includes(q.type))await fire('spaceSubmit')
    assert.equal((await state()).run.feedback.right,right)
  }
  await mode(page,'exam')
  await page.locator('.spaceInvite').click()
  const old=await read()
  await fire('spaceStart')
  await fire('spaceBoost')
  await fire('spaceSkip')
  const initial=(await state()).run
  assert.equal(initial.skipped,true)
  assert(!initial.boost&&!initial.boostUsed)
  assert.equal(new Set(initial.ids).size,initial.ids.length)
  await fire('spaceBoost')
  await answer(false)
  assert.equal((await state()).run.life,1)
  await fire('spaceReview')
  assert.equal(await page.locator('.questionFig').getAttribute('data-question'),initial.ids[0])
  await page.locator('#modal [data-action=close]').click()
  const saved=await state()
  await page.reload()
  await page.locator('#examEnd button').click()
  await mode(page,'exam')
  await page.locator('.spaceInvite').click()
  await fire('spaceStart')
  assert.deepEqual(await state(),saved)
  await fire('spaceNext')
  assert(await button('spaceBoost').isDisabled())
  assert(await button('spaceSkip').isDisabled())
  for(let i=1;i<=5;i++) {
    await answer(true)
    if(i===2) {
      await fire('spaceCatch')
      assert(await button('spaceCatch').isDisabled())
      assert.equal((await state()).run.life,2)
    }
    if(i===3)assert.equal((await state()).run.life,3)
    await fire('spaceNext')
  }
  assert.equal((await state()).wins,1)
  assert.equal((await state()).best,800)
  assert.equal(await game.locator('.collected').count(),1)
  await fire('spaceLetter')
  assert(await page.locator('#modal .postLetter').isVisible())
  await page.locator('#modal [data-action=close]').click()
  await fire('spaceStart')
  await fire('spaceBoost')
  await answer(true)
  assert.equal((await state()).run.score,200)
  await fire('spaceNext')
  for(let i=0;i<3;i++){await answer(false);await fire('spaceNext')}
  assert.equal((await state()).wins,1)
  assert.equal(await game.locator('.spaceMisses button').count(),3)
  assert.deepEqual(await read(),old,'小游戏不应写入普通进度')
  await fire('spaceLobby')
  await fire('subjects')
  await page.locator('#modal [data-bank=ai]').click()
  assert(await game.isVisible())
  assert.equal(await game.locator('.collected').count(),0)
  await fire('spaceStart')
  await answer(true)
  await fire('spaceLobby')
  await fire('subjects')
  await page.locator('#modal [data-bank=vue]').click()
  assert.equal((await state()).best,800)
  console.log('通过 · 星际快递换题、双倍、回血、接星星、通关、邮册、失败复盘、刷新续局和科目隔离')
}

async function checkMoreGames(page,read) {
  await mode(page,'exam')
  await page.locator('[data-action=startExam]').click()
  await page.locator('.paperRow').first().locator('[data-key=A]').click()
  const before=(await read()).exam
  const open=async()=>{
    await page.locator('#examGame .spaceInvite').click()
    assert.equal(await page.locator('#modes button').count(),6)
    assert(await page.locator('#modes [data-mode=exam].active').isVisible())
  }
  const game=page.locator('#gamePage')
  const fire=key=>game.locator('[data-action="'+key+'"]').first().click()
  await open()
  await game.locator('[data-kind=endless]').click()
  await fire('spaceStart')
  await page.evaluate(()=>{
    const r=read('courier.endless.'+bank.id).run
    const ids=r.ids
    const send=sel=>document.querySelector('#gamePage '+sel).click()
    if(new Set(ids.slice(0,bank.sections.length).map(id=>byID.get(id).type)).size!==bank.sections.length)throw Error('首轮题型不完整')
    if(new Set(ids.map(id=>normal(byID.get(id).q))).size!==ids.length)throw Error('首轮重复题')
    for(let i=0;i<ids.length+3;i++){
      const run=read('courier.endless.'+bank.id).run
      const q=byID.get(run.ids[run.turn])
      if(q.type==='short'||q.type==='fill'){
        const values=q.fields||[q.points.join('\n')]
        Array.from(document.querySelectorAll('#gamePage .field input,#gamePage textarea')).forEach((el,n)=>{
          el.value=values[n]
          el.dispatchEvent(new Event('input',{bubbles:true}))
        })
      }else for(const key of q.ans)send('[data-key="'+key+'"]')
      if (['short','fill','multi'].includes(q.type))send('[data-action=spaceSubmit]')
      if(!document.querySelector('#gamePage .spaceVerdict:not(.missed)'))throw Error('混合题判分错误 '+q.q)
      send('[data-action=spaceNext]')
    }
    if(read('courier.endless.'+bank.id).run.hits!==ids.length+3)throw Error('无尽模式未续题')
  })
  await fire('spaceStop')
  await page.locator('[data-action=spaceFinish]').click()
  assert(await game.locator('.spaceResult').isVisible())
  await fire('spaceLobby')
  await game.locator('[data-kind=timed]').click()
  await fire('spaceStart')
  await game.locator('[data-key=A]').click()
  await game.locator('.spaceVerdict').waitFor({state:'detached'})
  const deadline=await page.evaluate(()=>read('courier.timed.'+bank.id).run.deadline)
  await mode(page,'exam')
  assert.deepEqual((await read()).exam,before,'小游戏改变了套卷')
  await open()
  await fire('spaceStart')
  assert.equal(await page.evaluate(()=>read('courier.timed.'+bank.id).run.deadline),deadline)
  await page.evaluate(deadline=>{
    Date.now=()=>deadline+1
    document.dispatchEvent(new Event('visibilitychange'))
  },deadline)
  assert((await game.locator('.spaceResult').textContent()).includes('时间到'))
  assert.equal(await page.evaluate(()=>read('courier.timed.'+bank.id).run.answered),1)
  assert.deepEqual((await read()).exam,before)
  console.log('通过 · 全题型抽题、无尽循环续题、限时倒计时、自动结算与套卷进度隔离')
}

async function main() {
  const singles=questions('vue').filter(q=>q.type==='single')
  assert.deepEqual([15,21,28,30].map(n=>singles[n-1].ans),['B','A','C','D'],'Vue 3 单选题答案')
  const browser = await chromium.launch({channel:'chrome', headless:true})
  try {
    await checkOpening(browser)
    await checkTabMotion(browser)
    await checkDesktop(browser)
    await withBank(browser,'vue',checkPhoneNavigation)
    await withBank(browser,'vue',checkCourier)
    for(const course of ['vue','ai'])await withBank(browser,course,checkMoreGames)
    await withBank(browser,'vue',checkKnowledge)
    await withBank(browser, 'vue', checkQuickShorts)
    await withBank(browser, 'ai', checkSchedule, {startAt:'2026-12-26T12:27:56+08:00'})
    await withBank(browser, 'vue', checkReader)
    await withBank(browser, 'vue', checkReview)
    await withBank(browser, 'vue', checkAutoNext)
    await withBank(browser, 'vue', checkAnswerFeedback)
    await withBank(browser, 'vue', checkTapControls)
    await withBank(browser, 'vue', checkKeyboard)
    await withBank(browser, 'vue', checkWrongReview)
    for(const bank of ['vue','ai']) await withBank(browser,bank,(page,read)=>checkReviewList(page,read,bank))
    await withBank(browser, 'vue', checkLegacyProgress)
    await withBank(browser, 'vue', checkVolatileStorage, {blockStorage:true})
    await checkAll(browser, 'vue', 121, 104)
    await checkAll(browser, 'ai', 108, 93)
    await checkExam(browser, 'vue')
    await checkExam(browser, 'ai')
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
