// 精简 spec → 完整模块。目标：模型只写「这个算法特有的那几句话」，
// 视图、图例、规模、表格骨架、数据生成器全部由模板补全。
import { fillLesson, normalizeSteps, templateOf, TEMPLATES } from './templates.js'
import { getAlgorithm, catalogLine } from '../algorithms/index.js'
import { hasPreset, loadPresetSpec } from './presets.js'

function shortHash(text) {
  let hash = 0
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0
  return hash.toString(36)
}

function makeId(spec) {
  if (spec.id) return String(spec.id)
  const ascii = String(spec.title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (ascii.length >= 2) return ascii
  const prefix = spec.template || spec.algorithm || spec.lang || 'lesson'
  return String(prefix).replace(/[^\w-]+/g, '-') + '-' + shortHash(String(spec.title || '') + String(spec.algorithm || spec.lang || ''))
}

function evalSource(source, label) {
  let fn
  try {
    fn = new Function('return (' + source + ')')()
  } catch (err) {
    throw new Error((label || '源码') + '解析失败：' + (err && err.message ? err.message : String(err)))
  }
  if (typeof fn !== 'function') throw new Error((label || '源码') + '求值后不是函数')
  return fn
}

function mergeLesson(base, spec) {
  const lesson = Object.assign({}, base)
  if (spec.title) lesson.title = spec.title
  if (spec.subtitle) lesson.subtitle = spec.subtitle
  if (spec.tagline) lesson.tagline = spec.tagline
  if (spec.intro) lesson.introHtml = spec.intro
  if (Array.isArray(spec.cards)) {
    lesson.concept = spec.cards.map((card) =>
      typeof card === 'string'
        ? { title: card, body: '' }
        : Array.isArray(card)
          ? { title: card[0] || '', body: card[1] || '' }
          : { title: (card && card.title) || '', body: (card && card.body) || '' }
    )
  }
  if (Array.isArray(spec.notes)) {
    lesson.notes = Object.assign({}, lesson.notes, {
      table: spec.notes.map((row) =>
        Array.isArray(row)
          ? { metric: row[0] || '', result: row[1] || '', detail: row[2] || '' }
          : { metric: (row && row.metric) || '', result: (row && row.result) || '', detail: (row && row.detail) || '' }
      ),
    })
  }
  if (spec.pseudocode) {
    lesson.notes = Object.assign({}, lesson.notes, { pseudocode: spec.pseudocode })
  }
  if (spec.codeTitle) lesson.codeTitle = spec.codeTitle
  if (spec.codeNote) lesson.codeNote = spec.codeNote
  if (Array.isArray(spec.samples) && spec.samples.length) lesson.samples = spec.samples
  if (spec.viz) lesson.viz = Object.assign({}, lesson.viz, spec.viz)
  if (spec.data) lesson.data = Object.assign({}, lesson.data, spec.data)
  if (spec.structure !== undefined) lesson.structure = spec.structure
  if (spec.diag) lesson.diag = spec.diag
  if (spec.detail) lesson.detailMode = spec.detail === 'detailed' ? 'detailed' : 'simple'
  return lesson
}

/** 内置算法：零内容成本，spec 里只写 algorithm 一个字段就够。 */
function fromBuiltin(spec) {
  const mod = getAlgorithm(spec.algorithm)
  if (!mod) {
    if (hasPreset(spec.algorithm)) {
      const saved = loadPresetSpec(spec.algorithm)
      if (saved) {
        if (saved.algorithm && saved.algorithm === spec.algorithm) {
          throw new Error('预设 ' + spec.algorithm + ' 引用了自身，无法解析')
        }
        const merged = Object.assign({}, saved)
        for (const key of ['title', 'subtitle', 'tagline', 'intro', 'cards', 'notes', 'pseudocode', 'template', 'steps', 'code', 'lang', 'tracer', 'expect', 'diag', 'id', 'viz', 'data']) {
          if (spec[key] !== undefined) merged[key] = spec[key]
        }
        return buildFromSpec(merged)
      }
    }
    throw new Error('未知内置算法：' + spec.algorithm + '。可用：' + catalogLine())
  }
  const touched = ['title', 'subtitle', 'tagline', 'intro', 'cards', 'notes', 'pseudocode', 'viz', 'data', 'structure', 'diag', 'codeTitle', 'codeNote', 'detail']
  const hasOverride = touched.some((key) => spec[key] !== undefined)
  if (!hasOverride) return mod
  return Object.assign({}, mod, { lesson: mergeLesson(mod.lesson, spec) })
}

/** 手写步骤：题目理解 / 推理过程。 */
function fromSteps(spec) {
  const template = templateOf(spec.template) || TEMPLATES['panel-steps']
  const lesson = fillLesson(spec, template)
  const steps = normalizeSteps(spec.steps)
  if (!steps.length) throw new Error('steps 为空')
  return {
    meta: {
      id: makeId(spec),
      name: spec.title || '讲解',
      subtitle: spec.subtitle || '',
      aliases: [],
      category: 'concept',
      viz: lesson.viz.kind,
      expect: 'custom',
    },
    lesson,
    steps,
    params: spec.params || {},
  }
}

/** 用户代码提示：JS 直接追踪；其他语言由模型提供等价 JS 追踪器。 */
function fromUserCode(spec) {
  const lang = String(spec.lang || 'js').toLowerCase()
  const template = templateOf(spec.template) || TEMPLATES['debug-trace']
  const diag = spec.diag || { expect: spec.expect || 'sorted-asc', hint: spec.diagHint || '用你的代码真实跑一遍，看它到底做了什么' }
  const lesson = fillLesson(Object.assign({}, spec, { diag }), template)
  const meta = {
    id: makeId(spec),
    name: spec.title || '纠错',
    subtitle: spec.subtitle || '',
    aliases: [],
    category: 'debug',
    viz: lesson.viz.kind,
    expect: 'debug',
  }

  if (lang === 'js') {
    return {
      meta,
      lesson,
      trace: { source: spec.code, maxSteps: Number(spec.maxSteps) || 2000 },
      makeData: spec.makeData || template.makeData,
    }
  }

  if (!spec.tracer) {
    throw new Error(
      '语言 ' + lang + ' 无法直接在浏览器执行：请把用户代码等价转写成 tracer（run(input, rec) 的 JS 源码），并保留同样的 bug；code 字段仍放用户原文用于展示。'
    )
  }
  const run = evalSource(spec.tracer, 'tracer')
  const withNote = Object.assign({}, lesson, {
    codeTitle: spec.codeTitle || '你的代码（原语言）',
    codeNote: spec.codeNote || '上面是用户原文；下面是等价转写后的 JS 追踪器，保留同样的缺陷以便逐步观察。',
  })
  return { meta, lesson: withNote, makeData: spec.makeData || template.makeData, run }
}

/** 模型直接给追踪器（不展示用户原文）。 */
function fromTracer(spec) {
  const template = templateOf(spec.template) || TEMPLATES['sort-bars']
  const lesson = fillLesson(Object.assign({}, spec, { diag: spec.diag || null }), template)
  const run = evalSource(spec.tracer, 'tracer')
  return {
    meta: {
      id: makeId(spec),
      name: spec.title || '自定义算法',
      subtitle: spec.subtitle || '',
      aliases: [],
      category: 'custom',
      viz: lesson.viz.kind,
      expect: spec.expect || 'custom',
    },
    lesson,
    makeData: spec.makeData ? evalSource(spec.makeData, 'makeData') : template.makeData,
    run,
  }
}

/**
 * 入口：把精简 spec 变成可交给 buildPage 的模块。
 * 优先级：内置算法 > 手写步骤 > 用户代码 > 追踪器源码。
 */
export function buildFromSpec(spec) {
  if (!spec || typeof spec !== 'object') throw new Error('spec 为空')
  if (spec.algorithm) return fromBuiltin(spec)
  if (Array.isArray(spec.steps) && spec.steps.length) return fromSteps(spec)
  if (spec.code) return fromUserCode(spec)
  if (spec.tracer) return fromTracer(spec)
  throw new Error('spec 需要提供 algorithm（内置）、steps（手写步骤）、code（用户代码）或 tracer（追踪器源码）之一')
}
