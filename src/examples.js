// 题目与示例共用知识点分组。切换示例只更新演示区，不写入作答记录。
function examplePanel(group,questionTitle='') {
  const {demo,ids,title}=group
  const first=demo.steps.findIndex(step=>step[0]===demo.start?.[questionTitle])
  const index=Math.max(0,first)
  return `<section class="lab" data-group-id="${ids[0]}" aria-label="${esc(demo.title)}">
    <div class="labTag">${questionTitle?'关联示例':'交互图解'} · ${esc(title)}</div>
    <h4>${esc(demo.title)}</h4>
    <div class="labSteps" role="group" aria-label="切换示例，比较结果">${demo.steps.map(([label],i)=>
      btn('labStep',esc(label),'',`data-step="${i}" aria-pressed="${i===index}"`)).join('')}</div>
    <div class="labLive" aria-live="polite" aria-atomic="true">${exampleState(demo,index)}</div>
  </section>`
}
function revealExample(panel) {
  const head=modal.querySelector('.modalHead').getBoundingClientRect()
  const bounds=panel.getBoundingClientRect()
  const cutOff=bounds.bottom-modal.getBoundingClientRect().bottom+24
  const room=bounds.top-head.bottom-6
  if (cutOff>0 && room>0) modal.scrollBy({top:Math.min(room,cutOff),behavior:motion()?'smooth':'instant'})
}
function changeExample({step},button) {
  const panel=button.closest('.lab')
  const {demo}=exampleFor(byID.get(panel.dataset.groupId))
  const index=Number(step)
  if (!demo.steps[index] || button.getAttribute('aria-pressed')==='true') return
  panel.querySelectorAll('.labSteps button').forEach(el=>el.setAttribute('aria-pressed',String(el===button)))
  panel.querySelector('.labLive').innerHTML=exampleState(demo,index)
  revealExample(panel)
}
function exampleFor(q) {
  return bank.chapters.find(c=>c.topic===q.topic).groups.find(group=>group.ids.includes(q.id))
}
function exampleState({kind,steps},i) {
  const step=steps[i], [label,code,a,b]=step
  const isVue=bank.id==='vue'
  const svg=isVue ? vueExample(kind,i,a,b) : designExample(kind,i)
  const cue=isVue?`<pre><code>${esc(code)}</code></pre>`:`<div class="labCommand">${esc(code)}</div>`
  return `<div class="labFrame">${cue}
    <svg class="labArt" role="img" aria-label="${esc(isVue?label+'，'+a+'，'+b:label+'，'+code)}" viewBox="0 0 340 144">${svg}</svg>
    </div><div class="labReason"><b>${i+1} / ${steps.length}</b><span>${esc(step.at(-1))}</span></div>`
}
function vueExample(kind,i,a,b) {
  const {text:t,rect:r,dot:d,arrow,line}=figureTools()
  const jade='#057362',navy='#243d5a',white='#fff',mint='#d2f3e8',sky='#e1ebfc'
  const bar=(y,w=292)=>r(24,y,w,37,white,7)
  const chip=(x,y,w,s,fill=white,color=navy)=>r(x,y,w,42,fill,10)+t(x+w/2,y+27,s,16,color)
  const panel=(x,name,val,color=navy,fill=white)=>t(x+68,43,name,14,color)+chip(x,57,136,val,fill,color)
  const pair=(left,right,linked=true)=>panel(12,left,a)+panel(192,right,b,jade,mint)+(linked?arrow(154,78,186,jade):'')
  const manyNodes=(names,active)=>names.map((name,j)=>
    chip(8+j*116,22,92,name,j===active?jade:white,j===active?white:navy)+
    (kind==='store'&&j<2?arrow(104+j*116,43,119+j*116):'')).join('')
  switch(kind) {
    case 'button': return t(170,34,a,15)+r(i===2?145:104,51,i===2?50:132,50,i?white:'#2167ce',i?25:7)+t(170,83,b,21,i?navy:white)
    case 'grid': return Array.from({length:6},(_,n)=>{
      const cols=2+i, w=284/cols, h=116/(6/cols),x=28+n%cols*w,y=14+Math.floor(n/cols)*h
      return r(x+2,y+2,w-4,h-4,n<cols?jade:white,6)+t(x+w/2,y+h/2+5,n+1,16,n<cols?white:navy)
    }).join('')
    case 'list': return (i===0?'<rect x="24" y="24" width="292" height="37" rx="7" stroke="#60748b" fill="none" stroke-dasharray="5 4"/>':i?bar(24):'')+
      (i===1?'':t(170,48,a,16))+bar(i===1?24:76)+t(170,i===1?48:100,b,16,jade)
    case 'history': {
      const items=a.split(' / ')
      return items.map((name,j)=>{
        const x=60+j*108,active=b.endsWith(name)
        return (j?arrow(x-75,60,x-34):'')+d(x,60,27,active?jade:white)+t(x,66,name,18,active?white:navy)+(active?t(x,115,'当前位置'):'')
      }).join('')
    }
    case 'route': case 'component':
      return r(28,14,284,116,white,12)+r(36,22,268,37,sky,7)+d(50,40,4,jade)+t(170,46,a,16,kind==='component'&&i===2?jade:navy)+t(170,99,b,21,navy)
    case 'styles':
      return [a,b].map((name,j)=>r(16+j*160,22,148,100,white)+t(90+j*160,50,name,14,navy)+t(90+j*160,94,'标题',24,i&&j?navy:'#008080')).join('')
    case 'model':return panel(12,'数据 · Model',a)+panel(192,'输入框 · View',b,jade,mint)+(i===1?arrow(186,78,154):arrow(154,78,186))+t(170,127,'ViewModel 负责同步',14)
    case 'refs': {
      const join=y=>arrow(149,y-6,189)+arrow(189,y+6,149)
      return t(80,23,'原对象 state')+t(260,23,['普通变量','一个属性引用','两个属性引用'][i])+
        chip(15,32,128,'x = 9')+chip(197,32,128,i?'x.value = 9':'x = 1',i?mint:'#ffe0cf')+
        (i?join(53):line('M161 45l16 16m0 -16l-16 16','#bd6142',3))+
        chip(15,85,128,'y = 2')+(i===2?join(106)+chip(197,85,128,'y.value = 2',mint):t(260,111,'未取出 y',15,navy))
    }
    case 'lifecycle':return i===2?pair('当前状态','可以做什么'):
      t(78,31,'响应式数据')+d(78,81,34,jade)+t(78,89,'2',25,white)+arrow(123,81,164)+
      r(176,21,146,103,white)+r(186,31,126,22,sky,4)+t(249,47,'页面 DOM',13)+t(249,99,i?'2':'1',28,i?jade:navy)
    case 'event':return r(13,13,166,118,sky)+t(96,40,'父元素')+chip(28,77,136,'点击链接',white)+
      (i===1?line('M83 57h26','#bf5128',4):line('M96 70V49m-5 5l5 -5l5 5',jade))+
      t(256,42,a,16,i===1?'#96391c':jade)+chip(192,77,132,b,i===2?'#ffe0cf':mint)
    case 'props':return i===2?pair('类型','必填',false):
      chip(10,51,104,'父组件')+arrow(121,72,219)+t(170,57,'age',15)+t(170,97,i?'18':'"18"',16,navy)+
      r(224,24,108,96,white)+t(278,50,'子组件')+t(278,78,i?'Number':'String',17,jade)+t(278,102,i?'数字':'字符串',14,navy)
    case 'provide':return manyNodes(['祖先','中间组件','后代'],i===0?0:2)+
      (i===2?line('M156 92l18 18m0 -18l-18 18','#b95530',3):
      line('M55 69V101H285V69m-6 6l6 -6l6 6',jade))+
      t(170,130,i===2?'键 other 未匹配，取默认值浅色':'theme = 深色 · 跨层传递',15)
    case 'emit':return chip(12,51,91,'子组件',i===2?white:mint)+chip(237,51,91,'父组件',i===2?mint:white)+
      (i?arrow(112,72,228):line('M115 72H225','#a2b3bf'))+t(170,56,i?'save (18)':'声明 save',15)+
      t(170,124,['准备发送事件','发出数据 18','handleSave 收到 18'][i],15,jade)
    case 'request': {
      const back=a==='服务端'
      return chip(9,52,92,'客户端')+chip(239,52,92,'服务端')+
        (back?arrow(231,73,109):arrow(109,73,231))+t(170,54,back?'响应':a==='客户端'?'附带令牌':a,16,jade)+
        t(170,125,back?'提取响应数据':a==='客户端'?'发送前处理请求配置':b,15)
    }
    case 'store':return a==='Store'||a==='Mutation'&&b==='计数 2'?pair('状态管理','执行结果'):
      manyNodes(['Action','Mutation','State'],i)+t(170,112,['dispatch 发起操作','commit 提交修改','购物车显示 2 件'][i],17,jade)
    case 'storage':return panel(12,'刷新前','深色')+t(260,43,'刷新后')+
      chip(192,57,136,i?'深色':'浅色',i?navy:white,i?white:navy)+arrow(154,78,186)+
      t(170,127,i?'从本地存储恢复':'重新读取初始值',14)
    case 'directive':return pair(['声明','指令参数','更新前的钩子'][i],['名称','绑定值','更新后的钩子'][i],i===2)
    case 'cache':return pair('切换前','切换结果')
    case 'slot':return pair('提供内容','显示结果')
    case 'counter':return pair('响应式数据','页面显示')
    case 'preview':return pair('输入','结果')
    case 'terminal':case 'package':return pair('对象 / 输入','作用 / 结果')
    default: throw Error('没有对应的 Vue 示例 '+kind)
  }
}
// Illustrator 示意图。统一画布坐标，虚线保留参考位置，蓝色节点标记可编辑路径。
function designExample(kind,i) {
  const {text:t,rect:r,dot:d,line:l,anchor,arrow}=figureTools()
  const sea='#087b74',sun='#f4b242',red='#d75c3b',ink='#263e54',blue='#246acc',paper='#fff',pale='#cce9e1'
  const many=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('')
  const path=(curve,fill)=>`<path d="${curve}" fill="${fill}"/>`
  const at=(x,y,html,deg=0)=>`<g transform="translate(${x} ${y}) rotate(${deg})">${html}</g>`
  const dash=(curve,c=blue)=>`<g stroke-dasharray="4 4">${l(curve,c,1.4)}</g>`
  const pins=points=>points.map(([x,y])=>anchor(x,y)).join('')
  const box=(x,y,w,h)=>dash(`M${x} ${y}h${w}v${h}h-${w}Z`)+pins([[x,y],[x+w,y],[x,y+h],[x+w,y+h]])
  const flower=c=>many(6,j=>at(0,0,d(0,-18,12,c),60*j))+d(0,0,11,sun)
  const photo=r(0,0,176,100,'#cbe7f7',1)+d(120,32,20,sun)+path('M0 94L63 18L105 74L143 37L176 80V100H0Z','#6196aa')+
    path('M0 72Q60 84 85 62T176 72V100H0Z',sea)
  const lens='M170 32A50 50 0 0 1 170 112A50 50 0 0 1 170 32Z'
  const circles=d(140,72,50,sea)+d(200,72,50,red)
  const draft=dash('M140 22a50 50 0 1 0 .01 0M200 22a50 50 0 1 0 .01 0',ink)
  const curve='M42 96C116 -42 218 184 298 48'
  const stripes=()=>many(9,j=>{
    const x=62+j*24, y=65-38*Math.sin(j*Math.PI/9)
    return path(`M${x} ${y}l24 ${-38*Math.sin((j+1)*Math.PI/9)+65-y}v64l-24 ${y-65+38*Math.sin((j+1)*Math.PI/9)}Z`,j%2?sun:sea)
  })
  const chart=(vals,color)=>vals.map((n,j)=>r(64+j*86,110-n*14,40,n*14,color,3)+t(84+j*86,104-n*14,n,14,ink)+t(84+j*86,131,'春夏秋'[j],14)).join('')+l('M40 110H300',ink,1.3)
  const scene={
    document:()=>r(54,8,232,128,paper,2)+(i===1?at(82,22,photo)+box(82,22,176,100):dash('M64 18H276V126H64Z','#ac9e8f')+t(170,77,'空画板',18)),
    group:()=>d(128,72,40,sea)+r(184,32,80,80,sun,6)+(i===2?t(170,132,'已锁定'):box(84,28,i?184:88,88)),
    align:()=>dash('M22 116H318')+[48,90,66].map((w,j)=>{
      const x=(i===2?[32,116,242]:[32,92,242])[j],h=[56,90,72][j]
      return r(x,(i?116:[92,116,103][j])-h,w,h,[sea,sun,red][j],4)
    }).join('')+(i===2?l('M80 125h36m90 0h36',blue):''),
    symbol:()=>dash('M117 16V128')+many(3,j=>at(57+j*111,62,flower(!i?sea:i===2&&j!==2?blue:red))+t(57+j*111,121,j?i===2&&j===2?'独立对象':'实例':'原稿',14)),
    pen:()=>l(['M44 112L170 46L296 112','M44 112Q92 46 170 46T296 112','M44 112Q92 76 170 46T296 112'][i],sea,4)+
      (i?l(i===1?'M92 46H248':'M92 76L248 16',blue,1.5)+d(92,i===1?46:76,4,blue)+d(248,i===1?46:16,4,blue):'')+pins([[44,112],[170,46],[296,112]]),
    radius:()=>r(i===2?110:70,i===2?42:22,i===2?120:200,i===2?60:100,sea,i===0?0:i===2?18:30)+box(70,22,200,100)+
      (!i?[[86,38],[254,38],[86,106],[254,106]].map(([x,y])=>d(x,y,6,paper)+d(x,y,3,blue)).join(''):''),
    width:()=>[l(curve,sea,18),path('M42 96C120 -92 220 141 298 48C212 224 109 8 42 96Z',sea),
      `<g stroke-dasharray="1 23">${l(curve,sea,18)}</g>`][i]+l(curve,'#bfe0ff',1.6)+(i===1?l('M181 44L155 105',blue)+pins([[181,44],[155,105]]):''),
    region:()=>i===1?circles+path(lens,sun):l('M140 22a50 50 0 1 0 .01 0M200 22a50 50 0 1 0 .01 0',ink,2)+(i?l('M170 32A50 50 0 0 1 170 112',red,6)+pins([[170,32],[170,112]]):''),
    select:()=>{
      const x=i===2?268:204
      return path(`M112 24H${x}L232 120H84Z`,pale)+l(`M112 24H${x}L232 120H84Z`,blue)+(!i?box(84,24,148,96):
        (i===2?dash('M204 24L232 120'):'')+[[112,24],[232,120],[84,120]].map(([x,y])=>anchor(x,y)+r(x-2,y-2,4,4,paper,0)).join('')+anchor(x,24))
    },
    combine:()=>[circles,d(140,72,50,sea)+d(200,72,50,sea),draft+path(lens,sea)][i],
    builder:()=>[circles+path(lens,sun)+draft,d(200,72,50,red)+d(140,72,50,sea),
      `<path fill="${sea}" fill-rule="evenodd" d="M140 22a50 50 0 1 0 .01 0M200 22a50 50 0 1 0 .01 0"/>`][i],
    swatch:()=>r(44,30,80,80,sea)+arrow(138,70,188)+at(238,70,flower(i?sea:red))+(i===2?[red,sun,sea].map((c,j)=>r(133+j*22,98,18,18,c,4)).join(''):box(204,36,68,68)),
    gradient:()=>{
      const grad=i===2?'radialGradient':'linearGradient',x=i===1?110:170
      return `<defs><${grad} id="demoGrad"><stop stop-color="${sea}"/><stop offset="${i===1?25:50}%" stop-color="#83a75b"/><stop offset="100%" stop-color="#ffda82"/></${grad}></defs>`+
        r(50,16,240,112,'url(#demoGrad)',5)+l(`M${i===2?170:50} 72H290`,ink,2)+d(i===2?170:50,72,5,paper)+d(290,72,5,paper)+at(i===2?230:x,72,r(-5,-5,10,10,paper,1),45)
    },
    paint:()=>many(4,j=>at(170,72,path('M0 0L-42 -42A59.4 59.4 0 0 1 42 -42Z',i===2?[red,sun,sea,pale][j]:i&&j===0?red:paper)+l('M0 0L-42 -42A59.4 59.4 0 0 1 42 -42Z',ink,2),90*j)),
    type:()=>i===1?box(106,21,128,102)+t(170,64,'春夏秋冬',23)+t(170,101,'日月星辰',23):
      (i?box(44,21,252,102):l('M75 88H265',blue,1)+anchor(75,88))+t(170,i?64:84,'春夏秋冬日月星辰',23),
    outline:()=>l(i?'M36 110Q170 -10 304 110':'M36 96H304',blue,1.5)+['T','Y','P','E'].map((ch,j)=>{
      const x=86+j*56,y=i?[72,51,51,72][j]:95
      return at(x,y,t(0,-1,ch,42,sea)+(i===2?pins([[-11,-30],[11,-30],[-10,-1],[10,-1]]):''),i?-29+j*19:0)
    }).join(''),
    tabs:()=>r(25,10,290,124,paper,6)+(i?dash(`M${i===1?286:238} 16V128`):'')+['茶','果汁','柠檬水'].map((s,j)=>`<text x="52" y="${43+36*j}" font-size="17" fill="${ink}">${s}</text><text text-anchor="end" x="${i?i===1?286:238:170+17*j}" y="${43+36*j}" font-size="17" fill="${sea}">¥${10+j}.00</text>`).join(''),
    chart:()=>i?chart([i===2?6:2,5,3],sea):many(3,j=>r(75,14+j*40,95,36,pale,4)+r(172,14+j*40,95,36,paper,4)+t(122,38+j*40,'春夏秋'[j],16)+t(219,38+j*40,[2,5,3][j],16)),
    graph:()=>chart([2,5,3],i?red:sea)+(i===2?many(3,j=>box(64+j*86,110-[2,5,3][j]*14,40,[2,5,3][j]*14)):box(40,15,260,96)),
    layers:()=>r(16,16,154,112,'#cbe7f7')+path('M16 128L104 30L170 128Z',sea)+(i===2?'':d(117,51,26,sun))+
      r(181,26,148,42,paper)+r(181,74,148,42,paper)+t(255,52,'太阳 · '+['显示','锁定','隐藏'][i],15)+t(255,100,'山峰 · 显示',15),
    clip:()=>{
      const x=i===2?206:157
      return `<defs><clipPath id="demoClip">${d(x,72,46,ink)}</clipPath></defs><g${i?' clip-path="url(#demoClip)"':''}>${at(82,22,photo)}</g>`+
        (i?dash('M82 22H258V122H82Z','#958674'):'')+dash(`M${x} 26a46 46 0 1 0 .01 0`)
    },
    opacity:()=>`<defs><linearGradient id="demoFade" x1="${i===2?1:0}" x2="${i===2?0:1}"><stop stop-color="black"/><stop offset="1" stop-color="white"/></linearGradient>
      <mask id="demoMask" mask-type="luminance">${r(82,8,176,100,'url(#demoFade)',0)}</mask>
      <pattern id="demoTile" width="16" height="16" patternUnits="userSpaceOnUse">${r(0,0,16,16,paper,0)+r(0,0,8,8,'#dad8d2',0)+r(8,8,8,8,'#dad8d2',0)}</pattern></defs>
      ${r(82,8,176,100,'url(#demoTile)',0)}<g${i?' mask="url(#demoMask)"':''}>${at(82,8,photo)}</g>${r(82,116,176,18,'url(#demoFade)',3)}`,
    blend:()=>{
      const n=3+i*2
      return many(n,j=>d(38+j*264/(n-1),64,13+6*j/(n-1),`hsl(${172-160*j/(n-1)} 62% 39%)`))+
        t(38,111,'原图')+t(302,111,'原图')+t(170,111,'新增 '+(n-2)+' 个',16)
    },
    spine:()=>dash(i?'M44 108Q170 -42 296 108':'M44 78H296')+many(7,j=>
      at(44+j*42,i?108-300*(j/6)*(1-j/6):78,r(-18,-9,36,18,`hsl(${172-j*25} 62% 39%)`,3),i===2?Math.atan((j-3)*100/252)*180/Math.PI:0)),
    envelope:()=>{
      if (!i) return stripes()
      if (i===1) return many(8,j=>path(`M${74+24*j} 22h24q${54*(1-Math.abs(j-3)/4)} 50 0 100h-24q${54*(1-Math.abs(j-4)/4)} -50 0 -100Z`,j%2?sun:sea))+
        box(74,22,192,100)+l('M74 72H266M170 22Q224 72 170 122',blue,1.5)+pins([[170,22],[197,72],[170,122]])
      return many(8,j=>path(`M${74+24*j} ${18+6*j}l24 6v${108-12*(j+1)}l-24 6Z`,j%2?sun:sea))
    },
    release:()=>i===1?many(9,j=>r(62+24*j,89,24,42,j%2?sun:sea,0))+l('M62 46Q170 -20 278 46V80Q170 14 62 80Z',blue):
      stripes()+(i===2?many(10,j=>pins([[62+j*24,65-38*Math.sin(j*Math.PI/9)],[62+j*24,129-38*Math.sin(j*Math.PI/8)]])):pins([[62,65],[158,28],[278,65],[62,129],[158,92],[278,129]])),
    stroke:()=>[l(curve,red,8),l(curve,red,8)+l(curve,ink,24),l(curve,ink,24)+l(curve,red,8)][i],
    style:()=>many(2,j=>{
      const color=i===2&&!j?red:sea
      return at(98+144*j,58,d(0,0,39,ink)+d(0,0,33,color)+d(0,0,14,paper)+t(0,65,i&&j?'独立外观':'链接样式'))
    }),
    clear:()=>i===2?t(170,78,'画板为空',18):(i?'':r(98,24,144,96,sea,0)+l('M98 24H242V120H98Z',red,7))+box(98,24,144,96),
    effect:()=>i===1?many(12,y=>many(22,x=>r(60+10*x,12+10*y,9,9,x<16-y?sea:paper,0))):
      `<defs><filter id="demoBlur" x="-40%" width="180%" y="-40%" height="180%"><feGaussianBlur stdDeviation="8"/></filter></defs><g${i?' filter="url(#demoBlur)"':''}>${path('M60 12H220L100 132H60Z',sea)}</g>`+
      (i?'':pins([[60,12],[220,12],[100,132],[60,132]])),
    offset:()=>{
      const n=[0,12,-12][i]
      return l(`M${98-n} ${32-n}H${242+n}V${112+n}H${98-n}Z`,sea,5)+dash('M98 32H242V112H98Z',ink)
    },
    revolve:()=>{
      const side='M195 18C178 66 252 42 216 126'
      return `<defs><linearGradient id="bottle"><stop stop-color="#0b6968"/><stop offset=".36" stop-color="#8ed3bf"/><stop offset="1" stop-color="#05545a"/></linearGradient></defs>`+
        (i?path(side+'Q170 141 124 126C88 42 162 66 145 18Z',i===2?'url(#bottle)':pale)+
        '<ellipse cx="170" cy="18" rx="25" ry="6" fill="#144b52" stroke="#90cfc2" stroke-width="3"/>':'')+
        (i===1?dash('M115 84Q170 106 225 84M124 126Q170 110 216 126'):'')+
        (i===2?'':dash('M170 6V138')+l(side,sea,4)+pins([[195,18],[216,126]]))
    }
  }
  return scene[kind]().replaceAll('demo','demo'+kind+i)
}
