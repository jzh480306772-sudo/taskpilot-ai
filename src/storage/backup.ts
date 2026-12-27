import type { DataPackageSnapshot } from '../ui/contracts'
import { exportJson, IMPORT_LIMIT } from './snapshot'

/** Each part is a standalone v1 snapshot, including the profiles its runs reference. */
export function backupParts(snapshot: DataPackageSnapshot): string[] {
  const encoder = new TextEncoder()
  const full = exportJson(snapshot)
  if (encoder.encode(full).length <= IMPORT_LIMIT) return [full]

  const parts: string[] = []
  const profiles = new Map(snapshot.profiles.map(p => [p.id, p]))
  function pack<T>(items: T[], build: (batch: T[]) => DataPackageSnapshot) {
    if (!items.length) return
    const raw = JSON.stringify(build(items))
    if (encoder.encode(raw).length <= IMPORT_LIMIT) {
      parts.push(raw)
      return
    }
    if (items.length === 1) throw new Error('单个配置或单条记录及其引用配置已超过 1 MiB，无法按当前导入契约拆分。')
    const middle = Math.ceil(items.length / 2)
    pack(items.slice(0, middle), build)
    pack(items.slice(middle), build)
  }
  // Preserve entity order when restoring the numbered parts into an empty library.
  pack(snapshot.profiles, batch => ({ ...snapshot, profiles: batch, runs: [] }))
  pack(snapshot.runs, batch => ({ ...snapshot, runs: batch,
    profiles: [...new Set(batch.map(r => r.profileId))].map(id => profiles.get(id)!),
  }))
  return parts
}

export function downloadJson(json: string, suffix = '') {
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'taskpilot-personal-' + new Date().toISOString().replace(/[:.]/g, '-') + suffix + '.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
