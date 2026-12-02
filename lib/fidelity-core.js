// 保真核心：把 merge-sort.html 的原始生成/重放逻辑（不依赖 DOM）实现一遍，
// 用于与新版快照协议逐帧比对「主数组高亮 + 缓冲区状态」。
import { runOnce } from './validate.js'
import * as mergeSort from '../algorithms/merge-sort.js'

/** 原版 generate()：产出一份完整操作日志（字段与 merge-sort.html 一致）。 */
function buildOriginalLog(base) {
  const n = base.length
  const a = base.slice()
  const aux = new Array(n).fill(null)
  const log = []

  function push(op) {
    log.push(op)
  }

  function msort(lo, hi, depth) {
    if (hi - lo <= 1) {
      push({ type: 'base', lo, hi, depth })
      return
    }
    const mid = (lo + hi) >> 1
    push({ type: 'split', lo, hi, mid, depth })
    msort(lo, mid, depth + 1)
    msort(mid, hi, depth + 1)

    for (let k = lo; k < hi; k += 1) aux[k] = a[k]
    push({ type: 'copy', lo, hi, depth })

    let i = lo
    let j = mid
    let k = lo
    while (i < mid && j < hi) {
      push({ type: 'compare', lo, hi, i, j, k, depth })
      if (aux[i] <= aux[j]) {
        push({ type: 'write', lo, hi, k, from: i, value: aux[i], depth })
        a[k] = aux[i]
        k += 1
        i += 1
      } else {
        push({ type: 'write', lo, hi, k, from: j, value: aux[j], depth })
        a[k] = aux[j]
        k += 1
        j += 1
      }
    }
    while (i < mid) {
      push({ type: 'write', lo, hi, k, from: i, value: aux[i], depth })
      a[k] = aux[i]
      k += 1
      i += 1
    }
    while (j < hi) {
      push({ type: 'write', lo, hi, k, from: j, value: aux[j], depth })
      a[k] = aux[j]
      k += 1
      j += 1
    }
    push({ type: 'merged', lo, hi, depth })
  }

  msort(0, n, 0)
  return log
}

/** 原版 applyUpTo(idx) 的重放部分：只算 phases 与缓冲区状态。 */
function replayOriginal(base, log, idx) {
  const n = base.length
  let values = base.slice()
  const buffer = new Array(n).fill(null)
  const bufState = new Array(n).fill(null)
  const splitStack = []
  const sorted = []
  let cur = null

  for (let t = 0; t <= idx; t += 1) {
    const op = log[t]
    cur = op
    if (op.type === 'split') splitStack.push(op)
    else if (op.type === 'base') sorted.push([op.lo, op.hi])
    else if (op.type === 'copy') {
      for (let k1 = op.lo; k1 < op.hi; k1 += 1) {
        buffer[k1] = values[k1]
        bufState[k1] = 'ready'
      }
    } else if (op.type === 'compare') {
      bufState[op.i] = 'cmp'
      bufState[op.j] = 'cmp'
    } else if (op.type === 'write') {
      values[op.k] = op.value
      bufState[op.from] = 'used'
      for (let k2 = op.lo; k2 < op.hi; k2 += 1) {
        if (bufState[k2] === 'cmp' && k2 !== op.from) bufState[k2] = 'ready'
      }
    } else if (op.type === 'merged') {
      splitStack.pop()
      sorted.push([op.lo, op.hi])
      for (let k3 = op.lo; k3 < op.hi; k3 += 1) {
        buffer[k3] = null
        bufState[k3] = null
      }
    }
  }

  function inSorted(i) {
    for (const range of sorted) {
      if (i >= range[0] && i < range[1]) return true
    }
    return false
  }

  const phases = []
  for (let i = 0; i < n; i += 1) {
    let p = 'idle'
    if (cur && cur.type === 'write' && cur.k === i) p = 'write'
    else if (inSorted(i)) p = 'sorted'
    else if (splitStack.length) {
      const top = splitStack[splitStack.length - 1]
      if (i >= top.lo && i < top.hi) p = 'active'
      else {
        for (let s = 0; s < splitStack.length; s += 1) {
          if (i >= splitStack[s].lo && i < splitStack[s].hi) {
            p = 'sub'
            break
          }
        }
      }
    }
    phases.push(p)
  }

  return { phases, bufState: bufState.slice() }
}

const CASES = [
  { name: 'n=6 逆序', values: [6, 5, 4, 3, 2, 1] },
  { name: 'n=8 乱序', values: [5, 3, 8, 1, 9, 2, 7, 4] },
  { name: 'n=10 随机', values: [42, 17, 93, 8, 56, 31, 77, 24, 61, 15] },
]

export function checkPhases() {
  const lines = []
  const failures = []

  for (const testCase of CASES) {
    const base = testCase.values
    const log = buildOriginalLog(base)
    const run = runOnce(mergeSort, { values: base })
    const snaps = run.snapshots

    if (snaps.length !== log.length + 1) {
      failures.push(`${testCase.name}: 步数不一致（新 ${snaps.length} vs 原 ${log.length} + 1 收尾）`)
    }

    let phaseMismatch = 0
    let bufMismatch = 0
    const limit = Math.min(log.length, snaps.length)

    for (let idx = 0; idx < limit; idx += 1) {
      const original = replayOriginal(base, log, idx)
      const snap = snaps[idx]

      for (let i = 0; i < base.length; i += 1) {
        const mine = snap.marks[i] || 'idle'
        if (mine !== original.phases[i]) {
          phaseMismatch += 1
          if (phaseMismatch === 1) {
            failures.push(`${testCase.name}: 第 ${idx} 步 索引 ${i} 高亮 新=${mine} 原=${original.phases[i]}`)
          }
        }
        const myBuf = snap.auxMarks[i] || null
        if (myBuf !== original.bufState[i]) {
          bufMismatch += 1
          if (bufMismatch === 1) {
            failures.push(`${testCase.name}: 第 ${idx} 步 缓冲区 ${i} 新=${myBuf} 原=${original.bufState[i]}`)
          }
        }
      }
    }

    const last = snaps[snaps.length - 1]
    const sortedOk = last.values.every((v, i, arr) => i === 0 || arr[i - 1] <= v)

    lines.push(
      `${testCase.name}：原 ${log.length} 步 / 新 ${snaps.length} 步（含收尾）· 高亮差异 ${phaseMismatch} · 缓冲区差异 ${bufMismatch} · 末态升序 ${sortedOk ? '✓' : '✗'}`
    )
  }

  return { cases: lines, failures }
}
