import { describe, expect, it } from 'vitest'
import { demoInputs } from '../src/data/demo'
import { domainEngine as engine } from '../src/domain/adapter'
import type { BenchmarkRun, ToolProfile } from '../src/ui/contracts'

describe('AC-01 分类与确认', () => {
  it('每个不同词只计一次，保留各类命中词', () => {
    const result = engine.classifyTask('  报告报告 图表和拟合  ', null)
    expect(result.suggestedType).toBe('data')
    expect(result.matchedKeywords.writing).toEqual(['报告'])
    expect(engine.classifyTask('写实验报告', null).suggestedType).toBe('writing')
  })
  it.each([' ', '请处理一下', '调试图表'])('空白、无命中和并列不猜测类别：%s', text => {
    expect(engine.classifyTask(text, null).suggestedType).toBeNull()
  })
  it('手选优先，仍可查看规则建议', () => {
    expect(engine.classifyTask('调试代码', 'writing')).toMatchObject({
      suggestedType: 'code', status: 'manual', confirmedType: 'writing',
    })
  })
})

describe('AC-02 硬条件与来源', () => {
  it('零预算排除收费、保留零支出，预算不限时费用属性未知不阻塞', () => {
    const input = demoInputs('zero-budget')
    expect(engine.recommend(input).map(item => item.status)).toEqual(['eligible', 'excluded'])
    const unknown: ToolProfile = { ...input.profiles[0], extraFee: 'unknown' }
    expect(engine.recommend({ ...input, profiles: [unknown] })[0].missingFields).toContain('extraFee')
    input.draft.zeroExtraOnly = false
    expect(engine.recommend({ ...input, profiles: [unknown] })[0].score).toBe(77.5)
  })
  it('必要条件只要一项不满足就排除，明确不符合优先于未知', () => {
    const input = demoInputs('default-unbounded')
    input.draft.requiredTags = ['table','chart','file-input']
    const [a,b] = engine.recommend(input)
    expect(a).toMatchObject({ status: 'needs-verification', missingFields: ['file-input'], score: null })
    expect(b).toMatchObject({ status: 'excluded', score: null })
    for (const available of ['no', 'unknown'] as const) {
      const profile = { ...input.profiles[0], available }
      expect(engine.recommend({ ...input, profiles: [profile] })[0].status)
        .toBe(available === 'no' ? 'excluded' : 'needs-verification')
    }
  })
  it('个人库不使用演示配置或演示记录', () => {
    const input = demoInputs('default-unbounded')
    const profile = { ...input.profiles[0], id: 'mine' }
    expect(engine.recommend({ ...input, dataset: 'personal', profiles: [...input.profiles, profile],
      runs: [{ ...input.runs[0], profileId: 'mine' }] })).toMatchObject([
      { profileId: 'mine', score: null, sampleCount: 0, evidenceStage: 'awaiting-runs' },
    ])
  })
})

