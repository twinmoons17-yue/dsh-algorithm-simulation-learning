// algorithm-simulation-learning · DSH Host 插件
// 提供一个工具：algo_sim_page —— 把「算法学习需求」翻译成可单步回放的单文件 HTML 教学页。
//
// 三级成本路径（工具描述里已明确要求优先用便宜的）：
//   1. algorithm: '快排'                          → 内置目录，模型几乎零输出
//   2. template + 精简 spec（cards/notes/steps）   → 模板补全视图与骨架
//   3. definition（完整 run / tracer）             → 真正全新的算法兜底
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join } from 'node:path'
import { buildFromSpec } from './lib/spec.js'
import { auditPage, buildPage } from './lib/build.js'
import { checkRun, runOnce } from './lib/validate.js'
import { catalogLine, listAlgorithms } from './algorithms/index.js'
import { listPresets, savePreset } from './lib/presets.js'

const DESCRIPTION = [
  '把一个算法学习需求变成一份可单步回放的单文件 HTML 教学页（柱状图 / 二维表格 / 步骤面板 / 纠错追踪四种视图），写到会话工作目录，用户双击即可打开。',
  '',
  '什么时候调用：用户要「搞懂 / 看懂 / 推一遍」某个算法；要「动画 / 可视化 / 演示 / 图解」；要一份可交互的学习页或课件素材；贴出自己的代码说「哪里错了 / 帮我看看」；要求「帮我理解这道题」。',
  '什么时候不要调用：只要一段实现代码；顺带问复杂度或性能；问 API / 语法 / 库用法；用户明确说「别做页面，文字讲」。同一算法同一规模不要重复生成。',
  '',
  '成本从低到高，优先用便宜的：',
  '1) 内置目录：只传 algorithm（支持中文别名，如「快排」「归并」「背包」「二分」「迷宫」），action=catalog 可列出全部。',
  '2) 模板 + 精简 spec：传 template 与少量文案（title / intro / cards / notes / steps），视图、图例、规模、计数标签、数据生成器由模板补全。',
  '3) 自定义：传 definition（{meta, lesson, makeData, run} 的 JS 源码）或 tracer（run 源码）；纠错模式传 code + lang。',
  '',
  '纠错模式：lang=js 时直接用用户代码真实执行（Proxy 追踪写入，不改代码）；其他语言请把用户代码等价转写成 tracer（保留同样的 bug），并在 code 里放原文用于展示。',
  '生成前先问一句「要简约还是详细？」，默认简约：简约只给关键帧与一行状态；详细会在每步额外展开完整数组/表格/箭头状态与累计计数。用户已经说过就直接用，不要再问第二遍。',
  '生成前会先跑校验；校验不过会返回可读诊断而不是文件。dryRun=true 只校验不落盘。',
].join('\n')

