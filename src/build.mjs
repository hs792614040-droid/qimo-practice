import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

import {createHash} from 'node:crypto'

const src = dirname(fileURLToPath(import.meta.url))
const read = name => readFileSync(join(src, name), 'utf8')
const topics = JSON.parse(read('topics.json'))
const vueLessons = JSON.parse(read('vue-lessons.json'))
const walkthroughs = JSON.parse(read('vue-walkthroughs.json'))
for(const [key, [scene, ...texts]] of Object.entries(walkthroughs)){
  if(!Number.isInteger(scene) || scene<0 || scene>=12 || texts.length!==5 || texts.some(text=>!text.trim()))
    throw Error('图解演示不完整 '+key)
}
const rubrics = JSON.parse(read('short-rubrics.json'))
const cues = JSON.parse(read('short-cues.json'))
function shortRubric(item) {
  const rules = rubrics[item.q]
  if (!item.points?.length || rules?.length !== item.points.length) throw Error('简答题评分要点缺失 '+item.q)
  // 每条规则对应一个参考要点。& 分隔必需词组，组内的 | 表示任选其一，@ 要求在同一条内匹配。
  return rules.map((rule,i)=>{
    const paired = rule.startsWith('@')
    const groups = rule.replace(/^@/,'').split('&').map(group=>group.split('|'))
    const point = item.points[i].normalize('NFKC').toLowerCase().replace(/\s+/g,'')
    if (groups.some(group=>group.includes('') || !group.some(word=>point.includes(word)))) {
      throw Error('评分规则与参考要点不符 '+item.q+' '+item.points[i])
    }
    return {groups,paired}
  })
}
// Use verified figure titles as keys so reordering questions preserves their links.
const knowledge = JSON.parse(read('knowledge.json'))
const examples = JSON.parse(read('examples.json'))
function buildKnowledge(sections, course) {
  const remaining = new Map()
  sections.forEach((section,s)=>section.items.forEach((q,n)=>{
    const title = q.figure[0]
    if (remaining.has(title)) throw Error('知识点关联标题重复 '+title)
    remaining.set(title,{id:s+'-'+n,topic:q.topic})
  }))
  const topics = new Set([...remaining.values()].map(q=>q.topic))
  const chapters = Object.entries(knowledge).filter(([topic])=>topics.has(topic)).map(([topic,groups])=>({
    topic, groups:groups.map(([title,note,headings])=>{
      if (!title.trim() || !note.trim() || !headings.length) throw Error('知识点缺少内容 '+topic)
      const ids = headings.map(heading=>{
        const q = remaining.get(heading)
        if (!q || q.topic!==topic) throw Error('知识点关联重复、缺失或跨专题 '+heading)
        remaining.delete(heading)
        return q.id
      })
      const demo = examples[title]
      if (!demo?.title || !demo.kind || !Array.isArray(demo.steps) || demo.steps.length<2 ||
          demo.steps.some(step=>step.length!==(course==='vue'?5:3) || step.some(value=>!value.trim())) ||
          Object.entries(demo.start || {}).some(([key,label])=>!headings.includes(key) || !demo.steps.some(step=>step[0]===label))) {
        throw Error('交互图解缺失或关联错误 '+title)
      }
      return {title,note,ids,demo}
    })
  }))
  if (remaining.size) throw Error('下列题目未归入知识点 '+[...remaining.keys()].join('、'))
  return chapters
}
function bank(id, title, scope) {
  const {sections} = JSON.parse(read(id + '.json'))
  const notes = JSON.parse(read(id + '-notes.json'))
  // 两题的题干可能相同，而选项顺序不同。按题库、题干、答案共同定位。
  const figures = new Map()
  const key = (stem,answer) => JSON.stringify([stem,answer || ''])
  for (const [stem,answer,heading,spec] of JSON.parse(read(id+'-figures.json'))) {
    const k = key(stem,answer)
    if (figures.has(k) || !heading || !spec?.length) throw Error('图解重复或缺项 '+stem)
    figures.set(k,[heading,spec])
  }
  if (notes.length !== sections.length) throw Error('提示分组不匹配')
  if (topics[id]?.length !== sections.length) throw Error('考点分组不匹配')
  sections.forEach((section, i) => {
    if (section.items.length !== notes[i].length) throw Error('提示数量不匹配')
    if (section.items.length !== topics[id][i].length) throw Error('考点数量不匹配')
    section.items.forEach((item, j) => {
      if (!notes[i][j]?.trim()) throw Error('缺少提示')
      item.tip = notes[i][j]
      if (id==='vue') {
        const lesson=vueLessons[item.q]
        if(!lesson?.example?.trim() || !lesson.result?.trim() || lesson.choices?.length!==item.opts?.length ||
           lesson.choices?.some(note=>!note.trim())) throw Error('Vue 例子或选项解析缺失 '+item.q)
        if(lesson.walk && !Object.hasOwn(walkthroughs,lesson.walk))throw Error('缺少图解演示 '+item.q)
        item.lesson=lesson
      }
      if (section.key==='short') {
        item.rubric = shortRubric(item)
        item.cue = cues[item.q]
        if (!item.cue?.trim()) throw Error('缺少简答速记提示 '+item.q)
      }
      item.topic = topics[id][i][j].trim()
      const k = key(item.q,item.ans)
      item.figure = figures.get(k)
      if (!item.figure) throw Error(`${id} ${i}-${j} 题干或答案与图解不匹配`)
      figures.delete(k)
      if (!item.topic || !item.ans && !item.points?.length) throw Error(`${id} ${i}-${j} 缺少考点或答案`)
    })
  })
  if (figures.size) throw Error(id+' 存在没有关联题目的图解')
  const cover = 'data:image/svg+xml;base64,' + readFileSync(join(src, id + '-cover.svg')).toString('base64')
  return {id, title, scope, cover, sections, chapters:buildKnowledge(sections,id)}
}

