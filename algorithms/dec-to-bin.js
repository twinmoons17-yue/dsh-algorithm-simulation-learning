// 十进制转二进制（模 2 取余）：双栏视图 —— 左边竖式除法，右边位堆叠。

export const meta = {
  id: 'dec-to-bin',
  name: '十进制转二进制',
  subtitle: 'Decimal → Binary',
  tagline: '不断除 2 取余，余数从下往上读',
  aliases: ['进制转换', '二进制', '十进制转二进制', 'dec2bin', 'binary conversion'],
  category: 'number',
  viz: 'panes',
  expect: 'custom',
}

export const lesson = {
  title: '十进制转二进制',
  subtitle: 'Decimal → Binary',
  tagline: '不断除 2 取余，余数从下往上读',
  introHtml: '只有一个动作：<strong>不断地除以 2，把余数记下来</strong>。除到商为 0 为止，再把余数<strong>从下往上</strong>读出来，就是二进制。每除一次就确定一位 —— 低位先出来，高位后出来。',
  concept: [
    {
      title: '为什么是除 2',
      body: '二进制每一位的权重都是 2 的幂。n 除以 2 的余数就是最低位（n mod 2）；商相当于右移一位，问题规模缩小一半，递归下去即可。',
    },
    {
      title: '为什么从下往上读',
      body: '第一次除法得到的是最低位，最后一次得到的是最高位。竖式里自下而上写的是从低位到高位，所以读二进制时要反过来。',
    },
    {
      title: '其他等价写法',
      body: '(n & 1) 取最低位、n >>= 1 右移，循环到 0；或者从高位往低位减 2 的幂。本质都是同一个模 2 过程。',
    },
  ],
  viz: {
    kind: 'panes',
    tag: '竖式 / 位堆叠',
    hint: '左边不断除以 2，右边攒余数；最后从下往上读',
  },
  legend: [],
  data: {
    sizes: [13, 45, 97],
    defaultSize: 13,
    vary: true,
    showCounters: false,
    seed: 0,
  },
  samples: [
    {
      lang: 'C',
      code: `void decToBin(int n, char *out) {
    char bits[32];
    int len = 0;
    if (n == 0) { out[0] = '0'; out[1] = 0; return; }
    while (n > 0) {
        bits[len++] = '0' + (n % 2);
        n /= 2;
    }
    for (int i = 0; i < len; i++) out[i] = bits[len - 1 - i];
    out[len] = 0;
}`,
    },
    {
      lang: 'C++',
      code: `string decToBin(int n) {
    if (n == 0) return "0";
    string bits;
    while (n > 0) {
        bits.push_back('0' + (n % 2));
        n /= 2;
    }
    reverse(bits.begin(), bits.end());
    return bits;
}`,
    },
    {
      lang: 'Java',
      code: `static String decToBin(int n) {
    if (n == 0) return "0";
    StringBuilder bits = new StringBuilder();
    while (n > 0) {
        bits.append(n % 2);
        n /= 2;
    }
    return bits.reverse().toString();
}`,
    },
    {
      lang: 'Python',
      code: `def dec_to_bin(n):
    if n == 0:
        return "0"
    bits = []
    while n > 0:
        bits.append(str(n % 2))
        n //= 2
    return "".join(reversed(bits))`,
    },
  ],
  notes: {
    title: '过程与性质',
    table: [
      {
        metric: '核心动作',
        result: 'n ÷ 2，记余数',
        detail: '每一次除法确定二进制的一位：余数就是当前最低位。',
      },
      {
        metric: '停止条件',
        result: '商为 0',
        detail: '除到商为 0 就没有更多位了；余数的个数就是二进制的位数。',
      },
      {
        metric: '读取顺序',
        result: '从下往上',
        detail: '竖式自上而下写的是低位到高位；读成二进制要反过来读。',
      },
      {
        metric: '复杂度',
        result: 'O(log n)',
        detail: '每次把 n 除以 2，共 log₂n 步；13 只需要 4 步。',
      },
    ],
    pseudocode: `bits = []
while n > 0:
    bits.push(n % 2)      // 余数 = 当前最低位
    n = n // 2            // 商 = 右移一位
bits.reverse()            // 从下往上读
return bits.join('')`,
  },
}

export function makeData(size) {
  var n = Number(size) || 13
  return {
    panes: [
      { title: '竖式：不断除以 2', items: [] },
      { title: '余数：从下往上读', items: [] },
    ],
    params: { n: n },
  }
}

export function run(input, rec) {
  var s = rec.state
  var n = Number((input.params && input.params.n) || 13)
  s.panes = input.panes || [
    { title: '竖式：不断除以 2', items: [] },
    { title: '余数：从下往上读', items: [] },
  ]
  s.counters = { compare: 0, write: 0 }

  var cur = n
  var bits = []
  var step = 0

  rec.emit('开始：把 ' + n + ' 不断除以 2，余数记在右边', { type: 'base' })

  while (cur > 0) {
    step += 1
    var q = Math.floor(cur / 2)
    var r = cur % 2
    bits.push(r)

    var i
    for (i = 0; i < s.panes[0].items.length; i++) s.panes[0].items[i].mark = ''
    s.panes[0].items.push({ text: cur + ' ÷ 2 = ' + q + ' 余 ' + r, mark: 'cur' })

    for (i = 0; i < s.panes[1].items.length; i++) s.panes[1].items[i].mark = ''
    s.panes[1].items.unshift({ text: '第 ' + step + ' 位 ← ' + r, mark: 'cur' })

    rec.emit('第 ' + step + ' 步：' + cur + ' ÷ 2 = ' + q + ' 余 ' + r + '，余数 ' + r + ' 就是第 ' + step + ' 位', {
      type: 'compare',
    })
    cur = q
  }

  var binary = bits.slice().reverse().join('')
  var readout = []
  for (var k = bits.length - 1; k >= 0; k--) readout.push(bits[k])
  s.panes[0].items.push({ text: '商为 0，结束', mark: '' })
  s.panes[1].items = [{ text: '从下往上读：' + readout.join(''), mark: 'hit' }]

  rec.emit('✅ 余数从下往上读 = ' + binary + '（十进制的 ' + n + '）', { type: 'merged' })
  return { result: { bits: binary } }
}

export function verify(result, input) {
  var n = Number((input.params && input.params.n) || 0)
  var expected = n.toString(2)
  return { ok: !!result && result.bits === expected, reason: '期望 ' + expected + '，得到 ' + (result && result.bits) }
}
