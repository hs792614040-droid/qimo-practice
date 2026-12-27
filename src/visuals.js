// Centers and square viewports within the 1254 px study atlas.
const pictures = {
  '框架基础':[144,162,232], '开发环境与依赖':[384,163,244], '模板与指令':[624,161,229],
  '数据与生命周期':[863,165,228], '组件通信':[1108,166,242],
  '组件复用':[147,420,228], '路由与导航':[383,414,230], 'UI组件库':[619,411,226],
  '网络请求':[859,416,232], '状态管理':[1107,415,237],
  '文档与对象':[136,656,235], '绘图工具':[383,658,227], '路径编辑':[615,649,230],
  '色彩与填充':[856,658,222], '文字排版':[1104,659,222],
  '图表制作':[140,898,221], '图层与蒙版':[379,893,223], '混合与封套':[615,898,225],
  '外观与样式':[860,899,231], '图形效果':[1108,892,227],
  wrong:[141,1129,237], score:[606,1129,227],
  cards:[853,1128,252], search:[1114,1128,235]
}
function art(key) {
  const [x,y,d] = pictures[key]
  const at = n=>((n-d/2)*100/(1254-d)).toFixed(3)+'%'
  return `<span class="studyArt" aria-hidden="true" style="background-position:${at(x)} ${at(y)};background-size:${125400/d}%"></span>`
}

