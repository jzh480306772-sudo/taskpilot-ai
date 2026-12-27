import { useState } from 'react'
import { DIMENSION_LIST } from '../constants'
import type { RecommendationItem } from '../contracts'
import { Badge, type BadgeTone } from './Badge'
import { AlertIcon, ChevronDownIcon } from './Icons'

interface RecommendationCardProps {
  item: RecommendationItem
  rank?: number
  defaultExpanded?: boolean
}

const STATUS_LABEL: Record<RecommendationItem['status'], { label: string; tone: BadgeTone }> = {
  eligible: { label: '符合条件', tone: 'eligible' },
  'needs-verification': { label: '待核实', tone: 'warning' },
  excluded: { label: '已排除', tone: 'excluded' },
}

export function RecommendationCard({
  item,
  rank,
  defaultExpanded = false,
}: RecommendationCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const statusMeta = STATUS_LABEL[item.status]
  const isScored = item.score !== null && item.status === 'eligible'

  return (
    <article
      className={`rounded-xl border transition-colors duration-150 ${
        item.status === 'excluded'
          ? 'border-slate-500/12 bg-[#10131A]/75 opacity-85'
          : item.status === 'needs-verification'
            ? 'border-[#C99A52]/28 bg-[#121620]'
            : rank === 1
              ? 'border-[#7F89CF]/38 bg-[#131724]'
              : 'border-slate-400/14 bg-[#11141C]'
      }`}
    >
      <div className="p-4 sm:p-5">
        {/* Header Row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {rank !== undefined && isScored ? (
                <span
                  className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 font-mono-code text-xs font-semibold tabular-nums ${
                    rank === 1
                      ? 'bg-[#7F89CF]/22 text-[#C8CEFA] ring-1 ring-[#7F89CF]/40'
                      : 'bg-slate-400/10 text-slate-300'
                  }`}
                >
                  {item.tied ? '并列 ' : ''}#{rank}
                </span>
              ) : (
                <span className="inline-flex h-6 items-center justify-center rounded-md bg-slate-500/10 px-2 font-mono-code text-xs text-slate-400">
                  —
                </span>
              )}

              <h3 className="text-base font-semibold tracking-tight text-[#F1F4FA]">
                {item.profile.tool}
              </h3>

              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>

              {item.dataset === 'demo' && <Badge tone="demo">虚构示例</Badge>}

              {item.evidenceStage === 'engine-pending' && (
                <Badge tone="warning">待算法接入</Badge>
              )}

              {item.isSmallSample && item.sampleCount > 0 && (
                <Badge tone="neutral">小样本 ({item.sampleCount})</Badge>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8994AB]">
              <span className="font-mono-code text-[#A7B2C8]">{item.profileId}</span>
              <span>版本：{item.profile.version}</span>
              <span>渠道：{item.profile.channel}</span>
              <span>套餐：{item.profile.accessPlan}</span>
              <span>核对：{item.profile.checkedAt}</span>
            </div>
          </div>

          {/* Total Score Box */}
          <div className="flex shrink-0 flex-col items-end">
            <span className="text-[11px] uppercase tracking-wider text-[#7B879E]">
              加权总分
            </span>
            {isScored ? (
              <div className="mt-0.5 flex items-baseline gap-1 font-mono-code tabular-nums">
                <span className="text-2xl font-semibold tracking-tight text-[#F3F5FB]">
                  {item.score?.toFixed(1)}
                </span>
                <span className="text-xs text-[#7B879E]">/ 100</span>
              </div>
            ) : (
              <div className="mt-0.5 flex items-baseline gap-1 font-mono-code">
                <span className="text-xl font-medium text-[#7B879E]">—</span>
                <span className="text-[11px] text-[#8E99B0]">
                  {item.status === 'excluded'
                    ? '已排除'
                    : item.status === 'needs-verification'
                      ? '总分留空'
                      : '待实测'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Missing Fields Alert */}
        {item.missingFields.length > 0 && (
          <div className="mt-3.5 flex items-start gap-2 rounded-lg border border-[#C99A52]/28 bg-[#C99A52]/10 px-3 py-2 text-xs text-[#E4C187]">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#D8AA60]" />
            <div>
              <span className="font-medium">缺失或未核实项：</span>
              <span className="font-mono-code">{item.missingFields.join(', ')}</span>
              <span className="ml-1 text-[#D1B585]">
                （请核对所列条件或观测值）
              </span>
            </div>
          </div>
        )}

        {/* Stacked Contribution Bar (when scored) */}
        {isScored && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#96A2B8]">五维加权贡献拆解</span>
              <span className="font-mono-code text-[11px] tabular-nums text-[#8F9BB3]">
                {item.contributions
                  .filter((c) => c.weight > 0 && c.contribution !== null)
                  .map((c) => {
                    const meta = DIMENSION_LIST.find((d) => d.key === c.key)
                    return `${meta?.code} +${c.contribution?.toFixed(1)}`
                  })
                  .join(' · ')}
              </span>
            </div>

            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#1B2130] ring-1 ring-slate-400/12">
              {DIMENSION_LIST.map((dim) => {
                const entry = item.contributions.find((c) => c.key === dim.key)
                const contrib = entry?.contribution ?? 0
                if (!entry || entry.weight === 0 || contrib <= 0) return null
                return (
                  <div
                    key={dim.key}
                    style={{ width: `${Math.min(100, contrib)}%`, backgroundColor: dim.colorHex }}
                    className="h-full transition-[width] duration-200"
                    title={`${dim.code} ${dim.label}：原始 ${entry.rawScore} × 权重占比 → 贡献 +${contrib.toFixed(1)}`}
                  />
                )
              })}
            </div>
          </div>
        )}

        {/* Primary Reasons */}
        {item.reasons.length > 0 && (
          <ul className="mt-3.5 space-y-1.5 text-xs leading-relaxed text-[#B6C0D4]">
            {item.reasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#7F89CF]"
                  aria-hidden="true"
                />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Raw Metrics Trace Strip + Toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/10 pt-3">
          {item.latestMetricsSummary ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8D98AF] tabular-nums">
              <span>
                样本数：
                <strong className="font-mono-code font-medium text-[#D5DCEC]">
                  {item.sampleCount}
                </strong>
              </span>
              <span>
                生成：
                <strong className="font-mono-code font-medium text-[#D5DCEC]">
                  {item.latestMetricsSummary.genMin !== null
                    ? `${item.latestMetricsSummary.genMin} min`
                    : 'null'}
                </strong>
              </span>
              <span>
                返工：
                <strong className="font-mono-code font-medium text-[#D5DCEC]">
                  {item.latestMetricsSummary.reworkMin !== null
                    ? `${item.latestMetricsSummary.reworkMin} min`
                    : 'null'}
                </strong>
              </span>
              <span>
                新增费用：
                <strong className="font-mono-code font-medium text-[#D5DCEC]">
                  {item.latestMetricsSummary.extraCny !== null
                    ? `¥${item.latestMetricsSummary.extraCny}`
                    : '未知'}
                </strong>
              </span>
              {item.latestMetricsSummary.passedChecks !== null && (
                <span>
                  初稿检查：
                  <strong className="font-mono-code font-medium text-[#D5DCEC]">
                    {item.latestMetricsSummary.passedChecks}/4
                  </strong>
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs text-[#7D889F]">
              样本数：{item.sampleCount} · 证据来源：{item.profile.evidence || '未填写'}
            </span>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#9DA7E8] transition-colors hover:bg-[#7F89CF]/12 hover:text-[#C5CBFA]"
            aria-expanded={expanded}
          >
            <span>{expanded ? '收起维证明细' : '展开评分依据'}</span>
            <ChevronDownIcon
              className={`h-3.5 w-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Expanded Audit Details */}
      {expanded && (
        <div className="border-t border-slate-400/10 bg-[#0E1118]/80 px-4 py-3.5 sm:px-5 rounded-b-xl space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
            {DIMENSION_LIST.map((dim) => {
              const entry = item.contributions.find((c) => c.key === dim.key)
              return (
                <div
                  key={dim.key}
                  className="rounded-lg border border-slate-400/10 bg-[#131824] px-3 py-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#8E99B0]">
                    <span>
                      {dim.code} · {dim.label}
                    </span>
                    <span className="font-mono-code">w={entry?.weight ?? 0}</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between font-mono-code tabular-nums">
                    <span className="text-sm font-semibold text-[#E8ECF5]">
                      {entry?.rawScore !== null && entry?.rawScore !== undefined
                        ? entry.rawScore
                        : '—'}
                    </span>
                    <span className="text-xs text-[#9EA8E4]">
                      {entry?.contribution !== null && entry?.contribution !== undefined
                        ? `+${entry.contribution.toFixed(1)}`
                        : entry?.note ?? '未计分'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7E89A1]">
            <span>核对来源：{item.profile.evidence}</span>
            {item.limitations && item.limitations.length > 0 && (
              <span>局限提示：{item.limitations.join('；')}</span>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
