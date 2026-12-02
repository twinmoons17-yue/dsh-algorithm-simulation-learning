// 归并排序 · 黄金参照（对标 merge-sort.html）
// 三个导出都是「自包含」的：run / makeData 会被 String() 序列化进页面，
// 因此不能引用模块级变量，所有辅助函数都必须写在函数体内。

export const meta = {
  id: 'merge-sort',
  name: '归并排序',
  subtitle: 'Merge Sort',
  aliases: ['归并', '归并排序', 'merge sort', 'mergesort', 'merge-sort'],
  category: 'sort',
  viz: 'bars+aux',
  expect: 'sorted-asc',
}

export const lesson = {
  title: '归并排序',
  subtitle: 'Merge Sort',
  tagline: '分治与合并的可视化',
  introHtml: '思路就一句话：<strong>把数组对半切开，切到只剩一个元素（天然有序），再把两段有序的小数组“合并”成一段有序的大数组</strong>，一层层合回去，整个数组就有序了。这是分治（Divide & Conquer）最标准的落地。',
  concept: [
    {
      title: '分（Divide）',
      body: '取中点把区间切成左右两半，一直递归切到每段只剩 1 个元素。1 个元素不需要排序，这就是递归的出口。',
    },
    {
      title: '治（Conquer）',
      body: '左右两半各自递归地排好序。注意：递归只依赖“两段各自有序”这个前提，而不关心它们内部怎么排的，所以能一路收敛到长度为 1 的区间。',
    },
    {
      title: '合（Merge）',
      body: '两个有序段各看开头：谁小谁先写回结果，指针后移；某一段取完后，另一段剩下的整段直接接上。合并两个长度为 k 的有序段只需 k 次比较级别的线性扫描。',
    },
  ],
  viz: {
    tag: '缓冲区 aux',
    hint: '合并前先把两段复制到这里，再用双指针合并写回数组 a',
    aux: true,
  },
  legend: [
    { key: 'active', label: '当前区间' },
    { key: 'write', label: '写回位置' },
    { key: 'sorted', label: '已排好序' },
    { key: 'cmp', label: '正在比较' },
    { key: 'sub', label: '外层递归区间' },
  ],
  data: { sizes: [6, 8, 10, 12, 16], defaultSize: 10, maxValue: 100, seed: 0 },
  structure: { title: '递归树', hint: '当前处理的区间高亮，绿色 = 这段已经有序' },
  samples: [
    {
      lang: 'C',
      code: `void msort(int *a, int *tmp, int lo, int hi) {
    if (hi - lo <= 1) return;
    int mid = (lo + hi) / 2;
    msort(a, tmp, lo, mid);
    msort(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    for (int t = lo; t < hi; t++) a[t] = tmp[t];
}`,
    },
    {
      lang: 'C++',
      code: `void msort(vector<int>& a, vector<int>& tmp, int lo, int hi) {
    if (hi - lo <= 1) return;
    int mid = (lo + hi) / 2;
    msort(a, tmp, lo, mid);
    msort(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    copy(tmp.begin() + lo, tmp.begin() + hi, a.begin() + lo);
}`,
    },
    {
      lang: 'Java',
      code: `static void msort(int[] a, int[] tmp, int lo, int hi) {
    if (hi - lo <= 1) return;
    int mid = (lo + hi) / 2;
    msort(a, tmp, lo, mid);
    msort(a, tmp, mid, hi);
    int i = lo, j = mid, k = lo;
    while (i < mid && j < hi) tmp[k++] = a[i] <= a[j] ? a[i++] : a[j++];
    while (i < mid) tmp[k++] = a[i++];
    while (j < hi) tmp[k++] = a[j++];
    for (int t = lo; t < hi; t++) a[t] = tmp[t];
}`,
    },
    {
      lang: 'Python',
      code: `def msort(a, tmp, lo, hi):
    if hi - lo <= 1:
        return
    mid = (lo + hi) // 2
    msort(a, tmp, lo, mid)
    msort(a, tmp, mid, hi)
    i, j, k = lo, mid, lo
    while i < mid and j < hi:
        if a[i] <= a[j]:
            tmp[k] = a[i]; i += 1
        else:
            tmp[k] = a[j]; j += 1
        k += 1
    while i < mid:
        tmp[k] = a[i]; i += 1; k += 1
    while j < hi:
        tmp[k] = a[j]; j += 1; k += 1
    a[lo:hi] = tmp[lo:hi]`,
    },
  ],
  notes: {
    title: '复杂度与性质',
    table: [
      {
        metric: '时间复杂度',
        result: 'O(n log n)',
        detail: '递归深度 log₂n，每一层的合并总计只扫描 O(n) 个元素；<strong>最好 / 最坏 / 平均都是 O(n log n)</strong>，不会像快排那样被特定输入打垮。',
      },
      {
        metric: '空间复杂度',
        result: 'O(n)',
        detail: '合并需要一块与当前区间等长的辅助数组（递归栈另计 O(log n)）。这是它相对快排的主要代价。',
      },
      {
        metric: '稳定性',
        result: '稳定',
        detail: '比较写的是 <code>aux[i] <= aux[j]</code> 时取左侧，相等元素保持原有相对顺序。',
      },
      {
        metric: '适用场景',
        result: '链表 / 外部排序 / 要求稳定且耗时稳定',
        detail: '只做顺序访问、不需要随机读写，所以特别适合链表和对磁盘友好的外部排序（把两段有序文件合并成一个大文件）。',
      },
    ],
    pseudocode: `mergeSort(a, lo, hi):                  // 排序 a[lo, hi)
    if hi - lo <= 1: return            // 出口：0 或 1 个元素，天然有序

    mid = (lo + hi) / 2
    mergeSort(a, lo, mid)              // 1. 分：把左半排好
    mergeSort(a, mid, hi)              // 2. 分：把右半排好

    aux[lo .. hi) = a[lo .. hi)        // 3. 合：先复制到缓冲区
    i = lo; j = mid; k = lo
    while i < mid and j < hi:
        if aux[i] <= aux[j]: a[k] = aux[i]; i = i + 1
        else:                a[k] = aux[j]; j = j + 1
        k = k + 1
    while i < mid: a[k] = aux[i]; i = i + 1; k = k + 1   // 左半剩余，整段接上
    while j < hi:  a[k] = aux[j]; j = j + 1; k = k + 1   // 右半剩余，整段接上`,
  },
}

