// 工具层测试：直接调用 algo_sim_page 的实现，覆盖四种模式与失败路径。
// 不依赖 DSH 运行时（用假的 workingDirectory 服务）。
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runTool } from '../index.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const workDir = join(ROOT, 'preview', 'tool-out')
const fakeService = {
  defaultDirectory: workDir,
  async ensure() {
    return workDir
  },
}

const BUGGY = `function bubbleSort(a) {
  for (var end = a.length - 1; end > 0; end--) {
    for (var j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) {
        var t = a[j];
        a[j] = a[j + 1];
      }
    }
  }
  return a;
}`

const cases = [
  {
    name: 'catalog',
    args: { action: 'catalog' },
    expect: (text) => text.includes('内置算法目录') && text.includes('quick-sort'),
  },
  {
    name: '内置算法 + dryRun',
    args: { algorithm: '快排', dryRun: true },
    expect: (text) => text.includes('dryRun') && text.includes('校验：通过'),
  },
  {
    name: '内置算法 + 定制文案',
    args: {
      algorithm: 'quick-sort',
      title: '快速排序',
      intro: '选基准、分区、递归。',
      cards: [['选基准', '取末尾元素'], ['分区', '小的换左边'], ['递归', '两侧各自排序']],
      notes: [['时间', 'O(n log n)', '平均'], ['空间', 'O(log n)', '递归栈']],
    },
    expect: (text) => text.includes('已生成') && text.includes('快速排序'),
  },
  {
    name: '模板 + 手写步骤',
    args: {
      template: 'panel-steps',
      title: '冒泡排序怎么想',
      intro: '相邻逆序就交换。',
      cards: ['比一比', '冒一个', '提前收工'],
      steps: ['题面：把数组排成升序。||示例 [3,1,2] → [1,2,3]', '相邻比较，逆序就换。', '一轮结束最大值到末尾。'],
      notes: [['时间', 'O(n²)', '最好 O(n)']],
    },
    expect: (text) => text.includes('已生成') && text.includes('步骤面板'),
  },
  {
    name: '纠错（JS 直接追踪）',
    args: {
      template: 'debug-trace',
      title: '纠错：冒泡排序',
      intro: '你的代码少了一次写回。',
      cards: ['现象', '根因', '验证'],
      code: BUGGY,
      lang: 'js',
    },
    expect: (text) => text.includes('已生成'),
  },
  {
    name: '未知算法 → 可读报错',
    args: { algorithm: '量子排序' },
    expect: (text) => text.startsWith('生成失败') && text.includes('未知内置算法'),
  },
  {
    name: '非 JS 缺 tracer → 可读报错',
    args: { template: 'debug-trace', title: '纠错', intro: 'x', code: 'void sort(int[] a);', lang: 'java' },
    expect: (text) => text.startsWith('生成失败') && text.includes('tracer'),
  },
  {
    name: '空参数 → 指路',
    args: {},
    expect: (text) => text.includes('缺少内容') && text.includes('catalog'),
  },
  {
    name: '非法 steps → 校验拦截',
    args: { template: 'panel-steps', title: '空步骤', intro: 'x', steps: [] },
    expect: (text) => text.startsWith('生成失败'),
  },
]

if (existsSync(workDir)) rmSync(workDir, { recursive: true, force: true })

let failed = 0
for (const item of cases) {
  const text = await runTool(item.args, {}, fakeService)
  const ok = typeof text === 'string' && item.expect(text)
  if (!ok) {
    failed += 1
    console.log(`✗ ${item.name}`)
    console.log('   返回：' + String(text).split('\n').slice(0, 3).join(' / '))
  } else {
    console.log(`✓ ${item.name}`)
  }
}

/* 落盘产物检查：扫描目录，确认三种模式都产出了合法页面 */
const produced = existsSync(workDir) ? readdirSync(workDir).filter((f) => f.endsWith('.html')) : []
if (produced.length < 3) {
  failed += 1
  console.log(`✗ 产物不足：只生成了 ${produced.join('、') || '0 个'}`)
}
for (const file of produced) {
  const html = readFileSync(join(workDir, file), 'utf8')
  const issues = []
  if (!html.includes('__LESSON__')) issues.push('缺 LESSON 注入')
  if (!html.includes('__ALGORITHM__')) issues.push('缺 ALGORITHM 注入')
  if (/https?:\/\//i.test(html)) issues.push('含外链')
  if (issues.length) {
    failed += 1
    console.log(`✗ 产物不合格：${file}（${issues.join('；')}）`)
  } else {
    console.log(`✓ 产物 ${file}（${(Buffer.byteLength(html) / 1024).toFixed(1)} KB）`)
  }
}

if (failed) {
  console.log(`\n✗ ${failed} 项失败`)
  process.exitCode = 1
} else {
  console.log('\n✓ 工具层全部通过')
}
