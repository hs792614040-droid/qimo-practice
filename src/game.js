// 小游戏只读正式题库，分科、分玩法保存。原有快递邮册继续使用旧存档键。
const courier = (()=>{
  const goal=5, seconds=120
  const plans={
    classic:['星际快递','答对 5 题','开始送信','帮小猫送达信件，收集六枚星球邮票。'],
    endless:['无尽模式','三心续航','开始远航','每答对 5 题飞往下一站，直到爱心耗尽。'],
    timed:['限时挑战','120 秒','开始计时','两分钟自由冲分，答错不扣心，离开仍计时。']
  }
  let log,kind='classic',hall=true,timer
  const timed=()=>kind==='timed'
  const endless=()=>kind==='endless'
  const storage=()=> 'courier.'+(kind==='classic'?'':kind+'.')+bank.id
  const current=()=>byID.get(log.run.ids[log.run.turn])
  const eligible=q=>q && examEligible(q) && !caveats[bank.id].has(q.id)
  const number=n=>Number.isSafeInteger(n)&&n>=0
  const won=r=>kind==='classic' && r.hits===goal
  const ended=r=>r.done || won(r) || r.life===0
  const ongoing=()=>log.run && (!ended(log.run)||log.run.feedback)
  const leg=r=>Math.floor(r.hits/goal)
  const points=r=>(100+Math.min(10,r.combo)*20)*(r.boost?2:1)
  const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
  const remaining=r=>Math.max(0,Math.ceil((r.deadline-Date.now())/1000))
  function invite() {
    return btn('openGame',`<svg aria-hidden="true" viewBox="-150 -110 290 220">${spaceShip('invite')}</svg>
      <span><b>做题小游戏</b><small>星际快递 · 无尽模式 · 限时挑战</small></span>${icon('next',20)}`,'spaceInvite')
  }
  function saveGame() { save(storage(),log) }
  function leave(){ clearTimeout(timer) }
  function enter() {
    const last=read('courierMode.'+bank.id,'classic')
    select(Object.hasOwn(plans,last)?last:'classic')
  }
  function select(name) {
    leave()
    hall=true
    kind=name
    save('courierMode.'+bank.id,name)
    log=read(storage(),null)
    if (!log || ![log.wins,log.best,log.record].every(number) || !Array.isArray(log.recent))
      log={wins:0,best:0,record:0,recent:[],run:null}
    log.distance??=0
    const r=log.run
    if (r && (!Array.isArray(r.ids)||!r.ids.length||!r.ids.every(id=>eligible(byID.get(id)))||
      ![r.turn,r.score,r.hits,r.life,r.combo,r.target].every(number)||!current()||r.life>3||
      !destinations[r.target]||(timed()&&!number(r.deadline))||
      !Array.isArray(r.missed)||!r.missed.every(id=>r.ids.includes(id)))) log.run=null
    if (log.run && !number(r.answered)) {
      r.answered=r.hits+r.missed.length
      r.draft=null
      if (!ended(r)) {
        // 旧局保留当前题和结算状态，后续题目切换为混合题型。
        r.ids=[current().id,...draw().filter(id=>!r.ids.slice(0,r.turn+1).includes(id))]
        r.turn=0
      }
      saveGame()
    }
    if (!expire()) renderGame()
  }
  function shuffle(list) {
    for (let j=list.length-1;j>0;j--) {
      const k=Math.floor(Math.random()*(j+1))
      ;[list[j],list[k]]=[list[k],list[j]]
    }
    return list
  }
  // 每一轮都覆盖本科全部题型。各组先取一道，之后按剩余数量轮换，题池用完才重洗。
  function draw() {
    const seen=new Set(), ids=[]
    const bags=bank.sections.map(({key})=>shuffle(all.filter(q=>q.type===key&&eligible(q)))
      .sort((a,b)=>Number(log.recent.includes(b.id))-Number(log.recent.includes(a.id))))
    while (bags.some(b=>b.length)) {
      const round=[]
      for (const bag of bags) {
        while (bag.length) {
          const q=bag.pop(), stem=normal(q.q)
          if (seen.has(stem)) continue
          seen.add(stem)
          round.push(q.id)
          break
        }
      }
      // 首题便于热身，简答题留到本轮末尾。
      if (!ids.length) ids.push(round.shift(),...shuffle(round.slice(0,-1)),...round.slice(-1))
      else ids.push(...shuffle(round))
    }
    return ids
  }
  function start() {
    hall=false
    if (ongoing()) {
      if (!expire()) renderGame(true)
      return
    }
    const ids=draw()
    log.run={target:log.wins%destinations.length,ids,turn:0,answered:0,life:3,hits:0,score:0,combo:0,
      missed:[],boost:false,boostUsed:false,skipped:false,feedback:null,draft:null,
      deadline:timed()?Date.now()+seconds*1000:null}
    nextView()
  }
  function nextView() {
    log.recent=[current().id,...log.recent.filter(id=>id!==current().id)].slice(0,12)
    saveGame()
    renderGame(true)
  }
  function nextQuestion(replace=false) {
    const r=log.run
    r.draft=null
    r.boost=false
    if (replace) {
      // 换题优先保留当前题型，避免把仅有的一道简答换掉。
      const next=r.ids.findIndex((id,i)=>i>r.turn&&byID.get(id).type===current().type)
      if(next!==-1) {
        const old=current().id
        r.ids[r.turn]=r.ids[next]
        r.ids.splice(next,1)
        r.ids.push(old)
        return nextView()
      }
    }
    if (++r.turn>=r.ids.length) { r.ids=draw();r.turn=0 }
    nextView()
  }
  function settle(r) {
    if(r.done) return
    r.done=true
    if (won(r)) log.wins++
    r.newBest=r.score>log.best
    log.best=Math.max(log.best,r.score)
    log.distance=Math.max(log.distance,r.hits)
  }
  function finish() {
    const r=log.run
    if (!r||r.done) return
    if (modal.open && modal.querySelector('[data-action=spaceFinish]')) modal.close()
    r.feedback=null
    r.early=timed()&&remaining(r)>0
    settle(r)
    saveGame()
    hall=false
    renderGame(true)
  }
  function expire() {
    const r=log.run
    if (!timed() || !r || r.done || remaining(r)>0) return false
    finish()
    return true
  }
  // 用绝对截止时间判定，后台节流、刷新以及离开小游戏均不会增加剩余时间。
  function tick() {
    leave()
    if (mode!=='game'||!timed()||!log.run||log.run.done||expire()) return
    const r=log.run,n=remaining(r)
    if (r.feedback && Date.now()>=r.autoAt && !modal.open && !hall && !document.hidden) return advance()
    document.querySelectorAll('#gamePage [data-clock-left]').forEach(el=>{
      if (el.textContent!==clock(n)) el.textContent=clock(n)
      el.classList.toggle('urgent',n<=15)
    })
    timer=setTimeout(tick,150)
  }
  document.addEventListener('visibilitychange',()=>{ if(mode==='game'&&!document.hidden)tick() })
  window.addEventListener('pageshow',()=>{ if(mode==='game')tick() })
  function answerGame(key,pass=false) {
    const r=log.run
    if (!r||r.feedback||ended(r)||hall||expire()) return
    const q=current()
    if (!pass && !complete(q,key)) return
    const right=!pass && (q.type==='short'?shortMark(q,key,100).count>=Math.ceil(q.points.length/2):grade(q,key))
    const before=r.life
    const added=right?points(r):0
    r.answered++
    r.tally??={}
    const stat=r.tally[q.type]??={hits:0,count:0}
    stat.count++
    if (right) stat.hits++
    if (right) {
      r.hits++
      r.combo++
      r.score+=added
      if (!timed() && r.combo%3===0) r.life=Math.min(3,r.life+1)
    } else {
      if (!timed()) r.life-=r.boost?2:1
      r.combo=0
      if (!r.missed.includes(q.id)) r.missed.push(q.id)
    }
    r.feedback={key,right,added,delta:r.life-before}
    r.draft=null
    if (r.boost) r.boostUsed=true
    r.boost=false
    if (timed()) r.autoAt=Date.now()+(right?800:1700)
    if (ended(r)) settle(r)
    r.peak=Math.max(r.peak||0,r.combo)
    log.record=Math.max(log.record,r.combo)
    saveGame()
    playAnswerSound(right)
    vibrateAnswer(right)
    renderGame(true)
  }
  function pick(key) {
    const r=log.run
    if (!r||r.feedback||ended(r)||expire()) return
    const q=current()
    if (!['single','multi','judge'].includes(q.type))return
    const allowed=q.type==='judge'?['对','错']:q.opts.map((_,i)=>letter(i))
    if (!allowed.includes(key)) return
    if (q.type!=='multi') return answerGame(key)
    const selected=new Set(r.draft||[])
    selected.has(key)?selected.delete(key):selected.add(key)
    r.draft=[...selected].sort()
    saveGame()
    const el=$('#gamePage [data-key="'+key+'"]')
    el.setAttribute('aria-pressed',selected.has(key))
    el.classList.toggle('selected',selected.has(key))
    syncSubmit()
  }
  function input(el) {
    const r=log.run
    if (!r||r.feedback||ended(r)||expire()) return
    if (el.matches('textarea')) {
      r.draft=el.value
      $('#gamePage .written').textContent=el.value.length+' 字'
    } else if (el.matches('input[data-pos]')) {
      r.draft=Array.from(document.querySelectorAll('#gamePage input[data-pos]'),node=>node.value)
    } else return
    saveGame()
    syncSubmit()
  }
  function syncSubmit() {
    const q=current(), r=log.run
    const button=$('#gamePage [data-action=spaceSubmit]')
    if (button) button.disabled=!complete(q,r.draft)
  }
  function advance() {
    const r=log.run
    if (!r?.feedback||expire()) return
    const arrived=r.feedback.right&&r.hits%goal===0
    r.feedback=null
    if (ended(r)) {saveGame();return renderGame(true)}
    if(arrived) {
      r.target=(r.target+1)%destinations.length
      r.skipped=false
      r.boostUsed=false
      delete r.bonus
    }
    nextQuestion()
  }
  function toggleBoost() {
    const r=log.run
    if (!r||r.feedback||ended(r)||r.boostUsed||r.life<2||timed()) return
    r.boost=!r.boost
    saveGame()
    renderGame(false,'[data-action=spaceBoost]')
  }
  function skip() {
    const r=log.run
    if (!r||r.feedback||ended(r)||r.skipped||expire()) return
    r.skipped=true
    nextQuestion(true)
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
  function passport() {
    const n=Math.min(log.wins,destinations.length)
    return `<section class="panel passport"><div class="spaceLine"><h3>星球邮册</h3><span>${n} / 6 已收集</span></div>
      <div class="postGrid">${destinations.map(([name],i)=>btn('spaceLetter',
        stamp(i,i<n,'stamp')+`<span>${name}</span><small>${i<n?'读回信':i===n?'下一站':'待送达'}</small>`,
        i<n?'collected':i===n?'nextStop':'locked',`data-index="${i}" ${i<n?'':'disabled'}`)).join('')}</div>
      </section>`
  }
  const launch=label=>btn('spaceStart',label+icon('next',20),'spaceLaunch')
  function stats() {
    const recap=[['最高分',log.best],['最长连击',log.record],kind==='classic'?['成功送达',log.wins]:['最多答对',log.distance]]
    return `<div class="spaceStats">${recap.map(([label,n])=>`<div><b>${n}</b>${label}</div>`).join('')}</div>`
  }
  function lobby() {
    const i=endless()?1:timed()?3:log.wins%destinations.length
    const [name,,label,description]=plans[kind]
    const r=log.run
    const progress=ongoing()?`本局 ${r.score} 分 · ${timed()?'<span data-clock-left>'+clock(remaining(r))+'</span>':'已答对 '+r.hits+' 题'}`:''
    const headline=kind==='classic'?`第 ${String(log.wins+1).padStart(2,'0')} 趟　/　${destinations[i][0]}`:
      endless()?'连续航行　/　每 5 题一站':'极速冲刺　/　02:00'
    const menu=Object.entries(plans).map(([key,[title,note]])=>
      btn('spaceMode',`<svg viewBox="-88 -68 176 136" aria-hidden="true">${spacePlanet({classic:0,endless:1,timed:3}[key],'menu'+key)}</svg>
        <span>${title}<small>${note}</small></span>`,'',`data-kind="${key}" aria-pressed="${key===kind}"`)).join('')
    return `<div class="orbitMenu" role="group" aria-label="选择玩法">${menu}</div>
      <section class="spaceScene spaceLobby">${spaceSky()}${spaceCover(i)}
      <div class="spacePitch"><div class="spaceTarget">${progress||headline}</div>
      <h2 tabindex="-1">${name}</h2><p>${description}</p>
      ${launch(ongoing()?'继续本局':label)}</div></section>
      ${stats()}<section class="panel orbitGuide"><h3>${bank.id==='ai'?'图形设计':'Vue 3'} · 混合题型</h3>
      <div>${bank.sections.map(s=>`<span>${s.name}</span>`).join('')}</div>
      <p>${timed()?'不扣心，尽量多答对。每答对 5 题补充一次换题机会。':endless()?'答对 5 题补充换题和双倍挑战。每连对 3 题恢复 1 颗心，可随时结算。':'答对 5 题完成投递。三连击可回血，第二次答对还能接星星。'}</p></section>
      ${kind==='classic'?passport():''}`
  }
  const heart=`<svg aria-hidden="true" viewBox="0 0 24 22"><path d="M12 21C9 18 1 13 1 7A6 6 0 0 1 12 4A6 6 0 0 1 23 7Q23 13 12 21Z" fill="currentColor"/><path d="M4 8q0 -3 3 -3" fill="none" stroke="#fff" opacity=".64" stroke-linecap="round" stroke-width="2"/></svg>`
  const hearts=life=>`<div class="shipLife" aria-label="剩余 ${life} 颗心">${[1,2,3].map(n=>`<span class="${n>life?'empty':''}">${heart}</span>`).join('')}</div>`
  function flight(r) {
    const route=[12,27,42,57,72,87]
    const moving=r.feedback?.right
    const arrival=moving&&r.hits%goal===0
    const steps=arrival?goal:r.hits%goal
    const meter=timed()?`<strong class="gameClock" role="timer" data-clock-left>${clock(remaining(r))}</strong>`:hearts(r.life)
    return `<div class="spaceScene flight${r.feedback&&!moving?' hit':''}">${spaceSky(42)}
      <div class="flightStatus">${meter}<span>${r.combo} 连击</span><b>${r.score} 分</b></div>
      <div class="flightLane"><div class="flightTrack"></div>
        ${route.slice(1,5).map((x,j)=>`<i class="${j<steps?'lit':''}" style="left:${x}%">${j<steps?'✓':j+1}</i>`).join('')}
        <svg class="flightGoal" viewBox="-88 -68 176 136" aria-hidden="true">${spacePlanet(r.target,'goal')}</svg>
        <div class="flightCat ${moving?'moving':''}" style="--arrival:${route[steps]}%;left:var(--arrival)"><svg viewBox="-160 -110 295 222" aria-hidden="true">${spaceShip('pilot')}</svg></div>
      </div><div class="spaceLine"><span>${endless()?'第 '+(leg(r)+(arrival?0:1))+' 站 · ':arrival?'抵达':'飞往'}${destinations[r.target][0]}</span>
      <span>已答对 ${r.hits}${kind==='classic'?' / '+goal:' 题'}</span></div></div>`
  }
  function powers(r) {
    const locked=r.boostUsed||r.life<2
    const hint=timed()?'时间到自动结算，离开仍计时':r.boost?'答对本题得 '+points(r)+' 分，答错失去 2 颗心':
      r.combo%3===2&&r.life<3?'再答对一题，恢复 1 颗心':r.life===1?'还剩最后一颗心，稳住！':
      r.boostUsed?'连对 3 题可恢复 1 颗心':'双倍挑战答错失去 2 颗心'
    return `<div class="spacePowers">
      ${btn('spaceSkip',icon('shuffle',16)+(r.skipped?'已换题':'换一题'),'secondary',r.skipped?'disabled':'')}
      ${timed()?'':btn('spaceBoost',r.boostUsed?'双倍已用':r.boost?'取消双倍':'双倍挑战','secondary',`aria-pressed="${r.boost}" ${locked?'disabled':''}`)}
      <small aria-live="polite">${hint}</small></div>`
  }
  // 星星的位置直接由屏幕上的动画决定，切到后台无需计时或结算。
  function supply(r) {
    if (timed() || r.hits%goal!==2 || !r.feedback.right) return ''
    const collected=r.bonus!==undefined
    const prompt=collected?r.bonus.message:motion()?'星星移到金色区时，点一下接住它':'点一下领取星光补给'
    const track=`<span class="starTrack" aria-hidden="true"><i></i><b>★</b></span>`
    return btn('spaceCatch',`<span>${esc(prompt)}</span>${track}`,'starSupply',
      collected?`disabled style="--stop:${Number(r.bonus.stop)}%"`:'')
  }
  function catchStar(data,el) {
    const r=log.run
    if (timed() || r.hits%goal!==2 || !r.feedback?.right || r.bonus) return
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
    const {right,added,delta,key}=r.feedback
    const correct=won(r)?'送达成功':endless()&&r.hits%goal===0?'抵达下一站':r.combo>1?r.combo+' 连击':'答对了'
    const wrong=timed()?'本题未得分':r.life?'失去 '+(-delta)+' 颗心':'能量耗尽'
    const title=right?correct+'　+'+added+' 分'+(delta===1?' · 恢复 1 颗心':''):wrong
    const next=won(r)?'拆开回信':!r.life?'查看战报':timed()?'下一题':'飞往下一题'
    let detail=right?'':`<b>正确答案　${esc(q.ans)}</b>`
    if (q.type==='short') {
      const mark=shortMark(q,key,100)
      detail=`<b>关键词估分 · 命中 ${mark.count} / ${q.points.length} 个要点</b>
        <ul class="pointReview">${q.points.map((point,i)=>`<li><strong>${mark.hits[i]?'✓ 命中':'待补充'}</strong> ${esc(point)}</li>`).join('')}</ul>`
    }
    return `<div class="spaceVerdict ${right?'':'missed'}" tabindex="-1">
      <div class="spaceLine"><h3>${esc(title)}</h3>${timed()?'':hearts(r.life)}</div>
      ${detail}<p>${esc(q.tip)}</p>${supply(r)}
      <div class="spaceLine">${btn('spaceReview','本题图解','link',`data-id="${q.id}"`)}
      ${btn('spaceNext',next+icon('next',16),'primary')}</div></div>`
  }
  function play(r) {
    const q=current(), locked=!!r.feedback, value=locked?r.feedback.key:r.draft
    const written=q.type==='fill'||q.type==='short'
    const confirm=written||q.type==='multi'
    const controls=written?fields(q,value,locked):choices(q,value,locked,false,'spaceAnswer')
    const pass=written?btn('spacePass',timed()?'不会，跳过':`放弃 · −${r.boost?2:1} 心`,'link'):''
    const submit=confirm?`<div class="spaceCommit">${pass}${btn('spaceSubmit',q.type==='multi'?'确认多选':'提交答案','primary',complete(q,value)?'':'disabled')}</div>`:''
    return flight(r)+`<section class="panel spaceQuiz">
      <div class="spaceLine"><small>${esc(q.topic)} · ${q.name}</small><small>第 ${r.answered+Number(!locked)} 题</small></div>
      <h3 tabindex="-1" class="spaceStem">${questionHTML(q)}</h3>
      ${controls}${locked?verdict(q,r):submit+powers(r)}</section>
      ${kind==='classic'?'':btn('spaceStop','提前结算','link endGame')}`
  }
  function breakdown(r) {
    if(!r.tally) return ''
    const rows=bank.sections.map(({key,name})=>{
      const stat=r.tally[key]
      if(!stat) return ''
      const percent=Math.round(100*stat.hits/stat.count)
      return `<div><span>${name}</span><b>${stat.hits} / ${stat.count}</b>
        <i><i style="width:${percent}%"></i></i><span>${percent}%</span></div>`
    }).join('')
    return `<section class="panel gameTally"><h3>本局各题型正确率</h3>${rows}
      ${r.tally.short?'<small>简答按关键词估分，命中至少一半要点算通过。</small>':''}</section>`
  }
  function results(r) {
    const win=won(r)
    const title=timed()?(r.early?'冲刺结算':'时间到！'):endless()?'完成 '+leg(r)+' 站远航':win?'快递已签收':'差 '+(goal-r.hits)+' 题送达'
    const burst=win||r.newBest?`<div class="spaceBurst" aria-hidden="true">${Array.from({length:18},(_,j)=>
      `<i style="--angle:${20*j}deg;--distance:${105+24*(j%4)}px">✦</i>`).join('')}</div>`:''
    const summary=kind==='classic'?'小猫已回到补给站，带上三颗心再出发。':
      r.answered?'正确率 '+Math.round(r.hits*100/r.answered)+'% · 最长连击 '+(r.peak||0):'还没提交答案，再试一局吧。'
    return `<section class="spaceScene spaceResult">${spaceSky()}${burst}
      <div><h2 tabindex="-1">${title}</h2><p>${r.score} 分 · 答对 ${r.hits} / ${r.answered} 题${r.newBest?' · 新纪录！':''}</p>
      ${win?letterFrom(r.target):`<p>${summary}</p>`}
      <div class="spaceAgain">${launch(win?'送下一封':'再来一局')}${btn('spaceLobby','换个玩法','')}</div></div>
      </section>${breakdown(r)}${r.missed.length?`<div class="panel spaceMisses"><h3>这几题值得再看一眼</h3>${r.missed.map(id=>btn('spaceReview',
        `<span>${esc(byID.get(id).q)}</span>${icon('next',18)}`,'',`data-id="${id}"`)).join('')}</div>`:''}${stats()}${kind==='classic'?passport():''}`
  }
  function renderGame(focus=false,selector='') {
    const r=log.run,game=$('#gamePage')
    const playing=!hall&&ongoing()
    game.classList.toggle('inFlight',!!playing)
    game.dataset.orbit=kind
    const back=hall?btn('mode',icon('prev',15)+'出套卷','link','data-mode="exam"'):btn('spaceLobby',icon('prev',15)+'大厅','link')
    game.innerHTML=`<div class="spaceTools">${back}<h1>${hall?'做题小游戏':plans[kind][0]}</h1>
      ${hall?btn('subjects',(bank.id==='ai'?'图形设计':'Vue 3')+icon('swap',15),'secondary'):''}
      ${btn('spaceRules','玩法','link')}</div>`+(hall?lobby():playing?play(r):results(r))
    tick()
    if (selector) game.querySelector(selector)?.focus({preventScroll:true})
    if (!focus) return
    const target=game.querySelector(hall?'.orbitMenu [aria-pressed=true]':r?.feedback?'.spaceVerdict':playing?'.spaceStem':'h2')
    target?.focus({preventScroll:true})
    if (hall||!r?.feedback) return window.scrollTo(0,0)
    const dock=$('#modes').getBoundingClientRect()
    const bottom=dock.top>innerHeight/2?dock.top:innerHeight
    const distance=target.getBoundingClientRect().bottom-bottom+22
    if (distance>0) window.scrollBy({top:distance,behavior:motion()?'smooth':'instant'})
  }
  function keyboard(e) {
    if (hall||!ongoing()||e.repeat) return
    const el=e.target
    if (el.matches('textarea,input')) {
      if (e.key==='Enter' && (el.matches('input[data-pos]') || el.matches('textarea') && e.shiftKey)) {
        e.preventDefault()
        const next=$('#gamePage input[data-pos="'+(+el.dataset.pos+1)+'"]')
        if (next) next.focus()
        else $('#gamePage [data-action=spaceSubmit]')?.click()
      }
      return
    }
    if (el.closest('button') && !el.closest('.multi .option')) return
    if (e.code==='Space' && log.run.feedback) {
      const supply=$('#gamePage .starSupply:not(:disabled)')
      if (supply) { e.preventDefault();supply.click() }
      return
    }
    if (e.key==='Enter') {
      e.preventDefault()
      if (log.run.feedback) advance()
      else $('#gamePage [data-action=spaceSubmit]')?.click()
      return
    }
    if (!/^[a-f1-6]$/i.test(e.key)) return
    const index=Number(e.key)-1
    const key=Number.isNaN(index)?e.key.toUpperCase():letter(index)
    pick(current().type==='judge'?({A:'对',B:'错'})[key]:key)
  }
  const actions={
    spaceMode({kind}){ if (hall && Object.hasOwn(plans,kind)) {
      select(kind)
      $('#gamePage .orbitMenu [aria-pressed=true]')?.focus({preventScroll:true})
    } },
    spaceStart:start,
    spaceCatch:catchStar,
    spaceAnswer({key}){pick(key)},
    spaceSubmit(){answerGame(log.run.draft)},
    spacePass(){answerGame(current().type==='short'?'':[],true)},
    spaceNext:advance,
    spaceSkip:skip,
    spaceBoost:toggleBoost,
    spaceStop(){
      showDialog('提前结算',`<p>本局将按已提交的答案计分，结算后可以开始新一局。${timed()?'倒计时仍在继续。':''}</p>
        <div class="dialogButtons">${btn('close','继续挑战','secondary')}${btn('spaceFinish','确认结算','primary')}</div>`)
    },
    spaceFinish:finish,
    spaceLobby(){ hall=true;renderGame(true) },
    spaceLetter({index}){ if (+index<log.wins) showDialog('星球邮册',letterFrom(+index)) },
    spaceReview({id}){ if (log.run?.missed.includes(id)||log.run?.feedback&&current().id===id) questionFigure(byID.get(id)) },
    spaceRules(){ showDialog('小游戏玩法',`<div class="spaceRules">
      <p><b>星际快递</b>答对 5 题送达，收集六星邮票和回信。答错扣 1 颗心，3 颗心耗尽就返航。</p>
      <p><b>无尽模式</b>不限题数。每答对 5 题抵达新星球，补充换题、双倍和接星星的机会。爱心耗尽或主动结算时记录成绩。</p>
      <p><b>限时挑战</b>120 秒内尽量多拿分，不扣心、不提供双倍。作答后自动前进，时间到只结算已提交的答案。切换页面和查看图解仍会计时，主动跳过书写题按答错计。</p>
      <p><b>混合题型</b>按科目轮换题型。多选和填空全部正确才得分，简答按关键词估分，命中至少一半要点算过关。每次答对 100 分，连击每题加 20 分，单题基础分最高 300 分。</p>
      <p><b>补给与双倍</b>每连对 3 题恢复 1 颗心。每段航程答对第 2 题可接星星，接住加 100 分并恢复 1 颗心，错过加 20 分。双倍挑战答错扣 2 颗心，作答前可以取消。</p>
      <p>三种玩法独立保存，不改动错题本和套卷成绩。</p></div>`) }
  }
  return {enter,leave,invite,actions,input,keyboard}
})()
