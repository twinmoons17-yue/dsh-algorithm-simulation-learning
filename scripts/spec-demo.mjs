// 模板/精简 spec 演示 + Token 成本对比。
// 目的：证明「模型只写差异」这条路可行，并量化省了多少输出 token。
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPage, auditPage } from '../lib/build.js'
import { buildFromSpec } from '../lib/spec.js'
import { checkRun, runOnce } from '../lib/validate.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const outDir = join(ROOT, 'preview')
mkdirSync(outDir, { recursive: true })

/** 粗略 token 估算：CJK 约 1 字 1 token，其余约 3.5 字符 1 token。 */
function estimateTokens(text) {
  const cjk = (text.match(/[\u3400-\u9fff\u3040-\u30ff\uff00-\uffef]/g) || []).length
  return Math.round(cjk + (text.length - cjk) / 3.5)
}

function sizeOf(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return { chars: text.length, tokens: estimateTokens(text) }
}

/* ---------- 三个精简 spec：模型实际要写的东西 ---------- */

const quickSpec = {
  algorithm: 'quick-sort',
  title: '快速排序',
  intro: '选基准、分区、递归：基准就位后左右两段各自再来一遍，省掉归并排序那块辅助数组。',
  cards: [
    ['选基准', '取区间末尾元素当标尺，比它小的往左、其余的往右。'],
    ['分区', 'store 指针记录「小于基准区」的下一个空位，扫到小的就换过来。'],
    ['递归', '基准落位后左右两段各自排序；基准自己不再参与。'],
  ],
  notes: [
    ['时间', '平均 O(n log n)，最坏 O(n²)', '划分均匀时最优，已排序 + 末位基准会退化。'],
    ['空间', 'O(log n)', '只用递归栈，没有额外数组。'],
    ['稳定性', '不稳定', '长距离交换会打乱相等元素的相对顺序。'],
  ],
}

const conceptSpec = {
  template: 'panel-steps',
  title: '两数之和',
  subtitle: 'Two Sum',
  tagline: '从暴力到哈希表',
  intro: '返回和为 target 的两个下标，不是两个数。',
  cards: ['返回下标不是值', '暴力 O(n²) 会超时', '要查的是 target−x'],
  steps: [
    '题面：给定 nums 与 target，找出和为 target 的两个下标。||示例 nums=[2,7,11,15]、target=9 → [0,1]',
    '第一问：返回什么？||返回下标，不是数值。',
    '第二问：同一个元素能用两次吗？||不能，要求 i≠j。',
    '暴力：两层循环枚举所有组合。||O(n²)，n=10⁴ 时约 5×10⁷ 次比较。',
    '关键观察：固定 x，问题变成「target−x 见过没有」。||查一个数 O(1)，整体 O(n)。',
    '走一遍：x=2 需要 7（没有）→ 记下；x=7 需要 2，命中。||返回 [0,1]。',
    '顺序陷阱：先查后存。||先存会让 target=2x 时自己配自己。',
    '✅ 最终：哈希表一次遍历，O(n) 时间 / O(n) 空间。',
  ],
  notes: [
    ['输入', 'nums、target', ''],
    ['输出', '[i, j]，i≠j', ''],
    ['复杂度', 'O(n) / O(n)', '哈希表空间换时间'],
  ],
  pseudocode: 'seen = {}\nfor i, x in enumerate(nums):\n    if target - x in seen: return [seen[target - x], i]\n    seen[x] = i',
}

const userCode = `function bubbleSort(a) {
  for (var end = a.length - 1; end > 0; end--) {
    for (var j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) {
        var t = a[j];
        a[j] = a[j + 1];
        // 漏了 a[j + 1] = t;
      }
    }
  }
  return a;
}`

const debugSpec = {
  template: 'debug-trace',
  title: '纠错：冒泡排序漏了一行',
  intro: '你的代码没有语法错误，问题在交换少了第三次赋值。',
  cards: ['现象：结果有重复值', '根因：交换缺一步', '验证：看诊断卡'],
  code: userCode,
}

/* ---------- 构建并校验 ---------- */

const cases = [
  { name: 'quick-template', spec: quickSpec },
  { name: 'concept-template', spec: conceptSpec },
  { name: 'debug-template', spec: debugSpec },
]

let failed = 0
for (const item of cases) {
  try {
    const alg = buildFromSpec(item.spec)
    const html = buildPage(alg)
    const problems = auditPage(html)
    const file = join(outDir, `spec-${item.name}.html`)
    writeFileSync(file, html, 'utf8')

    const run = runOnce(alg, { size: (alg.lesson.data && alg.lesson.data.defaultSize) || 8, seed: 2024 })
    const check = checkRun(alg, run)

    console.log(`✓ ${item.name}：${(Buffer.byteLength(html) / 1024).toFixed(1)} KB，${check.steps} 步，${problems.length ? '✗ ' + problems.join('；') : '自检通过'}`)
    if (!check.ok || problems.length) failed += 1
  } catch (err) {
    failed += 1
    console.log(`✗ ${item.name}：${err && err.message ? err.message : err}`)
  }
}

/* ---------- Token 成本对比 ---------- */

function baselineModule(file) {
  const raw = readFileSync(join(ROOT, 'algorithms', file), 'utf8')
  const stripped = raw
    .split('\n')
    .filter((line) => !line.trim().startsWith('//') && line.trim() !== '')
    .join('\n')
  return { chars: stripped.length, tokens: estimateTokens(stripped) }
}

const rows = [
  ['内置算法（只传 id）', sizeOf({ algorithm: 'quick-sort' }), baselineModule('quick-sort.js')],
  ['内置算法 + 定制文案', sizeOf(quickSpec), baselineModule('quick-sort.js')],
  ['题目理解（模板 + 步骤）', sizeOf(conceptSpec), baselineModule('two-sum.js')],
  ['纠错（模板 + 用户代码）', sizeOf({ ...debugSpec, code: '（用户提供）' }), baselineModule('debug-bubble.js')],
]

console.log('\n模型输出成本（同一页面效果）：')
console.log('  场景                      精简 spec        整页模块       节省')
for (const [label, compact, full] of rows) {
  const save = Math.max(0, Math.round((1 - compact.tokens / full.tokens) * 100))
  console.log(
    `  ${label.padEnd(24, ' ')} ${String(compact.tokens).padStart(6, ' ')} tok ${String(full.tokens).padStart(8, ' ')} tok  ${String(save).padStart(3, ' ')}%`
  )
}

if (failed) {
  console.log(`\n✗ ${failed} 项失败`)
  process.exitCode = 1
} else {
  console.log('\n✓ 模板路径全部可用')
}
