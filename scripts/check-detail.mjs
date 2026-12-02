// 快速检查：简约 / 详细两档的标记差异。
import { buildFromSpec } from '../lib/spec.js'
import { buildPage } from '../lib/build.js'

for (const detail of ['simple', 'detailed']) {
  const alg = buildFromSpec({ algorithm: '快排', detail })
  const html = buildPage(alg)
  const bodyClass = (html.match(/<body class="([^"]*)"/) || [])[1] || ''
  console.log(`${detail}: body="${bodyClass}" stepDetail=${html.includes('id="stepDetail"')} detailMode=${alg.lesson.detailMode}`)
}
