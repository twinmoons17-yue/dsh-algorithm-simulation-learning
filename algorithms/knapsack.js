// 0/1 背包：二维 DP 表格视图（cells），演示「逐格填表」这类非排序算法。

export const meta = {
  id: 'knapsack',
  name: '0/1 背包',
  subtitle: '0/1 Knapsack',
  tagline: '每个物品拿或不拿，装出最大价值',
  aliases: ['背包', '01背包', '0-1背包', 'knapsack', 'dp-背包'],
  category: 'dp',
  viz: 'cells',
  expect: 'custom',
}

export const lesson = {
  title: '0/1 背包',
  subtitle: '0/1 Knapsack',
  tagline: '每个物品拿或不拿，装出最大价值',
  introHtml: '一句话：<strong>把「只考虑前 i 个物品、容量为 j 时的最大价值」定义成 dp[i][j]</strong>，每个格子只做一件事——第 i 个物品要么不拿（继承 dp[i−1][j]），要么拿（dp[i−1][j−w] + v），两者取大。整张表填完，右下角就是答案。',
  concept: [
    {
      title: '定义状态（State）',
      body: 'dp[i][j] = 只考虑前 i 个物品、背包容量为 j 时能装出的最大价值。行是「前 i 个物品」，列是「容量 j」，表一填完，右下角就是答案。',
    },
    {
      title: '转移（Transition）',
      body: '对第 i 个物品只有两种选择：不拿 → 直接继承 dp[i−1][j]；拿（前提 j ≥ w）→ dp[i−1][j−w] + v。两种取较大值，所以每个格子只需看上一行的两个位置。',
    },
    {
      title: '边界与顺序（Init / Order）',
      body: '第 0 行（没有物品可拿）和第 0 列（容量为 0）全是 0。之后按行从上到下、每行从左到右填：每个格子只依赖上一行，顺序一旦反过来就会读到还没算好的数。',
    },
  ],
  viz: {
    kind: 'cells',
    tag: 'DP 表',
    hint: '行 = 前 i 个物品，列 = 容量 j，格子里是当前最大价值',
    cellWide: true,
  },
  legend: [
    { key: 'active', label: '当前格子' },
    { key: 'cmp', label: '参照格子' },
    { key: 'write', label: '刚填入' },
    { key: 'sorted', label: '边界 / 结束' },
  ],
  data: {
    sizes: [4, 5, 6],
    defaultSize: 5,
    maxValue: 100,
    seed: 0,
    counterLabels: { compare: '比较', write: '填表' },
  },
  samples: [
    {
      lang: 'C',
      code: `long long knap(int n, int W, int *w, int *v) {
    for (int i = 1; i <= n; i++)
        for (int j = 0; j <= W; j++) {
            dp[i][j] = dp[i-1][j];
            if (j >= w[i]) {
                long long take = dp[i-1][j-w[i]] + v[i];
                if (take > dp[i][j]) dp[i][j] = take;
            }
        }
    return dp[n][W];
}`,
    },
    {
      lang: 'C++',
      code: `long long knap(int n, int W, const vector<int>& w, const vector<int>& v) {
    for (int i = 1; i <= n; ++i)
        for (int j = 0; j <= W; ++j) {
            dp[i][j] = dp[i-1][j];
            if (j >= w[i]) dp[i][j] = max(dp[i][j], dp[i-1][j-w[i]] + v[i]);
        }
    return dp[n][W];
}`,
    },
    {
      lang: 'Java',
      code: `static long knap(int n, int W, int[] w, int[] v) {
    long[][] dp = new long[n + 1][W + 1];
    for (int i = 1; i <= n; i++)
        for (int j = 0; j <= W; j++) {
            dp[i][j] = dp[i-1][j];
            if (j >= w[i]) dp[i][j] = Math.max(dp[i][j], dp[i-1][j-w[i]] + v[i]);
        }
    return dp[n][W];
}`,
    },
    {
      lang: 'Python',
      code: `def knap(n, W, w, v):
    dp = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(W + 1):
            dp[i][j] = dp[i-1][j]
            if j >= w[i]:
                dp[i][j] = max(dp[i][j], dp[i-1][j-w[i]] + v[i])
    return dp[n][W]`,
    },
  ],
  notes: {
    title: '状态与复杂度',
    table: [
      {
        metric: '状态定义',
        result: 'dp[i][j]',
        detail: '前 i 个物品、容量 j 下的最大价值。<strong>定义清楚状态，转移几乎是自动写出来的</strong>。',
      },
      {
        metric: '转移方程',
        result: 'max(不拿, 拿)',
        detail: 'dp[i][j] = max(dp[i−1][j], dp[i−1][j−w[i]] + v[i])，第二项仅在 j ≥ w[i] 时存在。',
      },
      {
        metric: '复杂度',
        result: '时间 O(n·W)，空间 O(n·W)',
        detail: '需要填 n×W 个格子；用滚动数组可以压到 <strong>O(W)</strong>，但那时容量必须倒序遍历，否则同一物品会被重复拿。',
      },
      {
        metric: '适用与边界',
        result: '每个物品只能拿一次',
        detail: '这是「0/1」的含义。若物品可以无限拿，就叫完全背包，转移变成 dp[i][j−w] + v（同一行内转移）。',
      },
    ],
    pseudocode: `dp = 二维表，第 0 行、第 0 列初始化为 0
for i = 1 .. n:                          // 逐个物品
    for j = 0 .. W:                      // 逐个容量
        dp[i][j] = dp[i-1][j]            // 不拿第 i 个
        if j >= w[i]:
            dp[i][j] = max(dp[i][j], dp[i-1][j - w[i]] + v[i])   // 拿
return dp[n][W]`,
  },
}

