import { useState } from 'react'
import { CAPABILITY_TAGS, DIMENSION_LIST, TASK_TYPE_META } from '../constants'
import { DOCUMENTED_DEMO_SNAPSHOT, scenarios, demoInputs, type DemoScenarioId } from '../../data/demo'
import type { TaskPilotDomainAdapter, WeightConfig } from '../contracts'
import { scoringWeights } from '../../domain/recommend'
import { Badge } from '../components/Badge'
import { Card } from '../components/Card'
import { DimensionRadarChart } from '../components/DimensionRadarChart'
import {
  CheckIcon,
  ChevronDownIcon,
  CodeBracketIcon,
  CopyIcon,
  FlaskIcon,
} from '../components/Icons'
import { RecommendationCard } from '../components/RecommendationCard'
import { WeightDistributionBar } from '../components/WeightDistributionBar'

export function DemoView({ domainAdapter }: { domainAdapter: TaskPilotDomainAdapter }) {
  const [scenarioId, setScenarioId] = useState<DemoScenarioId>('default-unbounded')
  const [showRawFixture, setShowRawFixture] = useState(false)
  const [copiedFixture, setCopiedFixture] = useState(false)

  const [customWeights, setCustomWeights] = useState<WeightConfig | null>(null)
  const preset = scenarios.find(s => s.id === scenarioId)!
  const inputs = demoInputs(scenarioId)
  const weights = customWeights ?? inputs.preferences.weights
  const preferences = { ...inputs.preferences, weights }
  const results = domainAdapter.recommend?.({ ...inputs, preferences }) ?? []
  const valid = scoringWeights(weights, inputs.draft.preferredTags.length > 0).valid
  const scenario = { ...preset, ...inputs.draft, weights, results }
  const snapshot = { ...DOCUMENTED_DEMO_SNAPSHOT, preferences,
    profiles: inputs.profiles, runs: inputs.runs }

  const eligibleScoredItems = scenario.results.filter(
    (item) => item.status === 'eligible' && item.score !== null,
  )

  async function handleCopyFixture() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(snapshot, null, 2))
      setCopiedFixture(true)
      window.setTimeout(() => setCopiedFixture(false), 2000)
    } catch {
      setShowRawFixture(true)
    }
  }

  return (
    <div className="tp-view-enter space-y-6">
      {/* Synthetic Read-only Demo Banner */}
      <div className="rounded-xl border border-[#9486D1]/35 bg-[#151423] px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#9486D1]/35 bg-[#9486D1]/16 text-[#C7BDF2]">
              <FlaskIcon className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="demo" dot>
                  虚构示例 · 只读合成数据
                </Badge>
                <span className="font-mono-code text-[11px] text-[#A29AC4]">
                  dataset: &quot;demo&quot; · schemaVersion: 1 · algorithmVersion: v1
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#C2C7DA]">
                本页展示的「示例甲」「示例乙」及其耗时、费用与得分均严格取自设计文档（
                <code className="font-mono-code text-[#D4CEF2]">DATA_SCHEMA.md</code> &amp;{' '}
                <code className="font-mono-code text-[#D4CEF2]">ALGORITHM.md</code>
                ）的合成算例，不代表任何真实 AI 产品性能，且与个人实测库完全独立。
              </p>
            </div>
          </div>

          <Badge tone="warning">同一领域引擎 · 实时计算</Badge>
        </div>
      </div>

      {/* Heading */}
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-[#F3F5FB] sm:text-[26px]">
          演示模式 · 可核对推荐评分算例
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#929DB4]">
          切换以下设计文档规定的验收场景，直观观察权重变化、零额外预算硬筛选与未知偏好能力校验对推荐排序和得分贡献的影响。
        </p>
      </div>

      {/* 4 Documented Scenario Switcher */}
      <div
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        role="tablist"
        aria-label="选择文档合成演示场景"
      >
        {scenarios.map((item) => {
          const active = item.id === scenario.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => { setScenarioId(item.id); setCustomWeights(null) }}
              className={`rounded-xl border p-3.5 text-left transition-all duration-150 ${
                active
                  ? 'border-[#8D97E3]/65 bg-[#171B2B] shadow-[inset_0_1px_0_rgba(167,175,245,0.2)]'
                  : 'border-slate-400/14 bg-[#11141C] hover:border-slate-400/28 hover:bg-[#151A25]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-sm font-semibold ${
                    active ? 'text-[#F3F5FB]' : 'text-[#CBD3E4]'
                  }`}
                >
                  {item.shortTitle}
                </span>
                <span className="font-mono-code text-[10px] text-[#8E99B4]">
                  {item.acceptanceRef.split(' ')[0]}
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#8A95AC]">
                {item.summary}
              </p>
            </button>
          )
        })}
      </div>

      {/* Active Scenario Context Strip */}
      <Card
        title={scenario.shortTitle}
        subtitle={scenario.summary}
        headerBadge={<Badge tone="demo">{scenario.acceptanceRef}</Badge>}
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-6">
            <div className="text-xs text-[#8D98B0]">演示任务与筛选条件</div>
            <div className="rounded-lg border border-slate-400/12 bg-[#0D1017] p-3 text-xs text-[#DCE2F0]">
              {scenario.text}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="neutral">任务类型：{scenario.taskType}</Badge>
              <Badge tone="neutral">清单：{TASK_TYPE_META.data.rubricId}</Badge>
              <Badge tone={scenario.zeroExtraOnly ? 'warning' : 'neutral'}>
                预算：{scenario.zeroExtraOnly ? '零额外支出 (¥0)' : '不限制'}
              </Badge>
              <Badge tone="accent">
                偏好标签：
                {scenario.preferredTags
                  .map((t) => CAPABILITY_TAGS.find((c) => c.id === t)?.label ?? t)
                  .join('、')}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-lg border border-slate-400/12 bg-[#0D1017] p-3.5 lg:col-span-6">
            <WeightDistributionBar weights={weights} />
            <details className="mt-3 text-xs text-[#B5C0D4]">
              <summary>调整演示权重</summary>
              {DIMENSION_LIST.map(dim => (
                <label key={dim.key} className="mt-2 flex items-center gap-3">
                  {dim.label}
                  <input type="range" className="tp-slider" min="0" max="100" value={weights[dim.key]}
                    onChange={e => setCustomWeights({ ...weights, [dim.key]: Number(e.target.value) })} />
                  {weights[dim.key]}
                </label>
              ))}
            </details>
          </div>
        </div>
      </Card>

      {/* Main Comparison Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Ranked Explainable Cards */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#E8ECF6]">
              推荐排序与五维贡献拆解
            </h2>
            <span className="text-xs text-[#8893AA]">
              可评分候选 {eligibleScoredItems.length} / {scenario.results.length}
            </span>
          </div>

          <div className="space-y-4">
            {scenario.results.map((item, idx) => {
              const rank =
                item.rank
              return (
                <RecommendationCard
                  key={`${scenario.id}-${item.profileId}`}
                  item={item}
                  rank={rank}
                  defaultExpanded={idx === 0}
                />
              )
            })}
          </div>

          <p className="rounded-lg border border-slate-400/12 bg-[#10131B] px-3.5 py-2.5 text-xs leading-relaxed text-[#8E99B0]">
            {valid ? "得分按当前有效权重归一化，完整计算依据可在候选卡中展开。" : "当前有效权重合计为 0，请调整权重。"}
          </p>
        </div>

        {/* Right: Radar Visualization + Comparative Metrics Table */}
        <div className="space-y-6 lg:col-span-5">
          <Card
            title="维度可视化对比"
            subtitle="展示原始五维得分（0–100）；缺失或排除项不强行补零计入总分。"
          >
            <DimensionRadarChart items={scenario.results} />
          </Card>

          <Card
            title="原始合成指标与分项对照"
            subtitle="耗时与费用显示最近一条合成记录，维度分按同组记录计算。"
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-400/14 text-[11px] text-[#8490A8]">
                    <th className="py-2 pr-3 font-medium">维度 / 指标</th>
                    {scenario.results.map((r) => (
                      <th key={r.profileId} className="px-2 py-2 font-medium text-[#D8DFEE]">
                        {r.profile.tool}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10 font-mono-code tabular-nums text-[#C4CDE0]">
                  <tr>
                    <td className="py-2 pr-3 font-sans text-[#94A0B8]">费用属性</td>
                    {scenario.results.map((r) => (
                      <td key={r.profileId} className="px-2 py-2">
                        {r.profile.extraFee}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-sans text-[#94A0B8]">chart 能力</td>
                    {scenario.results.map((r) => (
                      <td
                        key={r.profileId}
                        className={`px-2 py-2 ${
                          r.profile.capabilities.chart === 'unknown'
                            ? 'text-[#E2BA7B]'
                            : ''
                        }`}
                      >
                        {r.profile.capabilities.chart ?? 'missing'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-sans text-[#94A0B8]">生成 / 返工 / 费用</td>
                    {scenario.results.map((r) => (
                      <td key={r.profileId} className="px-2 py-2 text-[11px]">
                        {r.latestMetricsSummary
                          ? `${r.latestMetricsSummary.genMin}m / ${r.latestMetricsSummary.reworkMin}m / ¥${r.latestMetricsSummary.extraCny}`
                          : '—'}
                      </td>
                    ))}
                  </tr>
                  {DIMENSION_LIST.map((dim) => (
                    <tr key={dim.key}>
                      <td className="py-2 pr-3 font-sans text-[#94A0B8]">
                        {dim.code} · {dim.label}
                      </td>
                      {scenario.results.map((r) => {
                        const c = r.contributions.find((x) => x.key === dim.key)
                        return (
                          <td key={r.profileId} className="px-2 py-2">
                            {c?.rawScore !== null && c?.rawScore !== undefined ? (
                              <span>
                                {c.rawScore}
                                {c.contribution !== null && c.weight > 0 && (
                                  <span className="ml-1 text-[10px] text-[#9EA8E4]">
                                    (+{c.contribution.toFixed(1)})
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="text-[#78839B]">—</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                  <tr className="bg-[#151A26]/70 font-semibold text-[#F1F4FB]">
                    <td className="py-2.5 pr-3 font-sans">综合总分</td>
                    {scenario.results.map((r) => (
                      <td key={r.profileId} className="px-2 py-2.5">
                        {r.score !== null ? r.score.toFixed(1) : '留空'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      {/* Collapsible Raw Demo JSON Fixture */}
      <section className="tp-surface rounded-xl">
        <button
          type="button"
          onClick={() => setShowRawFixture((prev) => !prev)}
          aria-expanded={showRawFixture}
          className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-400/5 rounded-xl"
        >
          <div className="flex flex-wrap items-center gap-2">
            <CodeBracketIcon className="h-4 w-4 text-[#9AA3E6]" />
            <span className="text-sm font-medium text-[#E5EAF5]">
              检视完整只读合成演示包 JSON（当前场景）
            </span>
            <Badge tone="demo">只读夹具</Badge>
          </div>
          <ChevronDownIcon
            className={`h-4 w-4 text-[#8E99B0] transition-transform duration-150 ${
              showRawFixture ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showRawFixture && (
          <div className="border-t border-slate-400/12 px-5 py-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8D98B0]">
                以下为当前场景使用的配置、同类记录与权重。
              </span>
              <button
                type="button"
                onClick={handleCopyFixture}
                className="inline-flex items-center gap-1 rounded-md border border-slate-400/18 bg-[#151A25] px-2.5 py-1 text-xs text-[#DCE2F0] hover:border-[#7F89CF]/45"
              >
                {copiedFixture ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-[#7ACBB0]" />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5 text-[#9AA3E6]" />
                    <span>复制演示 JSON</span>
                  </>
                )}
              </button>
            </div>
            <pre className="font-mono-code max-h-80 overflow-auto rounded-lg border border-slate-400/12 bg-[#0A0C12] p-3.5 text-[11px] leading-relaxed text-[#BAC4DA]">
              {JSON.stringify(snapshot, null, 2)}
            </pre>
          </div>
        )}
      </section>
    </div>
  )
}
