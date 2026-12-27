import type { DataPackageSnapshot, StorageWriteResult, TaskPilotStorageAdapter } from '../ui/contracts'
import { emptyLibrary, errorMessage, exportJson, previewImport, validateSnapshot } from './snapshot'

export const PERSONAL_KEY = 'taskpilot.personal.v1'

type WithLock = (write: () => StorageWriteResult) => Promise<StorageWriteResult>

const browserLock: WithLock = async write => {
  if (!navigator.locks) throw new Error('此环境缺少跨标签页写锁，请使用 localhost 或 HTTPS，或导出草稿备份')
  return navigator.locks.request(PERSONAL_KEY, write)
}

/** Each page remembers precisely the value it read, including an absent key. */
export function createStorageAdapter(
  access: () => Pick<Storage, 'getItem' | 'setItem'> = () => window.localStorage,
  lock: WithLock = browserLock,
) {
  let baseline: string | null | undefined
  let damaged = false
  function loadPersonalSnapshot(): DataPackageSnapshot | null {
    const raw = access().getItem(PERSONAL_KEY)
    baseline = raw
    damaged = false
    if (raw === null) return null
    try {
      const snapshot: unknown = JSON.parse(raw)
      validateSnapshot(snapshot)
      return snapshot
    } catch (error) {
      damaged = true
      throw new Error('本地快照损坏或版本不受支持。可选择有效备份并确认恢复。' + errorMessage(error))
    }
  }
  return {
    integrationStatus: 'connected', storageKey: PERSONAL_KEY, loadPersonalSnapshot,
    hasExternalChange: () => access().getItem(PERSONAL_KEY) !== baseline,
    async savePersonalSnapshot(snapshot: DataPackageSnapshot, repair = false): Promise<StorageWriteResult> {
      try {
        const encoded = exportJson(snapshot)
        return await lock(() => {
          const storage = access()
          const raw = storage.getItem(PERSONAL_KEY)
          if (raw !== (baseline ?? null)) return { ok: false, conflict: true, error: '其他标签页已修改个人库，请重新加载' }
          if (damaged && !repair) return { ok: false, error: '已保护损坏的原快照，请从已核验的备份恢复' }
          if (encoded !== raw) storage.setItem(PERSONAL_KEY, encoded)
          baseline = encoded
          damaged = false
          return { ok: true }
        })
      } catch (error) {
        return { ok: false, error: '未能保存到浏览器：' + errorMessage(error) }
      }
    },
    validateAndImportJson(raw: string, local?: DataPackageSnapshot) {
      try {
        if (local) return previewImport(raw, local)
        const stored = access().getItem(PERSONAL_KEY)
        const current: unknown = stored === null ? emptyLibrary() : JSON.parse(stored)
        validateSnapshot(current)
        return previewImport(raw, current)
      }
      catch (error) { return { ok: false, errors: [errorMessage(error)] } }
    },
    exportSnapshotJson: exportJson,
  } satisfies TaskPilotStorageAdapter
}
