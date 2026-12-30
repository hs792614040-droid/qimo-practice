// Run node src/reader-extra-test.cjs after node src/build.mjs.
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { homedir } = require('node:os')
const { pathToFileURL } = require('node:url')
const runtime = join(homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')
const { chromium } = require(require.resolve('playwright',{paths:[__dirname,runtime]}))
const url = pathToFileURL(join(__dirname,'..','期末练习题.html')).href

async function checkReading(browser) {
  const page = await browser.newPage({
    viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',offline:true
  })
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.setDefaultTimeout(5000)
  await page.goto(url)
  await page.locator('#examEnd button').click()
  const click=selector=>page.locator(selector).first().click()
  const count=selector=>page.locator(selector).count()
  const current=()=>page.locator('.readingNow').getAttribute('data-read')
  const overflow=()=>page.evaluate(()=>[document.documentElement,...document.querySelectorAll(
    '#tabs,.readSegment,.readScope,.quickAnswer,.cueKeys,.readBar,#readPlayback'
  )].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]))

  for (const [id,total,shorts] of [['vue',121,17],['ai',108,15]]) {
    await page.evaluate(id=>loadBank(id,'cards'),id)
    await click('#tabs [data-action=readFast]')
    assert.equal(await count('.quickAnswer'),total)
    assert.equal(await count('.readRow .explanation,.readRow .choices'),0)
    const mismatches=await page.evaluate(()=>deck.filter((q,i)=>{
      const answer=readingRows[i].querySelector('.quickAnswer')
      if(q.points)return [...answer.querySelectorAll('li')].map(li=>li.textContent).join()!==q.points.join()
      if(q.opts)return [...answer.querySelectorAll('b')].map(b=>b.textContent).join('')!==q.ans
      return answer.textContent.replace(/\s/g,'')!==q.ans.replace(/\s/g,'')
    }).map(q=>q.id))
    assert.deepEqual(mismatches,[])

    await click('.readRow [data-action=known]')
    await click('[data-action=readFold]')
    assert.equal(await count('.readRow.isFolded'),1)
    await click('.isFolded .foldOne')
    assert.equal(await count('.readRow.isFolded'),0)
    await click('[data-action=readFold]')
    await click('[data-action=readPlay]')
    await click('#readPlayback [data-speed="2"]')
    await page.waitForFunction(()=>scrollY>12)
    await click('[data-action=readStop]')
    assert.equal(await page.locator('#readPlayback').isVisible(),false)
    await page.evaluate(()=>locateReading(deck[19].id))
    const anchor=await current()
    for(const [width,height] of [[834,1194],[1194,834],[834,1194]]) {
      await page.setViewportSize({width,height})
      await page.waitForFunction(()=>Math.abs(document.querySelector('.readingNow').getBoundingClientRect().top-
        document.querySelector('#tabs').getBoundingClientRect().bottom)<2)
      assert.equal(await current(),anchor)
      assert.deepEqual(await overflow(),[])
    }
    await click('#tabs [data-action=readFull]')
    assert.equal(await current(),anchor)
    assert.equal(await count('.readRow .explanation'),total)
    await click('#tabs .quickShort')
    assert.equal(await count('.readRow .shortCue'),shorts)
    assert.equal(await count('.readRow .cueKeys'),shorts)
    assert.equal(await count('.readRow .explanation:has(mark)'),shorts)
    for(const [width,height] of [[320,660],[390,844],[834,1194],[1194,834]]) {
      await page.setViewportSize({width,height})
      assert.deepEqual(await overflow(),[])
    }
    // Exercise the in-page fallback used by browsers without the Fullscreen API.
    await page.evaluate(()=>{
      const root=document.documentElement
      root.requestFullscreen=root.webkitRequestFullscreen=undefined
    })
    await click('#tabs [data-action=readerFocus]')
    assert.equal(await page.locator('body>header').isVisible(),false)
    assert.equal(await page.locator('#studyFocusBar').isVisible(),true)
    if(id==='vue')await page.keyboard.press('Escape')
    else await click('[data-action=leaveFocus]')
    assert.equal(await page.locator('body>header').isVisible(),true)
    await click('#tabs [data-action=whole]')
    assert.equal(await count('.readRow .explanation'),total)
  }
  assert.deepEqual(errors,[])
  await page.close()
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try {await checkReading(browser);console.log('通过 · 两科极速答案、简答口诀、折叠、滚动、沉浸和横竖屏定位')}
  finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