describe('AC-03 / AC-04 分项计算与证据', () => {
  it('三组指定复算，贡献之和可追溯', () => {
    const [b, a] = engine.recommend(demoInputs('default-unbounded'))
    expect([a.score, b.score]).toEqual([77.5, 79])
    expect(b.contributions.map(row => row.contribution)).toEqual([30, 12.5, 10.5, 8, 18])
    expect(engine.recommend(demoInputs('cost-only')).map(i => i.score)).toEqual([100, 80])
    expect(engine.recommend(demoInputs('feedback'))[0]).toMatchObject({ score: 81.5, sampleCount: 2 })
    expect(engine.recommend(demoInputs('default-unbounded'))[1].sampleCount).toBe(1)
  })
  it('按单条记录评分后平均；排除其他配置、其他清单，重复 ID 不增样本', () => {
    const input = demoInputs('default-unbounded')
    const base = input.runs[0]
    const runs = [base, base, { ...base, id: 'slow', genMin: 20 },
      { ...base, id: 'other', rubricId: 'code-v1' as const }, input.runs[1]]
    const [item] = engine.recommend({ ...input, profiles: [input.profiles[0]], runs })
    expect(item.sampleCount).toBe(2)
    expect(item.contributions.find(c => c.key === 'speed')?.rawScore).toBe(40)
  })
  it('按显示分数并列，配置 ID 以 ASCII 顺序展示', () => {
    const input = demoInputs('default-unbounded')
    const profiles = ['a', 'B'].map(id => ({ ...input.profiles[0], id }))
    const runs = profiles.map(profile => ({ ...input.runs[0], id: profile.id, profileId: profile.id,
      reworkMin: profile.id === 'a' ? 11.99 : 12 }))
    expect(engine.recommend({ ...input, profiles, runs }).map(r => [r.profileId,r.rank,r.tied,r.score]))
      .toEqual([['B',1,true,77.5],['a',1,true,77.5]])
  })
  it.each(['unknown', undefined] as const)('未知或缺省偏好在正权重时阻塞：%s', chart => {
    const input = demoInputs('default-unbounded')
    const profiles = [{ ...input.profiles[1], capabilities: { table: 'yes' as const, chart } }]
    expect(engine.recommend({ ...input, profiles })[0]).toMatchObject({
      missingFields: ['chart'], score: null, evidenceStage: 'awaiting-verification',
    })
    expect(engine.recommend({ ...demoInputs('cost-only'), profiles })[0].score).toBe(80)
    expect(engine.recommend({ ...input, profiles, runs: [] })[0].evidenceStage).toBe('awaiting-runs')
  })
  it('必要标签优先，偏好去重，移除 F 后重新归一化', () => {
    const input = demoInputs('default-unbounded')
    input.draft.requiredTags = ['table']
    input.draft.preferredTags = ['table','chart','chart']
    const b = engine.recommend(input).find(i => i.profileId === 'demo-b')!
    expect(b.contributions.find(c => c.key === 'fit')?.rawScore).toBe(0)
    input.draft.preferredTags = ['table']
    expect(engine.recommend(input)[0].score).toBe(88.7)
  })
  it.each([0, -1, 10.5, 101, NaN])('无效权重不产生总分：%s', cost => {
    const input = demoInputs('cost-only')
    input.preferences = { ...input.preferences, weights: { ...input.preferences.weights, cost } }
    expect(engine.recommend(input)).toEqual([])
  })
  it('移除 F 后权重合计为零、无类型、空白、超长均不评分', () => {
    const input = demoInputs('cost-only')
    expect(engine.recommend({ ...input, draft: { ...input.draft, preferredTags: [] },
      preferences: { zeroExtraOnly: false, weights: {quality:0,fit:100,speed:0,cost:0,rework:0} } })).toEqual([])
    for (const patch of [{taskType:null}, {text:'  '}, {text:'字'.repeat(2001)}]) {
      expect(engine.recommend({ ...input, draft: { ...input.draft, ...patch } })).toEqual([])
    }
  })
  it('成本缺失只阻塞正成本权重，已放弃记录的 Q/E/R 为零', () => {
    const input = demoInputs('default-unbounded')
    const run: BenchmarkRun = { ...input.runs[0], outcome: 'abandoned', checks:null, genMin:null, reworkMin:null, extraCny:null }
    const params = { ...input, profiles:[input.profiles[0]], runs:[run] }
    expect(engine.recommend(params)[0]).toMatchObject({ score:null,missingFields:['extraCny'] })
    const [item] = engine.recommend({ ...params, preferences: {zeroExtraOnly:false,weights:{...input.preferences.weights,cost:0}} })
    expect(item.contributions.map(c => c.rawScore)).toEqual([0,100,0,null,0])
    expect(item.score).toBe(27.8)
    expect(engine.recommend({ ...params, runs:[{ ...run, extraCny:0 }] })[0].score).toBe(35)
  })
})

describe('历史统计', () => {
  const first = demoInputs('default-unbounded').runs[1]
  const abandoned: BenchmarkRun = { ...first, id:'no-draft', outcome:'abandoned', checks:null, genMin:null, reworkMin:null }
  it('通过率包含放弃记录，中位数跳过未观测值，包含实测零分钟', () => {
    expect(engine.summarizeRuns([first, abandoned, first])).toMatchObject({
      totalRuns:2, acceptedCount:1, abandonedCount:1, noDraftCount:1, firstPassRate:50, medianReworkMin:2,
    })
    expect(engine.summarizeRuns([first, { ...first, id:'zero', reworkMin:0 }]).medianReworkMin).toBe(1)
    expect(engine.summarizeRuns([abandoned]).medianReworkMin).toBeNull()
    expect(engine.summarizeRuns([first], 'code-v1')).toMatchObject({ totalRuns:0, firstPassRate:null })
  })
})
