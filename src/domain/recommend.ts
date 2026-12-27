import { rubrics, weightKeys } from '../data/rules'
import type {
  BenchmarkRun, DimensionBreakdown, RecommendationItem, TaskDraft,
  TaskPilotDomainAdapter, ToolProfile, TriState, WeightConfig,
} from '../ui/contracts'
import { uniqueRuns } from './records'

type Request = Parameters<NonNullable<TaskPilotDomainAdapter['recommend']>>[0]

export function scoringWeights(weights: WeightConfig, hasPreferredTags: boolean) {
  const effective = { ...weights, fit: hasPreferredTags ? weights.fit : 0 }
  const sum = weightKeys.reduce((total, key) => total + effective[key], 0)
  const valid = sum > 0 && weightKeys.every(key =>
    Number.isInteger(weights[key]) && weights[key] >= 0 && weights[key] <= 100)
  return { effective, sum, valid }
}

function checkConditions(profile: ToolProfile, draft: TaskDraft) {
  const reasons: string[] = []
  const missingFields: string[] = []
  const failures: string[] = []
  function check(field: string, state: TriState, label: string) {
    if (state === 'unknown') missingFields.push(field)
    else if (state === 'no') failures.push(label)
    else reasons.push(label)
  }
  check('available', profile.available, '访问权限')
  for (const tag of new Set(draft.requiredTags)) {
    check(tag, profile.capabilities[tag] ?? 'unknown', '必需能力 ' + tag)
  }
  if (draft.zeroExtraOnly) {
    const fee = profile.extraFee
    check('extraFee', fee === 'zero' ? 'yes' : fee === 'positive' ? 'no' : 'unknown', '零额外预算')
  }
  return {
    excluded: failures.length > 0,
    missingFields,
    reasons: [
      ...failures.map(field => '不满足：' + field),
      ...missingFields.map(field => '待核实：' + field),
      ...reasons.map(field => '已满足：' + field),
      '核对依据：' + profile.evidence + '（' + profile.checkedAt + '）',
    ],
  }
}

function scale(value: number | null, limit: number) {
  return value === null ? null : 100 * Math.max(0, 1 - value / limit)
}

function mean(values: (number | null)[]) {
  let total = 0
  for (const value of values) {
    if (value === null) return null
    total += value
  }
  return total / values.length
}

function observations(run: BenchmarkRun) {
  const abandoned = run.outcome === 'abandoned'
  return {
    quality: abandoned ? 0 : run.checks && 25 * run.checks.filter(Boolean).length,
    speed: abandoned ? 0 : scale(run.genMin, 10),
    cost: scale(run.extraCny, 10),
    rework: abandoned ? 0 : scale(run.reworkMin, 20),
  }
}

export function recommend({ draft, preferences, profiles, runs, dataset }: Request): RecommendationItem[] {
  const length = draft.text.trim().length
  if (!draft.taskType || !length || length > 2000) return []
  const rubric = rubrics[draft.taskType]
  const preferred = [...new Set(draft.preferredTags)].filter(tag => !draft.requiredTags.includes(tag))
  const { effective, sum, valid } = scoringWeights(preferences.weights, preferred.length > 0)
  if (!valid) return []
  const belongs = (id: string) => dataset === 'demo' || !id.startsWith('demo-')
  const groups = new Map<string, BenchmarkRun[]>()
  for (const run of uniqueRuns(runs.filter(r => belongs(r.id) && belongs(r.profileId)))) {
    if (run.rubricId !== rubric) continue
    const group = groups.get(run.profileId) ?? []
    group.push(run)
    groups.set(run.profileId, group)
  }

  const results = profiles.filter(p => belongs(p.id)).map((profile): RecommendationItem => {
    const group = groups.get(profile.id) ?? []
    const { excluded, reasons, missingFields } = checkConditions(profile, draft)
    const item: RecommendationItem = {
      profileId: profile.id, profile, dataset, reasons, missingFields,
      status: 'eligible', evidenceStage: 'awaiting-runs', score: null,
      sampleCount: group.length, isSmallSample: group.length > 0 && group.length <= 2,
      contributions: [],
    }
    const last = group.reduce<BenchmarkRun | undefined>((newest, run) =>
      !newest || Date.parse(run.createdAt) > Date.parse(newest.createdAt) ? run : newest, undefined)
    if (last) item.latestMetricsSummary = {
      genMin: last.genMin, extraCny: last.extraCny, reworkMin: last.reworkMin,
      passedChecks: last.checks?.filter(Boolean).length ?? null,
    }
    if (excluded || missingFields.length) {
      item.status = excluded ? 'excluded' : 'needs-verification'
      item.evidenceStage = excluded ? 'excluded' : 'awaiting-verification'
      return item
    }
    if (!group.length) {
      reasons.push('待实测：尚无此配置与 ' + rubric + ' 的已结束记录。')
      return item
    }

    const metrics = group.map(observations)
    const unknown = preferred.filter(tag => (profile.capabilities[tag] ?? 'unknown') === 'unknown')
    const fit = !preferred.length || unknown.length ? null :
      100 * preferred.filter(tag => profile.capabilities[tag] === 'yes').length / preferred.length
    const fields = { quality: 'checks', speed: 'genMin', cost: 'extraCny', rework: 'reworkMin' }
    let weightedSum = 0
    item.contributions = weightKeys.map((key): DimensionBreakdown => {
      const weight = effective[key]
      const rawScore = key === 'fit' ? fit : mean(metrics.map(row => row[key]))
      if (weight > 0 && rawScore === null) {
        missingFields.push(...(key === 'fit' ? unknown : [fields[key]]))
        return { key, weight, rawScore, contribution: null, note: '待核实' }
      }
      const product = weight * (rawScore ?? 0)
      weightedSum += product
      return { key, rawScore, weight, contribution: product / sum }
    })
    if (missingFields.length) {
      item.status = 'needs-verification'
      item.evidenceStage = 'awaiting-verification'
      reasons.push('正权重维度缺少证据：' + missingFields.join('、'))
    } else {
      item.score = Math.round(weightedSum / sum * 10) / 10
      item.evidenceStage = 'scored'
      const strongest = item.contributions.reduce((best, entry) =>
        (entry.contribution ?? 0) > (best.contribution ?? 0) ? entry : best)
      if ((strongest.contribution ?? 0) > 0) {
        const names = { quality: '初稿质量', fit: '功能匹配', speed: '生成效率', cost: '额外成本', rework: '人工返工' }
        reasons.push(names[strongest.key] + '贡献最高：+' + strongest.contribution!.toFixed(1) + ' 分。')
      }
      reasons.push('根据 ' + group.length + ' 条 ' + rubric + ' 记录计算加权均值。')
    }
    item.limitations = ['结果限于当前配置与清单，受任务难度和人工验收影响。']
    return item
  })

  results.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) ||
    (a.profileId < b.profileId ? -1 : a.profileId > b.profileId ? 1 : 0))
  for (const [index, item] of results.entries()) {
    if (item.score === null) break
    const prev = results[index - 1]
    item.rank = prev?.score === item.score ? prev.rank : index + 1
    item.tied = prev?.score === item.score || results[index + 1]?.score === item.score
  }
  return results
}
