import { domainEngine } from '../domain/adapter'
import { useState } from 'react'
import { usePersonalLibrary } from '../app/usePersonalLibrary'
import { BackupDownload } from './components/BackupDownload'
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
  /** 可选存储适配器；默认读写浏览器个人库 */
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

  const library = usePersonalLibrary(storageAdapter)
  const { snapshot } = library
  const { profiles, runs, preferences } = snapshot
  const [zeroWeights, setZeroWeights] = useState<number | null>(null)
  const weights: WeightConfig = zeroWeights === library.generation
    ? { quality: 0, fit: 0, speed: 0, cost: 0, rework: 0 } : preferences.weights
  const [task, setTask] = useState<Omit<TaskDraft, 'zeroExtraOnly'>>({
    text: '', taskType: null, requiredTags: [], preferredTags: ['table', 'chart'],
  })
  const draft = { ...task, zeroExtraOnly: preferences.zeroExtraOnly }
  function setDraft({ zeroExtraOnly, ...next }: TaskDraft) {
    setTask(next)
    if (preferences.zeroExtraOnly !== zeroExtraOnly) {
      library.save({ ...snapshot, preferences: { ...preferences, zeroExtraOnly } })
    }
  }
  function setWeights(next: WeightConfig) {
    if (Object.values(next).every(weight => weight === 0)) {
      setZeroWeights(library.generation)
      return
    }
    setZeroWeights(null)
    library.save({ ...snapshot, preferences: { ...preferences, weights: next } })
  }
  const [roles, setRoles] = useState<CollaborationRoles>({
    mode: 'dual',
    executorTool: '',
    reviewerTool: '',
  })

  function handleAddProfile(profile: ToolProfile) {
    library.save({ ...snapshot, profiles: [profile, ...profiles] })
  }

  function handleDeleteProfile(id: string) {
    if (runs.some(run => run.profileId === id)) return
    library.save({ ...snapshot, profiles: profiles.filter(p => p.id !== id) })
  }

  function handleSaveRun(run: BenchmarkRun) {
    const next = runs.some(r => r.id === run.id)
      ? runs.map(r => r.id === run.id ? run : r) : [run, ...runs]
    library.save({ ...snapshot, runs: next })
  }

  function handleDeleteRun(id: string) {
    library.save({ ...snapshot, runs: runs.filter(r => r.id !== id) })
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
                    v0.5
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
                个人实测 · 浏览器本地库
              </Badge>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {library.message && <p role="status" className="mb-3 text-sm text-emerald-300">{library.message}</p>}
        {(library.error || library.external || library.dirty) && (
          <section role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-400/40 p-3 text-sm">
            <strong>{library.dirty ? '个人数据未保存' : '本地存储提示'}</strong>
            <span>{library.external ? '其他标签页已修改个人库，已暂停写入。' : library.error || '正在写入浏览器…'}</span>
            {(library.error || library.external) && <>
              <BackupDownload snapshot={snapshot} label="导出当前内存备份" />
              <button type="button" disabled={library.importing} onClick={() => {
                if (!library.dirty || window.confirm('重新加载将放弃当前未保存的修改。已备份或确认放弃？')) void library.reloadLatest()
              }}>重新加载本地库</button>
              {library.dirty && !library.external && <button onClick={() => library.save(snapshot)}>重试保存</button>}
            </>}
          </section>
        )}
        <div inert={library.importing}>
        {activeView === 'workbench' && (
          <WorkbenchView key={library.generation}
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
          <RecordsView key={library.generation}
            profiles={profiles}
            runs={runs}
            snapshot={snapshot}
            onImport={library.importSnapshot}
            adapter={library.adapter}
            onSaveRun={handleSaveRun}
            onDeleteRun={handleDeleteRun}
            onNavigateView={setActiveView}
            domainAdapter={domainAdapter}
          />
        )}

        {activeView === 'demo' && <DemoView domainAdapter={domainAdapter} />}
        </div>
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
            <span>第五阶段 · 个人实测与反馈</span>
            <span>·</span>
            <span>个人库备份与恢复可在实测记录页操作</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
