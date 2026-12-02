// 网格 BFS：二维网格视图（cells），演示「非排序、有空间结构的搜索类算法」。

export const meta = {
  id: 'grid-bfs',
  name: '迷宫最短路径',
  subtitle: 'BFS on Grid',
  tagline: '一层层往外扩散，先到先得',
  aliases: ['bfs', '广度优先', '迷宫', '最短路径', 'grid bfs', '岛屿'],
  category: 'graph',
  viz: 'cells',
  expect: 'custom',
}

export const lesson = {
  title: '迷宫最短路径',
  subtitle: 'BFS on Grid',
  tagline: '一层层往外扩散，先到先得',
  introHtml: '在一个只有上下左右四个方向的网格里，从起点走到终点，要求步数最少。用<strong>队列做广度优先搜索（BFS）</strong>：先把距离 1 的格子全走一遍，再走距离 2 的，依此类推。<strong>第一次碰到终点时，走过的层数就是最短距离</strong> —— 这一点 DFS 给不了保证。',
  concept: [
    {
      title: '队列（FIFO）',
      body: '把起点入队。每次从队头取出一个格子，把它的四个可走邻居入队。先进先出保证了「先被发现的先被处理」，也就是按距离一层层推进。',
    },
    {
      title: '层序扩散（Level order）',
      body: '同一时刻队列里的格子，距离最多相差 1。所以终点第一次被取出（或被加入）时，它对应的距离一定是最小的 —— 不需要比较所有路径。',
    },
    {
      title: '回溯路径（Backtrack）',
      body: '搜索时用 parent 记录每个格子是从哪来的。找到终点后从终点一路往回走，就能把最短路径原样拼出来；否则只知道距离，不知道该怎么走。',
    },
  ],
  viz: {
    kind: 'cells',
    tag: '网格',
    hint: '灰 = 墙，绿 = 起点，红 = 终点，蓝 = 已访问，琥珀 = 最短路径',
  },
  legend: [
    { key: 'wall', label: '墙' },
    { key: 'start', label: '起点' },
    { key: 'end', label: '终点' },
    { key: 'visited', label: '已访问' },
    { key: 'active', label: '当前格子' },
    { key: 'path', label: '最短路径' },
  ],
  data: {
    sizes: [6, 8],
    defaultSize: 6,
    maxValue: 100,
    seed: 0,
    counterLabels: { compare: '出队', write: '入队' },
  },
  notes: {
    title: '复杂度与性质',
    table: [
      {
        metric: '时间复杂度',
        result: 'O(R × C)',
        detail: '每个格子至多入队一次、出队一次；每个格子检查 4 个邻居，所以是格子数的常数倍。',
      },
      {
        metric: '空间复杂度',
        result: 'O(R × C)',
        detail: '队列、visited、parent 各自最多存下整张网格。',
      },
      {
        metric: '为什么是最短',
        result: '层序保证',
        detail: 'BFS 按距离递增的顺序处理格子，第一次到达某格时用的步数一定最少。<strong>DFS 不保证</strong>，需要枚举所有路径才能比较。',
      },
      {
        metric: '变式',
        result: '多源 BFS / 0-1 BFS / 双向 BFS',
        detail: '多起点同时入队可求「到最近起点的距离」；边权为 0/1 时改用双端队列；起点终点已知时双向搜索可把搜索量降到平方根。',
      },
    ],
    pseudocode: `queue = [start]; visited[start] = true
while queue 非空:
    cur = queue.pop_front()            // 出队：按距离顺序
    if cur == end: break
    for (nr, nc) in 四个邻居:
        if 出界 or 是墙 or 已访问: continue
        visited[nr][nc] = true
        parent[nr][nc] = cur           // 记录来路，便于回溯
        queue.push_back((nr, nc))

// 回溯：从终点沿 parent 一路走回起点，再反转`,
  },
}

export function makeData(size, rng) {
  var rows = size
  var cols = size + 4
  var sr = 0
  var sc = 0
  var er = rows - 1
  var ec = cols - 1
  var grid = null
  var attempt

  function build() {
    var g = []
    for (var r = 0; r < rows; r++) {
      var row = []
      for (var c = 0; c < cols; c++) {
        var isEnd = r === sr && c === sc
        var isGoal = r === er && c === ec
        row.push(!isEnd && !isGoal && rng() < 0.24 ? '#' : '')
      }
      g.push(row)
    }
    return g
  }

  function reachable(g) {
    var seen = {}
    var queue = [[sr, sc]]
    seen[sr + ',' + sc] = true
    while (queue.length) {
      var cur = queue.shift()
      if (cur[0] === er && cur[1] === ec) return true
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      for (var d = 0; d < 4; d++) {
        var nr = cur[0] + dirs[d][0]
        var nc = cur[1] + dirs[d][1]
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue
        if (g[nr][nc] === '#') continue
        var key = nr + ',' + nc
        if (seen[key]) continue
        seen[key] = true
        queue.push([nr, nc])
      }
    }
    return false
  }

  for (attempt = 0; attempt < 40; attempt++) {
    grid = build()
    if (reachable(grid)) break
  }

  return { cells: grid, params: { start: [sr, sc], end: [er, ec] } }
}

