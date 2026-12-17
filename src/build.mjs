import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const src = dirname(fileURLToPath(import.meta.url))
const read = name => readFileSync(join(src, name), 'utf8')
const topics = JSON.parse(read('topics.json'))
const rubrics = JSON.parse(read('short-rubrics.json'))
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
      if (section.key==='short') item.rubric = shortRubric(item)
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
  return {id, title, scope, cover, sections}
}

const banks = {
  vue: bank('vue', 'Vue.js 前端开发实战', '第 1–7 章'),
  ai: bank('ai', '图形设计与制作', '第 1–3 模块')
}
const webp = name => 'data:image/webp;base64,' + readFileSync(join(src,name+'.webp')).toString('base64')
const source = read('template.html')
  .replace('/* CSS */', () => read('style.css') + '\n' + read('glass.css'))
  .replace('/* INTRO */', () => read('intro.js'))
  .replace('/* BACKUP */', () => read('backup.js'))
  .replace('/* VISUALS */', () => read('visuals.js'))
  .replace('/* QUESTION_ART */', () => read('question-art.js'))
  .replace('/* EXAM */', () => read('exam.js'))
  .replace('/* APP */', () => '/* Lucide · https://github.com/lucide-icons/lucide\n' + read('lucide-LICENSE.txt') + '\n*/\n' + read('reader.js') + '\n' + read('app.js'))
  .replace('/* BANKS */', () => JSON.stringify(banks).replaceAll('<','\\u003c'))
  .replace('LAKE_ASSET', () => webp('lake'))
  .replace('STUDY_VIEWS', () => webp('study-views'))
  .replace('STUDY_ATLAS', () => webp('study-atlas'))
const filename = '期末练习题.html'
const total = Object.values(banks).flatMap(b => b.sections).flatMap(s => s.items).length
writeFileSync(join(src, '..', filename), source)
console.log(filename, total, '题', Math.ceil(Buffer.byteLength(source) / 1024), 'KiB')
