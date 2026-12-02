# algorithm-simulation-learning · 设计文档（v0.1 理论框架）

> 状态：框架定稿待评审 · 未开始写代码
> 目标产物：一个 DSH Host 插件，向模型提供「生成交互式算法教学页」的工具，页面风格对标 `merge-sort.html`。

---

## 1. 定位

一句话：**把「算法学习需求」翻译成一份可单步回放的单文件 HTML 教学页。**

- 输入：模型给出的算法标识（内置目录）或自定义算法定义 + 教学文案。
- 输出：零依赖、可双击打开的 `.html`，视觉与交互与 `merge-sort.html` 同源。
- 非目标：不替代聊天讲解、不生成静态长文、不做视频渲染。

## 2. 现状与约束（已核实的事实）

| 事实 | 依据 |
| --- | --- |
| 本项目已是 bundle 包（`dsh.bundle.patch`），但**尚未安装**进 profile（desktop 的 bundles 列表里没有它） | `package.json`、`~/.dsh/profiles/desktop/package.json` |
| Host 工具注册形状：`{ name, description, parameters: JSONSchema, output: { schema, render }, execute }`，通过 `ctx.effect(() => ctx.tools.register(def))` 注册，`export const inject = ['tools']` | `dsh-algo-tutor-preset/tool/index.js` 实证 + Inspect `Service/tools` |
| profile 的 `patchReload` 为 `live`，编辑 patch 可热生效；**替换已安装包需要重启** | desktop `package.json` |
| 已有相邻能力：`@local/dsh-algo-tutor-preset`（私教预设 + B 站视频工具）、`answer-me-with-html`（通用 HTML 回答） | profile bundles / packages |
| 页面需写进「会话工作目录」，不是 Host 进程 cwd | 需 `workingDirectory` 服务解析 |

**边界**：本插件只做「交互式算法仿真页」。通用 HTML 回答交给 `answer-me-with-html`，视频推荐交给 `algo_video_recommend`。

## 3. 触发策略（何时调用 / 何时不调用）

工具描述承载拦截规则（模型不可见隐藏逻辑，只能靠 schema + description 自律）：

**调用**：
- 用户要「搞懂 / 看懂 / 推一遍 / 手算一遍」某算法；
- 用户要「动画 / 可视化 / 演示 / 图解 / 一步一步看」；
- 用户要一份可交互的学习页、教具、课件素材；
- 用户抱怨「光看代码还是不明白它怎么跑」。

**不调用**：
- 只要一段可运行实现（代码请求）；
- 只是顺带问复杂度、性能、调优；
- 问的是 API 用法、语法、库选择；
- 用户明确说「别做可视化 / 文字讲就行」。

补充约束（写进 description）：同一算法同一规模一轮内不重复生成；生成前先判定用户是否需要教学页而不是单纯代码。

## 4. 总体架构（五层）

```
         ┌──────────────────────────────────────────────┐
  L5 工具层   algo_sim_page(algorithm | custom, ...)      │  index.js
         └───────────────────┬──────────────────────────┘
                             │ 入参校验 + 目录解析
         ┌───────────────────▼──────────────────────────┐
  L4 编排层   resolve → validate → build → write → 摘要  │  lib/*.js
         └───────┬───────────────────────┬──────────────┘
                 │                       │
      ┌──────────▼─────────┐   ┌─────────▼──────────────┐
 L3   │ 算法模块           │   │ 校验器（vm 沙箱）       │
      │ run(input, rec)    │   │ 不变量 / 超时 / 步数上限 │
      └──────────┬─────────┘   └────────────────────────┘
                 │ 快照序列 snapshots + 结构描述
      ┌──────────▼──────────────────────────────────────┐
 L2   │ 页面运行时 runtime.js（快照驱动渲染 + 播放控制） │
      └──────────┬──────────────────────────────────────┘
                 │ 同一套 DOM / class / CSS token
      ┌──────────▼──────────────────────────────────────┐
 L1   │ 视觉壳 shell.html（布局、色板、卡片、表格、代码块）│
      └─────────────────────────────────────────────────┘
```

**核心决策：模板装配，而不是让模型每次写 27KB HTML。**

