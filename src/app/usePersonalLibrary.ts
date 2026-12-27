import { useEffect, useState, useSyncExternalStore } from 'react'
import type { DataPackageSnapshot, TaskPilotStorageAdapter } from '../ui/contracts'
import { createStorageAdapter } from '../storage/personal'
import { emptyLibrary, errorMessage } from '../storage/snapshot'

function personalSession(adapter: TaskPilotStorageAdapter) {
  let state = { snapshot: emptyLibrary(), dirty: false, external: false, error: '', message: '', importing: false, generation: 0 }
  const listeners = new Set<() => void>()
  function update(patch: Partial<typeof state>) {
    state = { ...state, ...patch }
    listeners.forEach(notify => notify())
  }
  function reload() {
    if (state.importing) return
    try {
      if (!adapter.loadPersonalSnapshot) throw new Error('存储读取不可用')
      const snapshot = adapter.loadPersonalSnapshot() ?? emptyLibrary()
      update({ snapshot, external: false, dirty: false, error: '', message: '', generation: state.generation + 1 })
    } catch (error) {
      update({ external: false, error: errorMessage(error) })
    }
  }
  reload()

  // Keep writes ordered even when sliders move faster than the browser grants locks.
  let queue = Promise.resolve()
  async function write(snapshot: DataPackageSnapshot, repair = false) {
    try {
      return await adapter.savePersonalSnapshot?.(snapshot, repair) ?? { ok: false, error: '存储写入不可用' }
    } catch (error) { return { ok: false, error: errorMessage(error) } }
  }
  function save(snapshot: DataPackageSnapshot) {
    if (state.importing) return
    update({ snapshot, dirty: true, message: '' })
    queue = queue.then(async () => {
      if (state.snapshot !== snapshot || state.external) return
      const result = await write(snapshot)
      if (state.snapshot === snapshot) {
        update({ dirty: !result.ok, external: state.external || !!result.conflict, error: result.error ?? '' })
      }
    })
  }
  async function importSnapshot(snapshot: DataPackageSnapshot, base: DataPackageSnapshot) {
    if (state.snapshot !== base || state.external || state.importing) return '个人库已变化，请重新加载或重新预览'
    update({ importing: true })
    await queue
    const result = await write(snapshot, true)
    if (!result.ok) {
      const message = result.error ?? '导入保存失败'
      update({ importing: false, external: state.external || !!result.conflict, error: message })
      return message
    }
    update({ snapshot, dirty: false, importing: false, error: '', message: '个人备份已写入。', generation: state.generation + 1 })
    return ''
  }
  function externalChange() {
    try {
      if (!adapter.hasExternalChange || adapter.hasExternalChange()) update({ external: true })
    } catch (error) { update({ error: errorMessage(error) }) }
  }
  return {
    adapter, save, importSnapshot, externalChange,
    async reloadLatest() {
      if (state.importing) return
      update({ importing: true })
      await queue
      update({ importing: false })
      reload()
    },
    read: () => state,
    subscribe(notify: () => void) { listeners.add(notify); return () => { listeners.delete(notify) } },
  }
}

export function usePersonalLibrary(adapter?: TaskPilotStorageAdapter) {
  const [session] = useState(() => personalSession(adapter ?? createStorageAdapter()))
  const state = useSyncExternalStore(session.subscribe, session.read)
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === session.adapter.storageKey || e.key === null) session.externalChange()
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }, [session])
  useEffect(() => {
    if (!state.dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [state.dirty])
  return { ...session, ...state }
}
