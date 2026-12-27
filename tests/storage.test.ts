import { describe, expect, it } from 'vitest'
import type { DataPackageSnapshot, StorageWriteResult } from '../src/ui/contracts'
import { createStorageAdapter, PERSONAL_KEY } from '../src/storage/personal'
import { backupParts } from '../src/storage/backup'
import { emptyLibrary, exportJson, IMPORT_LIMIT, previewImport } from '../src/storage/snapshot'

function sample(): DataPackageSnapshot {
  const s = emptyLibrary()
  s.profiles = [{ id: 'p', tool: '测试工具', version: 'test', channel: 'web', accessPlan: 'test',
    available: 'yes', extraFee: 'zero', capabilities: { chart: 'yes' }, evidence: '合成测试', checkedAt: '2024-02-29' }]
  s.runs = [{ id: 'r', profileId: 'p', caseId: 'case', rubricId: 'data-v1', createdAt: '2024-02-29T14:15:16+08:00',
    checks: null, outcome: 'abandoned', genMin: null, reworkMin: null, extraCny: null }]
  return s
}

function memory() {
  const entries = new Map<string, string>()
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value) },
  }
  let queue = Promise.resolve()
  function lock(write: () => StorageWriteResult) {
    const result = queue.then(write)
    queue = result.then(() => {}, () => {})
    return result
  }
  const open = () => createStorageAdapter(() => storage, lock)
  return { entries, storage, open }
}

describe('AC-07 个人快照与整包校验', () => {
  it('空库恢复数据和偏好；重复导入幂等，字段顺序与相等判断无关', () => {
    const saved = sample()
    saved.preferences.zeroExtraOnly = true
    const raw = exportJson(saved)
    const preview = previewImport(raw, emptyLibrary())
    expect(preview.snapshot).toEqual(saved)
    const reordered = JSON.parse(raw)
    reordered.profiles[0] = Object.fromEntries(Object.entries(reordered.profiles[0]).reverse())
    const repeat = previewImport(JSON.stringify(reordered), saved)
    expect(repeat.snapshot).toEqual(saved)
    expect(repeat.skipped).toBe(2)
  })
  it('已有库合并新记录但保留本地偏好；不同内容的同 ID 拒绝整包', () => {
    const local = sample(), incoming = sample()
    incoming.preferences.zeroExtraOnly = true
    incoming.runs[0].id = 'r2'
    expect(previewImport(exportJson(incoming), local).snapshot?.runs.length).toBe(2)
    expect(previewImport(exportJson(incoming), local).snapshot?.preferences.zeroExtraOnly).toBe(false)
    incoming.profiles[0].version = 'different'
    expect(previewImport(exportJson(incoming), local)).toMatchObject({ ok: false, conflictIds: ['profiles.p'] })
    expect(local.runs).toHaveLength(1)
    incoming.profiles = local.profiles
    incoming.runs[0] = { ...local.runs[0], extraCny: 2 }
    expect(previewImport(exportJson(incoming), local).conflictIds).toEqual(['runs.r'])
  })
  const invalid: Record<string, (s: DataPackageSnapshot) => unknown> = {
    'demo': s => ({...s, dataset:'demo'}), 'version': s => ({...s, schemaVersion:2}),
    'algorithm': s => ({...s,algorithmVersion:'v9'}), 'unexpected text': s => ({...s, taskText:'SECRET'}),
    'nested unknown field': s => ({...s,preferences:{...s.preferences,response:'private'}}),
    'non-boolean budget': s => ({...s,preferences:{...s.preferences,zeroExtraOnly:0}}),
    'duplicate profiles': s => ({...s,profiles:[...s.profiles,...s.profiles]}),
    'duplicate runs': s => ({...s,runs:[...s.runs,...s.runs]}),
    'reserved ID': s => ({...s,runs:[{...s.runs[0],id:'demo-r'}]}),
    'dangling reference': s => ({...s,profiles:[]}),
    'impossible date': s => ({...s,profiles:[{...s.profiles[0],checkedAt:'2025-02-29'}]}),
    'wrong timezone': s => ({...s,runs:[{...s.runs[0],createdAt:'2026-01-01T08:15:00'}]}),
    'unknown tag': s => ({...s,profiles:[{...s.profiles[0],capabilities:{fake:'yes'}}]}),
    'mixed null': s => ({...s,runs:[{...s.runs[0],genMin:0}]}),
    'null for accepted': s => ({...s,runs:[{...s.runs[0],outcome:'accepted'}]}),
    'negative fee': s => ({...s,runs:[{...s.runs[0],extraCny:-1}]}),
    'fractional weight': s => ({...s,preferences:{...s.preferences,weights:{...s.preferences.weights,cost:0.5}}}),
    'missing checks': s => ({...s,runs:[{...s.runs[0],checks:undefined}]}),
    'invalid state': s => ({...s,profiles:[{...s.profiles[0],available:'maybe'}]}),
  }
  it.each(Object.entries(invalid))('拒绝非法数据 %s', (_name, change) => {
    const local = sample()
    expect(previewImport(JSON.stringify(change(sample())), local).ok).toBe(false)
    expect(local).toEqual(sample())
  })
  it('验证 UTF-8 字节大小、JSON 损坏和导出字段白名单', () => {
    expect(previewImport('中'.repeat(Math.ceil(IMPORT_LIMIT / 3)), emptyLibrary()).errors?.[0]).toMatch(/1 MiB/)
    expect(previewImport('{', emptyLibrary()).errors?.[0]).toMatch(/JSON/)
    expect(() => exportJson(Object.assign(sample(), {taskText:'secret'}))).toThrow(/未知字段/)
  })
  it('大库可按不超过 1 MiB 的独立快照恢复，引用、偏好和原顺序均保留', () => {
    const large = sample()
    large.profiles[0].evidence = '测'.repeat(190000)
    large.profiles.push({ ...large.profiles[0], id: 'p2' })
    large.runs.push({ ...large.runs[0], id: 'r2', profileId: 'p2' })
    let restored = emptyLibrary()
    const parts = backupParts(large)
    expect(parts.length).toBeGreaterThan(1)
    for (const part of parts) {
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(IMPORT_LIMIT)
      const preview = previewImport(part, restored)
      expect(preview.ok).toBe(true)
      restored = preview.snapshot!
    }
    expect(restored).toEqual(large)
  })
})