| 方案 | 一致性 | Token | 可靠性 | 可测性 |
| --- | --- | --- | --- | --- |
| 模型整页生成 | 每次 CSS/交互都会漂移 | 每次 ~28K 字符 | 回放引擎重写必出 bug | 只能人眼 |
| **模板装配（选定）** | 恒定 | 只出 spec/算法源码 | 引擎固定、只测算法 | Node 端可跑单测 |

**核心决策 2：快照驱动，而不是操作回放。**

`merge-sort.html` 用的是「全量 op 日志 + 每次从 0 重放」。通用化后改为：算法执行时 `emit()` 逐步快照，页面只渲染 `snapshots[i]`。

- 收益：引擎与算法彻底解耦，任何算法只需产出快照，不存在状态重建 bug，`stepBy` 变成 O(1)。
- 代价：文件变大（n=16 约 170 步 ≈ 40–80KB JSON）；本页无网络依赖，可接受。
- 兼容：`merge-sort` 用新 API 重写后，柱高/配色/日志/递归树表现与 golden 快照一致。

## 5. 目录规划

```
algorithm-simulation-learning/
├─ package.json           # 补 exports ./locale/*.json ./icon，files 补 lib template algorithms locale docs icon.svg
├─ cordis.patch.yml       # insert: id algorithm-simulation-learning
├─ index.js               # apply(): 注册工具；inject = ['tools','workingDirectory']
├─ lib/
│  ├─ catalog.js          # 内置算法目录 + 别名解析（排序/查找/图…）
│  ├─ spec.js             # LessonSpec 归一化、默认文案、数据规模规则
│  ├─ validate.js         # vm 沙箱执行、不变量检查、快照瘦身
│  ├─ build.js            # shell + runtime + data → 单文件 HTML
│  └─ paths.js            # 工作目录解析、输出路径与冲突处理
├─ template/
│  ├─ shell.html          # 视觉壳（含 CSS，占位符 {{TITLE}} {{RUNTIME}} {{LESSON}}）
│  └─ runtime.js          # 通用渲染引擎（bars/cells/aux/日志/状态栏/结构树/快捷键）
├─ algorithms/
│  ├─ index.js            # 注册表：id → meta + lesson + run
│  ├─ merge-sort.js       # 黄金参照（与 merge-sort.html 对齐）
│  ├─ quick-sort.js
│  ├─ binary-search.js
│  └─ bubble-sort.js      # 最小冒烟样本
├─ locale/{zh,en}.json    # meta.title / meta.description / meta.detail
├─ icon.svg
└─ docs/DESIGN.md · docs/DETAIL.md
```

## 6. 契约 A：算法模块与快照协议

```js
// algorithms/<id>.js
export const meta = {
  id: 'merge-sort',
  name: '归并排序',
  subtitle: 'Merge Sort',
  aliases: ['归并', 'merge', 'mergesort'],
  category: 'sort',
  viz: 'bars+aux',            // bars | bars+aux | cells | cells+aux
  expect: 'sorted-asc',       // 校验器据此断言结果
}

export const lesson = {       // 页面内容（见契约 B 的内容部分）
  title, subtitle, tagline, introHtml,
  concept: [{ title, body }, ...],          // 3 张「分/治/合」式卡片
  notes: { table: [{ metric, result, detail }], pseudocode, keys },
  data: { sizes: [6,8,10,12,16], defaultSize: 10, range: [10,95] },
  legend: [{ key: 'active', label: '当前区间' }, ...],
  aux: { label: '缓冲区 aux', hint: '…' },   // 无辅助缓冲区时省略
}

/**
 * @param input { values: number[], size: number, params?: object }
 * @param rec   录制器
 */
export function run(input, rec) {
  const s = rec.state            // 可变视图状态
  s.values = input.values.slice()
  rec.structure = { kind: 'tree', root: treeNode }   // 可选：结构面板
  rec.emit('开始：…')                                 // 记录第 0 步
  // …算法本体，正常改写 s.values / s.marks / s.aux…
  rec.emit('完成：…')
  return { result: s.values }     // 校验器按 meta.expect 断言
}
```

**状态形状（运行时只读，快照时深拷贝）**

```ts
{
  values: number[]                 // 主数组（柱或格）
  marks:  Record<index, string>    // active | write | sorted | cmp | sub | pivot | …
  aux?:   (number | null)[]        // 辅助缓冲区
  auxMarks?: Record<index, string> // ready | cmp | used
  counters: { compare: number, write: number }
  activeNode?: string              // 结构树高亮节点 id
  doneNodes?: string[]             // 结构树已完成节点 id
  text: string                     // 状态栏 / 日志文案
  depth: number                    // 日志缩进层级
}
```

