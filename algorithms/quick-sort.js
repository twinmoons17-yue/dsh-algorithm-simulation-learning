// 快速排序（Lomuto 划分）：带「划分树」结构视图，演示基准选择与划分过程。

export const meta = {
  id: 'quick-sort',
  name: '快速排序',
  subtitle: 'Quick Sort',
  tagline: '选个基准，把小的都赶左边',
  aliases: ['快排', '快速排序', 'quick', 'quicksort', 'quick sort', 'qsort'],
  category: 'sort',
  viz: 'bars',
  expect: 'sorted-asc',
}

export const lesson = {
  title: '快速排序',
  subtitle: 'Quick Sort',
  tagline: '选个基准，把小的都赶左边',
  introHtml: '核心动作只有三步：<strong>选一个基准（pivot）→ 划分（partition）：把比它小的都挪到左边、不小的都留在右边 → 基准就位后，左右两段各自递归</strong>。基准一旦就位，它这一辈子都不会再动，这就是它比归并排序省内存的原因。',
  concept: [
    {
      title: '选基准（Pivot）',
      body: '这里取区间最右端 a[hi] 当基准。基准本身不参与交换，它只是划分的「标尺」：比它小的往左，其余往右。工程实现常用三数取中或随机选，避免在已排序数据上退化。',
    },
    {
      title: '划分（Partition）',
      body: '指针 j 从左扫到 hi−1，指针 store 记录「小于基准区」的下一个空位。扫到比基准小的，就把它换到 store 上，store 前移一格；扫完再把基准一换，它就稳稳落在 store 上。',
    },
    {
      title: '递归（Recurse）',
      body: '基准下标 p 把区间切成 [lo, p−1] 与 [p+1, hi] 两段，分别递归。注意基准 p 自己已经有序，不再参与。左右子问题的规模取决于划分是否均匀 —— 均匀时深度 log n，最坏时退化成 n。',
    },
  ],
  viz: {
    tag: '数组 a',
    hint: '紫色 = 基准，红色 = 正在比较，琥珀 = 交换，绿色 = 已就位',
    aux: false,
  },
  legend: [
    { key: 'pivot', label: '基准 pivot' },
    { key: 'cmp', label: '正在比较' },
    { key: 'write', label: '交换 / 就位' },
    { key: 'sorted', label: '已就位' },
    { key: 'window', label: '当前区间' },
  ],
  data: {
    sizes: [6, 8, 10, 12, 16],
    defaultSize: 10,
    maxValue: 100,
    seed: 0,
    counterLabels: { compare: '比较', write: '交换' },
  },
  structure: { title: '划分树', hint: '每次划分出的子区间；绿色 = 这一段已经排好' },
  samples: [
    {
      lang: 'C',
      code: `void quickSort(int *a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[hi], store = lo;
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot) {
            int t = a[store]; a[store] = a[j]; a[j] = t;
            store++;
        }
    int t = a[store]; a[store] = a[hi]; a[hi] = t;
    quickSort(a, lo, store - 1);
    quickSort(a, store + 1, hi);
}`,
    },
    {
      lang: 'C++',
      code: `void quickSort(vector<int>& a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[hi], store = lo;
    for (int j = lo; j < hi; ++j)
        if (a[j] < pivot) swap(a[store++], a[j]);
    swap(a[store], a[hi]);
    quickSort(a, lo, store - 1);
    quickSort(a, store + 1, hi);
}`,
    },
    {
      lang: 'Java',
      code: `static void quickSort(int[] a, int lo, int hi) {
    if (lo >= hi) return;
    int pivot = a[hi], store = lo;
    for (int j = lo; j < hi; j++)
        if (a[j] < pivot) {
            int t = a[store]; a[store] = a[j]; a[j] = t;
            store++;
        }
    int t = a[store]; a[store] = a[hi]; a[hi] = t;
    quickSort(a, lo, store - 1);
    quickSort(a, store + 1, hi);
}`,
    },
    {
      lang: 'Python',
      code: `def quick_sort(a, lo, hi):
    if lo >= hi:
        return
    pivot, store = a[hi], lo
    for j in range(lo, hi):
        if a[j] < pivot:
            a[store], a[j] = a[j], a[store]
            store += 1
    a[store], a[hi] = a[hi], a[store]
    quick_sort(a, lo, store - 1)
    quick_sort(a, store + 1, hi)`,
    },
  ],
  notes: {
    title: '复杂度与性质',
    table: [
      {
        metric: '时间复杂度',
        result: '平均 O(n log n)，最坏 O(n²)',
        detail: '划分均匀时递归深度 log n，每层扫描 O(n)；<strong>若每次都选到最值</strong>（例如已排序数组 + 末位基准），每次只切掉一个元素，退化成 O(n²)。',
      },
      {
        metric: '空间复杂度',
        result: 'O(log n)',
        detail: '只需要递归栈；交换都在原数组上完成，没有归并排序那块 O(n) 的辅助数组 —— 这是它常被优先选用的原因。',
      },
      {
        metric: '稳定性',
        result: '不稳定',
        detail: '划分时的长距离交换会打乱相等元素的相对顺序；要稳定就得额外付出空间，通常直接用归并。',
      },
      {
        metric: '工程实践',
        result: '原地 / 常数小 / 缓存友好',
        detail: '标准库的排序常以它为主力：随机基准或三数取中规避最坏情况，小区间改用插入排序，配合三路划分处理大量重复元素。',
      },
    ],
    pseudocode: `quickSort(a, lo, hi):                 // 排序 a[lo, hi]
    if lo >= hi: return                // 出口：0 或 1 个元素

    pivot = a[hi]                      // 1. 选基准（这里取区间末尾）
    store = lo                         // 小于基准区的下一个空位
    for j = lo .. hi-1:                // 2. 划分：比基准小的都赶到左边
        if a[j] < pivot:
            swap(a[store], a[j]); store = store + 1
    swap(a[store], a[hi])              // 基准就位：左边都小、右边都不小

    quickSort(a, lo, store - 1)        // 3. 递归左右两段（基准不再参与）
    quickSort(a, store + 1, hi)`,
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
  s.values = a
  s.marks = {}
  s.counters = { compare: 0, write: 0 }

  if (n <= 1) {
    rec.emit('数组长度 ≤ 1，天然有序', { type: 'base' })
    return { result: a.slice() }
  }

  var finalized = []
  var doneIds = []
  var activeId = null
  var seq = 0

  function makeNode(lo, hi, depth) {
    return {
      id: 'q' + seq++,
      label: lo === hi ? String(a[lo]) : '[' + lo + ',' + hi + ']',
      depth: depth,
      children: [],
    }
  }

  var root = makeNode(0, n - 1, 0)
  rec.structure = { kind: 'tree', root: root }

  function paint(lo, hi, pivotIdx, cmpIdx, swapPair) {
    var marks = {}
    var i
    for (i = 0; i < n; i++) marks[i] = 'idle'
    for (i = 0; i < finalized.length; i++) marks[finalized[i]] = 'sorted'
    if (lo != null && hi != null) {
      for (i = lo; i <= hi; i++) {
        if (marks[i] === 'idle') marks[i] = 'window'
      }
    }
    if (pivotIdx != null && pivotIdx >= 0) marks[pivotIdx] = 'pivot'
    if (swapPair) {
      marks[swapPair[0]] = 'write'
      marks[swapPair[1]] = 'write'
    }
    if (cmpIdx != null) marks[cmpIdx] = 'cmp'
    s.marks = marks
  }

  function emit(text, type, depth) {
    s.activeNode = activeId
    s.doneNodes = doneIds.slice()
    rec.emit(text, { type: type, depth: depth })
  }

  function swap(x, y) {
    var t = a[x]
    a[x] = a[y]
    a[y] = t
  }

  function qsort(lo, hi, node) {
    activeId = node.id

    if (lo === hi) {
      finalized.push(lo)
      doneIds.push(node.id)
      paint(lo, hi, lo, null, null)
      emit('区间只剩一个元素 a[' + lo + '] = ' + a[lo] + ' → 天然就位', 'base', node.depth)
      return
    }

    var pivot = a[hi]
    paint(lo, hi, hi, null, null)
    emit('选基准 a[' + hi + '] = ' + pivot + '，把比它小的都挪到左边', 'split', node.depth)

    var store = lo
    for (var j = lo; j < hi; j++) {
      paint(lo, hi, hi, j, null)
      s.counters.compare += 1
      emit('比较 a[' + j + ']=' + a[j] + ' 与基准 ' + pivot, 'compare', node.depth)
      if (a[j] < pivot) {
        if (j !== store) {
          swap(store, j)
          s.counters.write += 1
          paint(lo, hi, hi, null, [store, j])
          emit('a[' + j + '] 小于基准 → 交换到位置 ' + store, 'write', node.depth)
        }
        store += 1
      }
    }

    if (store !== hi) {
      swap(store, hi)
      s.counters.write += 1
    }
    finalized.push(store)
    paint(lo, hi, null, null, [store, hi])
    emit('基准 ' + pivot + ' 就位在 a[' + store + ']：左边都比它小，右边都不比它小', 'write', node.depth)

    var leftLo = lo
    var leftHi = store - 1
    var rightLo = store + 1
    var rightHi = hi

    if (leftLo <= leftHi) {
      var left = makeNode(leftLo, leftHi, node.depth + 1)
      node.children.push(left)
      qsort(leftLo, leftHi, left)
    }
    if (rightLo <= rightHi) {
      var right = makeNode(rightLo, rightHi, node.depth + 1)
      node.children.push(right)
      qsort(rightLo, rightHi, right)
    }

    doneIds.push(node.id)
  }

  paint(0, n - 1, null, null, null)
  emit('开始：对 [' + 0 + ',' + (n - 1) + '] 做快速排序（Lomuto 划分）', 'split', 0)

  qsort(0, n - 1, root)

  activeId = null
  s.marks = {}
  for (var k = 0; k < n; k++) s.marks[k] = 'sorted'
  emit('✅ 排序完成：' + a.join(' , '), 'merged', 0)

  return { result: a.slice() }
}