describe('AC-05 / AC-08 保存与并发', () => {
  it('同步保存一个版本化个人快照，刷新恢复并保留显式 null', async () => {
    const {open, entries} = memory()
    const tab = open()
    expect(tab.loadPersonalSnapshot()).toBeNull()
    expect((await tab.savePersonalSnapshot(sample())).ok).toBe(true)
    expect(open().loadPersonalSnapshot()).toEqual(sample())
    expect([...entries.keys()]).toEqual([PERSONAL_KEY])
  })
  it('两页同时基于空库写入，仅首个成功；旧页显式重新加载后可写', async () => {
    const {open} = memory(), first = open(), second = open()
    first.loadPersonalSnapshot(); second.loadPersonalSnapshot()
    const different = sample()
    different.preferences.zeroExtraOnly = true
    const [a,b] = await Promise.all([first.savePersonalSnapshot(sample()),second.savePersonalSnapshot(different)])
    expect(a.ok).toBe(true); expect(b.conflict).toBe(true)
    expect(second.hasExternalChange()).toBe(true)
    expect(second.loadPersonalSnapshot()).toEqual(sample())
    expect((await second.savePersonalSnapshot(different)).ok).toBe(true)
  })
  it('损坏快照保护至确认恢复；配额失败保留上一版本，解除限制可重试', async () => {
    const {open, entries, storage} = memory()
    entries.set(PERSONAL_KEY, 'broken')
    const tab = open()
    expect(() => tab.loadPersonalSnapshot()).toThrow(/损坏/)
    expect((await tab.savePersonalSnapshot(sample())).ok).toBe(false)
    expect(entries.get(PERSONAL_KEY)).toBe('broken')
    expect((await tab.savePersonalSnapshot(sample(), true)).ok).toBe(true)
    const setter = storage.setItem
    storage.setItem = () => { throw new DOMException('quota', 'QuotaExceededError') }
    expect((await tab.savePersonalSnapshot(emptyLibrary())).ok).toBe(false)
    expect(open().loadPersonalSnapshot()).toEqual(sample())
    storage.setItem = setter
    expect((await tab.savePersonalSnapshot(emptyLibrary())).ok).toBe(true)
  })
  it('禁用存储时仍可备份内存草稿', async () => {
    const tab = createStorageAdapter(() => { throw new Error('disabled') }, async write => write())
    expect(() => tab.loadPersonalSnapshot()).toThrow('disabled')
    expect((await tab.savePersonalSnapshot(sample())).error).toContain('disabled')
    expect(JSON.parse(tab.exportSnapshotJson(sample()))).toEqual(sample())
  })
})