const DEFINITION = {
  name: 'algo_sim_page',
  description: DESCRIPTION,
  parameters: {
    type: 'object',
    properties: {
      action: {
        type: 'string',
        enum: ['generate', 'catalog', 'promote', 'presets'],
        description: 'generate=生成页面（默认）；catalog=内置目录；promote=把这次正确的 spec 存为预设；presets=列出已存预设。',
      },
      id: {
        type: 'string',
        description: 'promote 时必填：预设名（英文字母数字短横线），之后可直接用 algorithm 传它。',
      },
      algorithm: {
        type: 'string',
        description: '内置算法 id 或别名，例如 merge-sort / 快排 / 二分 / 背包 / 迷宫。传了它就不需要写任何代码，最省 token。',
      },
      template: {
        type: 'string',
        enum: ['sort-bars', 'sort-bars-aux', 'search-bars', 'dp-cells', 'grid-cells', 'panel-steps', 'debug-trace'],
        description: '视图模板：排序柱状 / 带缓冲区的排序 / 查找柱状 / DP 表格 / 网格 / 步骤面板 / 纠错追踪。',
      },
      title: { type: 'string', description: '页面标题（必填项，除非用 algorithm）。' },
      detail: {
        type: 'string',
        enum: ['simple', 'detailed'],
        description: '动画详略：simple=简约（默认，只给关键帧与一行状态），detailed=详细（每步额外显示完整数组/表格/箭头状态与计数）。生成前先问用户要哪种；用户没说就按 simple。',
      },
      subtitle: { type: 'string', description: '英文副标题，可选。' },
      tagline: { type: 'string', description: '标题后缀的一句副文案，可选。' },
      intro: { type: 'string', description: '导语，一两句话；支持 <strong> <em> <code> <br> 四个行内标签。' },
      cards: {
        type: 'array',
        description: '三张概念卡：字符串数组（只有标题）或 [标题, 正文] 数组。',
        items: {},
      },
      notes: {
        type: 'array',
        description: '底部的性质表格：每行 [指标, 结论, 说明]。',
        items: {},
      },
      pseudocode: { type: 'string', description: '底部代码块内容（伪代码或参考实现），可选。' },
      samples: {
        type: 'array',
        description: '多语言参考实现，按 C / C++ / Java / Python 顺序给出 [{lang, code}]，页面顶部可切换。',
        items: {},
      },
      steps: {
        type: 'array',
        description: '手写步骤（panel-steps 模板）：字符串数组，可用「正文||补充说明」的紧凑写法。给了它就不需要可执行代码。',
        items: { type: 'string' },
      },
      code: {
        type: 'string',
        description: '纠错模式：用户自己的代码原文。lang=js 时会真实执行并追踪每次写入。',
      },
      lang: {
        type: 'string',
        enum: ['js', 'python', 'cpp', 'java', 'pseudo'],
        description: '用户代码的语言，默认 js。非 js 需要同时提供 tracer。',
      },
      tracer: {
        type: 'string',
        description: '等价转写后的 JS 追踪器：一个返回 { makeData?, run } 的函数源码，或直接的 run 源码；必须复刻用户的 bug。',
      },
      expect: {
        type: 'string',
        enum: ['sorted-asc', 'search', 'custom'],
        description: '期望结果类型，纠错模式用它判断「对不对」。默认 sorted-asc。',
      },
      spec: {
        type: 'object',
        description: '高级用法：直接给完整 spec（字段同名，与顶层合并，顶层优先）。',
        additionalProperties: true,
      },
      output: { type: 'string', description: '输出文件路径（相对会话工作目录），默认 <算法 id>.html。' },
      dryRun: { type: 'boolean', description: '只校验不写文件。' },
    },
    additionalProperties: false,
  },
  output: {
    schema: { type: 'string' },
    render: (_args, value) => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
  },
  async execute(args, exec) {
    return runTool(args, exec)
  },
}

function catalogText() {
  const lines = ['内置算法目录（传 algorithm 即可，支持中文别名）：']
  for (const item of listAlgorithms()) {
    lines.push(`- ${item.id}：${item.name}（${item.category}，${item.modes}）别名：${(item.aliases || []).slice(0, 4).join(' / ') || '无'}`)
  }
  lines.push('', '模板：sort-bars / sort-bars-aux / search-bars / dp-cells / grid-cells / panel-steps / debug-trace')
  lines.push('提示：内置有的就别写代码；没有的先用模板 + 精简 spec；确实全新才写 definition。')
  const presets = listPresets()
  if (presets.length) lines.push('已存预设：' + presets.map((item) => item.id).join(' / '))
  return lines.join('\n')
}

const SPEC_KEYS = [
  'algorithm', 'template', 'title', 'subtitle', 'tagline', 'intro', 'cards', 'notes', 'pseudocode',
  'steps', 'code', 'lang', 'tracer', 'expect', 'diag', 'id', 'viz', 'data', 'structure', 'codeTitle', 'codeNote', 'detail', 'samples',
]

function specFromInput(input) {
  const spec = Object.assign({}, input.spec || {})
  for (const key of SPEC_KEYS) {
    if (input[key] !== undefined) spec[key] = input[key]
  }
  return spec
}

async function resolveCwd(workingDirectory, exec) {
  try {
    if (workingDirectory && exec && exec.agent) {
      const dir = await workingDirectory.ensure(exec.agent, exec.signal)
      if (dir) return dir
    }
    if (workingDirectory && workingDirectory.defaultDirectory) return workingDirectory.defaultDirectory
  } catch {
    /* 落到进程 cwd */
  }
  return process.cwd()
}

function resolveOutput(cwd, requested, id) {
  const safeId = String(id || 'lesson').replace(/[^\w.-]+/g, '-')
  const target = requested ? String(requested) : safeId + '.html'
  return isAbsolute(target) ? target : join(cwd, target)
}