export function makeData(size, rng) {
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

export function run(input, rec) {
  var s = rec.state
  var n = input.values.length
  var a = input.values.slice()
  var aux = new Array(n)
  var i
  for (i = 0; i < n; i++) aux[i] = null

  s.values = a
  s.marks = {}
  s.aux = aux
  s.auxMarks = {}
  s.counters = { compare: 0, write: 0 }
  s.activeNode = null
  s.doneNodes = []

  if (n === 0) {
    rec.emit('数组为空，无事可做', { type: 'base', depth: 0 })
    return { result: [] }
  }

  var nodeMap = {}
  var sortedRanges = []
  var stack = []
  var doneIds = []
  var activeId = null

  function buildNode(lo, hi, depth) {
    var node = {
      id: lo + '-' + hi,
      label: hi - lo <= 1 ? String(a[lo]) : '[' + lo + ',' + hi + ')',
      depth: depth,
      children: [],
    }
    nodeMap[node.id] = node
    if (hi - lo > 1) {
      var mid = (lo + hi) >> 1
      node.children.push(buildNode(lo, mid, depth + 1))
      node.children.push(buildNode(mid, hi, depth + 1))
    }
    return node
  }

  var root = buildNode(0, n, 0)
  rec.structure = { kind: 'tree', root: root }

  function rangesHit(list, idx) {
    for (var k = 0; k < list.length; k++) {
      if (idx >= list[k][0] && idx < list[k][1]) return true
    }
    return false
  }

  function paint(writeIdx) {
    var marks = {}
    for (var p = 0; p < n; p++) {
      if (writeIdx === p) {
        marks[p] = 'write'
        continue
      }
      if (rangesHit(sortedRanges, p)) {
        marks[p] = 'sorted'
        continue
      }
      var top = stack.length ? stack[stack.length - 1] : null
      if (top && p >= top.lo && p < top.hi) {
        marks[p] = 'active'
        continue
      }
      for (var q = stack.length - 2; q >= 0; q--) {
        if (p >= stack[q].lo && p < stack[q].hi) {
          marks[p] = 'sub'
          break
        }
      }
    }
    s.marks = marks
  }

  function emit(text, type, depth, writeIdx) {
    paint(writeIdx)
    s.activeNode = activeId
    s.doneNodes = doneIds.slice()
    rec.emit(text, { type: type, depth: depth })
  }

  function msort(lo, hi, node) {
    var depth = node.depth
    activeId = node.id

    if (hi - lo <= 1) {
      sortedRanges.push([lo, hi])
      doneIds.push(node.id)
      emit('区间 [' + lo + ',' + hi + ') 只剩 ' + a[lo] + ' 一个元素 → 天然有序', 'base', depth, -1)
      return
    }

    var mid = (lo + hi) >> 1
    stack.push({ lo: lo, hi: hi })
    emit('拆分 [' + lo + ',' + hi + ') → 左 [' + lo + ',' + mid + ')，右 [' + mid + ',' + hi + ')', 'split', depth, -1)

    msort(lo, mid, node.children[0])
    msort(mid, hi, node.children[1])

    activeId = node.id
    var k
    for (k = lo; k < hi; k++) {
      aux[k] = a[k]
      s.auxMarks[k] = 'ready'
    }
    emit('把 [' + lo + ',' + hi + ') 的 ' + (hi - lo) + ' 个元素复制到缓冲区（左右两段已各自有序）', 'copy', depth, -1)

    var i2 = lo
    var j = mid
    var wp = lo
    while (i2 < mid && j < hi) {
      s.auxMarks[i2] = 'cmp'
      s.auxMarks[j] = 'cmp'
      s.counters.compare += 1
      emit(
        '比较 aux[' + i2 + ']=' + aux[i2] + ' 与 aux[' + j + ']=' + aux[j] + ' → 取较小的 ' + Math.min(aux[i2], aux[j]),
        'compare',
        depth,
        -1
      )

      var takeLeft = aux[i2] <= aux[j]
      var from = takeLeft ? i2 : j
      var value = aux[from]
      a[wp] = value
      if (takeLeft) i2 += 1
      else j += 1
      s.auxMarks[from] = 'used'
      for (k = lo; k < hi; k++) {
        if (s.auxMarks[k] === 'cmp' && k !== from) s.auxMarks[k] = 'ready'
      }
      s.counters.write += 1
      emit(
        '写回 a[' + wp + '] = ' + value + (takeLeft ? '（来自左半），左指针后移' : '（来自右半），右指针后移'),
        'write',
        depth,
        wp
      )
      wp += 1
    }

    while (i2 < mid) {
      var v1 = aux[i2]
      a[wp] = v1
      s.auxMarks[i2] = 'used'
      s.counters.write += 1
      emit('右半已取尽，左半剩余 ' + v1 + ' 直接接到 a[' + wp + ']', 'write', depth, wp)
      i2 += 1
      wp += 1
    }
    while (j < hi) {
      var v2 = aux[j]
      a[wp] = v2
      s.auxMarks[j] = 'used'
      s.counters.write += 1
      emit('左半已取尽，右半剩余 ' + v2 + ' 直接接到 a[' + wp + ']', 'write', depth, wp)
      j += 1
      wp += 1
    }

    stack.pop()
    sortedRanges.push([lo, hi])
    doneIds.push(node.id)
    for (k = lo; k < hi; k++) {
      aux[k] = null
      delete s.auxMarks[k]
    }
    emit('[' + lo + ',' + hi + ') 合并完成 → [' + a.slice(lo, hi).join(', ') + ']', 'merged', depth, -1)
  }

  msort(0, n, root)

  activeId = null
  emit('✅ 排序完成：' + a.join(' , '), 'merged', 0, -1)

  return { result: a.slice() }
}
