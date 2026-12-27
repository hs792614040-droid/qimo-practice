// A beginner can try each illustration without changing answers, memory marks or settings.
// The twelve scenes are keyed to topics, with more specific views for cache and storage.
const vueScenes = [
  ['数据变，画面跟着变','把分数想成桌上的积木，画面是电脑里的图表。你只要改分数，Vue 就能把图表更新。','实物积木和电脑上的柱状图一一对应','加 5 分','分数 80，页面显示 80 分。','分数改成 85，页面也显示 85 分。这个过程就叫数据驱动视图。'],
  ['项目缺什么，就装什么','别人写好的工具可以打包给你用。把项目当工具箱，npm 和 Yarn 帮你把需要的包装进去。','传送带把包裹送进工具箱','安装路由包','新项目还没有 Vue Router。','运行 yarn add vue-router@4 后，项目就能引入这份路由工具。'],
  ['按开关，灯就亮','标签描述页面上有什么，指令告诉它该做什么。像把开关接到灯上，把一次点击连到一个动作。','拨动开关可以控制台灯','按下开关','light 为假，提示文字没有显示。','点击使 light 变为真，带 v-if="light" 的提示出现了。'],
  ['哪根推杆动，哪格就变','把一个对象想成调音台，音量和音调是两根推杆。调动其中一根，用到它的显示就会更新。','调音台上三根推杆分别对应三条指示灯','调高音量','音量是 30，音调是 50。','音量从 30 变到 60。音调依然是 50。页面只需更新相关内容。'],
  ['大组件给资料，小组件报结果','外层页面是父组件，里面的按钮是子组件。它们像一对对讲机，父组件用 props 传数据，子组件用事件回话。','大小两部对讲机互传消息','让按钮回话','父组件传给按钮一个名称「收藏」。','点了按钮，子组件发出 collect 事件，父组件收到通知后处理收藏。'],
  ['同一副框架，换里面的内容','组件就像能反复用的模具。用插槽预留位置，每次使用时可以放入不同的标题和内容。','木板上两个插槽分别接纳不同形状的积木','放入新标题','标题插槽里只有备用文字「无标题」。','父组件填入「我的书单」，这块卡片就用它作标题。其他卡片不受影响。'],
  ['网址像路标，指向不同页面','路由就是一份对照表。它告诉浏览器，看到某个网址时该显示哪个页面。','路口的两个箭头分别指向小屋和商店','沿路去商店','地址是 /home，画面显示首页。','地址变成 /shop，路由找到商店组件，显示在 router-view 的位置。'],
  ['从工具盘里选现成的控件','按钮、表单、轮播图都可以由组件库提供。你用属性设置颜色、形状和行为，就像调整现成的开关。','一盘可组合的按钮、开关和带红点的宫格','打开消息提醒','宫格只有一个消息图标。','给宫格项加上 dot，图标右上角出现一个小红点。'],
  ['请求发出去，响应送回来','网页像写信的人，服务器负责回信。Axios 帮网页发请求、收数据。看箭头的方向，就能分清请求和响应。','电脑向服务器发出请求，服务器把响应送回电脑','模拟查询书单','网页准备向 /books 要一份书单。','服务器回了两本书的数据。页面读取响应里的 data，显示两行书名。'],
  ['购物车只有一份，处处都能看','页头角标和结算页面都关心购物车数量。把数量存进同一个 store，两边就不用各算一遍。','货品集中放在仓库里，购物车在仓库门前','再加 1 件','共用数据是 2，角标和结算页都显示 2。','同一份数量变成 3，角标和结算页同时显示 3。'],
  ['暂时收起来，回来接着用','KeepAlive 像临时保管草稿的抽屉。切走时保留这个组件，回来时就能接着写。','打开的保险柜里保留着一本夹好书签的草稿本','切走再回来','编辑框里已经写了「周末去看海」。','只要还是同一个缓存实例，回来仍能看到这行字。刷新整个网站则另当别论。'],
  ['刷新之后，哪些内容还能留下','把想保留的值存到本机，像把草稿存盘。再打开网页时，程序可以把它们读回来。','存盘图标和记录内容的笔记本','模拟刷新','当前主题是深色，搜索框里有「书」。只保存了主题。','主题仍是深色，临时搜索词清空了。paths 用来指定要保存的字段。']
]
const vueTopics=['框架基础','开发环境与依赖','模板与指令','数据与生命周期','组件通信','组件复用','路由与导航','UI组件库','网络请求','状态管理']
const vueWalkthroughs = /* VUE_WALKTHROUGHS */
function vueDemo(key) {
  if(Object.hasOwn(vueWalkthroughs,key))return vueWalkthroughs[key]
  const [heading,caption,,action,before,after]=vueScenes[key]
  return [Number(key),heading,caption,action,before,after]
}
// Pair a small, live before/after view with concepts where the output is easy to see.
function vuePreview(key,after) {
  const delta=(a,b)=>after?b:a
  const cells=(a,b,arrow='→')=>'<b>'+esc(a)+'</b><i>'+arrow+'</i><b>'+esc(b)+'</b>'
  let content=''
  switch (String(key)) {
    case '0': case 'interpolation': {
      const score=delta(80,String(key)==='0'?85:95)
      content=cells('score = '+score,'得分 '+score)
      break
    }
    case 'refs': {
      const score=delta(80,95)
      content=cells('原表 '+score,'score.value '+score,'↔')
      break
    }
    case 'mvvm': case 'bind': {
      const name=String(key)==='mvvm'?delta('小王','小李'):delta('小林','小李')
      content=cells('输入 '+name,name+'，你好')
      break
    }
    case '2': content=cells('light = '+delta('false','true'),delta('灯灭','灯亮'));break
    case '3': content=cells('音量 '+delta(30,60),'音调 50','·');break
    case '4': case 'emit':content=delta(cells('父组件','子组件'),cells('子组件','父组件'));break
    case '5': case 'slot':content=cells('标题插槽',delta('无标题',String(key)==='5'?'我的书单':'周末书单'));break
    case 'routerPkg':case '1':content=cells(String(key)==='1'?delta('尚未安装','yarn add'):delta('yarn add','npm i'),'vue-router@4');break
    case '6':case 'nav':case 'router':content=cells(delta('/home','/shop'),delta('首页','商店'));break
    case '7':case 'dot': {
      const grid=String(key)==='7'
      const state=grid?delta('plain','dot'):delta('dot','number')
      const mark=state==='number'?'3':''
      content='<b>'+esc(grid?delta('无标记','dot'):delta('dot','badge="3"'))+'</b><i>→</i>'+
        '<b class="vueBadgeExample">消息'+(state==='plain'?'':'<em>'+mark+'</em>')+'</b>'
      break
    }
    case '8':case 'axios':content=delta(cells('网页发请求','服务器'),cells('服务器回响应','网页'));break
    case '9': {
      const n=delta(2,3)
      content=cells('角标 '+n,'结算页 '+n+' 件','·')
      break
    }
    case 'cache':content=cells(delta('切走','回来'),delta('onDeactivated','onActivated'));break
    case 'vuex':content=cells(delta('2 件 × 5 元','3 件 × 5 元'),delta('10 元','15 元'));break
    case 'props':content=cells(delta('age="18"',':age="18"'),delta('文字','数字'));break
    case 'go':content=cells('首页',delta('商店 → 商品','商店'));break
    case 'swipe':content=cells('loop',delta('第 3 张','第 1 张'));break
    case 'grid':content=cells(delta('每行 2 个','每行 3 个'),delta('3 行','2 行'));break
    case 'request':content=cells(delta('GET','POST'),delta('取书单','交新书资料'));break
    case 'http':content=cells(delta('浏览器','Node.js'),delta('XMLHttpRequest','http'));break
    case 'id':content=cells(delta('/book/3','/book/8'),delta('id = 3','id = 8'));break
  }
  return content?'<div class="vuePreview" aria-hidden="true">'+content+'</div>':''
}
function vueIntro(topic,q=null) {
  if(bank.id!=='vue')return ''
  const key=q?.lesson?.walk || (/持久化|pinia-plugin-persist/.test(q?.q||'')?11:vueTopics.indexOf(topic))
  if(key===-1)return ''
  const [i,heading,caption,action,before]=vueDemo(key)
  const image='<div class="vuePhoto" role="img" aria-label="'+esc(vueScenes[i][2])+'" data-sheet="'+(1+Math.floor(i/6))+'" data-col="'+i%2+'" data-row="'+Math.floor(i%6/2)+'"></div>'
  const demo='<div class="vueTry"><div>'+vuePreview(key,false)+'<span aria-live="polite" aria-atomic="true">'+esc(before)+'</span></div>'+
    btn('tryConcept',esc(action),'','data-scene="'+esc(key)+'"')+'</div>'
  return '<section class="vueVisual'+(q?' inQuestion':'')+'"><div class="vueVisualInner">'+image+
    '<div class="vueLesson"><h4>'+esc(heading)+'</h4><p>'+esc(caption)+'</p></div></div>'+demo+'</section>'
}
function tryConcept({scene},button) {
  const el=button.closest('.vueTry'),current=el.classList.toggle('isResult')
  const [,,,action,before,after]=vueDemo(scene)
  const preview=el.querySelector('.vuePreview')
  if(preview)preview.outerHTML=vuePreview(scene,current)
  button.textContent=current?'还原':action
  el.querySelector('span').textContent=current?after:before
}
function vueCase(q){
  const lesson=q.lesson
  if(!lesson)return ''
  return '<div class="vueCase"><h4>举个例子</h4><pre><code>'+esc(lesson.example)+'</code></pre><p>'+esc(lesson.result)+'</p></div>'
}
function vueChoiceNotes(q){
  if(!q.lesson?.choices)return ''
  return '<div class="vueCompare">'+q.lesson.choices.map((text,i)=>{
    const key=letter(i),selected=q.ans.includes(key)
    return '<div'+(selected?' class="isKey"':'')+'><strong>'+key+'</strong><div>'+
      (selected?'<span class="keyText">应选</span>':'')+esc(text)+'</div></div>'
  }).join('')+'</div>'
}
function vueMore(q,v,wrong){
  if(!q.lesson)return ''
  const why=wrong && q.type==='single' && q.lesson.choices?.[v?.charCodeAt(0)-65]
  const label=q.opts?'看例子和逐项分析':q.type==='short'?'用例子串起答案':'看一个具体例子'
  return (why?'<div class="vueMiss">你选的 '+esc(v)+' 项　'+esc(why)+'</div>':'')+
    '<div class="vueMore">'+btn('viewLesson',label,'vueOpen','aria-expanded="false"')+
    '<div hidden>'+vueCase(q)+vueChoiceNotes(q)+'</div></div>'
}
function viewLesson(data,button){
  const body=button.nextElementSibling
  body.hidden=!body.hidden
  button.setAttribute('aria-expanded',String(!body.hidden))
}
function vueExplainFigure(q,title,spec){
  const negative=q.opts && /错误的是|不正确的是|不属于|说法错误/.test(q.q)
  const how=q.opts?(negative?'这道题要找说法有误的一项':q.type==='multi'?'选出所有正确说法':'这道题要找正确说法'):q.type==='short'?'用一个例子理解答题要点':q.type==='judge'?'这句话怎么判断':'看清要填的词'
  return vueIntro(q.topic,q)+'<figure class="vueBreakdown"><h3>'+how+'</h3><figcaption>'+esc(q.tip)+'</figcaption>'+
    vueCase(q)+vueChoiceNotes(q)+'<h3>'+esc(title)+'</h3>'+questionBreakdown(title,spec)+'</figure>'
}
function vueBasics(){
  if(bank.id!=='vue')return ''
  const words=[
    ['Vue','一种做网页界面的工具。把页面和数据关联起来，数据改变时，相关的画面就能跟着变。'],
    ['标签与属性','<button> 是按钮标签。写在标签里的 type、class 等设置叫属性。'],
    ['组件','可以反复使用的一块页面。一页有十张商品卡片，可以用同一个卡片组件，给它十份不同的资料。'],
    ['模板','说明画面上要出现什么。比如 <p>{{ price }}</p> 表示在一段文字里显示价格。'],
    ['变量与对象','变量像取了名字的盒子。对象可以把几个值放在一起，book.price 就是取书的价格。'],
    ['函数与事件','函数是一组准备好的操作。点击是事件，点了之后要干什么，可以交给函数。'],
    ['DOM','浏览器把标签整理成一棵树。最外层是根，外面一层叫父元素，里面一层叫子元素。'],
    ['挂载和卸载','组件出现在网页结构中叫挂载。从结构中移除并清理它，叫卸载。'],
    ['命令和代码','npm、yarn 开头的安装命令在终端运行。带标签的模板和处理数据的脚本写在项目文件里。']
  ]
  return '<details class="vueBasics panel"><summary><strong>第一次学 Vue？</strong><span>先看懂这 9 个词</span></summary><div>'+
    words.map(([name,note])=>'<div><b>'+name+'</b><p>'+esc(note)+'</p></div>').join('')+'</div></details>'
}
