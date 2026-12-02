// 内置算法目录：id + 别名解析，供工具与模板共用。
import * as mergeSort from './merge-sort.js'
import * as quickSort from './quick-sort.js'
import * as bubbleSort from './bubble-sort.js'
import * as binarySearch from './binary-search.js'
import * as knapsack from './knapsack.js'
import * as gridBfs from './grid-bfs.js'
import * as twoSum from './two-sum.js'
import * as debugBubble from './debug-bubble.js'
import * as decToBin from './dec-to-bin.js'
import * as reverseList from './reverse-list.js'
import * as waterPawn from './water-pawn.js'

const REGISTRY = {
  'merge-sort': mergeSort,
  'quick-sort': quickSort,
  'bubble-sort': bubbleSort,
  'binary-search': binarySearch,
  knapsack,
  'grid-bfs': gridBfs,
  'two-sum': twoSum,
  'debug-bubble': debugBubble,
  'dec-to-bin': decToBin,
  'reverse-list': reverseList,
  'water-pawn': waterPawn,
}

export const ALGORITHM_IDS = Object.keys(REGISTRY)

export function listAlgorithms() {
  return ALGORITHM_IDS.map((id) => {
    const mod = REGISTRY[id]
    return {
      id,
      name: mod.meta.name,
      category: mod.meta.category,
      viz: mod.meta.viz,
      aliases: mod.meta.aliases || [],
      modes: mod.steps ? 'steps' : mod.trace ? 'trace' : 'algo',
    }
  })
}

/** 目录的紧凑一行，直接放进工具返回值，避免模型再猜 id。 */
export function catalogLine() {
  return listAlgorithms()
    .map((item) => `${item.id}(${item.name})`)
    .join(' / ')
}

export function getAlgorithm(name) {
  const key = String(name == null ? '' : name).trim().toLowerCase()
  if (!key) return null
  if (REGISTRY[key]) return REGISTRY[key]
  for (const id of ALGORITHM_IDS) {
    const aliases = REGISTRY[id].meta.aliases || []
    for (const alias of aliases) {
      if (String(alias).toLowerCase() === key) return REGISTRY[id]
    }
  }
  return null
}
