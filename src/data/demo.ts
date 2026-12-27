import { DEFAULT_WEIGHTS, COST_ONLY_WEIGHTS } from './rules'
import type { DataPackageSnapshot, TaskDraft } from '../ui/contracts'

export const DOCUMENTED_DEMO_SNAPSHOT: DataPackageSnapshot = {
  schemaVersion: 1,
  algorithmVersion: 'v1',
  dataset: 'demo',
  preferences: {
    weights: DEFAULT_WEIGHTS,
    zeroExtraOnly: false,
  },
  profiles: [
    {
      id: 'demo-a',
      tool: '示例甲',
      version: 'fixture-1',
      channel: 'web',
      accessPlan: '演示甲套餐',
      available: 'yes',
      extraFee: 'zero',
      capabilities: { table: 'yes', chart: 'yes' },
      evidence: '合成夹具',
      checkedAt: '2026-01-01',
    },
    {
      id: 'demo-b',
      tool: '示例乙',
      version: 'fixture-1',
      channel: 'web',
      accessPlan: '演示乙套餐',
      available: 'yes',
      extraFee: 'positive',
      capabilities: { table: 'yes', chart: 'no' },
      evidence: '合成夹具',
      checkedAt: '2026-01-01',
    },
  ],
  runs: [
    {
      id: 'demo-r1',
      profileId: 'demo-a',
      caseId: 'data-01',
      rubricId: 'data-v1',
      createdAt: '2026-01-01T10:00:00Z',
      checks: [true, true, true, false],
      outcome: 'accepted',
      genMin: 2,
      reworkMin: 12,
      extraCny: 0,
    },
    {
      id: 'demo-r2',
      profileId: 'demo-b',
      caseId: 'data-01',
      rubricId: 'data-v1',
      createdAt: '2026-01-01T11:00:00Z',
      checks: [true, true, true, true],
      outcome: 'accepted',
      genMin: 3,
      reworkMin: 2,
      extraCny: 2,
    },
  ],
}

export const scenarios = [
  { id: 'default-unbounded', shortTitle: '默认权重', acceptanceRef: 'AC-03', summary: '在预算不限时比较两组同类实测。' },
  { id: 'cost-only', shortTitle: '仅看成本', acceptanceRef: 'AC-03', summary: '将全部权重分配给额外成本。' },
  { id: 'zero-budget', shortTitle: '零额外预算', acceptanceRef: 'AC-02', summary: '只允许本次零新增支出。' },
  { id: 'unknown-chart', shortTitle: '能力待核实', acceptanceRef: 'AC-04', summary: '将示例乙的图表能力标记为未知。' },
  { id: 'feedback', shortTitle: '追加反馈', acceptanceRef: '算法 §5', summary: '为示例甲加入第二条合成记录，返工时间改为 4 分钟。' },
] as const

export type DemoScenarioId = typeof scenarios[number]['id']

export function demoInputs(id: DemoScenarioId) {
  const snapshot = DOCUMENTED_DEMO_SNAPSHOT
  const draft: TaskDraft = {
    text: '分析一组实验数据，制作图表并写出结论', taskType: 'data',
    requiredTags: [], preferredTags: ['table', 'chart'], zeroExtraOnly: id === 'zero-budget',
  }
  const weights = id === 'cost-only' ? COST_ONLY_WEIGHTS : DEFAULT_WEIGHTS
  const profiles = snapshot.profiles.map(profile => id === 'unknown-chart' && profile.id === 'demo-b'
    ? { ...profile, capabilities: { ...profile.capabilities, chart: 'unknown' as const } } : profile)
  const runs = id === 'feedback' ? [...snapshot.runs, {
    ...snapshot.runs[0], id: 'demo-r3', reworkMin: 4, createdAt: '2026-01-02T10:00:00Z',
  }] : snapshot.runs
  return { draft, preferences: { weights, zeroExtraOnly: draft.zeroExtraOnly }, profiles, runs, dataset: snapshot.dataset }
}
