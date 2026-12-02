// 视觉区分度检查：跨领域算法的「视觉签名」不能雷同。
// 签名 = 视图类型 + 主容器 + 辅助区 + 结构树 + 计数标签 + 图例。
import { buildPage, auditPage } from '../lib/build.js'
import { checkRun, runOnce } from '../lib/validate.js'
import * as decToBin from '../algorithms/dec-to-bin.js'
import * as gridBfs from '../algorithms/grid-bfs.js'
import * as reverseList from '../algorithms/reverse-list.js'
import * as mergeSort from '../algorithms/merge-sort.js'
import * as knapsack from '../algorithms/knapsack.js'

const CONTAINERS = ['barRow', 'cellWrap', 'panesWrap', 'chainWrap', 'panelText']

const CASES = [
  { id: 'dec-to-bin', domain: '数论 · 进制转换', mod: decToBin, size: 45 },
  { id: 'grid-bfs', domain: '图 · 网格搜索', mod: gridBfs, size: 6 },
  { id: 'reverse-list', domain: '链式结构', mod: reverseList, size: 5 },
  { id: 'merge-sort', domain: '分治排序', mod: mergeSort, size: 8 },
  { id: 'knapsack', domain: '动态规划', mod: knapsack, size: 4 },
]

function toAlg(mod) {
  return {
    meta: mod.meta,
    lesson: mod.lesson,
    makeData: mod.makeData,
    run: mod.run,
    steps: mod.steps,
    trace: mod.trace,
    verify: mod.verify,
  }
}

function signature(alg, html) {
  const lesson = alg.lesson
  const kind = (lesson.viz && lesson.viz.kind) || 'bars'
  const containers = CONTAINERS.filter((id) => html.includes(`id="${id}"`))
  const aux = !!(lesson.viz && lesson.viz.aux)
  const tree = !!lesson.structure
  const counters = lesson.data && lesson.data.counterLabels ? lesson.data.counterLabels : {}
  const legend = (lesson.legend || []).map((item) => item.key).join('+')
  return {
    kind,
    containers,
    aux,
    tree,
    counters: `${counters.compare || '-'}/${counters.write || '-'}`,
    legend,
    text: [kind, aux ? 'aux' : '', tree ? 'tree' : '', `${counters.compare || '-'}/${counters.write || '-'}`, legend].join('|'),
  }
}

let failed = 0
const rows = []

for (const item of CASES) {
  const alg = toAlg(item.mod)
  const html = buildPage(alg)
  const problems = auditPage(html)
  const run = runOnce(alg, { size: item.size, seed: 777 })
  const check = checkRun(alg, run)
  const sig = signature(alg, html)
  const ok = !problems.length && check.ok && sig.containers.length === 1

  if (!ok) failed += 1
  rows.push({ ...item, sig, steps: check.steps, ok, problems })

  console.log(
    `${ok ? '✓' : '✗'} ${item.id.padEnd(13)} ${item.domain.padEnd(12)} kind=${sig.kind.padEnd(6)} 容器=${sig.containers.join(',') || '无'}${sig.aux ? ' +aux' : ''}${sig.tree ? ' +tree' : ''} 计数=${sig.counters} ${check.steps} 步`
  )
  if (problems.length) console.log('   自检问题：' + problems.join('；'))
  if (!check.ok) console.log('   校验问题：' + check.problems.join('；'))
}

/* 1. 视图类型至少 4 种 */
const kinds = new Set(rows.map((row) => row.sig.kind))
console.log(`\n视图类型：${[...kinds].join(' / ')}（${kinds.size} 种）`)
if (kinds.size < 4) {
  failed += 1
  console.log('✗ 视图类型不足 4 种，存在雷同风险')
}

/* 2. 五组签名两两不同 */
const signatures = rows.map((row) => row.sig.text)
const dupes = []
for (let i = 0; i < signatures.length; i += 1) {
  for (let j = i + 1; j < signatures.length; j += 1) {
    if (signatures[i] === signatures[j]) dupes.push(`${rows[i].id} ≡ ${rows[j].id}`)
  }
}
if (dupes.length) {
  failed += 1
  console.log('✗ 视觉签名重复：' + dupes.join('；'))
} else {
  console.log('✓ 五组视觉签名两两不同')
}

/* 3. 每个页面只有一个主容器，且不混用别的视图容器 */
for (const row of rows) {
  if (row.sig.containers.length !== 1) {
    failed += 1
    console.log(`✗ ${row.id} 主容器数量异常：${row.sig.containers.join(',')}`)
  }
}

console.log('')
if (failed) {
  console.log(`✗ 视觉区分度检查失败 ${failed} 项`)
  process.exitCode = 1
} else {
  console.log('✓ 跨领域视觉区分度检查通过（5 组算法、4 种视图、签名互不相同）')
}
