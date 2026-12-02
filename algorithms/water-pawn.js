// 过河卒（洛谷 P1002）：网格 DP —— 只能向右/向下，马的控制点不能走，问路径条数。

export const meta = {
  id: 'water-pawn',
  name: '过河卒',
  subtitle: 'P1002 · NOIP 2002',
  tagline: '网格上数路径：dp[i][j] = 上 + 左',
  aliases: ['过河卒', 'P1002', '马拦过河卒', 'luogu 1002'],
  category: 'dp',
  viz: 'cells',
  expect: 'custom',
}

export const lesson = {
  title: '过河卒',
  subtitle: '洛谷 P1002',
  tagline: '网格上数路径：dp[i][j] = 上 + 左',
  introHtml: '棋盘上卒只能<strong>向下或向右</strong>，从 A(0,0) 走到 B(n,m)。对方的马在 C，<strong>马的位置和它能一步跳到的 8 个点都是禁区</strong>。问不经过禁区的路径条数。每个格子只能从「上」或「左」过来，所以路径数是两条来源之和 —— 这就是一维一维推下去的 DP。',
  concept: [
    {
      title: '状态与转移',
      body: 'dp[i][j] = 从 A 走到 (i,j) 的路径条数。因为只能向右下走，来到 (i,j) 的前一步只可能来自 (i−1,j) 或 (i,j−1)，于是 dp[i][j] = dp[i−1][j] + dp[i][j−1]。',
    },
    {
      title: '边界与禁区',
      body: 'dp[0][0] = 1（原地算一条路）。第一行只能从左边来、第一列只能从上边来。马所在的点和 8 个跳点直接置 0 —— 注意起点 (0,0) 也可能被马控制（题目保证不会，但代码要防）。',
    },
    {
      title: '为什么不能贪心/搜索',
      body: '路径数随棋盘指数增长，DFS 会重复计算同一条后缀。DP 把「每个格子有多少条路」记下来，每格只算一次，O(n·m) 就够；答案可能很大，C++ 要用 long long。',
    },
  ],
  viz: {
    kind: 'cells',
    tag: '网格 DP',
    hint: '蓝 = 当前格，紫 = 两个来源格，灰 = 马的控制点',
    cellWide: true,
  },
  legend: [
    { key: 'active', label: '当前格子' },
    { key: 'cmp', label: '来源（上/左）' },
    { key: 'write', label: '刚算出' },
    { key: 'wall', label: '马的控制点' },
  ],
  data: {
    sizes: [6, 8],
    defaultSize: 6,
    vary: true,
    counterLabels: { compare: '格子', write: '累加' },
    seed: 0,
  },
  samples: [
    {
      lang: 'C',
      code: `long long dp[25][25]; bool bad[25][25];
int dx[9] = {0,1,2,2,1,-1,-2,-2,-1};
int dy[9] = {0,2,1,-1,-2,-2,-1,1,2};
long long solve(int n, int m, int hx, int hy) {
    for (int k = 0; k < 9; k++) {
        int x = hx + dx[k], y = hy + dy[k];
        if (x >= 0 && x <= n && y >= 0 && y <= m) bad[x][y] = 1;
    }
    for (int i = 0; i <= n; i++)
        for (int j = 0; j <= m; j++) {
            if (bad[i][j]) { dp[i][j] = 0; continue; }
            if (i == 0 && j == 0) { dp[i][j] = 1; continue; }
            dp[i][j] = (i ? dp[i-1][j] : 0) + (j ? dp[i][j-1] : 0);
        }
    return dp[n][m];
}`,
    },
    {
      lang: 'C++',
      code: `long long solve(int n, int m, int hx, int hy) {
    vector<vector<bool>> bad(n + 1, vector<bool>(m + 1));
    for (auto [dx, dy] : vector<pair<int,int>>{{0,0},{1,2},{2,1},{2,-1},{1,-2},{-1,-2},{-2,-1},{-2,1},{-1,2}}) {
        int x = hx + dx, y = hy + dy;
        if (x >= 0 && x <= n && y >= 0 && y <= m) bad[x][y] = true;
    }
    vector<vector<long long>> dp(n + 1, vector<long long>(m + 1));
    for (int i = 0; i <= n; ++i)
        for (int j = 0; j <= m; ++j) {
            if (bad[i][j]) continue;
            if (i == 0 && j == 0) { dp[i][j] = 1; continue; }
            dp[i][j] = (i ? dp[i-1][j] : 0) + (j ? dp[i][j-1] : 0);
        }
    return dp[n][m];
}`,
    },
    {
      lang: 'Java',
      code: `static long solve(int n, int m, int hx, int hy) {
    boolean[][] bad = new boolean[n + 1][m + 1];
    int[][] jump = {{0,0},{1,2},{2,1},{2,-1},{1,-2},{-1,-2},{-2,-1},{-2,1},{-1,2}};
    for (int[] d : jump) {
        int x = hx + d[0], y = hy + d[1];
        if (x >= 0 && x <= n && y >= 0 && y <= m) bad[x][y] = true;
    }
    long[][] dp = new long[n + 1][m + 1];
    for (int i = 0; i <= n; i++)
        for (int j = 0; j <= m; j++) {
            if (bad[i][j]) continue;
            if (i == 0 && j == 0) { dp[i][j] = 1; continue; }
            dp[i][j] = (i > 0 ? dp[i-1][j] : 0) + (j > 0 ? dp[i][j-1] : 0);
        }
    return dp[n][m];
}`,
    },
    {
      lang: 'Python',
      code: `def solve(n, m, hx, hy):
    bad = set()
    for dx, dy in ((0,0),(1,2),(2,1),(2,-1),(1,-2),(-1,-2),(-2,-1),(-2,1),(-1,2)):
        x, y = hx + dx, hy + dy
        if 0 <= x <= n and 0 <= y <= m:
            bad.add((x, y))
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        for j in range(m + 1):
            if (i, j) in bad:
                continue
            if i == 0 and j == 0:
                dp[i][j] = 1
                continue
            dp[i][j] = (dp[i-1][j] if i else 0) + (dp[i][j-1] if j else 0)
    return dp[n][m]`,
    },
  ],
  notes: {
    title: '状态与复杂度',    table: [
      {
        metric: '状态定义',
        result: 'dp[i][j] = 路径条数',
        detail: '从 (0,0) 走到 (i,j) 的方案数；被马控制的格子恒为 0。',
      },
      {
        metric: '转移方程',
        result: 'dp[i][j] = dp[i−1][j] + dp[i][j−1]',
        detail: '只依赖上一行与同一行左边，天然可以按行滚动，把空间压到 O(m)。',
      },
      {
        metric: '复杂度',
        result: 'O(n·m) / O(n·m)',
        detail: 'n, m ≤ 20，最多 441 个格子；滚动数组可把空间降到 O(m)。',
      },
      {
        metric: '易错点',
        result: '起点与被挡的边界',
        detail: 'dp[0][0] 必须是 1；第一行/第一列遇到禁区之后，后面的格子也全为 0，不能简单赋 1。',
      },
    ],
    pseudocode: `dp[0][0] = 1
for i = 0 .. n:
    for j = 0 .. m:
        if (i, j) 是马的控制点: dp[i][j] = 0
        else if i == 0 and j == 0: dp[i][j] = 1
        else: dp[i][j] = (i ? dp[i-1][j] : 0) + (j ? dp[i][j-1] : 0)
return dp[n][m]`,
  },
}

