// 生成纠错演示页面：死循环、比较写反、正确对照。
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildFromSpec } from '../lib/spec.js'
import { buildPage } from '../lib/build.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const CASES = [
  {
    file: 'debug-loop.html',
    title: '纠错：二分的 lo 没前进',
    intro: '这段二分会一直循环：缩小范围时写成了 lo = mid / hi = mid，区间不再变小。',
    cards: ['现象：程序不结束', '根因：区间没缩小', '修法：mid + 1 / mid - 1'],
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
    file: 'debug-desc.html',
    title: '纠错：冒泡比较方向写反',
    intro: '比较写成了 a[j] < a[j+1] 才交换，结果数组被排成了降序。',
    cards: ['现象：结果恰好反了', '根因：比较方向', '修法：改成 >'],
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
    file: 'debug-ok.html',
    title: '对照：正确写法',
    intro: '同样的问题、同样的输入，只把比较方向改对，结果就通过。',
    cards: ['同一份代码框架', '只改一个符号', '诊断卡显示通过'],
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
    title: item.title,
    intro: item.intro,
    cards: item.cards,
    code: item.code,
    lang: 'js',
    expect: item.expect,
  })
  writeFileSync(join(ROOT, 'preview', item.file), buildPage(alg), 'utf8')
  console.log('✓ ' + item.file)
}
