// 保真对照：把 merge-sort.html 原来的「操作日志 + 从 0 重放」逻辑原样实现一遍，
// 与新版快照协议的逐帧高亮结果对比。两者应当逐步一致（新版在末尾多一个 ✅ 收尾步）。
import { checkPhases } from '../lib/fidelity-core.js'

const { cases, failures } = checkPhases()

for (const line of cases) console.log(line)
if (failures.length) {
  console.log('✗ 保真对照失败：')
  for (const item of failures.slice(0, 10)) console.log('  - ' + item)
  process.exitCode = 1
} else {
  console.log('✓ 保真对照通过：逐步颜色语义与原始实现完全一致')
}
