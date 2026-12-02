// 二分查找：没有辅助数组、没有结构树，用来验证「无结构的单元格 + 区间收起」这条渲染路径。

export const meta = {
  id: 'binary-search',
  name: '二分查找',
  subtitle: 'Binary Search',
  tagline: '每次砍掉一半的候选区间',
  aliases: ['二分', '二分查找', '折半查找', 'binary search', 'binarysearch', 'bisect'],
  category: 'search',
  viz: 'bars',
  expect: 'search',
}

export const lesson = {
  title: '二分查找',
  subtitle: 'Binary Search',
  tagline: '每次砍掉一半的候选区间',
  introHtml: '前提只有一个：<strong>数组已经有序</strong>。在此之上，每轮只看区间中点：中点比目标小，目标就绝不可能在左半；中点比目标大，右半就整段作废。<strong>候选区间每轮减半，log₂n 轮之内结束</strong> —— 这就是它比线性扫描快几个数量级的全部秘密。',
  concept: [
    {
      title: '有序是前提（Sorted）',
      body: '「中点左边的都比中点小」这条推论只在有序时才成立。对无序数组做二分，得到的是错误的答案，而且不报错 —— 这是最常见的线上事故之一。',
    },
    {
      title: '取中点比较（Compare）',
      body: 'mid = (lo + hi) / 2，拿 a[mid] 与目标比一次。这一比就把候选区间分成「确定不可能」与「仍可能」两部分，下一步只需处理后一半。',
    },
    {
      title: '折半收缩（Narrow）',
      body: 'a[mid] < target 就把 lo 挪到 mid+1；a[mid] > target 就把 hi 挪到 mid−1。等 lo > hi 时区间为空，说明目标不存在。写 mid 而不写 mid±1，就是经典死循环。',
    },
  ],
  viz: {
    tag: '有序数组 a',
    hint: '紫色 = 仍可能的区间，红色 = 当前中点，绿色 = 命中位置',
    aux: false,
  },
  legend: [
    { key: 'window', label: '候选区间' },
    { key: 'cmp', label: '当前中点' },
    { key: 'sorted', label: '命中位置' },
  ],
  data: {
    sizes: [8, 10, 12, 16],
    defaultSize: 10,
    maxValue: 100,
    seed: 0,
    counterLabels: { compare: '比较', write: '排除' },
  },
  samples: [
    {
      lang: 'C',
      code: `int binarySearch(int *a, int n, int target) {
    int lo = 0, hi = n - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
    },
    {
      lang: 'C++',
      code: `int binarySearch(const vector<int>& a, int target) {
    int lo = 0, hi = (int)a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
    },
    {
      lang: 'Java',
      code: `static int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
    },
    {
      lang: 'Python',
      code: `def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    },
  ],
  notes: {
    title: '前提与性质',
    table: [
      {
        metric: '前提',
        result: '数组必须有序',
        detail: '唯一的硬性要求。乱序数组要先用 O(n log n) 排序；只查一两次时排序反而更亏，查很多次才划算。',
      },
      {
        metric: '时间复杂度',
        result: 'O(log n)',
        detail: '每轮把候选区间砍一半：16 个元素最多 5 次比较，1000 个元素 10 次，100 万个元素约 20 次。',
      },
      {
        metric: '空间复杂度',
        result: 'O(1)',
        detail: '只维护 lo / hi / mid 三个下标；递归写法会多出 O(log n) 的调用栈。',
      },
      {
        metric: '易错点',
        result: '边界与死循环',
        detail: '循环条件写 <code>lo &lt;= hi</code>；收缩必须 <code>mid + 1</code> / <code>mid - 1</code>。若写成 <code>lo = mid</code>，区间不再缩小，直接死循环。',
      },
    ],
    pseudocode: `binarySearch(a, target):                // 前提：a 升序
    lo = 0; hi = a.length - 1
    while lo <= hi:                     // 区间非空才继续
        mid = (lo + hi) >> 1            // 中点：写成 lo + (hi - lo) / 2 可防溢出
        if a[mid] == target: return mid // 命中
        if a[mid] < target: lo = mid + 1 // 目标在右半，丢掉左半（含 mid）
        else:               hi = mid - 1 // 目标在左半，丢掉右半（含 mid）
    return -1                           // lo > hi：区间为空，目标不存在`,
  },
}

export function makeData(size, rng) {
  var pool = []
  var v
  for (v = 5; v <= 99; v++) pool.push(v)
  for (var i = pool.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1))
    var t = pool[i]
    pool[i] = pool[j]
    pool[j] = t
  }
  var values = pool.slice(0, size).sort(function (x, y) {
    return x - y
  })

  var hit = rng() < 0.8
  var target
  if (hit) {
    target = values[Math.floor(rng() * values.length)]
  } else {
    var tries = 0
    do {
      target = 5 + Math.floor(rng() * 95)
      tries += 1
    } while (values.indexOf(target) >= 0 && tries < 60)
    if (values.indexOf(target) >= 0) target = 100
  }
  return { values: values, params: { target: target } }
}

