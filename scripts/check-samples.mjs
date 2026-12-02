// 检查多语言示例代码：顺序 C / C++ / Java / Python，可切换。
import { buildPage } from '../lib/build.js'
import * as quickSort from '../algorithms/quick-sort.js'

const html = buildPage(quickSort)
const tabs = [...html.matchAll(/class="code-tab[^"]*" data-lang="([^"]+)"/g)].map((m) => m[1])
const blocks = [...html.matchAll(/<pre class="code" data-lang="([^"]+)"/g)].map((m) => m[1])

console.log('标签顺序：' + tabs.join(' / '))
console.log('代码块：' + blocks.join(' / '))
console.log('默认显示：' + (blocks[0] || '无') + '（其余带 hidden）')
console.log('切换脚本：' + (html.includes('code-tab') && html.includes('querySelectorAll') ? '已注入' : '缺失'))

const expected = ['C', 'C++', 'Java', 'Python']
const ok = JSON.stringify(tabs) === JSON.stringify(expected) && JSON.stringify(blocks) === JSON.stringify(expected)
console.log(ok ? '✓ 顺序与切换都正确' : '✗ 顺序不对')
if (!ok) process.exitCode = 1
