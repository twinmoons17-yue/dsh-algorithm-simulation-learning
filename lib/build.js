// 把「算法模块 / 手写步骤 + 教学文案」装配成一个零依赖的单文件 HTML。
// 页面 = 视觉壳(shell.html) + 通用运行时(runtime.js) + 内嵌 LESSON/ALGORITHM。
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { traceRun } from './trace-core.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SHELL = readFileSync(join(ROOT, 'template', 'shell.html'), 'utf8')
const RUNTIME = readFileSync(join(ROOT, 'template', 'runtime.js'), 'utf8')

const RICH_TAGS = 'strong|em|code|br'

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 允许极少量行内标签的富文本；其余一律转义。 */
function rich(value) {
  const escaped = esc(value)
  const tagRe = new RegExp(`&lt;(\\/?)(${RICH_TAGS})(\\s*\\/?)&gt;`, 'g')
  return escaped.replace(tagRe, '<$1$2$3>')
}

/** 嵌进 <script> 的 JSON：转义 < 与行分隔符，避免提前闭合脚本。 */
function scriptJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

function isSteps(alg) {
  return Array.isArray(alg.steps) && alg.steps.length > 0
}

function isTrace(alg) {
  return !!(alg.trace && typeof alg.trace.source === 'string' && alg.trace.source.trim())
}

function checkAlgorithm(alg) {
  const missing = []
  if (!alg || typeof alg !== 'object') throw new Error('算法模块为空')
  if (!alg.meta || !alg.meta.id) missing.push('meta.id')
  if (!alg.meta || !alg.meta.name) missing.push('meta.name')
  if (!alg.lesson || !alg.lesson.title) missing.push('lesson.title')
  if (isTrace(alg)) {
    if (typeof alg.makeData !== 'function') missing.push('makeData()')
    if (!alg.trace.source) missing.push('trace.source')
  } else if (isSteps(alg)) {
    alg.steps.forEach((step, index) => {
      if (!step || typeof step.text !== 'string' || !step.text.trim()) {
        missing.push(`steps[${index}].text`)
      }
    })
  } else {
    if (typeof alg.makeData !== 'function') missing.push('makeData()')
    if (typeof alg.run !== 'function') missing.push('run()')
  }
  if (missing.length) throw new Error('算法模块缺少：' + missing.slice(0, 6).join('、'))
}

function viewBlock(kind, viz) {
  if (kind === 'cells') return '    <div id="cellWrap" class="cells-wrap"></div>'
  if (kind === 'panes') return '    <div id="panesWrap" class="panes-wrap"></div>'
  if (kind === 'chain') return '    <div id="chainWrap" class="chain-wrap"></div>'
  if (kind === 'panel') {
    return `    <div class="panel-box">
      <div id="panelStepNo" class="panel-stepno"></div>
      <div id="panelText" class="panel-text"></div>
      <div id="panelDetail" class="panel-detail"></div>
    </div>`
  }
  const aux = viz.aux ? '    <div id="bufRow" class="buf-row"></div>\n' : ''
  return aux + '    <div id="barRow" class="bar-row"></div>\n    <div id="idxRow" class="idx-row"></div>'
}

