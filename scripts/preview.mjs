// 开发用预览：构建全部算法页面并跑校验。
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { auditPage, buildPage } from '../lib/build.js'
import { checkRun, runOnce } from '../lib/validate.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const ALGOS = ['merge-sort', 'quick-sort', 'binary-search', 'bubble-sort', 'knapsack', 'grid-bfs', 'two-sum', 'debug-bubble', 'dec-to-bin', 'reverse-list']
const SIZES = {
  'merge-sort': 8, 'quick-sort': 8, 'binary-search': 10, 'bubble-sort': 8,
  knapsack: 5, 'grid-bfs': 6, 'two-sum': 1, 'debug-bubble': 8, 'dec-to-bin': 45, 'reverse-list': 5,
}

const outDir = join(ROOT, 'preview')
mkdirSync(outDir, { recursive: true })
let failed = 0

for (const id of ALGOS) {
  const mod = await import(`../algorithms/${id}.js`)
  const alg = { meta: mod.meta, lesson: mod.lesson, makeData: mod.makeData, run: mod.run, steps: mod.steps, trace: mod.trace, verify: mod.verify }
  const size = SIZES[id] || 8
  const run = runOnce(alg, { size, seed: 2024 })
  const check = checkRun(alg, run)
  const html = buildPage(alg)
  const problems = auditPage(html)
  writeFileSync(join(outDir, `${id}.html`), html, 'utf8')
  const ok = check.ok && !problems.length
  if (!ok) failed += 1
  console.log(
    `${ok ? '✓' : '✗'} ${id.padEnd(13)} ${(alg.lesson.viz.kind || 'bars').padEnd(6)} ${String(check.steps).padStart(3)} 步  ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB${check.ok ? '' : '  ' + check.problems.join('；')}${problems.length ? '  自检：' + problems.join('；') : ''}`
  )
}

// 随机再跑一轮，确认可复现
let trialFails = 0
for (const id of ALGOS) {
  const mod = await import(`../algorithms/${id}.js`)
  const alg = { meta: mod.meta, lesson: mod.lesson, makeData: mod.makeData, run: mod.run, steps: mod.steps, trace: mod.trace, verify: mod.verify }
  for (let t = 0; t < 4; t += 1) {
    const check = checkRun(alg, runOnce(alg, { size: SIZES[id] || 8, seed: 500 + t * 37 }))
    if (!check.ok) {
      trialFails += 1
      console.log(`✗ ${id} 随机失败：${check.problems.join('；')}`)
    }
  }
}

console.log(failed || trialFails ? `\n✗ 失败 ${failed + trialFails} 项` : '\n✓ 全部算法构建与校验通过')
if (failed || trialFails) process.exitCode = 1
