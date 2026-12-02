// 预设库：把「已经验证正确的生成目标」存成可复用的精简 spec。
// 存的是 spec（不是整页），所以下次直接 algorithm: <id> 就能零成本复现。
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const PRESET_DIR = join(ROOT, 'presets')

export function presetDir() {
  return PRESET_DIR
}

function fileOf(id) {
  return join(PRESET_DIR, String(id).replace(/[^\w.-]+/g, '-') + '.json')
}

export function hasPreset(id) {
  if (!id) return false
  return existsSync(fileOf(id))
}

export function loadPresetSpec(id) {
  if (!hasPreset(id)) return null
  try {
    return JSON.parse(readFileSync(fileOf(id), 'utf8'))
  } catch {
    return null
  }
}

export function listPresets() {
  if (!existsSync(PRESET_DIR)) return []
  return readdirSync(PRESET_DIR)
    .filter((name) => name.endsWith('.json'))
    .map((name) => {
      const id = name.replace(/\.json$/, '')
      let spec = {}
      try {
        spec = JSON.parse(readFileSync(join(PRESET_DIR, name), 'utf8'))
      } catch {
        /* 忽略坏文件 */
      }
      return {
        id,
        title: spec.title || id,
        template: spec.template || (spec.algorithm ? 'builtin:' + spec.algorithm : ''),
        savedAt: spec.savedAt || '',
      }
    })
}

export function savePreset(id, spec) {
  mkdirSync(PRESET_DIR, { recursive: true })
  const payload = Object.assign({}, spec, { savedAt: new Date().toISOString().slice(0, 19).replace('T', ' ') })
  writeFileSync(fileOf(id), JSON.stringify(payload, null, 2), 'utf8')
  return fileOf(id)
}