export function run(input, rec) {
  var s = rec.state
  var grid = input.cells
  var rows = grid.length
  var cols = grid[0].length
  var start = (input.params && input.params.start) || [0, 0]
  var end = (input.params && input.params.end) || [rows - 1, cols - 1]
  var sr = start[0]
  var sc = start[1]
  var er = end[0]
  var ec = end[1]

  // 网格本身不变，快照里就不再重复存 cells，页面用初始网格渲染
  s.cells = null
  s.cellMarks = {}
  s.counters = { compare: 0, write: 0 }

  var base = {}
  var r, c
  for (r = 0; r < rows; r++) {
    for (c = 0; c < cols; c++) {
      if (grid[r][c] === '#') base[r + ',' + c] = 'wall'
    }
  }
  base[sr + ',' + sc] = 'start'
  base[er + ',' + ec] = 'end'

  function paint(visited, activeR, activeC) {
    var marks = {}
    var k
    for (k in base) marks[k] = base[k]
    for (k in visited) marks[k] = 'visited'
    if (activeR != null) marks[activeR + ',' + activeC] = 'active'
    s.cellMarks = marks
  }

  paint({}, null, null)
  rec.emit('网格 ' + rows + '×' + cols + '：从起点出发，用队列做广度优先搜索', { type: 'split' })

  var queue = [[sr, sc]]
  var visited = {}
  var parent = {}
  visited[sr + ',' + sc] = true
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  var order = 0
  var found = false

  while (queue.length) {
    var cur = queue.shift()
    var cr = cur[0]
    var cc = cur[1]
    order += 1
    s.counters.compare += 1
    paint(visited, cr, cc)
    rec.emit('第 ' + order + ' 个出队：(' + cr + ',' + cc + ')，队列里还剩 ' + queue.length + ' 个待处理', { type: 'compare' })

    if (cr === er && cc === ec) {
      found = true
      break
    }

    for (var d = 0; d < 4; d++) {
      var nr = cr + dirs[d][0]
      var nc = cc + dirs[d][1]
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue
      if (grid[nr][nc] === '#') continue
      var key = nr + ',' + nc
      if (visited[key]) continue
      visited[key] = true
      parent[key] = [cr, cc]
      queue.push([nr, nc])
      s.counters.write += 1
    }
  }

  if (!found) {
    paint(visited, null, null)
    rec.emit('❌ 队列已空，终点不可达', { type: 'merged' })
    return { result: { distance: -1, path: [] } }
  }

  var path = []
  var pr = er
  var pc = ec
  var guard = 0
  while (guard < rows * cols) {
    guard += 1
    path.push([pr, pc])
    var pk = pr + ',' + pc
    if (!parent[pk]) break
    var prev = parent[pk]
    pr = prev[0]
    pc = prev[1]
  }
  path.reverse()

  var marks = {}
  var key2
  for (key2 in base) marks[key2] = base[key2]
  for (key2 in visited) marks[key2] = 'visited'
  for (var i = 0; i < path.length; i++) {
    if (i !== 0 && i !== path.length - 1) marks[path[i][0] + ',' + path[i][1]] = 'path'
  }
  s.cellMarks = marks

  var preview = []
  for (var p = 0; p < Math.min(path.length, 8); p++) preview.push('(' + path[p][0] + ',' + path[p][1] + ')')
  rec.emit(
    '✅ 找到最短路径：长度 ' + (path.length - 1) + ' 步 · ' + preview.join('→') + (path.length > 8 ? ' …' : ''),
    { type: 'merged' }
  )

  return { result: { distance: path.length - 1, path: path } }
}

/** Node 侧独立校验：重新跑一次 BFS，与算法的 distance 对比。 */
export function verify(result, input) {
  var grid = input.cells
  if (!grid || !grid.length) return { ok: true }
  var rows = grid.length
  var cols = grid[0].length
  var start = (input.params && input.params.start) || [0, 0]
  var end = (input.params && input.params.end) || [rows - 1, cols - 1]
  var dist = {}
  var queue = [[start[0], start[1], 0]]
  dist[start[0] + ',' + start[1]] = 0
  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  var best = -1
  while (queue.length) {
    var cur = queue.shift()
    if (cur[0] === end[0] && cur[1] === end[1]) {
      best = cur[2]
      break
    }
    for (var d = 0; d < 4; d++) {
      var nr = cur[0] + dirs[d][0]
      var nc = cur[1] + dirs[d][1]
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue
      if (grid[nr][nc] === '#') continue
      var key = nr + ',' + nc
      if (dist[key] != null) continue
      dist[key] = cur[2] + 1
      queue.push([nr, nc, cur[2] + 1])
    }
  }
  var actual = result && typeof result.distance === 'number' ? result.distance : -2
  return { ok: actual === best, reason: '独立 BFS 期望 ' + best + '，算法给出 ' + actual }
}
