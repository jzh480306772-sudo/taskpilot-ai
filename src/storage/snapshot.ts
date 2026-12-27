import { DEFAULT_WEIGHTS, rubrics, weightKeys } from '../data/rules'
import { CAPABILITY_TAGS } from '../ui/constants'
import type { DataPackageSnapshot } from '../ui/contracts'

export const IMPORT_LIMIT = 1024 * 1024

export function emptyLibrary(): DataPackageSnapshot {
  return { schemaVersion: 1, algorithmVersion: 'v1', dataset: 'personal',
    preferences: { weights: { ...DEFAULT_WEIGHTS }, zeroExtraOnly: false }, profiles: [], runs: [] }
}

function requireField(ok: unknown, where: string, message: string): asserts ok {
  if (!ok) throw new Error(where + '：' + message)
}

function fields(value: unknown, where: string, allowed: string[], required = allowed): Record<string, unknown> {
  requireField(value !== null && typeof value === 'object' && !Array.isArray(value), where, '需要对象')
  const object = value as Record<string, unknown>
  for (const key of Object.keys(object)) requireField(allowed.includes(key), where + '.' + key, '未知字段')
  for (const key of required) requireField(Object.hasOwn(object, key), where + '.' + key, '缺少字段')
  return object
}

const identifier = (v: unknown): v is string => typeof v === 'string' &&
  /^[A-Za-z0-9_-]{1,64}$/.test(v) && !v.startsWith('demo-')
const nonnegative = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0
const triState = (v: unknown) => v === 'yes' || v === 'no' || v === 'unknown'

function dateValid(date: unknown): date is string {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(date + 'T00:00:00Z')
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

function timestampValid(v: unknown) {
  return typeof v === 'string' && dateValid(v.slice(0, 10)) &&
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(v) &&
    Number.isFinite(Date.parse(v))
}

export function validateSnapshot(value: unknown): asserts value is DataPackageSnapshot {
  const root = fields(value, '快照', ['schemaVersion','algorithmVersion','dataset','preferences','profiles','runs'])
  requireField(root.schemaVersion === 1 && root.algorithmVersion === 'v1', '版本', '仅支持 schemaVersion 1 和 algorithmVersion v1')
  requireField(root.dataset === 'personal', 'dataset', '仅接受个人数据')
  const pref = fields(root.preferences, 'preferences', ['weights','zeroExtraOnly'])
  requireField(typeof pref.zeroExtraOnly === 'boolean', 'zeroExtraOnly', '需要布尔值')
  const weights = fields(pref.weights, 'preferences.weights', weightKeys)
  for (const key of weightKeys) {
    const w = weights[key]
    requireField(typeof w === 'number' && Number.isInteger(w) && w >= 0 && w <= 100, 'weights.' + key, '需要 0–100 整数')
  }
  requireField(weightKeys.some(k => Number(weights[k]) > 0), 'weights', '至少一项须为正数')
  requireField(Array.isArray(root.profiles), 'profiles', '需要数组')
  requireField(Array.isArray(root.runs), 'runs', '需要数组')
  const profileIds = new Set<string>()
  const runIds = new Set<string>()
  const tags = CAPABILITY_TAGS.map(tag => tag.id)
  function register(id: unknown, ids: Set<string>, where: string) {
    requireField(identifier(id), where + '.id', '需要合法个人 ID')
    requireField(!ids.has(id), where + '.id', '包内重复 ID ' + id)
    ids.add(id)
  }
  root.profiles.forEach((entry, index) => {
    const path = 'profiles[' + index + ']'
    const p = fields(entry, path, ['id','tool','version','channel','accessPlan','available','extraFee','capabilities','evidence','checkedAt'])
    register(p.id, profileIds, path)
    for (const key of ['tool','version','channel','accessPlan','evidence']) {
      requireField(typeof p[key] === 'string', path + '.' + key, '需要字符串')
    }
    requireField(triState(p.available), path + '.available', '访问状态无效')
    requireField(['zero','positive','unknown'].some(v => v === p.extraFee), path + '.extraFee', '费用状态无效')
    const capabilities = fields(p.capabilities, path + '.capabilities', tags, [])
    for (const [key, state] of Object.entries(capabilities)) requireField(triState(state), path + '.capabilities.' + key, '能力状态无效')
    requireField(dateValid(p.checkedAt), path + '.checkedAt', '需要有效 YYYY-MM-DD 日期')
  })
  root.runs.forEach((entry, index) => {
    const path = 'runs[' + index + ']'
    const r = fields(entry, path, ['id','profileId','caseId','rubricId','createdAt','outcome','checks','genMin','reworkMin','extraCny'])
    register(r.id, runIds, path)
    requireField(identifier(r.profileId) && profileIds.has(r.profileId), path + '.profileId', '必须引用本包个人配置')
    requireField(identifier(r.caseId), path + '.caseId', '脱敏材料 ID 无效')
    requireField(Object.values(rubrics).some(id => id === r.rubricId), path + '.rubricId', '清单无效')
    requireField(timestampValid(r.createdAt), path + '.createdAt', '需要有效的带时区 ISO 时间')
    requireField(r.outcome === 'abandoned' || r.outcome === 'accepted', path + '.outcome', '交付状态无效')
    if (!(r.outcome === 'abandoned' && r.checks === null && r.genMin === null && r.reworkMin === null)) {
      requireField(Array.isArray(r.checks) && r.checks.length === 4 && r.checks.every(v => typeof v === 'boolean'), path + '.checks', '需要四项布尔值；未出初稿放弃时检查与耗时同时为空')
      requireField(nonnegative(r.genMin), path + '.genMin', '需要有限非负分钟数')
      requireField(nonnegative(r.reworkMin), path + '.reworkMin', '需要有限非负分钟数')
    }
    requireField(r.extraCny === null || nonnegative(r.extraCny), path + '.extraCny', '需要有限非负金额或 null')
  })
}

function canonical(entity: unknown) {
  return JSON.stringify(entity, (_key, value) => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value)
}

export function previewImport(raw: string, local: DataPackageSnapshot) {
  try {
    if (new TextEncoder().encode(raw).length > IMPORT_LIMIT) throw new Error('文件超过 1 MiB')
    const incoming: unknown = JSON.parse(raw.replace(/^\uFEFF/, ''))
    validateSnapshot(incoming)
    const conflictIds: string[] = []
    let skipped = 0
    function merge<T extends { id: string }>(current: T[], imported: T[], kind: string): T[] {
      const byId = new Map(current.map(item => [item.id, item]))
      const merged = [...current]
      for (const item of imported) {
        const existing = byId.get(item.id)
        if (!existing) merged.push(item)
        else if (canonical(existing) === canonical(item)) skipped++
        else conflictIds.push(kind + '.' + item.id)
      }
      return merged
    }
    const profiles = merge(local.profiles, incoming.profiles, 'profiles')
    const runs = merge(local.runs, incoming.runs, 'runs')
    if (conflictIds.length) return { ok: false as const, errors: ['相同 ID 内容冲突：' + conflictIds.join('、')], conflictIds }
    const preferences = local.profiles.length || local.runs.length ? local.preferences : incoming.preferences
    return { ok: true as const, snapshot: { ...local, preferences, profiles, runs }, skipped }
  } catch (error) {
    return { ok: false as const, errors: [error instanceof SyntaxError ? 'JSON 语法错误' : errorMessage(error)] }
  }
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

export function exportJson(snapshot: DataPackageSnapshot) {
  validateSnapshot(snapshot)
  return JSON.stringify(snapshot)
}
