// 模板层：把「视图配置 + 默认文案骨架」固化下来。
// 模型只需要填差异字段（标题、intro、卡片、表格、步骤），其余全部来自模板，
// 从而把一次生成的输出从「整页模块」压缩到「几行 spec」。

/** 默认随机数据：10..95 的互不相同的整数。会被序列化进页面，必须自包含。 */
export function randomNumbers(size, rng) {
  var pool = []
  var v
  for (v = 10; v <= 95; v++) pool.push(v)
  for (var i = pool.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1))
    var t = pool[i]
    pool[i] = pool[j]
    pool[j] = t
  }
  return { values: pool.slice(0, size) }
}

const SORT_LEGEND = [
  { key: 'cmp', label: '正在比较' },
  { key: 'write', label: '交换 / 写回' },
  { key: 'sorted', label: '已就位' },
  { key: 'window', label: '当前区间' },
]

export const TEMPLATES = {
  'sort-bars': {
    label: '排序 · 柱状图',
    kind: 'bars',
    viz: { tag: '数组 a', hint: '颜色含义见右侧图例', aux: false },
    legend: SORT_LEGEND,
    data: { sizes: [6, 8, 10, 12], defaultSize: 10, maxValue: 100, seed: 0, counterLabels: { compare: '比较', write: '交换' } },
    structure: null,
    notesTitle: '复杂度与性质',
    makeData: randomNumbers,
  },
  'sort-bars-aux': {
    label: '排序 · 柱状图 + 缓冲区',
    kind: 'bars',
    viz: { tag: '缓冲区 aux', hint: '先把两段复制到缓冲区，再合并写回', aux: true },
    legend: [
      { key: 'active', label: '当前区间' },
      { key: 'write', label: '写回位置' },
      { key: 'sorted', label: '已排好序' },
      { key: 'cmp', label: '正在比较' },
      { key: 'sub', label: '外层递归区间' },
    ],
    data: { sizes: [6, 8, 10, 12], defaultSize: 10, maxValue: 100, seed: 0, counterLabels: { compare: '比较', write: '写回' } },
    structure: { title: '递归树', hint: '当前处理的区间高亮，绿色 = 这段已经有序' },
    notesTitle: '复杂度与性质',
    makeData: randomNumbers,
  },
  'search-bars': {
    label: '查找 · 柱状图',
    kind: 'bars',
    viz: { tag: '有序数组 a', hint: '紫色 = 仍可能的区间，红色 = 当前中点' },
    legend: [
      { key: 'window', label: '候选区间' },
      { key: 'cmp', label: '当前中点' },
      { key: 'sorted', label: '命中位置' },
    ],
    data: { sizes: [8, 10, 12], defaultSize: 10, maxValue: 100, seed: 0, counterLabels: { compare: '比较', write: '排除' } },
    structure: null,
    notesTitle: '前提与性质',
    makeData: randomNumbers,
  },
  'dp-cells': {
    label: 'DP · 二维表格',
    kind: 'cells',
    viz: { tag: 'DP 表', hint: '行与列的含义写在下方说明里' },
    legend: [
      { key: 'active', label: '当前格子' },
      { key: 'cmp', label: '参照格子' },
      { key: 'write', label: '刚填入' },
    ],
    data: { sizes: [4, 5, 6], defaultSize: 5, maxValue: 100, seed: 0, counterLabels: { compare: '比较', write: '填表' } },
    structure: null,
    notesTitle: '状态与复杂度',
  },
  'grid-cells': {
    label: '网格 · 二维表格',
    kind: 'cells',
    viz: { tag: '网格', hint: '颜色含义见右侧图例' },
    legend: [
      { key: 'wall', label: '墙' },
      { key: 'visited', label: '已访问' },
      { key: 'active', label: '当前格子' },
      { key: 'path', label: '结果路径' },
    ],
    data: { sizes: [6, 8], defaultSize: 6, maxValue: 100, seed: 0, counterLabels: { compare: '处理', write: '入队' } },
    structure: null,
    notesTitle: '复杂度与性质',
  },
  'panel-steps': {
    label: '讲解 · 步骤面板',
    kind: 'panel',
    viz: { tag: '题目拆解', hint: '点「下一步」，把题面和思路一层层摊开' },
    legend: [],
    data: { sizes: [1], defaultSize: 1, vary: false, showCounters: false },
    structure: null,
    notesTitle: '题目档案',
  },
  'debug-trace': {
    label: '纠错 · 追踪用户代码',
    kind: 'bars',
    viz: { tag: '你的代码', hint: '每根柱子变色 = 你的代码写了一次；结果不一致的位置标红', aux: false },
    legend: [
      { key: 'write', label: '代码写入的位置' },
      { key: 'cmp', label: '与预期不一致' },
    ],
    data: { sizes: [6, 8, 10], defaultSize: 8, maxValue: 100, seed: 0, counterLabels: { compare: '读取', write: '写入' } },
    structure: null,
    notesTitle: '问题定位',
    makeData: randomNumbers,
  },
}

