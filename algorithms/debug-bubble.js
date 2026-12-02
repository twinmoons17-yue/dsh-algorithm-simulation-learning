// 纠错示例：用户自己写的冒泡排序（漏了一行写回）。
// 页面不改这段代码，直接用 Proxy 追踪它真实执行时对数组的每一次写。

const SOURCE = `function bubbleSort(a) {
  for (var end = a.length - 1; end > 0; end--) {
    for (var j = 0; j < end; j++) {
      if (a[j] > a[j + 1]) {
        var t = a[j];
        a[j] = a[j + 1];
        // 这里漏了：a[j + 1] = t;
      }
    }
  }
  return a;
}`

export const meta = {
  id: 'debug-bubble',
  name: '纠错：漏了一行的冒泡排序',
  subtitle: 'Debug Session',
  tagline: '用你的代码跑一遍，看看哪里不对',
  aliases: ['纠错', 'debug', '我的代码错在哪', '帮我看代码'],
  category: 'debug',
  viz: 'bars',
  expect: 'debug',
}

export const lesson = {
  title: '纠错：漏了一行的冒泡排序',
  subtitle: 'Debug Session',
  tagline: '用你的代码跑一遍，看看哪里不对',
  introHtml: '你说这段冒泡排序「跑出来总是不对」。它没有语法错误，也能跑完 —— 问题出在交换那一步。下面<strong>不改你一个字符</strong>，用它自己的逻辑逐次写回放，配合诊断卡看它到底干了什么。',
  concept: [
    {
      title: '现象：结果不是升序',
      body: '最终数组里有重复数字，而且有几个原来的数字消失了。重复和丢失同时出现，通常说明某次「搬运」把两个位置写成了同一个值。',
    },
    {
      title: '定位：交换需要三次赋值',
      body: '交换 a[j] 与 a[j+1] 必须：① 临时保存 a[j]；② a[j] = a[j+1]；③ a[j+1] = 临时值。你的代码只做了前两步，于是 a[j+1] 被覆盖成了旧 a[j]，原 a[j+1] 永久丢失。',
    },
    {
      title: '验证：看诊断卡',
      body: '诊断卡会给出「第一个对不上的位置」「最终数组 vs 期望数组」「写操作次数」。若把第③步补上，同一组输入下一次就能对上。',
    },
  ],
  viz: {
    tag: '你的代码',
    hint: '每根柱子变色 = 你的代码写了一次；结果不一致的位置标红',
    aux: false,
  },
  legend: [
    { key: 'write', label: '代码写入的位置' },
    { key: 'cmp', label: '与预期不一致' },
  ],
  data: {
    sizes: [6, 8, 10],
    defaultSize: 8,
    maxValue: 100,
    seed: 0,
    counterLabels: { compare: '读取', write: '写入' },
  },
  diag: {
    expect: 'sorted-asc',
    hint: '用你的代码真实跑一遍，看它到底做了什​么',
  },
  codeTitle: '你的代码',
  codeNote: '下面是你的原始代码，追踪器没有修改它；右侧「操作日志」逐条记录它对数组的每一次写。',
  notes: {
    title: '问题定位',
    table: [
      {
        metric: '症状',
        result: '有重复值、有数字丢失',
        detail: '不是排序逻辑错，而是「交换」写少了一步，导致两个位置被写成同一个值。',
      },
      {
        metric: '根因',
        result: '缺 <code>a[j + 1] = t;</code>',
        detail: '临时变量 t 保存了旧 a[j]，但从未写回。数组里每个被交换的位置都发生一次数据丢失。',
      },
      {
        metric: '修复',
        result: '补上第三次赋值',
        detail: '三步缺一不可；或者直接用解构交换 <code>[a[j], a[j + 1]] = [a[j + 1], a[j]]</code>，少写一步也不容易漏。',
      },
      {
        metric: '自查习惯',
        result: '小样例 + 断言',
        detail: '写完先拿 3 个元素的数组手跑一遍；或用断言 <code>排序后应等于原数组的有序拷贝</code>，让错误立刻暴露。',
      },
    ],
  },
}

export const trace = { source: SOURCE, maxSteps: 2000 }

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
