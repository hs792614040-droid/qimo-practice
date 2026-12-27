function questionFigure(q) {
  const [title,spec] = q.figure
  const example = exampleFor(q)
  const negative = q.opts && /错误的是|不正确的是|不属于/.test(q.q)
  const instruction = negative ? (q.q.includes('不属于')?'选不属于的一项 · ':'选错误说法 · ') : ''
  const answerLabel = instruction+(q.referenceOnly?'参考答案 ':'原卷答案 ')+esc(q.ans)
  const selected = q.opts ? q.opts.map((s,i)=>q.ans.includes(letter(i))
    ? `<p><b>${letter(i)}.</b> ${esc(s)}</p>`:'').join('') : ''
  const answer = `<div class="figureAnswer${negative?' negative':''}"><strong>${answerLabel}</strong>${selected}</div>`
  showDialog(art(q.topic)+`本题图解`,`<div class="learningFig questionFig" data-question="${q.id}" data-bank="${bank.id}">
    <div class="figureSource">${bank.id==='vue'?'Vue.js':'Illustrator'} · ${q.name}第 ${q.n+1} 题${btn('labJump',q.lesson?'专题演示 ↓':'看演示 ↓','labJump')}</div>
    <div class="figureStem">${questionHTML(q)}</div>
    ${q.points?`<div class="figureAnswer"><strong>参考要点</strong><ol>${q.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ol></div>`:answer}
    ${q.lesson ? vueExplainFigure(q,title,spec) : `<figure><h3>${esc(title)}</h3>
    ${questionBreakdown(title,spec)}
    <figcaption>${esc(q.tip)}</figcaption></figure>`}
    ${examplePanel(example,title)}</div>`,'figDialog')
}
function questionBreakdown(title,spec) {
  if (!Array.isArray(spec)) {
    const [height,svg] = drawQuestion(spec)
    return `<svg viewBox="0 0 360 ${height}" role="img" aria-label="${esc(title)}">${svg}</svg>`
  }
  if (Array.isArray(spec[0])) {
    return `<dl class="figPairs">${spec.map(([term,meaning])=>
      `<div><dt>${esc(term)}</dt><dd>${esc(meaning)}</dd></div>`).join('')}</dl>`
  }
  return `<ol class="figChain">${spec.map(part=>`<li>${esc(part)}</li>`).join('')}</ol>`
}
function drawQuestion(spec) {
  const {ink,teal,green,apricot,orange,gold,blue,text,rect,dot,line,arrow,anchor,captions,star}=figureTools()
  const label=(x,y,w,s,color=green,h=38)=>{
    const units=Array.from(s).reduce((n,c)=>n+(/[ -~]/.test(c)?.63:1),0)
    return rect(x,y,w,h,color)+text(x+w/2,y+h/2+5,s,Math.min(15,(w-10)/units))
  }
  const group=(arr,fn)=>arr.map(fn).join('')
  const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const path=(d,color)=>`<path d="${d}" fill="${color}"/>`
  const frame=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="none" stroke="${blue}" stroke-width="1.5" stroke-dasharray="5 3"/>`
  const grad=(a,b)=>`<defs><linearGradient id="tint"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`
  const outline=(x,y,r,c,w=3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`
  const circlePair=()=>dot(62,67,38,teal)+dot(100,67,38,gold)+line('M81 34A38 38 0 0 1 81 100',ink,1.4)
  const both=(a,b)=>arrow(a,b,a+38)+arrow(a+38,b+10,a,orange)
  const tip=(s)=>text(180,136,s,14)
  const panel=(a,b)=>rect(24,23,312,48,green)+rect(24,78,312,48,apricot)+text(180,53,a)+text(180,108,b)
  const toggle=(symbol,note)=>rect(21,38,318,65,green)+symbol+text(202,77,note,16)
  const custom={
    roots:()=>[232,
      label(104,14,152,'<template>',green)+line('M180 52V65H91V79 M180 65H269V79')+
      label(16,79,150,'<header />',apricot)+label(194,79,150,'<main />',apricot)+
      text(180,143,'两个同级根节点，可以并列',15)+
      group(['template','script','style'],(name,i)=>label(10+i*116,162,108,name)+text(64+i*116,220,['结构','逻辑','样式'][i]))],
    mvvm:()=>[160,label(9,55,80,'Model')+both(94,69)+label(137,55,86,'ViewModel',apricot)+both(228,69)+label(271,55,80,'View')+
      text(49,119,'数据')+text(180,119,'双向同步')+text(311,119,'视图')],
    model:()=>[160,label(12,58,105,'输入框')+label(243,58,105,'数据',apricot)+arrow(125,66,235)+arrow(235,91,125,orange)+text(180,47,'输入更新数据')+text(180,121,'数据更新显示')],
    cycle:()=>[160,label(124,12,112,'状态')+label(233,101,110,'视图',apricot)+label(17,101,110,'操作')+
      line('M245 35L290 88m-13 -3 13 3 -1 -13 M69 90L114 36m-12 3 12 -3 -1 12')+arrow(220,120,140)],
    keys:()=>[160,text(85,26,'排序前')+text(275,26,'排序后')+
      label(18,41,132,'甲 · key = 1')+label(18,98,132,'乙 · key = 2',apricot)+
      label(210,41,132,'乙 · key = 2',apricot)+label(210,98,132,'甲 · key = 1')+
      line('M152 60L208 117')+line('M152 117L208 60',orange)],
    trim:()=>[160,label(45,15,270,'␣␣  张 三  ␣␣',apricot)+text(180,83,'↓  .trim  清除两端空格')+label(45,101,270,'张 三')],
    history:()=>[160,label(10,52,94,'上一页')+label(133,52,94,'当前页',apricot)+label(256,52,94,'下一页')+
      arrow(130,71,108)+arrow(230,71,252)+text(58,117,'go(-1)')+text(303,117,'go(1)')],
    store:()=>[160,label(115,18,130,'Vuex store')+line('M180 56V74H61V96M180 74V96M180 74H299V96')+
      times(3,i=>label(12+119*i,96,98,'组件 '+['A','B','C'][i],apricot))],
    layout:()=>[160,rect(22,14,316,39,teal)+text(180,39,'a-layout-header',15,'white')+rect(22,60,94,84,apricot)+text(69,107,'侧栏')+
      rect(123,60,215,84,green)+text(230,107,'内容区')],
    menu:()=>[160,times(3,i=>rect(33,22+32*i,101,24,i===0?teal:green)+rect(188+51*i,54,46,24,i===0?teal:green))+captions('默认竖排','horizontal 横排')],
    round:()=>[160,rect(28,46,128,46,teal,23)+text(92,74,'确认',16,'white')+dot(268,69,26,teal)+text(268,76,'+',24,'white')+captions('round 圆角','circle 圆形')],
    inline:()=>[156,rect(20,37,320,71,green)+rect(33,50,174,45,'white')+text(110,78,'搜索关键词')+rect(220,50,105,45,teal)+text(272,78,'查询',15,'white')+tip('inline · 表单项在同一行')],
    grid:()=>[160,times(6,i=>label(31+i%3*102,18+Math.floor(i/3)*50,94,String(i+1),i<3?green:apricot))+tip('column-num = 3')],
    pencil:()=>[160,line('M26 89C52 -28 62 135 91 66S119 120 153 37',teal,4)+line('M204 96L256 29 331 79',orange,4)+anchor(204,96)+anchor(256,29)+anchor(331,79)+captions('铅笔 · 随手画','钢笔 · 逐点画')],
    width:()=>[160,path('M21 86Q183 -6 339 86Q185 71 21 86',teal)+line('M180 39V80M174 39H186M174 80H186',ink)+anchor(180,39)+anchor(180,80)+text(180,25,'拖动宽度点')+tip('两端细，中间粗')],
    group:()=>[160,dot(51,66,22,teal)+rect(85,46,41,41,gold)+arrow(146,67,204)+dot(238,66,22,teal)+rect(271,46,41,41,gold)+frame(207,32,115,70)+captions('独立对象','Ctrl + G 编组')],
    paint:()=>[160,group([0,172],dx=>`<g transform="translate(${dx},0)">`+(dx?rect(35,22,51,48,gold,0)+rect(86,70,51,44,teal,0)+rect(86,22,51,48,orange,0):'')+
      line('M35 22H137V114H35Z M86 22V114M35 70H137',ink)+'</g>')+arrow(153,68,194)+captions('交叉分区','分块上色')],
    lock:()=>[150,toggle(rect(49,63,31,26,teal,4)+line('M55 61V56A10 10 0 0 1 75 56V61',ink,3),'图层锁定 · 内容可见')+tip('避免误选、移动或修改')],
    eye:()=>[154,toggle(line('M37 70Q64 36 91 70Q64 104 37 70Z',ink,3)+dot(64,70,8,teal)+line('M40 92L88 48',orange,4),'关闭眼睛 · 隐藏图层')+tip('再点一次即可显示')],
    midpoint:()=>[160,grad(gold,teal)+rect(31,58,298,34,'url(#tint)',3)+path('M180 33l10 10 -10 10 -10 -10Z',ink)+
      dot(31,103,8,gold)+dot(329,103,8,teal)+text(180,24,'菱形 · 渐变中点')+text(40,130,'色标')+text(320,130,'色标')],
    outline:()=>[160,text(92,98,'T',85,teal)+arrow(140,70,209)+line('M236 35H300V50H276V104H260V50H236Z',blue)+
      group([[236,35],[300,35],[300,50],[276,50],[276,104],[260,104],[260,50],[236,50]],p=>anchor(...p))+captions('可修改的文字','可编辑的锚点')],
    opacity:()=>[160,group(['#fff','#888','#111'],(v,i)=>rect(18+110*i,14,104,43,v,5)+dot(70+i*110,90,22,teal+(i===0?'ff':i===1?'88':'00'))+
      text(70+110*i,138,['白 · 显示','灰 · 半透明','黑 · 隐藏'][i],13))],
    fills:()=>[148,panel('上层 · 新增填充','下层 · 原有填充')],
    pixel:()=>[160,group([6,16],(n,k)=>times(n,i=>times(n,j=>Math.hypot(i-n/2+.5,j-n/2+.5)<n*.47?rect(44+176*k+i*96/n,18+j*96/n,96/n+.2,96/n+.2,teal,0):'')))+captions('低分辨率','高分辨率')],
    steps:()=>[160,group([orange,'#dc8d55','#b3975b','#769a6f',teal],(c,i)=>dot(42+i*69,70,19,c))+frame(83,37,194,66)+
      text(180,26,'3 个中间对象')+text(42,121,'起点')+text(318,121,'终点')],
    clear:()=>[160,star(90,gold,ink)+arrow(144,70,212)+star(268,'none',blue,'stroke-dasharray="3 4"')+captions('填充与描边','只剩路径示意')],
    rough:()=>[160,dot(89,67,38,teal)+arrow(150,67,205)+path('M'+times(40,i=>{const r=i%2?35:43;return (268+Math.cos(i*Math.PI/20)*r)+' '+(67+Math.sin(i*Math.PI/20)*r)+' '})+'Z',teal)+captions('平滑轮廓','粗糙化')],
    fence:()=>[160,line('M36 103Q180 2 324 103',ink)+times(9,i=>{const t=i/8,x=36+288*t,y=103-202*t*(1-t),dx=(202-404*t)/288*22;return line(`M${x-dx} ${y-22}L${x+dx} ${y+22}`,teal,5)})+tip('各条短线垂直于当地的路径切线')],
    envelope:()=>[160,rect(38,34,108,67,teal,1)+path('M214 42Q268 2 322 42V108Q268 68 214 108Z',orange)+captions('释放 · 取回原形','扩展 · 保留变形')],
    mesh:()=>[160,grad(gold,teal)+rect(62,12,236,102,'url(#tint)')+line('M62 63Q180 9 298 63M180 12Q144 36 180 114',ink,1.5)+dot(168,36,6,orange)+tip('拖动网格点，调整位置与颜色')],
    swatches:()=>[160,grad(orange,teal)+rect(25,30,80,76,teal)+rect(140,30,80,76,apricot)+times(9,i=>dot(156+i%3*24,45+Math.floor(i/3)*23,7,orange))+
      rect(255,30,80,76,'url(#tint)')+text(65,136,'A 专色')+text(180,136,'B 图案')+text(295,136,'C 渐变')],
    select:()=>[160,group([0,176],(dx,i)=>rect(49+dx,29,86,76,green,0)+line(`M${49+dx} 29h86v76h-86Z`,blue)+
      (i?frame(219,23,98,88):anchor(49,29)))+captions('直接选择 · 选点','选择 · 选整体')],
    guide:()=>[160,rect(55,32,86,47,teal)+rect(220,32,87,74,gold)+line('M24 32H336','#c34595')+anchor(141,32)+anchor(220,32)+tip('智能参考线提示顶边对齐')],
    shift:()=>[160,rect(36,35,68,68,teal,0)+dot(180,69,34,orange)+line('M257 101L323 35',ink,4)+tip('按住 Shift 约束比例或方向')],
    radius:()=>[160,group([0,12,28],(r,i)=>rect(21+110*i,36,98,62,teal,r)+text(70+110*i,127,'半径 '+r))],
    gaps:()=>[160,rect(29,33,50,66,teal)+rect(130,33,86,66,orange)+rect(267,33,64,66,teal)+
      line('M79 108v9h51v-9M216 108v9h51v-9')+text(104,140,'相同间距')+text(241,140,'相同间距')],
    brush:()=>[160,path('M25 85Q76 -9 153 60Q122 48 66 93Q30 121 25 85Z',teal)+
      line('M205 93Q263 10 335 60',orange,6)+anchor(205,93)+anchor(335,60)+captions('斑点画笔 · 闭合面','画笔 · 开放线')],
    arc:()=>[160,line('M29 99Q90 -32 150 99M210 35Q270 165 331 35',teal,4)+text(180,48,'F')+arrow(155,67,205)+captions('向上凸','向下凸')],
    cmyk:()=>[150,group(['#009dd8','#dd2475','#fcd133','#20262a'],(c,i)=>dot(57+i*82,59,32,c)+text(57+i*82,124,['C 青','M 品红','Y 黄','K 黑'][i]))],
    intersection:()=>[160,circlePair()+arrow(151,67,205)+path('M268 34A38 38 0 0 1 268 100A38 38 0 0 1 268 34Z',teal)+captions('两个圆重叠','交集 · 共有区域')],
    union:()=>[160,circlePair()+arrow(151,67,205)+dot(249,67,38,teal)+dot(287,67,38,teal)+captions('两个圆重叠','联集 · 合并轮廓')],
    paths:()=>[160,line('M27 93Q61 -5 95 93',teal,4)+anchor(27,93)+anchor(95,93)+outline(180,66,35,teal)+outline(298,66,27,teal,19)+
      text(61,139,'开放路径')+text(180,139,'闭合路径')+text(298,139,'复合路径')],
    area:()=>[160,text(92,72,'这是一行标题',17)+frame(198,20,140,92)+text(268,48,'区域文本会在')+text(268,72,'边界自动换行，')+text(268,96,'适合排正文。')+captions('点文字','区域文字')],
    linear:()=>[150,grad(gold,teal)+rect(32,28,296,61,'url(#tint)')+arrow(36,102,324)+tip('沿同一个方向过渡')],
    mirror:()=>[160,path('M54 30V108L149 108Z',teal)+line('M180 15V117',ink)+path('M306 30V108L211 108Z',orange)+captions('保留原图','镜像副本')],
    offset:()=>[160,group([92,268],(x,i)=>outline(x,65,34,ink)+outline(x,65,i?19:49,teal,4))+captions('正值向外','负值向内')],
    revolve:()=>[160,line('M86 15V119',ink)+line('M105 22C85 65 154 63 115 113H86',teal,4)+arrow(147,68,205)+
      path('M249 22C267 65 201 63 239 113Q268 123 297 113C335 63 269 65 287 22Z',teal)+
      '<ellipse cx="268" cy="22" rx="19" ry="5" fill="#154840"/>'+text(176,55,'360°')+captions('半边剖面','绕转成形')],
    rotate:()=>[160,times(12,i=>`<g transform="rotate(${30*i} 180 65)">${rect(176,11,8,22,i?teal:orange,3)}</g>`)+tip('每次旋转 30°，原图加 11 个副本')],
    fade:()=>[160,grad(teal,bank.id==='ai'?'#fff5e9':'#f1f9f6')+dot(92,65,43,teal)+rect(202,23,134,84,'url(#tint)')+captions('剪切 · 看边界','不透明度 · 看明暗')],
    tabs:()=>[160,line('M169 18V117M274 18V117',teal,1)+group([['成分','含量','占比'],['蛋白质','6 g','10%'],['脂肪','3 g','5%']],(row,i)=>group(row,(s,j)=>text([64,197,297][j],37+i*33,s)))+tip('Tab 跳到固定制表位')],
    stroke:()=>[160,outline(92,66,34,ink,17)+outline(268,66,34,ink,17)+outline(268,66,34,gold,7)+arrow(154,66,204)+captions('粗线在下层','叠加细线在上层')]
  }
  if (Object.hasOwn(custom,spec)) return custom[spec]()
  // Only explicit matches reuse a relevant vector from the course overview.
  return [160,learningFigures()[spec][2]]
}