- 快照上限：`maxSteps = 4000`（超出判失败，提示算法出错成死循环）。
- 单步文案上限 200 字。
- `marks` 的语义集合固定，CSS 类名与 `merge-sort.html` 完全一致（`bar active/write/sorted/sub`、`buf-cell filled/cmp/used`），保证视觉同源。

## 7. 契约 B：LessonSpec（页面内容）

由算法模块自带，工具入参可覆盖的字段：

```jsonc
{
  "title": "归并排序",
  "subtitle": "Merge Sort",
  "tagline": "分治与合并的可视化",        // <title> 后缀
  "introHtml": "思路就一句话：<strong>…</strong>…",
  "concept": [{ "title": "分（Divide）", "body": "…" }],
  "legend": [{ "key": "active", "label": "当前区间" }],
  "aux":    { "label": "缓冲区 aux", "hint": "…" },
  "data":   { "sizes": [6,8,10,12,16], "defaultSize": 10, "range": [10,95] },
  "notes":  { "table": [...], "pseudocode": "...", "keys": "空格 / ← / →" },
  "structureTitle": "递归树"
}
```

约束：`introHtml` 只允许 `<strong> <em> <code> <br>`（构建期清洗），其余文本一律 `textContent`，不拼 innerHTML。

## 8. 契约 C：工具接口

```
algo_sim_page({
  algorithm: string,          // 内置 id 或别名；custom 模式可省略
  mode?: 'builtin' | 'custom' // 默认按 algorithm 是否命中目录推断
  values?: number[],          // 固定初始数组（默认随机）
  size?: number,              // 默认规模（默认 10）
  seed?: number,              // 随机种子，保证可复现
  definition?: string,        // custom：算法源码（ES module 文本）
  output?: string,            // 输出文件（默认 <cwd>/<id>.html）
  dryRun?: boolean            // 只校验不写盘
})
```

返回（中文，结构化摘要）：

```
已生成：<绝对路径>（<n> 个元素 · <m> 步 · 校验通过）
- 视图：柱状图 + 辅助缓冲区 + 递归树
- 校验：结果升序 ✓；比较 x 次 / 写回 y 次；最短步数下限 ✓
- 打开：file:///…/<id>.html
下一步：可让用户先猜「下一分会切在哪」，再点下一步核对。
```

失败返回（不 throw，交给模型自纠）：`校验失败：第 37 步快照越界（marks[99]），常见原因——下标用错了 mid 定义。`

## 9. 运行时（runtime.js）设计要点

沿用 `merge-sort.html` 的 DOM 契约与 CSS，只替换控制层：

| 能力 | 实现 |
| --- | --- |
| 渲染 | `render(i)` 读 `snapshots[i]`，只改 class/text/height，不重建 DOM |
| 播放 | `setTimeout` 链，延时按固定节奏；步进/后退 O(1) |
| 局部重绘 | 快照未变化的元素跳过（比较上一帧引用） |
| 伸缩 | 柱子数量随 `size` 重建；缓冲区/下标行同步 |
| 结构树 | 由 `Lesson.structure` 描述符一次性建 DOM，按 `activeNode/doneNodes` 切 class |
| 快捷键 | 空格 / ← / →，焦点在 input/select/button 时让路 |
| 主题 | v1 仅亮色（与目标页一致），暗色留给 v2 |

## 10. 校验与安全

- 执行环境：`node:vm` 新 context，无 `require/process/import`，注入最小运行时；`timeout: 2000ms`。
- 断言：`run` 返回成功、`meta.expect` 与结果一致（排序升序 / 查找命中位置）、快照结构合法、数值有限、下标在界内、步数在 `1..maxSteps`。
- 构建期：`JSON.stringify` 后转义 `</script`、`<!--`；校验产物无 `http(s)://` 外链、无 `eval(`、无 `document.write`。
- 文件：只写会话工作目录或其子目录；重名默认覆盖并在结果里注明旧文件大小；路径越界直接拒绝。

## 11. 内置算法目录（v1 建议）

