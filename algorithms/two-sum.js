// 题目理解：不使用可执行代码，直接把「读懂题 → 暴力 → 关键观察 → 走一遍」写成手写步骤。

export const meta = {
  id: 'two-sum',
  name: '两数之和 · 题目理解',
  subtitle: 'Two Sum · Problem Reading',
  tagline: '从暴力到哈希表的关键一步',
  aliases: ['两数之和', 'two sum', '题目理解', '读题'],
  category: 'concept',
  viz: 'panel',
  expect: 'custom',
}

export const lesson = {
  title: '两数之和 · 题目理解',
  subtitle: 'Two Sum',
  tagline: '从暴力到哈希表的关键一步',
  introHtml: '题目：<strong>给定一个整数数组 nums 和一个整数 target，请返回和为 target 的两个数的下标</strong>。看起来简单，但「返回什么」「能不能重复用」「为什么不能两层循环」这三个问题，决定了你能不能一次写对。',
  concept: [
    {
      title: '读题：返回的是什么',
      body: '不是返回两个值，而是返回两个<strong>下标</strong>。nums = [2, 7, 11, 15]、target = 9 时答案是 [0, 1]，不是 [2, 7]。这是这道题最高频的失分点。',
    },
    {
      title: '暴力：为什么不够',
      body: '枚举所有两两组合，O(n²)。n = 10⁴ 时约 5×10⁷ 次比较，在 Python 里基本一定超时 —— 即使逻辑完全正确。',
    },
    {
      title: '关键观察：换个问法',
      body: '固定一个数 x，问题就变成「target − x 之前见过没有」。把「找一对」降级成「查一个」，用哈希表 O(1) 查找，整体 O(n)。',
    },
  ],
  viz: {
    kind: 'panel',
    tag: '题目拆解',
    hint: '点「下一步」，把题面和思路一层层摊开',
  },
  legend: [],
  data: {
    sizes: [1],
    defaultSize: 1,
    vary: false,
    showCounters: false,
  },
  notes: {
    title: '题目档案',
    table: [
      {
        metric: '输入',
        result: 'nums（整数数组）、target（整数）',
        detail: '示例：nums = [2, 7, 11, 15]，target = 9。',
      },
      {
        metric: '输出',
        result: '两个下标 [i, j]',
        detail: 'i ≠ j，且 nums[i] + nums[j] = target。<strong>返回下标，不是数值</strong>。',
      },
      {
        metric: '复杂度',
        result: '暴力 O(n²) → 哈希 O(n)',
        detail: '哈希表用空间换时间：遍历一次，边查边存，最坏 O(n) 时间、O(n) 空间。',
      },
      {
        metric: '常见坑',
        result: '先查后存 / 重复元素',
        detail: '必须<strong>先查再存</strong>，否则 target = 2x 时会把当前元素自己当成配对；有重复元素时，哈希表存的是最早出现的下标，正好符合题意。',
      },
    ],
    pseudocode: `seen = {}                              // 值 → 下标
for i, x in enumerate(nums):
    need = target - x
    if need in seen:                   // 先查：之前见过配对
        return [seen[need], i]
    seen[x] = i                        // 后存：避免自己配自己
return []`,
  },
}

export const steps = [
  {
    text: '题面：给定整数数组 nums 和整数 target，返回和为 target 的两个数的下标。',
    detail: '示例：nums = [2, 7, 11, 15]，target = 9 → [0, 1]，因为 nums[0] + nums[1] = 2 + 7 = 9。',
  },
  {
    text: '第一问：返回什么？',
    detail: '返回下标，不是数值。所以是 [0, 1]，不是 [2, 7]。这一条不读清楚，代码写得再对也过不了。',
  },
  {
    text: '第二问：同一个元素能用两次吗？',
    detail: '不能。要求 i ≠ j；同一个位置只能参与一次。',
  },
  {
    text: '第一反应：枚举所有两两组合。',
    detail: '双层循环：i 从 0 到 n−1，j 从 i+1 到 n−1，检查 nums[i] + nums[j] == target。逻辑没错，但复杂度 O(n²)。',
  },
  {
    text: '算一笔帐：为什么暴力不行？',
    detail: 'n = 10⁴ 时组合数约 5×10⁷，Python 一次循环约 0.1 微秒量级，总耗时秒级甚至超时；n = 10⁵ 就彻底没戏。',
  },
  {
    text: '关键观察：把「找一对」换成「查一个」。',
    detail: '遍历到 x 时，真正要问的是：target − x 之前出现过吗？如果出现过，那两个下标就是答案。',
  },
  {
    text: '走一遍：[2, 7, 11, 15]，target = 9。',
    detail: 'x = 2 → 需要 7，表里没有 → 记下 2 → {2: 0}\nx = 7 → 需要 2，表里有！返回 [0, 1]。',
  },
  {
    text: '顺序陷阱：一定要先查、后存。',
    detail: '如果先把 x 存进表再查，当 target = 2x 时（例如 nums = [3, 3]、target = 6）会把自己当成配对，返回 [0, 0]。',
  },
  {
    text: '✅ 最终方案：哈希表一次遍历。',
    detail: '时间 O(n)、空间 O(n)。参考实现见下方代码块，注意 for 循环里「先查后存」的顺序。',
  },
]