// Native vector diagrams keep the labels sharp at any text zoom.
function figureTools() {
  const ink=bank.id==='ai'?'#603820':'#184b49', green=bank.id==='ai'?'#f6e4d4':'#d8f3e8'
  const teal='#0c977f', apricot='#ffe2bd', orange='#ee8241', gold='#ffc45e', blue='#417dc6'
  const text=(x,y,s,size=14,fill=ink)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="600" fill="${fill}" text-anchor="middle">${esc(s)}</text>`
  const rect=(x,y,w,h,fill=green,r=9)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
  const dot=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
  const line=(d,color=teal,width=2)=>`<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
  const arrow=(x,y,end,color=teal)=>line(`M${x} ${y}H${end}m${x<end?-6:6} -5L${end} ${y}l${x<end?-6:6} 5`,color)
  const box=(x,y,w,s,fill=green)=>rect(x,y,w,40,fill)+text(x+w/2,y+25,s,s.length>10?12:14)
  const flow=(names,details,connected=true)=>names.map((v,i)=>{
    const x=14+i*120
    return box(x,49,92,v,i===1?apricot:green)+text(x+46,117,details[i],13)+(connected && i<2?arrow(x+96,69,x+115):'')
  }).join('')
  const exchange=(a,b,out,back)=>rect(16,44,85,72)+text(58,85,a)+rect(259,44,85,72,apricot)+text(301,85,b)+
    arrow(111,63,249)+text(180,49,out)+arrow(249,97,111,orange)+text(180,122,back)
  const anchor=(x,y)=>rect(x-4,y-4,8,8,blue,1)
  const colors=[teal,gold,orange]
  const captions=(a,b)=>text(92,138,a)+text(268,138,b)
  const shape='M0 -38 11 -12 40 -10 18 8 24 36 0 21 -24 36 -18 8 -40 -10 -11 -12Z'
  const star=(x,fill,stroke='none',extra='')=>`<path d="${shape}" transform="translate(${x},74)" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round" ${extra}/>`
  return {ink,teal,green,apricot,orange,gold,blue,text,rect,dot,line,arrow,box,flow,exchange,anchor,colors,captions,star}
}
function learningFigures() {
  const {ink,teal,green,apricot,orange,gold,blue,text,rect,dot,line,arrow,box,flow,exchange,anchor,colors,captions,star}=figureTools()
  return {
    '框架基础':['一个组件，三种分工','模板负责页面结构，脚本处理数据和行为，样式决定外观。',
      flow(['template','script','style'],['页面结构','数据与逻辑','视觉样式'],false)],
    '开发环境与依赖':['从安装依赖到打包','常见 Vue 项目先安装依赖，再启动开发服务。发布前执行构建，具体命令看项目脚本。',
      flow(['npm i','npm run dev','npm run build'],['安装依赖','启动开发服务','构建生产版本'])],
    '模板与指令':['同一个名字，两种替换范围','把 name 设为“小林”。双花括号只替换插值位置，v-text 会替换元素里的全部文本。',
      text(92,43,'你好，{{ name }}')+text(268,43,'v-text="name"')+box(19,61,146,'你好，小林')+box(195,61,146,'小林',apricot)+captions('局部插值','替换全部文本')],
    '数据与生命周期':['一次 DOM 更新','响应式数据发生变化后，更新前后两个钩子分别对应旧 DOM 和新 DOM。',
      text(91,37,'onBeforeUpdate')+text(269,37,'onUpdated')+box(20,59,142,'旧 DOM')+arrow(168,79,192)+box(198,59,142,'新 DOM',apricot)+captions('更新前','更新后')],
    '组件通信':['父子组件怎样传值','父组件通过 props 把数据传给子组件。子组件用 emit 触发事件，父组件监听事件并处理。',
      exchange('父组件','子组件','props 传数据','emit 发事件')],
    '组件复用':['插槽里会显示什么','父组件提供了插槽内容就使用传入的内容，没提供时才用子组件的默认内容。',
      box(18,25,120,'传入内容')+arrow(148,45,206)+box(216,25,126,'显示传入内容')+
      box(18,93,120,'未传入内容',apricot)+arrow(148,113,206,orange)+box(216,93,126,'显示默认内容',apricot)],
    '路由与导航':['从链接到页面','点击导航链接，路由根据地址匹配组件，匹配到的组件在 RouterView 中显示。',
      flow(['RouterLink','/home','RouterView'],['点击链接','匹配路径','显示页面'])],
    'UI组件库':['用按钮颜色辨认用途','常见的按钮类型中，primary 用于主要操作，info 用于一般信息，danger 提示危险操作。',
      ['primary','info','danger'].map((k,i)=>rect(14+i*120,46,92,40,[blue,'#657484','#c54744'][i])+text(60+i*120,72,['提交','详情','删除'][i],15,'white')+text(60+i*120,113,k)).join('')],
    '网络请求':['一次请求，一次响应','客户端发出请求，服务端处理并返回响应。GET 常用来获取数据，POST 常用来提交数据。',
      exchange('客户端','服务端','请求 GET / POST','响应数据')],
    '状态管理':['Vuex 如何更新状态','Action 可以处理异步任务，再通过 commit 提交 Mutation。Mutation 同步修改 State。',
      flow(['Action','Mutation','State'],['处理任务','同步修改','共享状态'])+text(120,35,'commit',12)],
    '文档与对象':['水平居中与垂直居中','先选好对齐基准。水平居中让左右距离相等，垂直居中让上下距离相等。',
      rect(29,20,126,92,green)+rect(205,20,126,92,green)+rect(70,32,44,30,orange)+rect(222,51,44,30,orange)+
      line('M92 14V117 M198 66H338',ink,1.5)+captions('水平居中','垂直居中')],
    '绘图工具':['用锚点控制曲线','钢笔工具按锚点绘制路径。拖出方向手柄，改变曲线的方向和弯曲程度。',
      line('M48 108 125 18M312 108 230 18',blue,1.5)+line('M48 108C125 18 230 18 312 108',teal,4)+anchor(48,108)+anchor(312,108)+dot(125,18,4,blue)+dot(230,18,4,blue)+text(178,22,'手柄',13)+text(48,136,'锚点')+text(312,136,'锚点')+text(180,81,'路径')],
    '路径编辑':['两个圆如何变成圆环','内外两个圆建立复合路径，让中心镂空。释放复合路径后，可分别编辑两个圆。',
      dot(76,73,39,teal)+dot(76,73,20,gold)+arrow(134,73,214)+
      `<circle cx="278" cy="73" r="29.5" fill="none" stroke="${teal}" stroke-width="19"/>`+text(76,139,'两个对象')+text(278,139,'复合路径')],
    '色彩与填充':['看颜色往哪里过渡','线性渐变沿一个方向过渡。径向渐变从中心向外扩散。',
      `<defs><linearGradient id="linear"><stop stop-color="#ffdc62"/><stop offset="1" stop-color="#e95044"/></linearGradient><radialGradient id="radial"><stop stop-color="#ffdc62"/><stop offset="1" stop-color="#e95044"/></radialGradient></defs>`+
      dot(92,67,47,'url(#linear)')+dot(268,67,47,'url(#radial)')+captions('线性渐变','径向渐变')],
    '文字排版':['文字沿路径排列','路径文字可以沿曲线排列。改变路径形状，文字也会跟着路径改变位置。',
      line('M27 101Q180 -32 333 101',teal,2)+anchor(27,101)+anchor(333,101)+
      `<defs><path id="typeCurve" d="M27 96Q180 -37 333 96"/></defs><text font-size="21" letter-spacing="7" fill="${ink}"><textPath href="#typeCurve" startOffset="50%" text-anchor="middle">文字沿曲线排列</textPath></text>`+text(180,131,'开放路径')],
    '图表制作':['数据变了，图表跟着变','保留图表编组才能继续编辑图表数据。取消编组后，柱形就变成了普通图形。',
      [30,65,45].map((v,i)=>rect(28,22+40*i,98,33,green)+text(77,44+40*i,v)+rect(207+i*45,119-v*1.4,33,v*1.4,colors[i],4)).join('')+arrow(142,77,189)+line('M195 120H343',ink)],
    '图层与蒙版':['剪切蒙版只露出形状内的内容','把用作蒙版的形状放到内容上方。建立剪切蒙版后，超出形状的部分被隐藏。',
      `<defs><clipPath id="circleMask"><circle cx="270" cy="66" r="44"/></clipPath></defs>`+
      [0,180].map(dx=>`<g ${dx?'clip-path="url(#circleMask)"':''}>${colors.map((c,i)=>rect(25+dx,21+30*i,130,30,c,0)).join('')}</g>`).join('')+
      '<circle cx="90" cy="66" r="44" stroke="#123c3b" stroke-width="2" stroke-dasharray="5 4" fill="none"/>'+arrow(165,66,207)+captions('圆形在上层','剪切后的效果')],
    '混合与封套':['从起点到终点的混合','指定两端的形状和颜色。混合会生成中间对象，修改端点也会改变过渡效果。',
      [orange,'#d78a52','#ae9060','#759470',teal].map((c,i)=>dot(36+69*i,75,12+6*i,c)).join('')+
      text(36,136,'起点')+text(180,28,'中间对象')+text(312,136,'终点')],
    '外观与样式':['同一套外观，不同的路径','图形样式可以保存填充、描边和效果。套用到其他路径上，形状仍然保留。',
      star(92,gold,ink)+arrow(151,73,207)+`<circle cx="268" cy="74" r="36" fill="${gold}" stroke="${ink}" stroke-width="4"/>`+captions('保存图形样式','应用到圆形')],
    '图形效果':['高斯模糊怎样改变边缘','原来清晰的边缘变得柔和。要修改效果参数，可从外观面板打开已应用的效果。',
      '<defs><filter id="softEdge" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>'+
      star(92,orange)+arrow(151,73,207)+star(268,orange,'none','filter="url(#softEdge)"')+captions('原始形状','高斯模糊')]
  }
}
function diagram(data) {
  const list = [...new Set(all.map(q=>q.topic))]
  const index = Number(data.index)
  const name = list[index]
  const [title,caption,svg] = learningFigures()[name]
  const {groups}=bank.chapters.find(c=>c.topic===name)
  const topics=groups.map((g,i)=>btn('labTopic',esc(g.title),'',`data-group="${i}" aria-pressed="${i===0}"`)).join('')
  const step=(to,label)=>btn('diagram',label,'secondary',`data-index="${to}" ${list[to]?'':'disabled'}`)
  showDialog(art(name)+esc(name),`${vueIntro(name)}<figure class="learningFig">
    <h3>${esc(title)}</h3>
    <svg viewBox="0 0 360 160" role="img" aria-label="${esc(title)}">${svg}</svg>
    <figcaption>${esc(caption)}</figcaption></figure>
    <section class="labTopic" data-chapter-name="${esc(name)}">
      <div class="labChoices" role="group" aria-label="选择知识点">${topics}</div>
      <div>${examplePanel(groups[0])}</div>
    </section>
    <div class="figureNav">${step(index-1,'上一张')}<span>${index+1} / ${list.length}</span>${step(index+1,'下一张')}</div>`,'figDialog')
}
