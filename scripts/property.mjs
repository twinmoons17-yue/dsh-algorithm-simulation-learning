// 属性测试：枚举排列与重复元素，穷举二分目标，确认算法本体没有隐蔽错误。
import { runOnce } from '../lib/validate.js'
import * as mergeSort from '../algorithms/merge-sort.js'
import * as quickSort from '../algorithms/quick-sort.js'
import * as bubbleSort from '../algorithms/bubble-sort.js'
import * as binarySearch from '../algorithms/binary-search.js'

function permutations(arr) {
  if (arr.length <= 1) return [arr.slice()]
  const out = []
  for (let i = 0; i < arr.length; i += 1) {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1))
    for (const tail of permutations(rest)) out.push([arr[i], ...tail])
  }
  return out
}

function isSortedAsc(list) {
  for (let i = 1; i < list.length; i += 1) if (!(list[i - 1] <= list[i])) return false
  return true
}

let failures = 0
const report = []

/* ---------- 三种排序：全排列 + 重复元素 ---------- */

const SORTERS = [
  ['merge-sort', mergeSort],
  ['quick-sort', quickSort],
  ['bubble-sort', bubbleSort],
]

for (const [id, mod] of SORTERS) {
  const alg = { meta: mod.meta, lesson: mod.lesson, makeData: mod.makeData, run: mod.run }
  let cases = 0

  for (const values of permutations([10, 11, 12, 13, 14, 15])) {
    const run = runOnce(alg, { values })
    const last = run.snapshots[run.snapshots.length - 1]
    cases += 1
    if (run.error || !isSortedAsc(last.values)) {
      failures += 1
      if (failures === 1) report.push(`${id} 失败：${values.join(',')} → ${last ? last.values.join(',') : run.error}`)
    }
  }

  for (const values of [
    [10, 10, 10, 10],
    [12, 10, 12, 10, 11],
    [15, 14, 13, 12, 11, 10, 10, 15],
    [10, 14, 10, 14, 10, 14],
  ]) {
    const run = runOnce(alg, { values })
    const last = run.snapshots[run.snapshots.length - 1]
    cases += 1
    if (run.error || !isSortedAsc(last.values)) {
      failures += 1
      report.push(`${id} 重复元素失败：${values.join(',')}`)
    }
  }

  report.push(`${id}：${cases} 组输入全部有序`)
}

/* ---------- 二分查找：穷举目标 ---------- */

{
  const alg = { meta: binarySearch.meta, lesson: binarySearch.lesson, makeData: binarySearch.makeData, run: binarySearch.run }
  const values = [10, 20, 30, 40, 50, 60, 70, 80]
  let cases = 0
  for (let target = 0; target <= 90; target += 1) {
    const run = runOnce(alg, { values, params: { target } })
    const out = run.result || {}
    const present = values.indexOf(target)
    cases += 1
    if (run.error) {
      failures += 1
      report.push(`binary-search 抛错：${run.error}`)
      break
    }
    if (out.found) {
      if (values[out.index] !== target) {
        failures += 1
        report.push(`binary-search target=${target} 命中下标 ${out.index} 但值是 ${values[out.index]}`)
      }
    } else if (present >= 0) {
      failures += 1
      report.push(`binary-search target=${target} 存在于下标 ${present} 却报告未命中`)
    }
  }
  report.push(`binary-search：${cases} 个目标全部判定正确`)
}

for (const line of report) console.log('· ' + line)
if (failures) {
  console.log(`\n✗ 属性测试失败 ${failures} 项`)
  process.exitCode = 1
} else {
  console.log('\n✓ 属性测试全部通过')
}
