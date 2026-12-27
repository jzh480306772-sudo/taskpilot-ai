import { scoringWeights } from '../../domain/recommend'
import { DIMENSION_LIST } from '../constants'
import type { WeightConfig } from '../contracts'

interface WeightDistributionBarProps {
  weights: WeightConfig
  /** 当偏好标签为空时，F 维度在算法计算中将被移除 */
  fitDisabled?: boolean
  compact?: boolean
}

export function WeightDistributionBar({
  weights,
  fitDisabled = false,
  compact = false,
}: WeightDistributionBarProps) {
  const { effective, sum: effectiveSum } = scoringWeights(weights, !fitDisabled)
  const effectiveEntries = DIMENSION_LIST.map((dim) => {
    const isInactive = dim.key === 'fit' && fitDisabled
    const effectiveWeight = effective[dim.key]
    return {
      ...dim,
      rawWeight: weights[dim.key],
      effectiveWeight,
      isInactive,
    }
  })


  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#98A3B8]">
          有效权重分配
          {fitDisabled && (
            <span className="ml-1.5 text-[#C99A52]">（无偏好标签，F 维度不参与归一化）</span>
          )}
        </span>
        <span className="font-mono-code tabular-nums text-[#C9D2E3]">
          Σ = {effectiveSum}
        </span>
      </div>

      <div
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-slate-400/12"
        role="img"
        aria-label={
          effectiveSum > 0
            ? `有效权重分布：${effectiveEntries
                .filter((e) => e.effectiveWeight > 0)
                .map((e) => `${e.label} ${Math.round((e.effectiveWeight / effectiveSum) * 100)}%`)
                .join('，')}`
            : '当前有效权重总和为 0'
        }
      >
        {effectiveSum > 0 ? (
          effectiveEntries.map((item) => {
            if (item.effectiveWeight <= 0) return null
            const pct = (item.effectiveWeight / effectiveSum) * 100
            return (
              <div
                key={item.key}
                style={{ width: `${pct}%`, backgroundColor: item.colorHex }}
                className="h-full transition-[width] duration-200 first:rounded-l-full last:rounded-r-full"
                title={`${item.code} ${item.label}: 权重 ${item.effectiveWeight} (${pct.toFixed(1)}%)`}
              />
            )
          })
        ) : (
          <div className="h-full w-full bg-[#C76B78]/35" />
        )}
      </div>

      {!compact && (
        <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 pt-0.5">
          {effectiveEntries.map((item) => {
            const pct = effectiveSum > 0 ? (item.effectiveWeight / effectiveSum) * 100 : 0
            return (
              <div
                key={item.key}
                className={`flex items-center gap-1.5 text-[11px] tabular-nums ${
                  item.isInactive || item.effectiveWeight === 0
                    ? 'text-[#636E84] line-through'
                    : 'text-[#B5C0D4]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-xs shrink-0"
                  style={{
                    backgroundColor: item.colorHex,
                    opacity: item.isInactive || item.effectiveWeight === 0 ? 0.3 : 1,
                  }}
                />
                <span>
                  {item.code} {item.label}
                </span>
                <span className="font-mono-code text-[#8E99B0]">
                  {effectiveSum > 0 ? `${pct.toFixed(0)}%` : '0%'}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