| id | 名称 | 视图 | 教具卖点 |
| --- | --- | --- | --- |
| `merge-sort` | 归并排序 | bars+aux+树 | 黄金参照，分治标准样本 |
| `quick-sort` | 快速排序 | bars+区间 | 分区指针移动、最坏情况对比 |
| `binary-search` | 二分查找 | cells+区间 | lo/mid/hi 收敛，边界 `+1/-1` |
| `bubble-sort` | 冒泡排序 | bars | 最小冒烟样本，校验管线自测 |

后续扩展（不在 v1）：`selection/insertion/heap-sort`、`KMP`、`BFS/DFS`（需新 viz kind）、`Dijkstra`（需图视图）。

## 12. 分期执行计划与验收

| 阶段 | 内容 | 验收标准 |
| --- | --- | --- |
| **P0 基线** | 复制 `merge-sort.html` 为 golden，抽取 CSS/DOM 契约清单 | 契约清单列出所有类名与色板，无遗漏 |
| **P1 壳与引擎** | `shell.html` + `runtime.js`，快照驱动 | 用 merge-sort 快照渲染，与 golden 逐 class 一致 |
| **P2 算法库** | merge-sort 移植 + quick-sort + binary-search + bubble | Node 端单测全绿（结果正确、步数在界内） |
| **P3 构建** | `lib/build.js` + `validate.js` + CLI 试跑 | 命令行生成 4 个页面，单文件、无外链、可打开 |
| **P4 工具** | `index.js` 注册 `algo_sim_page`，写工作目录 | 会话内可直接调用，返回路径与摘要 |
| **P5 插件化** | locale/icon/DETAIL.md/manifest → `install_bundle` | 插件列表出现新条目，工具在新会话可见 |
| **P6 验收** | 触发策略测试 + 页面自查 | 「给我写个快排代码」不触发；「讲讲快排怎么跑」触发 |

## 13. 风险与取舍

| 风险 | 处理 |
| --- | --- |
| 模型自定义算法源码不可信 | vm 隔离 + 不变量校验；失败返回可读诊断而非抛错 |
| 通用视图只覆盖数组类 | v1 明确声明支持范围，图/树算法走 v2 的 `kind` 扩展点 |
| 触发误判（该用不用、不该用乱用） | description 写死正反例；`dryRun` 让模型先验证再落盘 |
| 与 `answer-me-with-html` 职责重叠 | 本文工具只产出「仿真页」并声明边界；一般问答不调用 |
| 文件体积膨胀 | 快照做稀疏化（只存变化字段）留作 v1.1 优化，不为它牺牲正确性 |
| 已安装包替换需重启 | P5 首次安装不受影响；后续迭代提醒用户重启 |

## 14. 待定决策（需你拍板）

1. **首批内置算法**：按 §11 的 4 个，还是先只做 `merge-sort + quick-sort`？
2. **输出方式**：仅落盘文件（推荐，`file://` 直接开），还是同时经 `webServer` 注册 `/algo/<slug>` 供 GUI 内点开？
3. **作用范围**：全局工具（所有会话可见，靠 description 自律），还是收窄为「算法私教 preset 子插件」（只在该 preset 会话可见）？
4. **自定义算法**：v1 就开放 `definition` 源码通道（灵活但依赖校验），还是先只做内置目录（稳、窄）？

---

# 附录 A · v0.2 扩展：不止排序

> 触发原因：用户要求兼容不同算法（含「题目理解」与「用户自定义算法」）。
> 结论：把「视图」与「执行方式」拆成两个正交维度，页面壳保持不变。

## A1. 两个正交维度

| 维度 | 取值 | 说明 |
| --- | --- | --- |
| 视图 `viz.kind` | `bars` / `cells` / `panel` | 画什么：一维柱状、二维表格、纯步骤面板 |
| 驱动 `mode` | `algo` / `steps` | 怎么来：跑算法产生快照，或直接给出手写快照 |
| 结构 `structure.kind` | `tree` / `none` | 右侧结构卡（递归树、划分树），可省 |

组合举例：DP 背包 = `cells`+`algo`；迷宫 BFS = `cells`+`algo`；题目理解 = `panel`+`steps`；归并排序 = `bars`+`algo`+`tree`。

## A2. 快照协议 v2（向后兼容）

