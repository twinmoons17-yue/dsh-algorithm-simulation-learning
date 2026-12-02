// 算法执行与不变量校验（Node 侧）。与页面运行时使用同一套快照协议。
// 支持两种驱动：steps（手写快照）与 algo（执行 run）。
// 可选 verify(result, input)：算法自报的独立校验，只在本文件里跑，不会被嵌进页面。

const MAX_STEPS = 5000
const MAX_STEP_TEXT = 200
const MAX_STEPS_MODE = 400

import { traceRun } from './trace-core.js'

export function seededRng(seed) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const nullableArray = (n) => Array.from({ length: n }, () => null)
const clampText = (value) => String(value == null ? '' : value)

function copyMarks(src) {
  const out = {}
  if (!src) return out
  for (const key of Object.keys(src)) out[key] = src[key]
  return out
}

export function clone2D(grid) {
  if (!grid) return null
  return grid.map((row) => row.slice())
}

export function clonePanes(panes) {
  if (!panes) return null
  return panes.map((pane) => ({
    title: (pane && pane.title) || '',
    items: ((pane && pane.items) || []).map((item) => ({ text: (item && item.text) != null ? item.text : '', mark: (item && item.mark) || '' })),
  }))
}

export function cloneChain(chain) {
  if (!chain) return null
  return {
    nodes: (chain.nodes || []).map((node) => ({ value: node && node.value, mark: (node && node.mark) || '' })),
    edges: (chain.edges || []).slice(),
    pointers: (chain.pointers || []).map((p) => ({ index: p.index, label: p.label })),
  }
}

export function normalizeStep(step) {
  const s = step || {}
  return {
    values: s.values ? s.values.slice() : null,
    marks: copyMarks(s.marks),
    aux: s.aux ? s.aux.slice() : null,
    auxMarks: copyMarks(s.auxMarks),
    cells: clone2D(s.cells),
    cellMarks: copyMarks(s.cellMarks),
    counters: s.counters || { compare: 0, write: 0 },
    activeNode: s.activeNode || null,
    doneNodes: s.doneNodes ? s.doneNodes.slice() : [],
    text: clampText(s.text),
    detail: clampText(s.detail),
    type: s.type || '',
    depth: s.depth || 0,
  }
}

/** 用页面同款协议执行一次算法（或直接展开手写步骤）。 */
export function runOnce(alg, options = {}) {
  if (Array.isArray(alg.steps) && alg.steps.length) {
    const snapshots = alg.steps.map((step) => normalizeStep(step))
    const first = snapshots[0] || {}
    return {
      mode: 'steps',
      snapshots,
      structure: alg.structure || null,
      values: first.values ? first.values.slice() : [],
      cells: clone2D(first.cells),
      params: alg.params || {},
      result: null,
      error: null,
      hasAux: false,
    }
  }

  const size = Number(options.size) || 10
  const rng = options.seed ? seededRng(options.seed) : Math.random

  if (alg.trace && typeof alg.trace.source === 'string' && alg.trace.source.trim()) {
    const packed = options.values
      ? { values: options.values, params: options.params || {} }
      : (alg.makeData ? alg.makeData(size, rng) : null) || {}
    const values = (packed.values || []).slice()
    const expected = alg.lesson && alg.lesson.diag && alg.lesson.diag.expect === 'sorted-asc'
      ? values.slice().sort((a, b) => a - b)
      : null
    const out = traceRun(alg.trace.source, values, {
      maxSteps: alg.trace.maxSteps || 2000,
      expected,
    })
    return {
      mode: 'trace',
      snapshots: out.snapshots,
      structure: null,
      values,
      cells: null,
      params: packed.params || {},
      result: { finalValues: out.finalValues, firstMismatch: out.firstMismatch },
      error: out.error,
      hasAux: false,
      trace: out,
    }
  }

  const hasAux = options.hasAux != null ? !!options.hasAux : !!(alg.lesson && alg.lesson.viz && alg.lesson.viz.aux)

  const packed = options.values
    ? { values: options.values, cells: options.cells, params: options.params || {} }
    : alg.makeData(size, rng) || {}
  const values = packed.values ? packed.values.slice() : []
  const cells = packed.cells ? clone2D(packed.cells) : null
  const params = packed.params || {}
  const panes = packed.panes ? clonePanes(packed.panes) : null
  const chain = packed.chain ? cloneChain(packed.chain) : null

  const view = {
    values: values.slice(),
    marks: {},
    aux: hasAux ? nullableArray(values.length) : null,
    auxMarks: {},
    cells: clone2D(cells),
    cellMarks: {},
    panes: clonePanes(panes),
    chain: cloneChain(chain),
    counters: { compare: 0, write: 0 },
    activeNode: null,
    doneNodes: [],
  }

  const snapshots = []
  const structure = { value: null }
  const rec = {
    state: view,
    set structure(node) {
      structure.value = node
    },
    get structure() {
      return structure.value
    },
    emit(text, opts) {
      if (snapshots.length >= MAX_STEPS) {
        throw new Error('快照步数超过上限 ' + MAX_STEPS + '，可能存在死循环')
      }
      const extra = opts || {}
      snapshots.push({
        values: view.values ? view.values.slice() : null,
        marks: copyMarks(view.marks),
        aux: view.aux ? view.aux.slice() : null,
        auxMarks: copyMarks(view.auxMarks),
        cells: view.cells ? clone2D(view.cells) : null,
        cellMarks: copyMarks(view.cellMarks),
        panes: clonePanes(view.panes),
        chain: cloneChain(view.chain),
        counters: { compare: view.counters.compare, write: view.counters.write },
        activeNode: view.activeNode || null,
        doneNodes: (view.doneNodes || []).slice(),
        text: clampText(text),
        detail: clampText(extra.detail),
        type: extra.type || '',
        depth: extra.depth || 0,
      })
      return view
    },
  }

  let raw
  let error = null
  try {
    raw = alg.run({ values: values.slice(), cells: clone2D(cells), panes: clonePanes(panes), chain: cloneChain(chain), params }, rec)
  } catch (err) {
    error = err && err.message ? err.message : String(err)
  }

  const result = raw && typeof raw === 'object' && 'result' in raw ? raw.result : raw
  return {
    mode: 'algo',
    snapshots,
    structure: structure.value,
    values,
    cells,
    params,
    panes,
    chain,
    result,
    error,
    hasAux,
  }
}

