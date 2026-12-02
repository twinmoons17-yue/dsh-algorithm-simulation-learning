// 冒泡排序：最小教学样本，用来验证「无辅助数组、无结构树」这条渲染路径。

export const meta = {
  id: 'bubble-sort',
  name: '冒泡排序',
  subtitle: 'Bubble Sort',
  aliases: ['冒泡', '冒泡排序', 'bubble', 'bubblesort', 'bubble sort'],
  category: 'sort',
  viz: 'bars',
  expect: 'sorted-asc',
}

export const lesson = {
  title: '冒泡排序',
  subtitle: 'Bubble Sort',
  tagline: '相邻逆序就交换，最大的慢慢浮上去',
  introHtml: '一句话：<strong>从左到右两两比较相邻元素，逆序就交换</strong>。这样走完一轮，当前区间里最大的元素一定被换到了最右边；下一轮少看一个位置，重复到全部有序。它是理解「交换排序」最直观的起点。',
  concept: [
    {
      title: '比一比（Compare）',
      body: '只看相邻的两个：a[j] 和 a[j+1]。顺序正确就继续往右，逆序就立刻交换，别的地方暂时都不用管。',
    },
    {
      title: '冒一个（Bubble）',
      body: '一轮扫完，区间内最大值必然被一路顶到最右端，就像气泡浮出水面。下一轮右边界左移一格，这个位置以后再也不用看。',
    },
    {
      title: '提前收工（Early exit）',
      body: '如果某一轮从头到尾一次都没交换，说明所有相邻元素都已顺序正确 —— 数组已经有序，可以直接结束，不必把剩下的轮次走完。',
    },
  ],
  viz: {
    tag: '数组 a',
    hint: '相邻两颗正在比较；交换时变琥珀色，已归位的是绿色',
    aux: false,
  },
  legend: [
    { key: 'cmp', label: '正在比较' },
    { key: 'write', label: '发生交换' },
    { key: 'sorted', label: '已归位' },
    { key: 'window', label: '本轮区间' },
  ],
  data: {
    sizes: [6, 8, 10, 12, 16],
    defaultSize: 10,
    maxValue: 100,
    seed: 0,
    counterLabels: { compare: '比较', write: '交换' },
  },
  samples: [
    {
      lang: 'C',
      code: `void bubbleSort(int *a, int n) {
    for (int end = n - 1; end > 0; end--) {
        bool swapped = false;
        for (int j = 0; j < end; j++)
            if (a[j] > a[j + 1]) {
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
                swapped = true;
            }
        if (!swapped) return;
    }
}`,
    },
    {
      lang: 'C++',
      code: `void bubbleSort(vector<int>& a) {
    for (int end = (int)a.size() - 1; end > 0; --end) {
        bool swapped = false;
        for (int j = 0; j < end; ++j)
            if (a[j] > a[j + 1]) { swap(a[j], a[j + 1]); swapped = true; }
        if (!swapped) return;
    }
}`,
    },
    {
      lang: 'Java',
      code: `static void bubbleSort(int[] a) {
    for (int end = a.length - 1; end > 0; end--) {
        boolean swapped = false;
        for (int j = 0; j < end; j++)
            if (a[j] > a[j + 1]) {
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
                swapped = true;
            }
        if (!swapped) return;
    }
}`,
    },
    {
      lang: 'Python',
      code: `def bubble_sort(a):
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            return`,
    },
  ],
  notes: {
    title: '复杂度与性质',
    table: [
      {
        metric: '时间复杂度',
        result: 'O(n²)，最好 O(n)',
        detail: '第 k 轮比较 n−k 次，总计约 n²/2 次；<strong>若某一轮没有发生交换，可提前结束</strong>，对已经有序的数组只需一趟 O(n)。',
      },
      {
        metric: '空间复杂度',
        result: 'O(1)',
        detail: '只在原数组上做相邻交换，不申请额外数组，也不需要递归栈。',
      },
      {
        metric: '稳定性',
        result: '稳定',
        detail: '只有 <code>a[j] > a[j+1]</code> 时才交换；相等元素不会被换位，相对顺序保持不变。',
      },
      {
        metric: '实用价值',
        result: '教学 / 近乎有序的小数组',
        detail: '交换次数恰好等于逆序对数，所以对「本来就有序、只有少量倒置」的数据并不算差；但工程里几乎总会被插入排序或 O(n log n) 的方法替代。',
      },
    ],
    pseudocode: `bubbleSort(a):
    n = a.length
    for end = n-1 down to 1:              // 每轮收缩右边界
        swapped = false
        for j = 0 .. end-1:
            if a[j] > a[j + 1]:           // 只处理相邻逆序
                swap(a[j], a[j + 1])
                swapped = true
        if not swapped: return            // 整轮没交换 → 已经有序，提前结束
        // 此时 a[end] 已归位`,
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

  function paint(lo, hi, cmpA, cmpB, swapPair) {
    var marks = {}
    var i
    for (i = 0; i < n; i++) marks[i] = 'idle'
    for (i = 0; i < finalized.length; i++) marks[finalized[i]] = 'sorted'
    for (i = lo; i <= hi; i++) if (marks[i] === 'idle') marks[i] = 'window'
    if (cmpA != null) marks[cmpA] = 'cmp'
    if (cmpB != null) marks[cmpB] = 'cmp'
    if (swapPair) {
      marks[swapPair[0]] = 'write'
      marks[swapPair[1]] = 'write'
    }
    s.marks = marks
  }

  function emit(text, type, depth) {
    rec.emit(text, { type: type, depth: depth })
  }

  paint(0, n - 1, null, null, null)
  emit('开始：从左到右两两比较，逆序就交换', 'split', 0)

  var round = 0
  for (var end = n - 1; end > 0; end--) {
    round += 1
    var swapped = false
    var j

    for (j = 0; j < end; j++) {
      paint(0, end, j, j + 1, null)
      s.counters.compare += 1
      emit('第 ' + round + ' 轮：比较 a[' + j + ']=' + a[j] + ' 与 a[' + (j + 1) + ']=' + a[j + 1], 'compare', 0)

      if (a[j] > a[j + 1]) {
        var t = a[j]
        a[j] = a[j + 1]
        a[j + 1] = t
        s.counters.write += 1
        swapped = true
        paint(0, end, null, null, [j, j + 1])
        emit('逆序 → 交换 a[' + j + '] 与 a[' + (j + 1) + ']', 'write', 0)
      }
    }

    finalized.push(end)
    paint(0, end - 1, null, null, null)
    emit('第 ' + round + ' 轮结束：最大值 ' + a[end] + ' 已冒到 a[' + end + ']', 'merged', 0)

    if (!swapped) {
      var i
      for (i = 0; i < n; i++) {
        if (finalized.indexOf(i) < 0) finalized.push(i)
      }
      s.marks = {}
      for (i = 0; i < n; i++) s.marks[i] = 'sorted'
      emit('整轮没有发生交换 → 数组已有序，提前结束', 'merged', 0)
      break
    }
  }

  s.marks = {}
  for (var k = 0; k < n; k++) s.marks[k] = 'sorted'
  emit('✅ 排序完成：' + a.join(' , '), 'merged', 0)

  return { result: a.slice() }
}