```js
{
  text: string,                // 必有：状态栏 / 日志文案
  detail?: string,             // panel 视图的补充说明（富文本白名单）
  type?: string, depth?: number,
  // bars
  values?: number[], marks?: Record<index,string>, aux?, auxMarks?,
  // cells
  cells?: (number|string|null)[][],      // 二维，行优先
  cellMarks?: Record<'r,c', string>,     // 单元格高亮
  // structure
  activeNode?: string, doneNodes?: string[]
}
```

校验新增：`cells` 必须矩形、单格值有限或为短字符串；`cellMarks` 的 `r,c` 必须在界内；`steps` 数量 ≤ 400、单步文案 ≤ 200 字。

## A3. Lesson v2 新增字段

```js
viz: {
  kind: 'bars' | 'cells' | 'panel',
  tag, hint,
  aux?: boolean,                       // 仅 bars
  rows?: number, cols?: number,        // cells：表格尺寸
  rowLabels?: string[], colLabels?: string[],
  cellWide?: boolean                   // cells：单元格是否加宽
},
data: {
  sizes, defaultSize, maxValue, seed,
  vary?: boolean,                      // false = 手写步骤模式，隐藏「换一组 / 规模」
  counterLabels?: { compare, write }
}
```

## A4. 手写步骤模式（题目理解 / 用户口述算法）

```js
export const meta = { id: 'two-sum-concept', name: '两数之和 · 题目理解', expect: 'custom' }
export const lesson = { ...同前... , data: { vary: false }, viz: { kind: 'panel', ... }, structure: null }
export const steps = [
  { text: '输入：nums = [2,7,11,15]，target = 9' },
  { text: '最直接的想法：枚举所有两两组合', detail: 'C(n,2) 种组合，n = 10⁴ 时约 5×10⁷ 次比较 → 超时' },
  ...
]
```

页面运行时：`steps` 存在就直接当快照序列，不执行任何代码；`换一组 / 规模` 自动隐藏。

## A5. 自定义算法通道（用户自己的代码）

用户在会话里给出 C++ / Python / 伪代码，模型**翻译成快照协议**（不是执行原语言）：

```js
export function run(input, rec) { ... }   // 由模型书写，插件在 vm 中校验
```

三种输入形态统一收敛到「模块对象」`{ meta, lesson, makeData?, run? , steps? }`，
由 `index.js` 在 vm 沙箱里求值 + 校验，失败返回可读诊断（第几步、哪个不变量）。

## A6. 新增演示（P2.5 目标产物）

| 页面 | 视图 | 驱动 | 用途 |
| --- | --- | --- | --- |
| `knapsack` 0/1 背包 | cells | algo | 二维 DP 表逐格填写 |
| `grid-bfs` 迷宫最短路 | cells | algo | 网格题：墙 / 起点 / 已访问 / 回溯路径 |
| `two-sum` 题目理解 | panel | steps | 题面拆解、暴力→哈希表的关键观察 |

## A7. 本轮不做

- **图视图**（节点-边 SVG）：最短路 / 拓扑排序留到 v0.3，接口已预留 `structure.kind`。
- 暗色主题、导出 PNG/GIF。

---

# 附录 B · 纠错模式（debug / trace）

> 触发原因：用户要求「用用户自己的代码写一套模拟，帮他纠错」。

## B1. 目标

用户贴出自己的实现（很可能有 bug），并明确说「帮我看看为什么不对」。插件把**用户代码本身**跑起来，逐步记录它对数组的每一次写，生成可单步回放的页面，并在页面上给出诊断。

## B2. 与教学模式的差异

| | 教学模式（algo / steps） | 纠错模式（trace） |
| --- | --- | --- |
| 代码来源 | 内置 / 模型书写 | **用户原文**（或等价转写） |
| 步进来由 | 算法主动 `emit()` | Proxy 捕获每次写操作 |
| 结束条件 | 正常结束 | 正常结束 / 抛错 / 步数上限截断 |
| 页面多出 | — | 用户代码块 + 诊断卡 |

## B3. 追踪机制（Proxy）

- 把初始数组包成 Proxy：`set` 记一步（位置、新值、旧值、当前数组快照），`get` 计数读取次数。
- 用户函数**原样调用**：`fn(proxy)`；返回值与最终数组都保留。
- 步数上限（默认 2000）在陷阱内抛 abort → 判定「疑似死循环」并截断，页面照常生成。
- 用户代码抛错：捕获为最后一步（错误信息），页面照常生成。
- 不修改用户代码，不要求用户插桩 —— 这是它与「模型改写代码」最大的区别。