async function generate(input, exec, workingDirectory) {
  const spec = specFromInput(input)
  if (!input.action && !spec.algorithm && !spec.steps && !spec.code && !spec.tracer) {
    return '缺少内容：请传 algorithm（内置算法）、或 template + steps（手写步骤）、或 code（用户代码）。用 action=catalog 查看内置目录。\n\n' + catalogLine()
  }

  const alg = buildFromSpec(spec)
  const size = (alg.lesson && alg.lesson.data && Number(alg.lesson.data.defaultSize)) || 8
  const run = runOnce(alg, { size, seed: 20240001 })
  const check = checkRun(alg, run)
  if (!check.ok) {
    return [
      '校验未通过，已停止（没有写文件）：',
      ...check.problems.map((p) => '- ' + p),
      '',
      '常见修法：快照里的下标越界 / 数值不是有限数 / 步数过多（疑似死循环）；或 steps 为空、tracer 抛错。',
    ].join('\n')
  }

  const html = buildPage(alg)
  const problems = auditPage(html)
  if (problems.length) {
    return '产物自检未通过，已停止：' + problems.join('；')
  }

  const view = (alg.lesson.viz && alg.lesson.viz.kind) || 'bars'
  const steps = check.steps
  const head = [
    `算法：${alg.meta.name}`,
    `视图：${viewLabel(view)}`,
    `步骤：${steps} 步`,
    `校验：通过（${check.compares} 次比较 / ${check.writes} 次写）`,
    `体积：${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`,
  ]

  if (input.dryRun) {
    return ['dryRun：校验通过，未写文件。', ...head.map((line) => '- ' + line)].join('\n')
  }

  const cwd = await resolveCwd(workingDirectory, exec)
  const outPath = resolveOutput(cwd, input.output, alg.meta.id)
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, html, 'utf8')

  return [
    `已生成：${outPath}`,
    ...head.map((line) => '- ' + line),
    '',
    '下一步建议：先让用户猜「下一步会发生什么」，再点下一步核对；纠正错误时优先引用诊断卡里的「第一个对不上的位置」。',
    `如果这次结果正确、值得复用，可用 action=promote + id=<短名> 把它存为预设（以后 algorithm: "<短名>" 一行复现）。`,
  ].join('\n')
}

function viewLabel(kind) {
  if (kind === 'cells') return '二维表格'
  if (kind === 'panel') return '步骤面板'
  return '柱状图'
}

export const name = 'dsh-algorithm-simulation-learning'
export const inject = ['tools']
export const toolDefinition = DEFINITION

/** 供测试直接调用（无 workingDirectory 服务时落到进程 cwd）。 */
export async function runTool(args, exec, workingDirectory) {
  const input = args || {}
  try {
    if (input.action === 'catalog') return catalogText()
    if (input.action === 'presets') return presetsText()
    if (input.action === 'promote') return await promote(input)
    return await generate(input, exec, workingDirectory)
  } catch (err) {
    return '生成失败：' + (err && err.message ? err.message : String(err))
  }
}

function presetsText() {
  const presets = listPresets()
  if (!presets.length) return '还没有预设。生成一个正确的页面后，用 action=promote + id=<名字> 把它存下来。'
  return ['已存预设：', ...presets.map((item) => `- ${item.id}：${item.title}（${item.template}，${item.savedAt}）`)].join('\n')
}

/** 把「已经验证正确」的生成目标存成预设，下次零成本复现。 */
async function promote(input) {
  const id = String(input.id || '').replace(/[^\w.-]+/g, '-')
  if (!id) return '请提供 id（预设名，例如 two-sum-concept），并带上要保存的 spec 字段。'
  const spec = specFromInput(input)
  const alg = buildFromSpec(spec)
  const size = (alg.lesson && alg.lesson.data && Number(alg.lesson.data.defaultSize)) || 8
  const run = runOnce(alg, { size, seed: 20240001 })
  const check = checkRun(alg, run)
  if (!check.ok) {
    return ['未通过校验，不能加入预设：', ...check.problems.map((p) => '- ' + p)].join('\n')
  }
  const file = savePreset(id, Object.assign({}, spec, { id }))
  return [
    `已加入预设：${id}`,
    `- 文件：${file}`,
    `- 算法：${alg.meta.name}（${check.steps} 步，校验通过）`,
    `- 复现：algorithm: "${id}"（或 action=generate 带上 algorithm）即可，模型不用再写文案。`,
  ].join('\n')
}

export function apply(ctx) {
  const workingDirectory = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : undefined
  const def = Object.assign({}, DEFINITION, {
    execute(args, exec) {
      return runTool(args, exec, workingDirectory)
    },
  })
  ctx.effect(() => ctx.tools.register(def))
}
