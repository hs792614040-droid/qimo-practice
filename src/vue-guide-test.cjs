// After node src/build.mjs, run node src/vue-guide-test.cjs
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { homedir } = require('node:os')
const { pathToFileURL } = require('node:url')
const runtime = join(homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')
const { chromium } = require(require.resolve('playwright',{paths:[__dirname,runtime]}))
const url = pathToFileURL(join(__dirname,'..','期末练习题.html')).href

async function checkGuide(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',offline:true})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(8000)
  await page.goto(url)
  await page.locator('#examEnd button').click()
  const click=sel=>page.locator(sel).first().click()
  const count=sel=>page.locator(sel).count()
  const mode=name=>click('#modes [data-mode='+name+']')
  await mode('knowledge')
  await click('.vueBasics summary')
  assert.equal(await count('.vueBasics b:visible'),9)
  assert.equal(await count('.kgChapter .vuePhoto'),10)
  const first=page.locator('.kgChapter .vueTry').first()
  await first.locator('button').click()
  assert.match(await first.locator('.vuePreview').innerText(),/85/)
  await first.locator('button').click()
  assert.match(await first.locator('.vuePreview').innerText(),/80/)
  const search=page.locator('#knowledgeQuery')
  await search.fill('score.value')
  assert(await count('.kgExample:visible'))
  await search.fill('')
  await mode('practice')
  assert.equal(await count('#question .vueCase'),0)
  await click('#question .readingNow [data-key=A]')
  assert.match(await page.locator('.readingNow .vueMiss').innerText(),/你选的 A/)
  await mode('cards')
  assert.equal(await count('.readRow .vueMore'),121)
  assert.equal(await count('.readRow .vueCompare>div'),136)
  assert.equal(await count('.readRow .vueCase:visible'),0)
  await page.locator('.readRow .vueOpen').evaluateAll(nodes=>nodes.forEach(btn=>btn.click()))
  assert.equal(await count('.readRow .vueCase:visible'),121)
  for (const [width,height,scheme] of [[320,740,'dark'],[390,844,'light'],[834,1194,'dark'],[1194,834,'light']]) {
    await page.setViewportSize({width,height})
    await page.emulateMedia({colorScheme:scheme})
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('.readRow .vueCase,.readRow .vueCase pre,.readRow .vueCompare,.vueMore,.vueMiss')]
      .filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.closest('[data-read]').dataset.read,e.className]))
    assert.deepEqual(overflow,[],'overflow '+width+' '+JSON.stringify(overflow))
    const scenes=await page.evaluate(verifyFigures,width===320)
    if(width===320)assert.equal(scenes,12)
  }
  assert.deepEqual(errors,[])
  await page.close()
}
function verifyFigures(full) {
  const sheets=new Set()
  const ids=full?[...document.querySelectorAll('.readRow')].map(r=>r.dataset.read):['0-6','0-14','0-20','0-27','0-29','1-0','2-34','3-34','4-16']
  for(const id of ids){
    const row=document.querySelector('.readRow[data-read="'+id+'"]')
    row.querySelector('[data-action=questionFigure]').click()
    const fig=document.querySelector('#modal[open] .questionFig')
    const photo=fig.querySelector('.vuePhoto')
    const {sheet,col,row:index}=photo.dataset
    const pageImage=getComputedStyle(photo,'::after').backgroundImage
    if(!pageImage.includes('data:image/webp') || photo.clientWidth<100 || !photo.getAttribute('aria-label'))throw Error('missing art '+id)
    sheets.add(sheet+col+index)
    if(fig.querySelector('pre code').textContent!==row.querySelector('.vueCase code').textContent)throw Error('example mismatch '+id)
    const box=fig.querySelector('.vueTry')
    const run=box.querySelector('button')
    const before=box.textContent
    const firstNote=box.querySelector('span').textContent
    run.click()
    if(firstNote===box.querySelector('span').textContent)throw Error('step '+id)
    const expected={'0-6':'95','0-14':'onActivated','0-20':'npm i','0-27':'3','0-29':'服务器回响应'}[id]
    if(expected&&!box.querySelector('.vuePreview').textContent.includes(expected))throw Error('preview '+id)
    for(const e of fig.querySelectorAll('.vuePhoto,.vuePreview,.vueTry,.vueLesson,.vueBreakdown,.vueCase pre,.vueCompare')){
      if(e.scrollWidth>e.clientWidth+1)throw Error('overflow '+id+' '+e.className)
    }
    run.click()
    if(box.textContent!==before)throw Error('restore '+id)
    document.querySelector('#modal [data-action=close]').click()
  }
  return sheets.size
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try {await checkGuide(browser);console.log('通过 · Vue 121 道题、136 项解析、12 幅插图、演示与还原、离线及四种屏幕宽度')}
  finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
