# dsh-algorithm-simulation-learning

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

DSH Host 插件。提供一个工具 `algo_sim_page`，把算法学习需求生成为零依赖、可单步回放的单文件 HTML 教学页，写入会话工作目录。

![视图示意](docs/images/preview.svg)

示意图，非截图。实际页面见 `preview/` 目录下的交互 HTML。

## 作者

单面性拾月（Monotober）。


## 安装

本包为 DSH bundle，`package.json` 声明 `dsh.bundle.patch`。安装后向当前 profile 注册插件行与工具；`patchReload: live` 时无需重启。

## 工具

`algo_sim_page`，参数均为可选：

| 参数 | 说明 |
| --- | --- |
| `action` | `generate`（默认）、`catalog`、`promote`、`presets` |
| `algorithm` | 内置算法 id 或别名 |
| `template` | `sort-bars`、`sort-bars-aux`、`search-bars`、`dp-cells`、`grid-cells`、`panel-steps`、`debug-trace` |
| `title`、`subtitle`、`tagline`、`intro` | 页面文案 |
| `cards`、`notes`、`pseudocode` | 卡片、表格、代码块 |
| `samples` | 多语言实现 `[{lang, code}]`，按 C / C++ / Java / Python 顺序渲染 |
| `steps` | 手写步骤，字符串可用 `正文||补充说明` |
| `code`、`lang`、`tracer` | 纠错模式：用户代码原文与等价追踪器 |
| `detail` | `simple`（默认）或 `detailed` |
| `output`、`dryRun` | 输出路径、只校验不落盘 |

生成前先校验；校验失败返回诊断，不写文件。

## 三级生成方式

1. 内置算法：仅传 `algorithm`。
2. 模板 + 精简 spec：传 `template` 与文案，视图、图例、规模、数据生成器由模板补全。
3. 自定义：传 `definition`（模块源码）或 `tracer`（`run` 源码）。

## 内置算法

merge-sort、quick-sort、bubble-sort、binary-search、knapsack、grid-bfs、two-sum、dec-to-bin、reverse-list、water-pawn、debug-bubble。

## 视图

`bars`（柱状图，可带辅助缓冲区与递归树）、`cells`（二维表格）、`panes`（双栏竖式）、`chain`（链式箭头）、`panel`（步骤面板）。纠错模式额外渲染诊断卡，JS 用户代码由 Proxy 追踪写入。

## 预设

`action: promote` 将通过校验的 spec 写入 `presets/<id>.json`；之后以 `algorithm: "<id>"` 复现。`action: presets` 列出已有预设。

## 目录

```
index.js          插件入口与工具定义
lib/              spec 解析、模板、构建、校验、追踪、预设
algorithms/       内置算法模块与目录
template/         视觉壳与运行时
presets/          提升后的精简 spec
locale/           插件元数据（zh / en）
docs/             DETAIL.md 与 DESIGN.md
```

## 限制

- 无图视图（节点-边 SVG），图类算法使用网格视图表现。
- 用户代码中仅 JavaScript 可直接执行；C++、Python、Java 需由模型等价转写为 JS 追踪器，页面展示原语言源码并标注。
- 生成页面为零依赖静态文件，不联网、不读取本地资源。

## DSH 注意事项

- 本包为 Host 插件，通过 `install_bundle` 安装；安装、升级或卸载会修改当前 profile 的 `package.json` 与 `cordis.patch.yml`。
- 工具在会话工作目录内写入页面文件；`action: promote` 写入插件包内 `presets/` 目录。
- 插件注册的是全局工具，所有会话可见；是否调用由工具描述中的触发条件决定。
- 生成为本地静态 HTML，需在浏览器中打开，不经过 DSH Web GUI 渲染，因此不继承 DSH 主题与会话状态。
- 升级插件包后通常需要重启以加载新的模块版本。
- 纠错模式的用户代码在浏览器内执行；Node 侧仅在沙箱中做合法性检查，不负责运行用户程序。

## 免责声明

- 页面中的讲解、复杂度结论、代码示例与诊断结论均由模型生成，可能存在错误或遗漏，使用前请自行核对。
- 多语言示例与页面演示逻辑对应，但不保证在具体编译器、运行时或标准库版本下的行为完全一致。
- 纠错模式会执行使用者提供的代码，执行结果与后果由使用者承担。
- 本项目按「现状」提供，不附带任何明示或暗示的担保；作者不对因使用或无法使用本项目造成的任何直接或间接损失承担责任。

## 更新记录

- 2026-12-03：完成插件打包与首次发布。