const banks = {
  vue: bank('vue', 'Vue.js 前端开发实战', '第 1–7 章'),
  ai: bank('ai', '图形设计与制作', '第 1–3 模块')
}
const webp = name => 'data:image/webp;base64,' + readFileSync(join(src,name+'.webp')).toString('base64')
const source = read('template.html')
  .replace('<!-- WALLPAPER -->', () => read('wallpaper.svg').trim())
  .replace('/* CSS */', () => read('style.css') + '\n' + read('glass.css') + '\n' + read('knowledge.css') + '\n' + read('diagram.css') + '\n' + read('game.css') + '\n' + ['review','reader-extra','exam-extra','offline','vue-guide'].map(name=>read(name+'.css')).join('\n'))
  .replace('/* INTRO */', () => read('intro.js'))
  .replace('/* BACKUP */', () => read('backup.js') + '\n' + read('offline.js'))
  .replace('/* VISUALS */', () => read('visuals.js'))
  .replace('/* QUESTION_ART */', () => read('examples.js') + '\n' + read('vue-guide.js') + '\n' + read('question-art.js'))
  .replace('/* VUE_WALKTHROUGHS */', () => JSON.stringify(walkthroughs).replaceAll('<','\\u003c'))
  .replace('/* EXAM */', () => read('exam.js') + '\n' + read('space-art.js') + '\n' + read('game.js'))
  .replace('/* APP */', () => '/* Lucide · https://github.com/lucide-icons/lucide\n' + read('lucide-LICENSE.txt') + '\n*/\n' + read('reader.js') + '\n' + read('knowledge.js') + '\n' + read('navigation.js') + '\n' + read('review.js') + '\n' + read('app.js'))
  .replace('/* BANKS */', () => JSON.stringify(banks).replaceAll('<','\\u003c'))
  .replace('STUDY_VIEWS', () => webp('study-views'))
  .replace('STUDY_ATLAS', () => webp('study-atlas'))
  .replace('VUE_SCENES_1', () => webp('vue-scenes-1'))
  .replace('VUE_SCENES_2', () => webp('vue-scenes-2'))
const filename = '期末练习题.html'
const total = Object.values(banks).flatMap(b => b.sections).flatMap(s => s.items).length
const version = createHash('sha256').update(source).digest('hex').slice(0,16)
writeFileSync(join(src, '..', filename), source.replace('QIMO_VERSION',version))
console.log(filename, total, '题', Math.ceil(Buffer.byteLength(source) / 1024), 'KiB')