export function templateOf(name) {
  return TEMPLATES[name] || null
}

/** 卡片：支持字符串（只有标题）、[标题, 正文]、{title, body}。 */
function normalizeCards(cards) {
  if (!cards || !cards.length) return []
  const out = []
  for (const card of cards) {
    if (typeof card === 'string') out.push({ title: card, body: '' })
    else if (Array.isArray(card)) out.push({ title: card[0] || '', body: card[1] || '' })
    else if (card && typeof card === 'object') out.push({ title: card.title || '', body: card.body || '' })
  }
  return out
}

/** 表格：支持 [指标, 结论, 说明] 或 {metric, result, detail}。 */
function normalizeNotes(rows) {
  if (!rows || !rows.length) return []
  const out = []
  for (const row of rows) {
    if (Array.isArray(row)) out.push({ metric: row[0] || '', result: row[1] || '', detail: row[2] || '' })
    else if (row && typeof row === 'object') {
      out.push({ metric: row.metric || row[0] || '', result: row.result || row[1] || '', detail: row.detail || row[2] || '' })
    }
  }
  return out
}

/**
 * 把精简 spec 补全成完整 lesson。
 * spec 里省略的字段全部取模板默认值；模型只需要写「这个算法特有的那几句话」。
 */
export function fillLesson(spec, template) {
  const t = template || TEMPLATES['sort-bars']
  const lesson = {
    title: spec.title || '未命名算法',
    subtitle: spec.subtitle || '',
    tagline: spec.tagline || '',
    introHtml: spec.intro || '',
    concept: normalizeCards(spec.cards),
    viz: Object.assign({ kind: t.kind }, t.viz, spec.viz || {}),
    legend: spec.legend || t.legend,
    data: Object.assign({}, t.data, spec.data || {}),
    structure: spec.structure !== undefined ? spec.structure : t.structure,
    notes: {
      title: spec.notesTitle || t.notesTitle || '复杂度与性质',
      table: normalizeNotes(spec.notes),
    },
  }
  if (spec.pseudocode) lesson.notes.pseudocode = spec.pseudocode
  if (spec.codeTitle) lesson.codeTitle = spec.codeTitle
  if (spec.codeNote) lesson.codeNote = spec.codeNote
  if (Array.isArray(spec.samples) && spec.samples.length) lesson.samples = spec.samples
  if (spec.diag) lesson.diag = spec.diag
  lesson.detailMode = spec.detail === 'detailed' ? 'detailed' : 'simple'
  return lesson
}

/** 步骤：字符串可用「正文||补充说明」的紧凑写法。 */
export function normalizeSteps(steps) {
  if (!steps || !steps.length) return []
  return steps.map((step) => {
    if (typeof step === 'string') {
      const parts = step.split('||')
      return { text: parts[0] ? parts[0].trim() : '', detail: parts[1] ? parts[1].trim() : '' }
    }
    return { text: step.text || '', detail: step.detail || '' }
  })
}