export function buildPage(alg) {
  checkAlgorithm(alg)
  const lesson = alg.lesson
  const viz = lesson.viz || {}
  const kind = viz.kind || 'bars'
  const data = lesson.data || {}
  const sizes = data.sizes && data.sizes.length ? data.sizes : [8, 10, 12, 16]
  const defaultSize = Number(data.defaultSize) || sizes[0]
  const notes = lesson.notes || {}
  const vary = data.vary !== false && !isSteps(alg)

  const stepCards = (lesson.concept || [])
    .map(
      (item, index) => `    <div class="step">
      <div class="num">${index + 1}</div>
      <h3>${esc(item.title)}</h3>
      ${item.body ? `<p>${rich(item.body)}</p>` : ''}
    </div>`
    )
    .join('\n')

  const stepsSection = lesson.concept && lesson.concept.length
    ? `  <section class="steps">\n${stepCards}\n  </section>\n`
    : ''

  const legend = (lesson.legend || [])
    .map((item) => `<span><i class="sw ${esc(item.key)}"></i>${esc(item.label)}</span>`)
    .join('')

  const sizeOptions = sizes
    .map((size) => `<option value="${esc(size)}"${Number(size) === defaultSize ? ' selected' : ''}>${esc(size)}</option>`)
    .join('\n          ')

  const varyControls = vary
    ? `
      <button id="shuffleBtn">🎲 换一组</button>
      <label class="ctl">规模
        <select id="size">
          ${sizeOptions}
        </select>
      </label>`
    : ''

  const structureCard = lesson.structure
    ? `    <div class="card">
      <div class="card-title">${esc(lesson.structure.title || '结构视图')} <span class="muted">${esc(lesson.structure.hint || '')}</span></div>
      <div id="tree" class="tree"></div>
    </div>`
    : ''

  const tableRows = (notes.table || [])
    .map((row) => `      <tr><td>${esc(row.metric)}</td><td>${rich(row.result)}</td><td>${rich(row.detail)}</td></tr>`)
    .join('\n')

  const codeText = notes.pseudocode || (isTrace(alg) ? alg.trace.source : '')
  const codeTitle = lesson.codeTitle ? `    <div class="card-title">${esc(lesson.codeTitle)}</div>\n` : ''
  const codeNote = lesson.codeNote ? `    <div class="code-note">${rich(lesson.codeNote)}</div>\n` : ''
  const samples = Array.isArray(lesson.samples) ? lesson.samples.filter((s) => s && s.code) : []
  const codeBlock = samples.length
    ? `${lesson.codeTitle ? '' : '    <div class="card-title">参考实现 <span class="muted">' + esc(samples.map((s) => s.lang).join(' / ')) + '</span></div>\n'}${codeNote}    <div class="code-tabs" id="codeTabs">
${samples
  .map(
    (sample, index) =>
      `      <button class="code-tab${index === 0 ? ' active' : ''}" data-lang="${esc(sample.lang)}">${esc(sample.lang)}</button>`
  )
  .join('\n')}
    </div>
${samples
  .map(
    (sample, index) =>
      `    <pre class="code" data-lang="${esc(sample.lang)}"${index === 0 ? '' : ' hidden'}>${esc(sample.code)}</pre>`
  )
  .join('\n')}
`
    : codeText
      ? `${codeTitle}${codeNote}    <pre class="code">${esc(codeText)}</pre>\n`
      : ''

  const notesHtml = `    <div class="card-title">${esc(notes.title || '复杂度与性质')}</div>
    <table>
      <tr><th>指标</th><th>结论</th><th>说明</th></tr>
${tableRows}
    </table>
${codeBlock}`

  const diagCard = lesson.diag
    ? `  <section class="card diag-card">
    <div class="card-title">诊断 <span class="muted">${esc(lesson.diag.hint || '用你的代码真实跑一遍，看它到底做了什么')}</span></div>
    <div id="diag" class="diag"></div>
  </section>
`
    : ''

  const algorithmJs = isTrace(alg)
    ? `{ trace: ${scriptJson({ source: alg.trace.source, maxSteps: alg.trace.maxSteps || 2000 })}, traceRun: ${String(traceRun)}, makeData: ${String(alg.makeData)} }`
    : isSteps(alg)
      ? `{ steps: ${scriptJson(alg.steps)}, params: ${scriptJson(alg.params || {})} }`
      : `{\n  makeData: ${String(alg.makeData)},\n  run: ${String(alg.run)}\n}`

  const tokens = {
    TITLE: esc(lesson.title + (lesson.tagline ? ' · ' + lesson.tagline : '')),
    HERO_TITLE: esc(lesson.title),
    HERO_SUBTITLE: esc(lesson.subtitle || ''),
    INTRO_HTML: rich(lesson.introHtml),
    STEPS_SECTION: stepsSection,
    VIZ_TAG: esc(viz.tag || ''),
    VIZ_HINT: esc(viz.hint || ''),
    LEGEND: legend,
    VIEW_BLOCK: viewBlock(kind, viz),
    VARY_CONTROLS: varyControls,
    STRUCTURE_CARD: structureCard,
    DIAG_CARD: diagCard,
    NOTES_HTML: notesHtml,
    BODY_CLASS: (lesson.structure ? 'has-structure' : 'no-structure') + (lesson.detailMode === 'detailed' ? ' detailed' : ''),
    LESSON_JSON: scriptJson({ meta: alg.meta, lesson }),
    ALGORITHM_JS: algorithmJs,
    RUNTIME_JS: RUNTIME,
  }

  let html = SHELL
  for (const [key, value] of Object.entries(tokens)) {
    html = html.split(`{{${key}}}`).join(value)
  }

  const leftover = html.match(/\{\{[A-Z_]+\}\}/g)
  if (leftover) throw new Error('存在未替换的占位符：' + [...new Set(leftover)].join('、'))

  return html
}

/** 静态自检：确认产物是自包含单文件。 */
export function auditPage(html) {
  const problems = []
  if (/https?:\/\//i.test(html)) problems.push('包含外链 http(s) 引用')
  if (/<link\b/i.test(html)) problems.push('包含 <link> 外部资源')
  if (/<img\b/i.test(html)) problems.push('包含 <img> 外部图片')
  if (/\beval\s*\(/.test(html)) problems.push('包含 eval(')
  if (/document\.write/.test(html)) problems.push('包含 document.write')
  if (!/__ALGORITHM__/.test(html)) problems.push('缺少算法注入')
  if (!/__LESSON__/.test(html)) problems.push('缺少教学数据注入')
  return problems
}