function isSortedAsc(list) {
  for (let i = 1; i < list.length; i += 1) if (!(list[i - 1] <= list[i])) return false
  return true
}

function sameMultiset(a, b) {
  if (a.length !== b.length) return false
  const left = [...a].sort((x, y) => x - y)
  const right = [...b].sort((x, y) => x - y)
  return left.every((value, index) => value === right[index])
}

function gridShape(grid) {
  if (!grid || !grid.length) return { rows: 0, cols: 0, rectangular: true }
  const cols = grid[0].length
  return { rows: grid.length, cols, rectangular: grid.every((row) => row.length === cols) }
}

/** 按 meta.expect、快照结构与算法自带的 verify 做断言。 */
export function checkRun(alg, run, options = {}) {
  const problems = []
  const expect = (alg.meta && alg.meta.expect) || ''

  if (run.error && expect !== 'debug') problems.push('执行抛错：' + run.error)
  if (!run.snapshots.length) problems.push('没有产生任何快照')

  const n = run.values ? run.values.length : 0
  const last = run.snapshots[run.snapshots.length - 1]
  const finalValues = last && last.values ? last.values : run.values || []

  if (expect === 'sorted-asc') {
    if (!isSortedAsc(finalValues)) problems.push('最终数组不是升序：' + finalValues.join(','))
    if (!sameMultiset(finalValues, run.values || [])) problems.push('元素集合发生漂移（丢数或多数）')
  }

  if (expect === 'search') {
    const out = run.result || {}
    const target = run.params ? run.params.target : undefined
    if (out.found) {
      if (!Number.isInteger(out.index) || out.index < 0 || out.index >= finalValues.length) {
        problems.push('命中下标越界：' + out.index)
      } else if (finalValues[out.index] !== target) {
        problems.push('命中位置的值与 target 不一致')
      }
    } else if (target != null && finalValues.includes(target)) {
      problems.push('报告未找到，但数组里确实存在 target = ' + target)
    }
  }

  const initialCells = run.cells
  if (initialCells) {
    const shape = gridShape(initialCells)
    if (!shape.rectangular) problems.push('初始 cells 不是矩形')
  }

  run.snapshots.forEach((snap, index) => {
    if (snap.values) {
      if (snap.values.length !== n) problems.push(`第 ${index} 步数组长度 ${snap.values.length} ≠ ${n}`)
      for (let i = 0; i < snap.values.length; i += 1) {
        if (!Number.isFinite(Number(snap.values[i]))) {
          problems.push(`第 ${index} 步 values[${i}] 不是有限数值`)
          break
        }
      }
      for (const key of Object.keys(snap.marks || {})) {
        const idx = Number(key)
        if (!Number.isInteger(idx) || idx < 0 || idx >= n) {
          problems.push(`第 ${index} 步 marks[${key}] 越界`)
          break
        }
      }
    }

    if (run.hasAux) {
      if (!snap.aux || snap.aux.length !== n) problems.push(`第 ${index} 步 aux 长度不是 ${n}`)
      for (const key of Object.keys(snap.auxMarks || {})) {
        const idx = Number(key)
        if (!Number.isInteger(idx) || idx < 0 || idx >= n) {
          problems.push(`第 ${index} 步 auxMarks[${key}] 越界`)
          break
        }
      }
    }

    if (snap.cells) {
      const shape = gridShape(snap.cells)
      if (!shape.rectangular) {
        problems.push(`第 ${index} 步 cells 不是矩形`)
      } else {
        for (let r = 0; r < shape.rows; r += 1) {
          for (let c = 0; c < shape.cols; c += 1) {
            const value = snap.cells[r][c]
            const ok = value === null || value === undefined || value === '' ||
              (typeof value === 'number' && Number.isFinite(value)) ||
              (typeof value === 'string' && value.length <= 12)
            if (!ok) {
              problems.push(`第 ${index} 步 cells[${r}][${c}] 非法：${String(value).slice(0, 20)}`)
              break
            }
          }
        }
      }
      for (const key of Object.keys(snap.cellMarks || {})) {
        const parts = String(key).split(',')
        const r = Number(parts[0])
        const c = Number(parts[1])
        const shape = gridShape(snap.cells)
        if (parts.length !== 2 || !Number.isInteger(r) || !Number.isInteger(c) ||
          r < 0 || c < 0 || r >= shape.rows || c >= shape.cols) {
          problems.push(`第 ${index} 步 cellMarks[${key}] 越界`)
          break
        }
      }
    }

    if (snap.panes) {
      snap.panes.forEach((pane, paneIndex) => {
        if (!Array.isArray(pane.items)) {
          problems.push(`第 ${index} 步 panes[${paneIndex}].items 不是数组`)
          return
        }
        pane.items.forEach((item) => {
          if (String(item.text == null ? '' : item.text).length > 80) {
            problems.push(`第 ${index} 步 panes[${paneIndex}] 有一行超过 80 字`)
          }
        })
      })
    }

    if (snap.chain) {
      if (!Array.isArray(snap.chain.nodes) || !snap.chain.nodes.length) {
        problems.push(`第 ${index} 步 chain.nodes 为空`)
      } else if ((snap.chain.edges || []).length !== snap.chain.nodes.length - 1) {
        problems.push(`第 ${index} 步 chain.edges 数量应为节点数减一`)
      }
      for (const pointer of snap.chain.pointers || []) {
        if (!Number.isInteger(pointer.index) || pointer.index < -1 || pointer.index >= snap.chain.nodes.length) {
          problems.push(`第 ${index} 步 chain 指针越界：${pointer.index}`)
          break
        }
      }
    }

    if (snap.text.length > MAX_STEP_TEXT) problems.push(`第 ${index} 步文案超过 ${MAX_STEP_TEXT} 字`)
  })

  if (run.mode === 'steps' && run.snapshots.length > MAX_STEPS_MODE) {
    problems.push(`手写步骤 ${run.snapshots.length} 步，超过上限 ${MAX_STEPS_MODE}`)
  }

  if (typeof alg.verify === 'function' && !run.error) {
    try {
      const verdict = alg.verify(run.result, {
        values: run.values,
        cells: run.cells,
        params: run.params,
        snapshots: run.snapshots,
      })
      if (verdict && verdict.ok === false) {
        problems.push('算法自检失败：' + (verdict.reason || '未说明原因'))
      }
    } catch (err) {
      problems.push('算法自检抛错：' + (err && err.message ? err.message : String(err)))
    }
  }

  if (options.maxSteps && run.snapshots.length > options.maxSteps) {
    problems.push(`步数 ${run.snapshots.length} 超过预期上限 ${options.maxSteps}`)
  }

  const lastCounters = last && last.counters ? last.counters : { compare: 0, write: 0 }
  return {
    ok: problems.length === 0,
    problems: problems.slice(0, 12),
    steps: run.snapshots.length,
    compares: lastCounters.compare,
    writes: lastCounters.write,
  }
}
