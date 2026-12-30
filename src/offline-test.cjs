// Run after node src/build.mjs. Everything stays on an ephemeral loopback port.
const assert=require('node:assert/strict')
const {createServer}=require('node:http')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const runtime=join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node')
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,runtime]}))
const read=name=>readFileSync(join(__dirname,'..',name),'utf8')
const html=read('期末练习题.html'), sw=read('sw.js')
const initial=html.match(/<meta name="qimo-version" content="([0-9a-f]{16})">/)[1]
let version=initial
const server=createServer((request,response)=>{
  const path=request.url.split('?')[0]
  response.setHeader('Cache-Control','no-store')
  if(path==='/qimo-practice/sw.js'){
    response.setHeader('Content-Type','application/javascript; charset=utf-8')
    return response.end(sw.replaceAll('__QIMO_RELEASE__',version))
  }
  if(path==='/qimo-practice/' || path==='/qimo-practice/index.html'){
    response.setHeader('Content-Type','text/html; charset=utf-8')
    return response.end(html.replace(initial,version))
  }
  response.writeHead(404).end()
})
async function test(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url='http://127.0.0.1:'+server.address().port+'/qimo-practice/'
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const context=await browser.newContext({reducedMotion:'reduce'})
    const errors=[]
    context.on('page',p=>p.on('pageerror',err=>{errors.push(err.message); console.error(err)}))
    context.setDefaultTimeout(6000)
    const a=await context.newPage()
    await a.goto(url)
    await a.waitForFunction(()=>offlineReady && !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await a.goto(url+'index.html?offline=1')
    await a.locator('#examEnd button').click()
    await a.waitForFunction(()=>offlineReady && !checkingSite)
    assert.equal(await a.evaluate(()=>all.length),121)
    assert.equal(await a.evaluate(()=>navigator.onLine),false)
    await context.setOffline(false)
    await a.waitForFunction(()=>!checkingSite)
    const b=await context.newPage()
    await b.goto(url)
    await b.locator('#examEnd button').click()
    await b.waitForFunction(()=>offlineReady && !checkingSite)
    await a.evaluate(()=>changeMode('cards'))
    await b.evaluate(()=>changeMode('cards'))
    await a.evaluate(()=>rate('known','0-0'))
    await b.waitForFunction(()=>db.memory['0-0']==='known')
    await b.evaluate(()=>rate('again','0-1'))
    await a.waitForFunction(()=>db.memory['0-1']==='again')
    await b.evaluate(()=>rate('known','0-0'))
    await a.waitForFunction(()=>!db.memory['0-0'])
    assert.deepEqual(await a.evaluate(()=>read('vue',null).memory),{'0-1':'again'})
    // Two independent read-modify-write cycles, including a write before a storage event arrives.
    await a.evaluate(()=>{
      const stale=read('vue',null)
      syncLoadedBank('vue',stale)
      db.memory['0-3']='known'
      saveDB()
      stale.memory['0-2']='again'
      save('vue',stale)
    })
    await b.waitForFunction(()=>db.memory['0-2']==='again' && db.memory['0-3']==='known')
    await Promise.all([a,b].map((page,index)=>page.evaluate(n=>{
      for(let k=0;k<10;k++){
        db.memory['0-'+(10+k+n*10)]='known'
        saveDB()
      }
    },index)))
    for(const page of [a,b]) await page.waitForFunction(()=>Array.from({length:20},(_,i)=>db.memory['0-'+(10+i)]).every(x=>x==='known'))
    await b.evaluate(()=>changeMode('wrong'))
    await a.evaluate(()=>{trackMistake(byID.get('0-1'),false);saveDB()})
    await b.waitForFunction(()=>deck.length===1 && item.id==='0-1' && !!document.querySelector('.mistakeTag'))
    await a.evaluate(()=>{trackMistake(byID.get('0-1'),true);saveDB()})
    await b.waitForFunction(()=>document.querySelector('.mistakeTag').textContent.includes('连对'))
    await b.evaluate(()=>changeMode('exam'))
    await a.evaluate(()=>{changeMode('exam');startExam(10,true)})
    await b.waitForFunction(()=>db.exam && deck.length===10 && db.exam.deadline)
    await b.locator('#question textarea').first().fill('本地输入')
    await a.waitForFunction(()=>Object.values(db.exam.answers).includes('本地输入'))
    await a.evaluate(()=>choose('A',deck[0]))
    await b.waitForFunction(()=>db.exam.answers[deck[0].id]==='A')
    assert.equal(await b.evaluate(()=>document.activeElement.value),'本地输入')
    await b.evaluate(()=>document.activeElement.blur())
    await b.evaluate(()=>{window.stale=read('vue',null);syncLoadedBank('vue',window.stale);choose('B',deck[1])})
    await a.waitForFunction(()=>db.exam.answers[deck[1].id]==='B')
    await a.evaluate(()=>{examSubmit();modal.close()})
    await b.waitForFunction(()=>db.exam.submitted)
    await b.evaluate(()=>{window.stale.exam.answers[deck[0].id]='B';save('vue',window.stale)})
    assert.equal(await b.evaluate(()=>read('vue',null).exam.submitted),true)
    assert.equal(await b.evaluate(()=>read('vue',null).exam.answers[deck[0].id]),'A')
    await b.evaluate(()=>loadBank('ai','cards'))
    await a.evaluate(()=>{db.memory['0-4']='known';saveDB()})
    await b.waitForFunction(()=>read('vue',null).memory['0-4']==='known')
    assert.equal(await b.evaluate(()=>bank.id),'ai')
    await a.evaluate(()=>save('active',bank.id))
    await b.close()
    version='0123456789abcdef'
    await a.evaluate(()=>{changeMode('schedule');return checkSiteUpdate(true)})
    await a.waitForFunction(()=>newerRelease && !checkingSite)
    assert.equal(await a.evaluate(()=>siteVersion),initial)
    await a.locator('.utilities [data-action=settings]').click()
    await Promise.all([a.waitForEvent('load'),a.locator('#offlinePanel [data-action=applySiteUpdate]').click()])
    await a.waitForFunction(()=>offlineReady && !checkingSite)
    assert.equal(await a.evaluate(()=>siteVersion),version)
    assert.equal(await a.evaluate(()=>db.memory['0-3']),'known')
    assert.equal(await a.evaluate(()=>db.exam.submitted),true)
    assert.deepEqual(errors,[])
    console.log('PASS offline, multi-tab progress and submission, explicit release update')
  }finally{await browser.close()}
}
test().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close())
