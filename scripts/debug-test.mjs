// 纠错能力测试：故意写三份「有逻辑错误」的代码，看追踪器能否定位。
import { buildFromSpec } from '../lib/spec.js'
import { checkRun, runOnce } from '../lib/validate.js'

const CASES = [
  {
    name: '二分死循环（lo = mid 不前进）',
    code: `function search(a, target) {
  var lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    var mid = (lo + hi) >> 1;
    if (a[mid] === target) return mid;
    if (a[mid] < target) lo = mid; else hi = mid;
  }
  return -1;
}`,
    expect: 'search',
  },
  {
    name: '冒泡比较方向反了（降序）',
    code: `function bubbleSort(a) {
  for (var end = a.length - 1; end > 0; end--) {
    for (var j = 0; j < end; j++) {
      if (a[j] < a[j + 1]) {
        var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
      }
    }
  }
  return a;
}`,
    expect: 'sorted-asc',
  },
  {
    name: '对照：正确写法',
    code: `function bubbleSort(a) {
  for (var end = a.length - 1; end > 0; end--) {
    for (var j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) {
        var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
      }
    }
  }
  return a;
}`,
    expect: 'sorted-asc',
  },
]

for (const item of CASES) {
  const alg = buildFromSpec({
    template: 'debug-trace',
    title: item.name,
    intro: '测试',
    lang: 'js',
    code: item.code,
    expect: item.expect,
  })
  const run = runOnce(alg, { size: 8, seed: 2024 })
  const check = checkRun(alg, run)
  const t = run.trace || {}
  console.log(`\n【${item.name}】`)
  console.log(`  步数 ${check.steps} · 写入 ${t.writes} 次 · 读取 ${t.counters ? t.counters.compare : '-'} 次`)
  console.log(`  截断：${t.truncated ? '是（疑似死循环）' : '否'} · 报错：${t.error || '无'}`)
  console.log(`  首个不一致：${t.firstMismatch ? `下标 ${t.firstMismatch.index}，期望 ${t.firstMismatch.expected}，实际 ${t.firstMismatch.actual}` : '无'}`)
  console.log(`  结论：${t.truncated ? '判定死循环' : t.firstMismatch ? '结果不符合预期' : '结果正确'}`)
}
