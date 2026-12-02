// 从题目链接生成的示例：过河卒（洛谷 P1002）
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPage, auditPage } from '../lib/build.js'
import { checkRun, runOnce } from '../lib/validate.js'
import * as waterPawn from '../algorithms/water-pawn.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const alg = waterPawn
const run = runOnce(alg, { size: 6, seed: 7 })
const check = checkRun(alg, run)
const html = buildPage(alg)
const problems = auditPage(html)
writeFileSync(join(ROOT, 'preview', 'water-pawn.html'), html, 'utf8')

console.log(
  `${check.ok && !problems.length ? '✓' : '✗'} 过河卒：${check.steps} 步，答案 ${run.result && run.result.paths}，` +
    `${(Buffer.byteLength(html) / 1024).toFixed(1)} KB${check.ok ? '' : '；' + check.problems.join('；')}`
)