## B4. 诊断卡（页面内计算，换一组也会重算）

- ✅ / ❌ 结果是否符合 `expect`（升序 / 命中 / 自定义）
- 第一个与期望不一致的位置：期望值 vs 实际值
- 写入次数（为 0 →「你的代码一次都没改过数组」，常见于只比较没交换）
- 是否被截断、抛了什么错、发生在第几步

## B5. 输入与语言

- 默认随机数据（可换一组），也支持固定成用户给的用例 `input: [...]`。
- JS 直接执行；Python / C++ / 伪代码由模型**等价转写为 JS**，页面注明「已等价转写，便于逐步追踪」。

## B6. 工具接口新增

```
algo_sim_page({
  mode: 'debug',
  code: '<用户代码（JS 函数源码）>',
  expect: 'sorted-asc' | 'search' | 'custom',
  input: [ ... ],          // 可选，固定用例
  title, intro            // 可选覆盖
})
```

## B7. 安全边界

- 用户代码在**页面内**用自己的浏览器执行，等同用户自己打开 DevTools。
- Node 侧校验在 `vm` 沙箱内执行（无 require/process，2s 超时），只用于生成预览时的合法性检查。
- 页面不联网、不读文件；追踪器只包装数组。

---

# 附录 C · 模板与 Token 优化

> 触发原因：用户要求「提供 LLM 可直接使用的模板，节省 Token」。
> 核心：**模型只写差异，其余全部由模板/内置目录补齐。**

## C1. 三级落地路径（成本从低到高）

| 级别 | 模型要写的东西 | 估算输出 | 适用 |
| --- | --- | --- | --- |
| 1 内置目录 | `{ "algorithm": "快排" }` | ~7 tok | 常见算法，零内容成本 |
| 2 模板 + 精简 spec | 标题 + intro + 3 张卡 + 表格 + 步骤 | 200–400 tok | 内置没有的算法/题目理解/纠错 |
| 3 完整模块 | 整个 `run()` + lesson | 1000–2400 tok | 真正全新的算法，兜底 |

工具描述里明确顺序：**先查内置 → 再试模板 → 最后才写完整模块**。

## C2. 精简 spec 语法（省 token 的关键）

```js
{
  template: 'panel-steps',          // 选模板，省掉视图/图例/规模配置
  title: '两数之和',
  intro: '一句话说明',               // 富文本可选
  cards: ['返回下标不是值', '暴力 O(n²)', '查 target−x'],   // 字符串 = 只有标题
  // 或 [['标题', '正文'], ...]
  steps: ['题面…', '走一遍…||补充说明'],                   // 字符串，用 || 拆正文/补注
  notes: [['时间', 'O(n)', '哈希一次遍历'], ...],          // 三元数组
  pseudocode: '...',                // 可选
  algorithm: 'quick-sort',          // 或引用内置
  code + lang: 'js',                // 纠错模式
}
```

模板负责补全：`viz`（视图/标签/提示）、`legend`、`data`（规模、缩放、计数标签）、
`structure` 标题、复杂度表标题、数据生成器。模型不写这些，也就不会写错。

## C3. 实测（`scripts/spec-demo.mjs`）

| 场景 | 精简 spec | 整页模块 | 节省 |
| --- | --- | --- | --- |
| 内置算法（只传 id） | 7 tok | 2339 tok | 100% |
| 内置算法 + 定制文案 | 226 tok | 2339 tok | 90% |
| 题目理解（模板 + 步骤） | 363 tok | 1419 tok | 74% |
| 纠错（模板 + 用户代码） | 86 tok | 1150 tok | 93% |

（估算口径：CJK ≈ 1 字 1 token，其余 ≈ 3.5 字符 1 token；只计模型输出。）

## C4. 目录与解析

- `algorithms/index.js` 提供 `getAlgorithm()`：支持 id 与中文别名（快排 / 归并 / 背包 / 二分 …）。
- 工具返回值里带一行 `catalogLine()`，模型不必再猜 id。
- 模板注册表 `lib/templates.js`：`sort-bars` / `sort-bars-aux` / `search-bars` / `dp-cells` / `grid-cells` / `panel-steps` / `debug-trace`。



