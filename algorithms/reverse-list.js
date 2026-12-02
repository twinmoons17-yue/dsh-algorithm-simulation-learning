// 链表反转：链式箭头视图 —— 节点 + 有向箭头 + prev/cur/next 指针。

export const meta = {
  id: 'reverse-list',
  name: '链表反转',
  subtitle: 'Reverse Linked List',
  tagline: 'prev / cur / next 三个指针一路往右推',
  aliases: ['链表', '反转链表', '反转单链表', 'linked list', 'reverse list'],
  category: 'list',
  viz: 'chain',
  expect: 'custom',
}

export const lesson = {
  title: '链表反转',
  subtitle: 'Reverse Linked List',
  tagline: 'prev / cur / next 三个指针一路往右推',
  introHtml: '单链表只能顺着 next 走，所以要反转就必须<strong>在走过的路上把箭头一根根调头</strong>。三个指针分工：prev 指向已经反转好的那一段，cur 是当前要处理的节点，next 用来记住「原来的下一站」，否则改完指针就找不到路了。',
  concept: [
    {
      title: '为什么要三个指针',
      body: '把 cur.next 改成 prev 之后，原来的后继就丢了。所以必须先用 next 存住它，再改指针，最后整体右移一格。',
    },
    {
      title: '每一步只做三件事',
      body: '记 next → 改 cur 的指向 → prev、cur 各右移一格。整条链只需要走一遍，没有额外空间。',
    },
    {
      title: '边界与收尾',
      body: 'prev 初值是 null（新链表的尾部）；循环结束时 cur 为 null，prev 恰好停在原链表最后一个节点，它就是新的头。',
    },
  ],
  viz: {
    kind: 'chain',
    tag: '链表',
    hint: '箭头方向 = next 的指向；蓝 = prev，橙 = cur，紫 = next，绿 = 已反转',
  },
  legend: [],
  data: {
    sizes: [5, 6, 7],
    defaultSize: 5,
    vary: true,
    showCounters: false,
    seed: 0,
  },
  notes: {
    title: '复杂度与边界',
    table: [
      {
        metric: '时间复杂度',
        result: 'O(n)',
        detail: '每个节点处理一次，改指针是常数操作。',
      },
      {
        metric: '空间复杂度',
        result: 'O(1)',
        detail: '只用了 prev / cur / next 三个指针；递归写法会多出 O(n) 调用栈。',
      },
      {
        metric: '易错点',
        result: '先存 next 再改指针',
        detail: '顺序反了就会丢掉后继；另外循环结束后要返回 <code>prev</code>，不是 cur（cur 已经是 null）。',
      },
      {
        metric: '变式',
        result: '区间反转 / k 个一组',
        detail: '先走到第 m 个节点，再按同样的三指针逻辑反转 n−m+1 个，最后把两端重新接上。',
      },
    ],
    pseudocode: `prev = null
cur = head
while cur != null:
    next = cur.next      // 1. 先记住下一站
    cur.next = prev      // 2. 箭头调头
    prev = cur           // 3. 两个指针右移
    cur = next
return prev              // 新的头`,
  },
}

export function makeData(size, rng) {
  var n = Math.max(2, Number(size) || 5)
  var pool = []
  var v
  for (v = 10; v <= 95; v++) pool.push(v)
  for (var i = pool.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1))
    var t = pool[i]
    pool[i] = pool[j]
    pool[j] = t
  }
  var values = pool.slice(0, n)
  var nodes = []
  for (var k = 0; k < n; k++) nodes.push({ value: values[k], mark: '' })
  var edges = []
  for (var e = 0; e < n - 1; e++) edges.push('fwd')
  return {
    chain: { nodes: nodes, edges: edges, pointers: [{ index: 0, label: 'cur' }] },
    params: { order: values },
  }
}

export function run(input, rec) {
  var s = rec.state
  var chain = input.chain
  var nodes = chain.nodes
  var edges = chain.edges
  var n = nodes.length
  s.chain = chain
  s.counters = { compare: 0, write: 0 }

  if (!n) {
    rec.emit('空链表，没有可反转的节点', { type: 'base' })
    return { result: { reversed: [] } }
  }

  var prev = -1
  var cur = 0

  function nextOf(index) {
    return index >= 0 && index + 1 < n ? index + 1 : -1
  }

  function paint() {
    var i
    for (i = 0; i < n; i++) nodes[i].mark = ''
    for (i = 0; i < prev; i++) nodes[i].mark = 'done'
    if (prev >= 0) nodes[prev].mark = 'prev'
    if (cur >= 0 && cur < n) nodes[cur].mark = 'cur'
    var next = nextOf(cur)
    if (next >= 0 && next !== prev) nodes[next].mark = 'next'
    var pointers = []
    if (prev >= 0) pointers.push({ index: prev, label: 'prev' })
    if (cur >= 0 && cur < n) pointers.push({ index: cur, label: 'cur' })
    if (next >= 0) pointers.push({ index: next, label: 'next' })
    chain.pointers = pointers
  }

  paint()
  rec.emit('开始：prev = null，cur = ' + nodes[0].value + '，先记住 next 再调头', { type: 'base' })

  while (cur >= 0 && cur < n) {
    var next = nextOf(cur)
    if (prev >= 0) {
      edges[prev] = 'bwd'
      s.counters.write += 1
    }
    paint()
    rec.emit(
      'cur = ' + nodes[cur].value + '：next = ' + (next >= 0 ? nodes[next].value : 'null') +
        '，把 cur 的 next 改成 ' + (prev >= 0 ? nodes[prev].value : 'null') + '（箭头调头）',
      { type: 'write' }
    )
    prev = cur
    cur = next
    s.counters.compare += 1
  }

  var i
  for (i = 0; i < n; i++) nodes[i].mark = 'done'
  chain.pointers = [{ index: n - 1, label: 'head' }]

  var reversed = []
  for (i = n - 1; i >= 0; i--) reversed.push(nodes[i].value)
  rec.emit('✅ 反转完成：' + reversed.join(' → ') + '（cur 已到 null，返回 prev 作为新头）', { type: 'merged' })

  return { result: { reversed: reversed } }
}

export function verify(result, input) {
  var order = (input.params && input.params.order) || []
  var expected = order.slice().reverse()
  var got = (result && result.reversed) || []
  var ok = got.length === expected.length
  if (ok) {
    for (var i = 0; i < expected.length; i++) {
      if (got[i] !== expected[i]) {
        ok = false
        break
      }
    }
  }
  return { ok: ok, reason: '期望 ' + expected.join(',') + '，得到 ' + got.join(',') }
}