export function run(input, rec) {
  var s = rec.state
  var n = input.values.length
  var a = input.values.slice()
  s.values = a
  s.marks = {}
  s.counters = { compare: 0, write: 0 }

  var target = input.params && input.params.target != null ? Number(input.params.target) : a[Math.floor(n / 2)]

  if (n === 0) {
    rec.emit('数组为空，直接判定未命中', { type: 'base' })
    return { result: { found: false, index: -1, target: target } }
  }

  var lo = 0
  var hi = n - 1

  function paint(lo2, hi2, mid, found) {
    var marks = {}
    var i
    for (i = 0; i < n; i++) marks[i] = 'idle'
    if (lo2 != null && hi2 != null) {
      for (i = lo2; i <= hi2; i++) {
        if (i >= 0 && i < n) marks[i] = 'window'
      }
    }
    if (mid != null) marks[mid] = found ? 'sorted' : 'cmp'
    s.marks = marks
  }

  function emit(text, type) {
    rec.emit(text, { type: type, depth: 0 })
  }

  function rangeText() {
    return lo > hi ? '空' : lo + ',' + hi
  }

  paint(lo, hi, null, false)
  emit('在有序数组（n = ' + n + '）中查找 target = ' + target + '：每轮看中点，比较后砍掉一半', 'split')

  while (lo <= hi) {
    var mid = (lo + hi) >> 1
    paint(lo, hi, mid, false)
    s.counters.compare += 1
    emit(
      '区间 [' + lo + ',' + hi + ']，mid = ' + mid + '，比较 a[' + mid + '] = ' + a[mid] + ' 与 target = ' + target,
      'compare'
    )

    if (a[mid] === target) {
      paint(lo, hi, mid, true)
      emit('✅ 命中：a[' + mid + '] = ' + target + '，共比较 ' + s.counters.compare + ' 次', 'merged')
      return { result: { found: true, index: mid, target: target } }
    }

    if (a[mid] < target) {
      var droppedLeft = mid - lo + 1
      lo = mid + 1
      s.counters.write += droppedLeft
      paint(lo, hi, null, false)
      emit('a[mid] < target → 目标只可能在右半，丢掉左半 ' + droppedLeft + ' 个元素，新区间 [' + rangeText() + ']', 'base')
    } else {
      var droppedRight = hi - mid + 1
      hi = mid - 1
      s.counters.write += droppedRight
      paint(lo, hi, null, false)
      emit('a[mid] > target → 目标只可能在左半，丢掉右半 ' + droppedRight + ' 个元素，新区间 [' + rangeText() + ']', 'base')
    }
  }

  s.marks = {}
  emit('❌ 未找到：区间已空，' + target + ' 不在数组中（共比较 ' + s.counters.compare + ' 次）', 'merged')
  return { result: { found: false, index: -1, target: target } }
}
