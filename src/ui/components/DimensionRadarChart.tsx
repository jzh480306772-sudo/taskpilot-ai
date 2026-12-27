import { DIMENSION_LIST } from '../constants'
import type { RecommendationItem } from '../contracts'

interface DimensionRadarChartProps {
  items: RecommendationItem[]
}

const SERIES_STYLES = [
  {
    stroke: '#8D97E3',
    fill: 'rgba(141, 151, 227, 0.22)',
    dot: '#AEB6F2',
  },
  {
    stroke: '#5FA8A0',
    fill: 'rgba(95, 168, 160, 0.16)',
    dot: '#82C9C1',
  },
]

const CX = 180
const CY = 150
const RADIUS = 82
const LEVELS = [25, 50, 75, 100]

function polarPoint(index: number, value: number): { x: number; y: number } {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5
  const r = (Math.max(0, Math.min(100, value)) / 100) * RADIUS
  return {
    x: CX + r * Math.cos(angle),
    y: CY + r * Math.sin(angle),
  }
}

function labelAnchorPoint(index: number): {
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
} {
  if (index === 0) {
    return { x: CX, y: CY - RADIUS - 20, anchor: 'middle' }
  }
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / 5
  const dist = RADIUS + 18
  const rawX = CX + dist * Math.cos(angle)
  const rawY = CY + dist * Math.sin(angle)
  if (index === 1 || index === 2) {
    return { x: rawX + 4, y: rawY + (index === 2 ? 6 : 0), anchor: 'start' }
  }
  return { x: rawX - 4, y: rawY + (index === 3 ? 6 : 0), anchor: 'end' }
}

export function DimensionRadarChart({ items }: DimensionRadarChartProps) {
  const displayItems = items.slice(0, 2)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#C8D0E0]">五维能力雷达对照（0–100）</span>
        <div className="flex flex-wrap items-center gap-3">
          {displayItems.map((item, idx) => {
            const style = SERIES_STYLES[idx % SERIES_STYLES.length]
            const isIncomplete = item.status !== 'eligible'
            return (
              <span
                key={item.profileId}
                className="inline-flex items-center gap-1.5 text-xs text-[#AEB8CC]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: style.stroke,
                    opacity: isIncomplete ? 0.45 : 1,
                  }}
                />
                <span>{item.profile.tool}</span>
                {isIncomplete && (
                  <span className="text-[11px] text-[#C99A52]">
                    （{item.status === 'excluded' ? '已排除' : '部分维度缺失'}）
                  </span>
                )}
              </span>
            )
          })}
        </div>
      </div>

      <div className="flex justify-center">
        <svg
          viewBox="0 0 360 286"
          className="h-auto w-full max-w-[360px]"
          role="img"
          aria-label="五维原始评分雷达图：初稿质量 Q、功能匹配 F、生成效率 E、额外成本 C、人工返工 R"
        >
          {/* Concentric pentagon grid */}
          {LEVELS.map((lvl) => {
            const points = DIMENSION_LIST.map((_, i) => {
              const p = polarPoint(i, lvl)
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
            }).join(' ')
            return (
              <polygon
                key={lvl}
                points={points}
                fill="none"
                stroke={lvl === 100 ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.11)'}
                strokeWidth="1"
              />
            )
          })}

          {/* Axis spokes & labels */}
          {DIMENSION_LIST.map((dim, i) => {
            const outer = polarPoint(i, 100)
            const labelPos = labelAnchorPoint(i)

            return (
              <g key={dim.key}>
                <line
                  x1={CX}
                  y1={CY}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="rgba(148,163,184,0.14)"
                  strokeWidth="1"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  textAnchor={labelPos.anchor}
                  dominantBaseline="middle"
                  fill="#B4BED2"
                  fontSize="11.5"
                  fontWeight="500"
                >
                  {dim.code} · {dim.label}
                </text>
              </g>
            )
          })}

          {/* Subtle mid-scale reference tick */}
          {(() => {
            const p = polarPoint(0, 50)
            return (
              <text
                x={p.x + 7}
                y={p.y + 3}
                fill="#6C7890"
                fontSize="9.5"
                className="font-mono-code"
              >
                50
              </text>
            )
          })()}

          {/* Data polygons */}
          {displayItems.map((item, idx) => {
            if (item.status === 'excluded') return null
            const style = SERIES_STYLES[idx % SERIES_STYLES.length]
            const hasMissing = item.contributions.some((c) => c.rawScore === null)

            const coords = DIMENSION_LIST.map((dim, i) => {
              const found = item.contributions.find((c) => c.key === dim.key)
              const val = found?.rawScore ?? 0
              return {
                ...polarPoint(i, val),
                missing: found?.rawScore === null,
                rawScore: found?.rawScore ?? null,
              }
            })

            const polygonPoints = coords
              .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
              .join(' ')

            return (
              <g key={item.profileId}>
                <polygon
                  points={polygonPoints}
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth="1.75"
                  strokeDasharray={hasMissing ? '4 3' : undefined}
                />
                {coords.map((c, ci) =>
                  c.missing ? (
                    <circle
                      key={ci}
                      cx={c.x}
                      cy={c.y}
                      r="3.5"
                      fill="#11141C"
                      stroke="#C99A52"
                      strokeWidth="1.6"
                    />
                  ) : (
                    <circle key={ci} cx={c.x} cy={c.y} r="3" fill={style.dot} />
                  ),
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
