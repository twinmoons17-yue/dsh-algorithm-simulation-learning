// 追踪核心：把「用户自己写的函数」原样跑一遍，用 Proxy 捕获它对数组的每一次写。
// 这个函数会被 String() 序列化后注入页面，因此必须自包含（不引用任何外部变量）。

export function traceRun(source, initialValues, options) {
  var opts = options || {}
  var maxSteps = Number(opts.maxSteps) || 2000
  var expected = opts.expected || null
  var arr = initialValues.slice()
  var snapshots = []
  var counters = { compare: 0, write: 0 }
  var truncated = false
  var error = null
  var returned = null

  function snap(text, marks, type) {
    snapshots.push({
      values: arr.slice(),
      marks: marks || {},
      aux: null,
      auxMarks: {},
      cells: null,
      cellMarks: {},
      counters: { compare: counters.compare, write: counters.write },
      activeNode: null,
      doneNodes: [],
      text: text,
      detail: '',
      type: type || 'base',
      depth: 0,
    })
  }

  snap('开始：a = [' + arr.join(', ') + ']', {}, 'base')

  var fn = null
  try {
    fn = new Function('return (' + source + ')')()
    if (typeof fn !== 'function') throw new Error('源码求值后不是函数')
  } catch (e) {
    error = '代码无法解析：' + (e && e.message ? e.message : String(e))
  }

  if (fn) {
    var proxy = new Proxy(arr, {
      get: function (target, prop) {
        if (typeof prop === 'string' && /^[0-9]+$/.test(prop)) {
          counters.compare += 1
          if (counters.compare > maxSteps * 50) {
            truncated = true
            throw new Error('__TRACE_STEP_LIMIT__')
          }
        }
        return target[prop]
      },
      set: function (target, prop, value) {
        if (typeof prop === 'string' && /^[0-9]+$/.test(prop)) {
          if (snapshots.length >= maxSteps) {
            truncated = true
            throw new Error('__TRACE_STEP_LIMIT__')
          }
          var index = Number(prop)
          var before = target[index]
          target[index] = value
          counters.write += 1
          var marks = {}
          marks[index] = 'write'
          snap('a[' + index + '] = ' + value + '（原 ' + before + '）', marks, 'write')
          return true
        }
        target[prop] = value
        return true
      },
    })

    try {
      returned = fn(proxy)
    } catch (e) {
      if (!truncated) error = e && e.message ? e.message : String(e)
    }
  }

  if (Array.isArray(returned)) {
    arr = returned.slice()
  }

  var firstMismatch = null
  var mismatchMarks = {}
  if (expected) {
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] !== expected[i]) {
        mismatchMarks[i] = 'cmp'
        if (!firstMismatch) firstMismatch = { index: i, expected: expected[i], actual: arr[i] }
      }
    }
  }

  var tail = '执行结束：a = [' + arr.join(', ') + ']'
  if (error) tail = '执行出错：' + error
  else if (truncated) tail = '执行被截断：写了 ' + counters.write + ' 次还没结束（疑似死循环）'
  else if (counters.write === 0) tail += ' —— 注意：一次都没有修改过数组'
  else if (firstMismatch) tail += ' —— 与预期不一致，红色标出'
  else tail += ' —— 与预期一致 ✅'

  snap(tail, mismatchMarks, 'merged')

  return {
    snapshots: snapshots,
    finalValues: arr.slice(),
    counters: counters,
    writes: counters.write,
    truncated: truncated,
    error: error,
    firstMismatch: firstMismatch,
  }
}