export function makeData(size, rng) {
  var n = Math.max(3, Number(size) || 6)
  var m = n + 2
  var hx = 1 + Math.floor(rng() * (n - 1))
  var hy = 1 + Math.floor(rng() * (m - 1))
  var cells = []
  for (var i = 0; i <= n; i++) {
    var row = []
    for (var j = 0; j <= m; j++) row.push(null)
    cells.push(row)
  }
  return { cells: cells, params: { n: n, m: m, hx: hx, hy: hy } }
}

export function run(input, rec) {
  var s = rec.state
  var cells = input.cells
  var n = cells.length - 1
  var m = cells[0].length - 1
  var hx = (input.params && input.params.hx) || 0
  var hy = (input.params && input.params.hy) || 0
  s.cells = cells
  s.cellMarks = {}
  s.counters = { compare: 0, write: 0 }

  var blocked = {}
  var horse = [[0, 0], [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
  var h
  for (h = 0; h < horse.length; h++) {
    var br = hx + horse[h][0]
    var bc = hy + horse[h][1]
    if (br >= 0 && br <= n && bc >= 0 && bc <= m) blocked[br + ',' + bc] = true
  }

  var marks = {}
  for (var key in blocked) marks[key] = 'wall'
  s.cellMarks = marks
  rec.emit('马在 (' + hx + ',' + hy + ')，它的位置和 8 个跳点被封锁；卒从 (0,0) 出发，只许向右/向下', { type: 'base' })

  for (var i = 0; i <= n; i++) {
    for (var j = 0; j <= m; j++) {
      var cellKey = i + ',' + j
      var isBlocked = !!blocked[cellKey]
      s.counters.compare += 1
      var stepMarks = {}
      for (var k in marks) stepMarks[k] = marks[k]
      if (isBlocked) {
        cells[i][j] = 0
        stepMarks[cellKey] = 'wall'
        s.cellMarks = stepMarks
        rec.emit('(' + i + ',' + j + ') 是马的控制点 → dp = 0', { type: 'compare' })
        continue
      }
      if (i === 0 && j === 0) {
        cells[i][j] = 1
        stepMarks[cellKey] = 'write'
        s.cellMarks = stepMarks
        rec.emit('起点 (0,0)：原地算一条路，dp = 1', { type: 'base' })
        continue
      }
      var up = i > 0 ? cells[i - 1][j] : 0
      var left = j > 0 ? cells[i][j - 1] : 0
      cells[i][j] = up + left
      s.counters.write += 1
      stepMarks[cellKey] = 'write'
      if (i > 0) stepMarks[i - 1 + ',' + j] = 'cmp'
      if (j > 0) stepMarks[i + ',' + (j - 1)] = 'cmp'
      s.cellMarks = stepMarks
      rec.emit('(' + i + ',' + j + ')：上方 ' + up + ' + 左方 ' + left + ' = ' + cells[i][j], { type: 'write' })
    }
  }

  var all = {}
  for (var r = 0; r <= n; r++) for (var c = 0; c <= m; c++) all[r + ',' + c] = 'sorted'
  s.cellMarks = all
  rec.emit('✅ 到达 (' + n + ',' + m + ') 的路径共 ' + cells[n][m] + ' 条', { type: 'merged' })
  return { result: { paths: cells[n][m] } }
}

/** 独立校验：用递归 + 记忆化重新数一遍（与 DP 不同的实现）。 */
export function verify(result, input) {
  var cells = input.cells
  if (!cells || !cells.length) return { ok: true }
  var n = cells.length - 1
  var m = cells[0].length - 1
  var hx = (input.params && input.params.hx) || 0
  var hy = (input.params && input.params.hy) || 0
  var blocked = {}
  var horse = [[0, 0], [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
  for (var h = 0; h < horse.length; h++) {
    var br = hx + horse[h][0]
    var bc = hy + horse[h][1]
    if (br >= 0 && br <= n && bc >= 0 && bc <= m) blocked[br + ',' + bc] = true
  }
  var memo = {}
  function count(i, j) {
    if (i < 0 || j < 0 || i > n || j > m) return 0
    if (blocked[i + ',' + j]) return 0
    if (i === 0 && j === 0) return 1
    var k = i + ',' + j
    if (memo[k] != null) return memo[k]
    memo[k] = count(i - 1, j) + count(i, j - 1)
    return memo[k]
  }
  var expected = count(n, m)
  var actual = result && typeof result.paths === 'number' ? result.paths : -1
  return { ok: actual === expected, reason: '记忆化搜索期望 ' + expected + '，DP 得到 ' + actual }
}
