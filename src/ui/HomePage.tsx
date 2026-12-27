import { domainEngine } from '../domain/adapter'
import { useState } from 'react'
import { DEFAULT_WEIGHTS } from './constants'
import type {
  ActiveView,
  BenchmarkRun,
  CollaborationRoles,
  TaskDraft,
  TaskPilotDomainAdapter,
  TaskPilotStorageAdapter,
  ToolProfile,
  WeightConfig,
} from './contracts'
import { Badge } from './components/Badge'
import {
  ClipboardListIcon,
  CompassMark,
  FlaskIcon,
  SlidersIcon,
} from './components/Icons'
import { DemoView } from './views/DemoView'
import { RecordsView } from './views/RecordsView'
import { WorkbenchView } from './views/WorkbenchView'

export interface HomePageProps {
  /** 可选初始视图，便于测试或深链接扩展 */
  initialView?: ActiveView
  /** 预留给 Codex 接入 src/domain/ 推荐与分类算法 */
  domainAdapter?: TaskPilotDomainAdapter
  /** 预留给 Codex 接入 src/storage/ taskpilot.personal.v1 持久化 */
  storageAdapter?: TaskPilotStorageAdapter
}

const NAV_ITEMS: Array<{
  id: ActiveView
  label: string
  shortLabel: string
  Icon: typeof SlidersIcon
}> = [
  { id: 'workbench', label: '推荐工作台', shortLabel: '工作台', Icon: SlidersIcon },
  { id: 'records', label: '实测记录', shortLabel: '实测', Icon: ClipboardListIcon },
  { id: 'demo', label: '演示模式', shortLabel: '演示', Icon: FlaskIcon },
]

export function HomePage({
  initialView = 'workbench',
  domainAdapter = domainEngine,
  storageAdapter,
}: HomePageProps = {}) {
  const [activeView, setActiveView] = useState<ActiveView>(initialView)

  // TaskDraft: strictly in-memory, never persisted
  const [draft, setDraft] = useState<TaskDraft>({
    text: '',
    taskType: null,
    requiredTags: [],
    preferredTags: ['table', 'chart'],
    zeroExtraOnly: false,
  })

  const [weights, setWeights] = useState<WeightConfig>({ ...DEFAULT_WEIGHTS })

  // Personal inventory starts strictly empty per PRD (demo dataset is isolated)
  const [profiles, setProfiles] = useState<ToolProfile[]>([])
  const [runs, setRuns] = useState<BenchmarkRun[]>([])

  const [roles, setRoles] = useState<CollaborationRoles>({
    mode: 'dual',
    executorTool: '',
    reviewerTool: '',
  })

  function handleAddProfile(profile: ToolProfile) {
    setProfiles((prev) => [profile, ...prev])
  }

  function handleDeleteProfile(id: string) {
    setProfiles((prev) => prev.filter((p) => p.id !== id))
  }

  function handleSaveRun(run: BenchmarkRun) {
    setRuns((prev) => {
      const exists = prev.some((item) => item.id === run.id)
      if (exists) {
        return prev.map((item) => (item.id === run.id ? run : item))
      }
      return [run, ...prev]
    })
  }

  function handleDeleteRun(id: string) {
    setRuns((prev) => prev.filter((r) => r.id !== id))
  }

  const isDemoView = activeView === 'demo'

  return (
    <div className="relative min-h-screen bg-[#0B0D12] text-[#EEF1F7]">
      {/* Subtle Architectural Grid Backdrop */}
      <div
        className="tp-grid-backdrop pointer-events-none fixed inset-x-0 top-0 h-80"
        aria-hidden="true"
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-400/12 bg-[#0B0D12]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand Row */}
          <div className="flex min-w-0 items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setActiveView('workbench')}
              className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-2"
            >
              <CompassMark className="h-7 w-7 shrink-0 transition-transform duration-150 group-hover:scale-[1.03]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold tracking-tight text-[#F3F5FB]">
                    TaskPilot AI
                  </span>
                  <span className="hidden rounded border border-slate-400/18 bg-[#151A26] px-1.5 py-0.5 font-mono-code text-[10px] text-[#95A1BA] sm:inline-block">
                    v0.4
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#7D88A0]">
                  AI 智能任务领航员 · 可解释决策与协同工作台
                </p>
              </div>
            </button>

            {/* Mobile Mode Badge */}
            <div className="shrink-0 lg:hidden">
              {isDemoView ? (
                <Badge tone="demo" dot>
                  虚构示例
                </Badge>
              ) : (
                <Badge tone="warning" dot>
                  个人模式
                </Badge>
              )}
            </div>
          </div>

          {/* Primary In-Page View Switcher */}
          <nav
            aria-label="主视图导航"
            className="grid grid-cols-3 gap-1 rounded-xl border border-slate-400/14 bg-[#11141C] p-1 lg:flex lg:items-center"
          >
            {NAV_ITEMS.map(({ id, label, shortLabel, Icon }) => {
              const active = activeView === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveView(id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all duration-150 sm:px-3.5 ${
                    active
                      ? id === 'demo'
                        ? 'bg-[#9486D1]/20 text-[#E5DFFA] ring-1 ring-[#9486D1]/35'
                        : 'bg-[#7F89CF]/20 text-[#EEF1FA] ring-1 ring-[#7F89CF]/38'
                      : 'text-[#8F9BB2] hover:bg-slate-400/8 hover:text-[#DCE3F2]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{shortLabel}</span>
                </button>
              )
            })}
          </nav>

          {/* Desktop Mode / Contract Status Indicator */}
          <div className="hidden items-center gap-2 lg:flex">
            {isDemoView ? (
              <Badge tone="demo" dot>
                只读合成数据 · 虚构示例
              </Badge>
            ) : (
              <Badge tone="neutral" dot>
                个人实测 · 当前会话
              </Badge>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeView === 'workbench' && (
          <WorkbenchView
            draft={draft}
            onDraftChange={setDraft}
            weights={weights}
            onWeightsChange={setWeights}
            profiles={profiles}
            onAddProfile={handleAddProfile}
            onDeleteProfile={handleDeleteProfile}
            runs={runs}
            roles={roles}
            onRolesChange={setRoles}
            onNavigateView={setActiveView}
            domainAdapter={domainAdapter}
          />
        )}

        {activeView === 'records' && (
          <RecordsView
            profiles={profiles}
            runs={runs}
            weights={weights}
            zeroExtraOnly={draft.zeroExtraOnly}
            onSaveRun={handleSaveRun}
            onDeleteRun={handleDeleteRun}
            onNavigateView={setActiveView}
            domainAdapter={domainAdapter}
            storageAdapter={storageAdapter}
          />
        )}

        {activeView === 'demo' && <DemoView domainAdapter={domainAdapter} />}
      </main>

      {/* Clean Engineering Footer */}
      <footer className="relative mt-8 border-t border-slate-400/10 bg-[#0A0C11]/70">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#737F97] sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium text-[#98A4BC]">TaskPilot AI</span>
            <span className="font-mono-code text-[11px]">
              schemaVersion 1 · algorithmVersion v1
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
            <span>第四阶段 · 核心推荐引擎</span>
            <span>·</span>
            <span>个人数据仅保存在当前会话</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
