// 结构冒烟：用最小 DOM 桩执行每个产物里的运行时。
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const runtimeSrc = readFileSync(join(ROOT, 'template', 'runtime.js'), 'utf8')
const IDS = ['merge-sort', 'quick-sort', 'binary-search', 'bubble-sort', 'knapsack', 'grid-bfs', 'two-sum', 'debug-bubble', 'dec-to-bin', 'reverse-list']
const IDS_ALL = ['barRow', 'bufRow', 'idxRow', 'tree', 'cellWrap', 'panesWrap', 'chainWrap', 'panelText',
  'log', 'logCount', 'opText', 'stats', 'diag', 'playBtn', 'prevBtn', 'nextBtn', 'resetBtn', 'shuffleBtn', 'speed', 'speedLabel', 'size']

function makeEl(tag) {
  const el = {
    tagName: String(tag).toUpperCase(),
    children: [],
    className: '',
    textContent: '',
    style: {},
    value: '',
    offsetTop: 0,
    offsetHeight: 20,
    clientHeight: 320,
    scrollTop: 0,
    handlers: {},
    appendChild(child) { this.children.push(child); return child },
    addEventListener(type, fn) { this.handlers[type] = fn },
    get firstChild() { return this.children[0] || null },
  }
  Object.defineProperty(el, 'innerHTML', {
    get() { return '' },
    set() { el.children.length = 0 },
  })
  const set = new Set()
  el.classList = {
    contains(name) { return el.className.split(/\s+/).includes(name) },
    toggle(name, force) {
      const has = el.className.split(/\s+/).includes(name)
      const want = force === undefined ? !has : !!force
      if (want) set.add(name)
      else set.delete(name)
      el.className = [...set].join(' ')
      return want
    },
  }
  return el
}

function runPage(id) {
  const html = readFileSync(join(ROOT, 'preview', `${id}.html`), 'utf8')
  const lessonJson = html.match(/window\.__LESSON__ = ([\s\S]*?);<\/script>/)[1]
  const algJs = html.match(/window\.__ALGORITHM__ = (\{[\s\S]*?\});<\/script>/)[1]
  const lesson = new Function(`return ${lessonJson}`)().lesson
  const kind = (lesson.viz && lesson.viz.kind) || 'bars'

  const registry = {}
  for (const rid of IDS_ALL) if (html.includes(`id="${rid}"`)) registry[rid] = makeEl('div')
  registry.speed.value = '2'
  if (registry.size) registry.size.value = String(lesson.data.defaultSize)

  const timers = []
  const sandbox = {
    console, Math, Number, String, Object, Array, JSON, parseInt, parseFloat, isFinite, Proxy, Error, RegExp,
    setTimeout(fn) { timers.push(fn); return timers.length },
    clearTimeout() {},
    document: {
      getElementById(x) { return registry[x] || null },
      createElement(tag) { return makeEl(tag) },
      addEventListener() {},
    },
    window: {},
  }
  sandbox.window.__LESSON__ = new Function(`return ${lessonJson}`)()
  sandbox.window.__ALGORITHM__ = new Function(`return (${algJs})`)()
  sandbox.globalThis = sandbox

  const problems = []
  const check = (name, cond, detail) => { if (!cond) problems.push(detail ? `${name}：${detail}` : name) }

  vm.runInContext(runtimeSrc, vm.createContext(sandbox), { timeout: 5000 })

  const logs = registry.log.children
  const click = (targetId) => {
    const fn = registry[targetId] && registry[targetId].handlers.click
    if (fn) fn()
  }

  const viewChild = {
    bars: registry.barRow, cells: registry.cellWrap, panes: registry.panesWrap, chain: registry.chainWrap,
  }[kind]
  if (kind !== 'panel') check('主视图没有内容', !!viewChild && viewChild.children.length > 0)
  else check('面板缺少 paneText', !!registry.panelText)

  if (lesson.diag) check('诊断卡没有内容', !!registry.diag && registry.diag.children.length > 0)
  check('日志行数为 0', logs.length > 0)
  check('初始状态栏不对', /准备就绪/.test(registry.opText.textContent), registry.opText.textContent)

  click('nextBtn'); click('nextBtn'); click('nextBtn')
  check('单步三次后状态未更新', /步\s*3\s*\//.test(registry.stats.textContent), registry.stats.textContent)

  const total = logs.length
  for (let i = 3; i < total; i += 1) click('nextBtn')
  check('末步未标完成', registry.opText.className.includes('done'), registry.opText.className)
  check('末步统计不对', new RegExp('/\\s*' + total + '(\\s*·|\\s*$)').test(registry.stats.textContent), registry.stats.textContent)

  click('resetBtn')
  check('重置未回到准备就绪', /准备就绪/.test(registry.opText.textContent), registry.opText.textContent)

  click('playBtn')
  check('播放按钮未变成暂停', /暂停/.test(registry.playBtn.textContent), registry.playBtn.textContent)
  if (timers.length) timers.shift()()
  check('定时器触发后未前进', /步\s*2\s*\//.test(registry.stats.textContent), registry.stats.textContent)

  return { id, kind, units: viewChild ? viewChild.children.length : 0, steps: total, problems }
}

let failed = 0
for (const id of IDS) {
  const result = runPage(id)
  if (result.problems.length) {
    failed += 1
    console.log(`✗ ${id}（${result.kind}）`)
    for (const p of result.problems) console.log('   - ' + p)
  } else {
    console.log(`✓ ${id}（${result.kind}）：${result.units} 单元 / ${result.steps} 步`)
  }
}
console.log(failed ? `\n✗ ${failed} 个页面冒烟失败` : `\n✓ ${IDS.length} 个页面结构冒烟全部通过`)
if (failed) process.exitCode = 1