export function makeData(size, rng) {
  var CAPACITY = 10
  var items = []
  for (var i = 0; i < size; i++) {
    items.push({
      w: 1 + Math.floor(rng() * 5),
      v: 2 + Math.floor(rng() * 9),
    })
  }
  var cells = []
  for (var r = 0; r <= size; r++) {
    var row = []
    for (var c = 0; c <= CAPACITY; c++) row.push(null)
    cells.push(row)
  }
  return { cells: cells, params: { capacity: CAPACITY, items: items } }
}

export function run(input, rec) {
  var s = rec.state
  var cells = input.cells
  var rows = cells.length
  var cols = cells[0].length
  var capacity = cols - 1
  var items = (input.params && input.params.items) || []
  var n = items.length

  s.cells = cells
  s.cellMarks = {}
  s.counters = { compare: 0, write: 0 }

  var r, c
  for (c = 0; c < cols; c++) cells[0][c] = 0
  for (r = 0; r < rows; r++) cells[r][0] = 0

  var initMarks = {}
  for (c = 0; c < cols; c++) initMarks['0,' + c] = 'sorted'
  for (r = 1; r < rows; r++) initMarks[r + ',0'] = 'sorted'
  s.cellMarks = initMarks

  var itemText = []
  for (var t = 0; t < items.length; t++) itemText.push('(w=' + items[t].w + ',v=' + items[t].v + ')')

  rec.emit(
    '边界：第 0 行（没有物品）与第 0 列（容量 0）都是 0。物品：' + itemText.join(' ') + '，总容量 ' + capacity,
    { type: 'base' }
  )

  function markCell(rr, cc, kind) {
    var marks = {}
    marks[rr + ',' + cc] = kind
    return marks
  }

  for (var i = 1; i <= n; i++) {
    var item = items[i - 1]
    for (var j = 0; j <= capacity; j++) {
      var marks = {}
      marks[i + ',' + j] = 'active'
      marks[i - 1 + ',' + j] = 'cmp'
      if (j >= item.w) marks[i - 1 + ',' + (j - item.w)] = 'cmp'

      s.counters.compare += 1

      if (j < item.w) {
        cells[i][j] = cells[i - 1][j]
        s.counters.write += 1
        marks[i + ',' + j] = 'write'
        s.cellMarks = marks
        rec.emit(
          '第 ' + i + ' 个物品 ' + itemText[i - 1] + ' 放不进容量 ' + j + ' → 只能不拿：dp[' + i + '][' + j + '] = ' + cells[i][j],
          { type: 'compare' }
        )
      } else {
        var skip = cells[i - 1][j]
        var take = cells[i - 1][j - item.w] + item.v
        cells[i][j] = Math.max(skip, take)
        s.counters.write += 1
        marks[i + ',' + j] = 'write'
        s.cellMarks = marks
        rec.emit(
          '容量 ' + j + '：不拿 = ' + skip + '，拿 = ' + cells[i - 1][j - item.w] + ' + ' + item.v + ' = ' + take +
            ' → dp[' + i + '][' + j + '] = ' + cells[i][j],
          { type: 'compare' }
        )
      }
    }
  }

  var best = cells[n][capacity]
  var allMarks = {}
  for (r = 0; r <= n; r++) {
    for (c = 0; c <= capacity; c++) allMarks[r + ',' + c] = 'sorted'
  }
  s.cellMarks = allMarks
  rec.emit('✅ 完成：dp[' + n + '][' + capacity + '] = ' + best + ' 就是能装出的最大价值', { type: 'merged' })

  return { result: { best: best } }
}

/** Node 侧独立校验：穷举所有子集，与 DP 的结果比对。 */
export function verify(result, input) {
  var items = (input.params && input.params.items) || []
  var capacity = (input.params && input.params.capacity) || 0
  var n = items.length
  if (n > 16) return { ok: true }
  var best = 0
  for (var mask = 0; mask < 1 << n; mask++) {
    var weight = 0
    var value = 0
    for (var i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        weight += items[i].w
        value += items[i].v
      }
    }
    if (weight <= capacity && value > best) best = value
  }
  return { ok: !!result && result.best === best, reason: '穷举期望 ' + best + '，DP 得到 ' + (result && result.best) }
}
