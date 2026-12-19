// 一个独立存档对应一门课。每次只提交一个答案，切页或刷新不会重复扣心、发邮票。
const courier = (()=>{
  const goal=5
  const storage=()=> 'courier.'+bank.id
  let log
  const eligible=q=>q && (q.type==='single'||q.type==='judge') && objective(q) && !caveats[bank.id].has(q.id)
  const current=()=>byID.get(log.run.ids[log.run.turn])
  const finished=r=>r.hits===goal||!r.life
  const number=n=>Number.isSafeInteger(n)&&n>=0
  function enter() {
    log=read(storage(),null)
    if (!log || ![log.wins,log.best,log.record].every(number) || !Array.isArray(log.recent))
      log={wins:0,best:0,record:0,recent:[],run:null}
    const r=log.run
    if (r && (!Array.isArray(r.ids)||r.ids.length<10||!r.ids.every(id=>eligible(byID.get(id)))||
      ![r.turn,r.score,r.hits,r.life,r.combo,r.target].every(number)||!current()||r.life>3||r.hits>goal||
      !destinations[r.target]||(r.bonus!==undefined&&(!r.bonus||!Number.isFinite(r.bonus.stop)))||!Array.isArray(r.missed)||!r.missed.every(id=>r.ids.includes(id)))) log.run=null
    renderGame()
  }
  function saveGame() {
    save(storage(),log)
  }
  function start() {
    if (log.run&&!finished(log.run)) return
    const candidates=all.filter(eligible)
    const ids=[],seen=new Set()
    // 先抽最近没有遇到的题。连击和接星星最多各回一次血。最迟第 5 次命中或第 5 次失误结束，另留一次换题。
    for (const repeat of [false,true]) {
      const bag=candidates.filter(q=>log.recent.includes(q.id)===repeat)
      while (bag.length && ids.length<10) {
        const q=bag.splice(Math.floor(Math.random()*bag.length),1)[0]
        if (!seen.has(normal(q.q))) { ids.push(q.id);seen.add(normal(q.q)) }
      }
    }
    if (ids.length<10) return toast('当前题库没有足够的不同题目')
    log.run={target:log.wins%destinations.length,ids,turn:0,life:3,hits:0,score:0,combo:0,
      missed:[],boost:false,boostUsed:false,skipped:false,feedback:null}
    nextView()
  }
  function nextView() {
    log.recent=[current().id,...log.recent.filter(id=>id!==current().id)].slice(0,12)
    saveGame()
    renderGame(true)
  }
  function answerGame(key) {
    const r=log.run
    if (!r||r.feedback||finished(r)) return
    const q=current()
    if (!(q.type==='judge'?['对','错']:q.opts.map((_,i)=>letter(i))).includes(key)) return
    const right=grade(q,key)
    const before=r.life
    const added=right?(100+r.combo*20)*(r.boost?2:1):0
    if (right) {
      r.hits++
      r.combo++
      r.score+=added
      if (r.combo===3) r.life=Math.min(3,r.life+1)
    } else {
      r.life-=r.boost?2:1
      r.combo=0
      r.missed.push(q.id)
    }
    r.feedback={key,right,added,delta:r.life-before}
    if (r.boost) r.boostUsed=true
    r.boost=false
    if (finished(r)) {
      if (r.hits===goal) log.wins++
      r.newBest=r.score>log.best
      log.best=Math.max(log.best,r.score)
    }
    log.record=Math.max(log.record,r.combo)
    saveGame()
    playAnswerSound(right)
    vibrateAnswer(right)
    renderGame(true)
  }
  function advance() {
    const r=log.run
    if (!r?.feedback) return
    r.feedback=null
    if (!finished(r)) { r.turn++; return nextView() }
    saveGame()
    renderGame(true)
  }
  function toggleBoost() {
    const r=log.run
    if (!r||r.feedback||finished(r)||r.boostUsed||r.life<2) return
    r.boost=!r.boost
    saveGame()
    renderGame(false,'[data-action=spaceBoost]')
  }
  function skip() {
    const r=log.run
    if (!r||r.feedback||finished(r)||r.skipped) return
    r.skipped=true
    r.boost=false
    r.turn++
    nextView()
  }
  function stamp(i,unlocked,id) {
    return `<svg class="postStamp" aria-hidden="true" viewBox="0 0 154 132">
      <rect x="5" y="5" width="144" height="122" rx="9" fill="#fff6dd" stroke="#fff6dd" stroke-width="7" stroke-dasharray="6 5"/>
      <rect x="11" y="11" width="132" height="110" rx="4" fill="#252951"/>
      <g fill="#fff5c4"><circle cx="28" cy="38" r="2"/><circle cx="112" cy="93" r="2"/><circle cx="125" cy="54" r="1.7"/>
      <path d="M34 82l2 8 7 2 -7 2 -2 8 -2 -8 -7 -2 7 -2ZM119 19l2 7 6 2 -6 2 -2 7 -2 -7 -6 -2 6 -2Z"/></g>
      <g transform="translate(77 65) scale(${i%3===0?.75:.88})">${spacePlanet(i,id+i)}</g>
      <text x="21" y="32" font-weight="800" font-size="14" fill="#fff6dd">0${i+1}</text>
      ${unlocked?'<path d="M110 108q7 -5 14 0t14 0m-28 6q7 -5 14 0t14 0" stroke="#fff6dd" stroke-width="2" fill="none"/>':''}
      </svg>`
  }
  function letterFrom(i) {
    const [name,,,,message]=destinations[i]
    return `<div class="postLetter">${stamp(i,true,'letter')}<p>${message}</p><b>来自${name}的回信</b></div>`
  }
  const stats=()=>`<div class="spaceStats">${[['最高分',log.best],['最长连击',log.record],['成功送达',log.wins]].map(([label,n])=>`<div><b>${n}</b>${label}</div>`).join('')}</div>`
  function passport() {
    const n=Math.min(log.wins,destinations.length)
    return `<section class="panel passport"><div class="spaceLine"><h3>星球邮册</h3><span>${n} / 6 已收集</span></div>
      <div class="postGrid">${destinations.map(([name],i)=>btn('spaceLetter',
        stamp(i,i<n,'stamp')+`<span>${name}</span><small>${i<n?'读回信':i===n?'下一站':'待送达'}</small>`,
        i<n?'collected':i===n?'nextStop':'locked',`data-index="${i}" ${i<n?'':'disabled'}`)).join('')}</div>
      </section>`
  }
  const launch=label=>btn('spaceStart',label+icon('next',20),'spaceLaunch')
  function lobby() {
    const i=log.wins%destinations.length
    return `<section class="spaceScene spaceLobby">${spaceSky()}${spaceCover(i)}
      <div class="spacePitch"><div class="spaceTarget">第 ${String(log.wins+1).padStart(2,'0')} 趟　/　${destinations[i][0]}</div>
      <h2>星际快递</h2><p>答对 5 题，帮小猫送一封星际来信。</p>
      ${launch('开始送信')}</div></section>
      ${stats()}${passport()}`
  }
  const heart=`<svg aria-hidden="true" viewBox="0 0 24 22"><path d="M12 21C9 18 1 13 1 7A6 6 0 0 1 12 4A6 6 0 0 1 23 7Q23 13 12 21Z" fill="currentColor"/><path d="M4 8q0 -3 3 -3" fill="none" stroke="#fff" opacity=".64" stroke-linecap="round" stroke-width="2"/></svg>`
  const hearts=life=>`<div class="shipLife" aria-label="剩余 ${life} 颗心">${[1,2,3].map(n=>`<span class="${n>life?'empty':''}">${heart}</span>`).join('')}</div>`
  function flight(r) {
    const route=[12,27,42,57,72,87]
    const moving=r.feedback?.right
    return `<div class="spaceScene flight${r.feedback&&!moving?' hit':''}">${spaceSky(42)}
      <div class="flightStatus">${hearts(r.life)}<span>${r.combo} 连击</span><b>${r.score} 分</b></div>
      <div class="flightLane"><div class="flightTrack"></div>
        ${route.slice(1,5).map((x,j)=>`<i class="${j<r.hits?'lit':''}" style="left:${x}%">${j<r.hits?'✓':j+1}</i>`).join('')}
        <svg class="flightGoal" viewBox="-88 -68 176 136" aria-hidden="true">${spacePlanet(r.target,'goal')}</svg>
        <div class="flightCat ${moving?'moving':''}" style="--arrival:${route[r.hits]}%;left:var(--arrival)"><svg viewBox="-160 -110 295 222" aria-hidden="true">${spaceShip('pilot')}</svg></div>
      </div><div class="spaceLine"><span>飞往${destinations[r.target][0]}</span><span>已答对 ${r.hits} / ${goal}</span></div></div>`
  }
  function powers(r) {
    const locked=r.boostUsed||r.life<2
    return `<div class="spacePowers">
      ${btn('spaceSkip',icon('shuffle',16)+(r.skipped?'已换题':'换一题'),'secondary',r.skipped?'disabled':'')}
      ${btn('spaceBoost',r.boostUsed?'双倍已用':r.boost?'取消双倍':'双倍挑战','secondary',`aria-pressed="${r.boost}" ${locked?'disabled':''}`)}
      <small aria-live="polite">${r.boost?'答对本题得 '+(200+r.combo*40)+' 分，答错失去 2 颗心':r.combo===2&&r.life<3?'再答对一题，恢复 1 颗心':r.life===1?'还剩最后一颗心，稳住！':r.boostUsed?'连对 3 题可恢复 1 颗心':'双倍挑战仅一次，答错失去 2 颗心'}</small></div>`
  }
  // 星星的位置直接由屏幕上的动画决定，切到后台无需计时或结算。
  function supply(r) {
    if (r.hits!==2 || !r.feedback.right) return ''
    const collected=r.bonus!==undefined
    const prompt=collected?r.bonus.message:motion()?'星星移到金色区时，点一下接住它':'点一下领取星光补给'
    const track=`<span class="starTrack" aria-hidden="true"><i></i><b>★</b></span>`
    return btn('spaceCatch',`<span>${esc(prompt)}</span>${track}`,'starSupply',
      collected?`disabled style="--stop:${Number(r.bonus.stop)}%"`:'')
  }
  function catchStar(data,el) {
    const r=log.run
    if (r.hits!==2 || !r.feedback?.right || r.bonus) return
    const track=el.querySelector('.starTrack').getBoundingClientRect()
    const star=el.querySelector('b').getBoundingClientRect()
    const stop=(star.left+star.width/2-track.left)/track.width*100
    const caught=Math.abs(stop-50)<=15
    const heal=caught && r.life<3
    const added=caught?100:20
    r.score+=added
    if (heal) r.life++
    const message=(caught?'接住星星！':'拾到星尘')+' +'+added+' 分'+(heal?' · 恢复 1 颗心':'')
    r.bonus={stop:Math.round(stop*10)/10,message}
    saveGame()
    playAnswerSound(true)
    renderGame(false,'[data-action=spaceNext]')
    $('#announce').textContent=message
  }
  function verdict(q,r) {
    const {right,added,delta}=r.feedback
    const title=right?(r.hits===goal?'送达成功':r.combo>1?r.combo+' 连击':'答对了')+'　+'+added+' 分'+(delta===1?' · 恢复 1 颗心':''):
      (r.life?'失去 '+(-delta)+' 颗心':'能量耗尽')+' · 正确答案 '+q.ans
    const next=r.hits===goal?'拆开回信':!r.life?'查看战报':'飞往下一题'
    return `<div class="spaceVerdict ${right?'':'missed'}" tabindex="-1">
      <div class="spaceLine"><h3>${esc(title)}</h3>${hearts(r.life)}</div>
      <p>${esc(q.tip)}</p>${supply(r)}
      <div class="spaceLine">${btn('spaceReview','本题图解','link',`data-id="${q.id}"`)}
      ${btn('spaceNext',next+icon('next',16),'primary')}</div></div>`
  }
  function play(r) {
    const q=current()
    return flight(r)+`<section class="panel spaceQuiz">
      <div class="spaceLine"><small>${esc(q.topic)} · ${q.name}</small><small>第 ${r.turn+1-Number(r.skipped)} 题</small></div>
      <h3 tabindex="-1" class="spaceStem">${questionHTML(q)}</h3>
      ${choices(q,r.feedback?.key,!!r.feedback,false,'spaceAnswer')}
      ${r.feedback?verdict(q,r):powers(r)}</section>`
  }
  function results(r) {
    const win=r.hits===goal
    const title=win?'快递已签收':'差 '+(goal-r.hits)+' 题送达'
    const burst=win?`<div class="spaceBurst" aria-hidden="true">${Array.from({length:18},(_,j)=>
      `<i style="--angle:${20*j}deg;--distance:${105+24*(j%4)}px">✦</i>`).join('')}</div>`:''
    return `<section class="spaceScene spaceResult">${spaceSky()}${burst}
      <div><h2 tabindex="-1">${title}</h2><p>${r.score} 分 · ${r.hits} 题答对${r.newBest?' · 新纪录！':''}</p>
      ${win?letterFrom(r.target):'<p>小猫已回到补给站，带上三颗心再出发。</p>'}
      <div class="spaceAgain">${launch(win?'送下一封':'再试一次')}${btn('spaceLobby','返回邮局','')}</div></div>
      </section>${r.missed.length?`<div class="panel spaceMisses"><h3>这几题值得再看一眼</h3>${r.missed.map(id=>btn('spaceReview',
        `<span>${esc(byID.get(id).q)}</span>${icon('next',18)}`,'',`data-id="${id}"`)).join('')}</div>`:''}${stats()}${passport()}`
  }
  function renderGame(focus=false,selector='') {
    const r=log.run
    const game=$('#gamePage')
    const playing=r&&(!finished(r)||r.feedback)
    game.classList.toggle('inFlight',!!playing)
    game.innerHTML=`<div class="spaceTools"><h1>${playing?'星际快递':'做题小游戏'}</h1>
      ${btn('subjects',(bank.id==='ai'?'图形设计':'Vue 3')+icon('swap',15),'secondary')}
      ${btn('spaceRules','玩法','link')}</div>`+(playing?play(r):r?results(r):lobby())
    if (selector) game.querySelector(selector)?.focus({preventScroll:true})
    if (!focus) return
    const target=game.querySelector(r?.feedback?'.spaceVerdict':playing?'.spaceStem':'h2')
    target.focus({preventScroll:true})
    if (!r?.feedback) return window.scrollTo(0,0)
    const dock=$('#modes').getBoundingClientRect()
    const bottom=dock.top>innerHeight/2?dock.top:innerHeight
    const distance=target.getBoundingClientRect().bottom-bottom+22
    if (distance>0) window.scrollBy({top:distance,behavior:motion()?'smooth':'instant'})
  }
  function keyboard(e) {
    if (!log.run || e.repeat || e.target.closest('input,textarea,button')) return
    if (e.code==='Space' && log.run.feedback) {
      const supply=$('#gamePage .starSupply:not(:disabled)')
      if (supply) { e.preventDefault();supply.click() }
      return
    }
    if (e.key==='Enter' && log.run.feedback) { e.preventDefault();return advance() }
    if (!/^[a-d1-4]$/i.test(e.key)) return
    const index=Number(e.key)-1
    const key=Number.isNaN(index)?e.key.toUpperCase():letter(index)
    answerGame(current().type==='judge'?({A:'对',B:'错'})[key]:key)
  }
  const actions={
    spaceStart:start,
    spaceCatch:catchStar,
    spaceAnswer({key}){answerGame(key)},
    spaceNext:advance,
    spaceSkip:skip,
    spaceBoost:toggleBoost,
    spaceLobby(){ log.run=null;saveGame();renderGame(true) },
    spaceLetter({index}){ if (+index<log.wins) showDialog('星球邮册',letterFrom(+index)) },
    spaceReview({id}){ if (log.run?.missed.includes(id)||log.run?.feedback&&current().id===id) questionFigure(byID.get(id)) },
    spaceRules(){ showDialog('星际快递 · 玩法',`<div class="spaceRules">
      <p><b>一封信，五段航程</b>${bank.id==='ai'?'从图形设计单选题中':'从 Vue 单选题和判断题中'}随机抽题。答对 5 题送达，答错扣 1 颗心，3 颗心耗尽就返航。</p>
      <p><b>连击与补给</b>首题 100 分，连续答对每题多 20 分。连对 3 题恢复 1 颗心，最多 3 颗。答错会中断连击。</p>
      <p><b>挑准时机</b>每局各有一次换题和双倍挑战。开启双倍后答对本题分数翻倍，答错扣 2 颗心。作答前可取消，换题也会取消双倍。</p>
      <p><b>接星星</b>累计答对 2 题时出现一次补给。星星中心进入金色区时点击补给条，得 100 分并恢复 1 颗心。没接到也有 20 分，直接去下一题可以跳过。开启减弱动态效果时星星会停在中间。</p>
      <p><b>收集六枚邮票</b>送达后解锁目的地邮票和回信，集齐后可以循环挑战最高分。切换题库或离开页面会保留本局。游戏单独记分，不改动错题本和套卷。</p>
      </div>`) }
  }
  return {enter,actions,keyboard}
})()
