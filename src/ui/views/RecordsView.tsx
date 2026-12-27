import { useMemo, useState } from 'react'
import { RUBRIC_CHECKS, RUBRIC_LABELS } from '../constants'
import type {
  ActiveView,
  BenchmarkRun,
  DataPackageSnapshot,
  RubricChecksTuple,
  RubricId,
  RunOutcome,
  TaskPilotStorageAdapter,
  ToolProfile,
  WeightConfig,
} from '../contracts'
import { Badge } from '../components/Badge'
import { Card } from '../components/Card'
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  DatabaseIcon,
  DownloadIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
} from '../components/Icons'

interface RecordsViewProps {
  profiles: ToolProfile[]
  runs: BenchmarkRun[]
  weights: WeightConfig
  zeroExtraOnly: boolean
  onSaveRun: (run: BenchmarkRun) => void
  onDeleteRun: (id: string) => void
  onNavigateView: (view: ActiveView) => void
  storageAdapter?: TaskPilotStorageAdapter
}

interface RunFormState {
  editingId: string | null
  profileId: string
  caseId: string
  rubricId: RubricId
  outcome: RunOutcome
  abandonedWithoutDraft: boolean
  checks: RubricChecksTuple
  genMin: string
  reworkMin: string
  extraCny: string
  extraCnyUnknown: boolean
}

const DEFAULT_RUN_FORM: RunFormState = {
  editingId: null,
  profileId: '',
  caseId: '',
  rubricId: 'data-v1',
  outcome: 'accepted',
  abandonedWithoutDraft: false,
  checks: [true, true, true, true],
  genMin: '3',
  reworkMin: '2',
  extraCny: '0',
  extraCnyUnknown: false,
}

const RUBRIC_IDS: RubricId[] = ['writing-v1', 'data-v1', 'code-v1']

export function RecordsView({
  profiles,
  runs,
  weights,
  zeroExtraOnly,
  onSaveRun,
  onDeleteRun,
  onNavigateView,
  storageAdapter,
}: RecordsViewProps) {
  const [form, setForm] = useState<RunFormState>({
    ...DEFAULT_RUN_FORM,
    profileId: profiles[0]?.id ?? '',
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [filterRubric, setFilterRubric] = useState<RubricId | 'all'>('all')
  const [filterOutcome, setFilterOutcome] = useState<RunOutcome | 'all'>('all')
  const [showJsonExport, setShowJsonExport] = useState(false)
  const [copiedJson, setCopiedJson] = useState(false)
  const [simulateStorageError, setSimulateStorageError] = useState(false)
  const [importNotice, setImportNotice] = useState<string | null>(null)

  const isStorageConnected = storageAdapter?.integrationStatus === 'connected'

  const filteredRuns = useMemo(() => {
    return runs.filter((run) => {
      if (filterRubric !== 'all' && run.rubricId !== filterRubric) return false
      if (filterOutcome !== 'all' && run.outcome !== filterOutcome) return false
      return true
    })
  }, [runs, filterRubric, filterOutcome])

  // Basic raw observation counts (NOT domain group scoring — explicitly labelled as session observation counts)
  const rawObservationSummary = useMemo(() => {
    const total = runs.length
    const accepted = runs.filter((r) => r.outcome === 'accepted').length
    const abandoned = runs.filter((r) => r.outcome === 'abandoned').length
    const noDraft = runs.filter(
      (r) =>
        r.outcome === 'abandoned' &&
        r.checks === null &&
        r.genMin === null &&
        r.reworkMin === null,
    ).length
    const firstPassCount = runs.filter(
      (r) => r.outcome === 'accepted' && r.checks !== null && r.checks.every(Boolean),
    ).length
    const reworkValues = runs
      .map((r) => r.reworkMin)
      .filter((v): v is number => v !== null)
      .sort((a, b) => a - b)

    const byRubric: Record<RubricId, number> = {
      'writing-v1': runs.filter((r) => r.rubricId === 'writing-v1').length,
      'data-v1': runs.filter((r) => r.rubricId === 'data-v1').length,
      'code-v1': runs.filter((r) => r.rubricId === 'code-v1').length,
    }

    return {
      total,
      accepted,
      abandoned,
      noDraft,
      firstPassCount,
      reworkValues,
      byRubric,
    }
  }, [runs])

  const exportSnapshot: DataPackageSnapshot = {
    schemaVersion: 1,
    algorithmVersion: 'v1',
    dataset: 'personal',
    preferences: {
      weights,
      zeroExtraOnly,
    },
    profiles,
    runs,
  }

  function handleOutcomeChange(nextOutcome: RunOutcome) {
    setForm((prev) => ({
      ...prev,
      outcome: nextOutcome,
      abandonedWithoutDraft: nextOutcome === 'accepted' ? false : prev.abandonedWithoutDraft,
    }))
  }

  function handleSubmitRun(e: React.FormEvent) {
    e.preventDefault()
    const profileId = form.profileId.trim()
    const caseId = form.caseId.trim()

    if (!profileId) {
      setFormError('请填写或选择关联的个人工具配置 ID（profileId）。')
      return
    }
    if (profileId.startsWith('demo-')) {
      setFormError('demo- 前缀保留给只读演示数据，个人实测禁止使用 demo- 开头 ID。')
      return
    }
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(profileId)) {
      setFormError('profileId 仅支持 1–64 位 ASCII 字母、数字、下划线或短横线。')
      return
    }
    if (!caseId) {
      setFormError('请填写脱敏材料编号（caseId），例如 data-01，请勿填写敏感原文。')
      return
    }
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(caseId)) {
      setFormError('caseId 仅支持 1–64 位 ASCII 字母、数字、下划线或短横线。')
      return
    }

    const isNoDraft = form.outcome === 'abandoned' && form.abandonedWithoutDraft

    let parsedGen: number | null = null
    let parsedRework: number | null = null
    let parsedChecks: RubricChecksTuple | null = null

    if (!isNoDraft) {
      const g = Number(form.genMin)
      const rw = Number(form.reworkMin)
      if (form.genMin.trim() === '' || !Number.isFinite(g) || g < 0) {
        setFormError('生成耗时（genMin）必须为有限非负数；未出初稿请勾选「未出初稿即放弃」。')
        return
      }
      if (form.reworkMin.trim() === '' || !Number.isFinite(rw) || rw < 0) {
        setFormError('人工返工耗时（reworkMin）必须为有限非负数（0 分钟有效）。')
        return
      }
      parsedGen = g
      parsedRework = rw
      parsedChecks = [...form.checks] as RubricChecksTuple
    }

    let parsedExtra: number | null = null
    if (!form.extraCnyUnknown) {
      const c = Number(form.extraCny)
      if (form.extraCny.trim() === '' || !Number.isFinite(c) || c < 0) {
        setFormError('额外费用（extraCny）需为有限非负数，未知时请勾选「费用未知 (null)」。')
        return
      }
      parsedExtra = c
    }

    const record: BenchmarkRun = {
      id: form.editingId ?? `run-${Date.now().toString(36)}`,
      profileId,
      caseId,
      rubricId: form.rubricId,
      createdAt: new Date().toISOString(),
      checks: parsedChecks,
      outcome: form.outcome,
      genMin: parsedGen,
      reworkMin: parsedRework,
      extraCny: parsedExtra,
    }

    onSaveRun(record)
    setFormError(null)
    setForm({
      ...DEFAULT_RUN_FORM,
      profileId: profiles[0]?.id ?? profileId,
      rubricId: form.rubricId,
    })
  }

  function handleEditRun(run: BenchmarkRun) {
    const isNoDraft =
      run.outcome === 'abandoned' &&
      run.checks === null &&
      run.genMin === null &&
      run.reworkMin === null

    setForm({
      editingId: run.id,
      profileId: run.profileId,
      caseId: run.caseId,
      rubricId: run.rubricId,
      outcome: run.outcome,
      abandonedWithoutDraft: isNoDraft,
      checks: run.checks ? ([...run.checks] as RubricChecksTuple) : [false, false, false, false],
      genMin: run.genMin !== null ? String(run.genMin) : '',
      reworkMin: run.reworkMin !== null ? String(run.reworkMin) : '',
      extraCny: run.extraCny !== null ? String(run.extraCny) : '',
      extraCnyUnknown: run.extraCny === null,
    })
    setFormError(null)
  }

  async function handleCopyExportJson() {
    const raw = JSON.stringify(exportSnapshot, null, 2)
    try {
      await navigator.clipboard.writeText(raw)
      setCopiedJson(true)
      window.setTimeout(() => setCopiedJson(false), 2000)
    } catch {
      setShowJsonExport(true)
    }
  }

  function handleImportFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportNotice(
      `已读取待检文件「${file.name}」（${(file.size / 1024).toFixed(1)} KiB）。JSON 严格白名单校验、冲突 ID 检测与原子写入将在 Codex 接入 src/storage/ 后启用，当前原库未做变更。`,
    )
    e.target.value = ''
  }

  const checklistItems = RUBRIC_CHECKS[form.rubricId]
  const isNoDraftLocked = form.outcome === 'abandoned' && form.abandonedWithoutDraft

  return (
    <div className="tp-view-enter space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent" dot>
              实测记录
            </Badge>
            <Badge tone="warning">
              {isStorageConnected ? '已接入本地持久化' : '会话草稿 · taskpilot.personal.v1 待接入'}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F3F5FB] sm:text-[26px]">
            个人实测录入与人工返工统计
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#929DB4]">
            以脱敏材料编号与固定验收清单记录真实耗时、人工返工与放弃案例。演示数据完全隔离，不参与个人统计。
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateView('workbench')}
          className="rounded-lg border border-slate-400/18 bg-[#151A26] px-3.5 py-2 text-xs font-medium text-[#D1D8EB] transition-colors hover:border-[#7F89CF]/45 hover:text-[#F1F4FB]"
        >
          返回推荐工作台
        </button>
      </div>

      {/* Simulated Storage Failure Degradation Banner (AC-08 UI Preview) */}
      {simulateStorageError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C76B78]/40 bg-[#C76B78]/12 px-4 py-3 text-xs text-[#F2BCC3]"
        >
          <div className="flex items-start gap-2.5">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#E38B97]" />
            <div>
              <div className="font-semibold text-[#F8D0D5]">
                模拟存储失败提示（AC-08 降级交互预览）：浏览器 localStorage 写入受限或容量已满
              </div>
              <p className="mt-0.5 text-[#E5B3BA]">
                当前已保留内存中的未保存草稿，未覆盖原有数据。请立即导出 JSON 草稿以防页面刷新后丢失。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowJsonExport(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#F2BCC3]/35 bg-[#2A171C] px-3 py-1.5 text-xs font-medium text-[#FCE6E9] hover:bg-[#3A1E25]"
          >
            <DownloadIcon className="h-3.5 w-3.5" />
            <span>导出本次草稿</span>
          </button>
        </div>
      )}

      {/* Top KPI Telemetry Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="tp-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#8D98B0]">
            <span>个人实测样本</span>
            <span className="font-mono-code text-[10px] text-[#7E89A3]">personal</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 font-mono-code tabular-nums">
            <span className="text-2xl font-semibold text-[#F2F5FB]">
              {rawObservationSummary.total}
            </span>
            <span className="text-xs text-[#7D88A0]">条会话草稿</span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#76829A]">
            接受 {rawObservationSummary.accepted} · 放弃 {rawObservationSummary.abandoned}
          </p>
        </div>

        <div className="tp-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#8D98B0]">
            <span>一次通过观测</span>
            <span className="font-mono-code text-[10px] text-[#7E89A3]">4/4 &amp; accepted</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5 font-mono-code tabular-nums">
            <span className="text-2xl font-semibold text-[#F2F5FB]">
              {rawObservationSummary.total === 0
                ? '—'
                : `${rawObservationSummary.firstPassCount} / ${rawObservationSummary.total}`}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#76829A]">
            {rawObservationSummary.total === 0
              ? '暂无个人实测记录'
              : '按同配置同清单分组通过率待算法模块重算'}
          </p>
        </div>

        <div className="tp-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#8D98B0]">
            <span>人工返工时间统计</span>
            <span className="font-mono-code text-[10px] text-[#7E89A3]">reworkMin</span>
          </div>
          <div className="mt-2">
            {rawObservationSummary.reworkValues.length === 0 ? (
              <span className="text-base font-medium text-[#B8C2D6]">无返工时间记录</span>
            ) : (
              <div className="flex items-baseline gap-1.5 font-mono-code tabular-nums">
                <span className="text-2xl font-semibold text-[#F2F5FB]">
                  {rawObservationSummary.reworkValues.length}
                </span>
                <span className="text-xs text-[#7D88A0]">条有效时间观测</span>
              </div>
            )}
          </div>
          <p className="mt-1.5 text-[11px] text-[#76829A]">
            {rawObservationSummary.reworkValues.length === 0
              ? '0 分钟有效；未出初稿 null 不计入中位数'
              : `范围 ${rawObservationSummary.reworkValues[0]}–${rawObservationSummary.reworkValues[rawObservationSummary.reworkValues.length - 1]} min · 分组中位数待算法接入`}
          </p>
        </div>

        <div className="tp-surface rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[#8D98B0]">
            <span>清单覆盖分布</span>
            <span className="font-mono-code text-[10px] text-[#7E89A3]">rubrics</span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            {RUBRIC_IDS.map((rid) => {
              const count = rawObservationSummary.byRubric[rid]
              const ratio =
                rawObservationSummary.total > 0 ? (count / rawObservationSummary.total) * 100 : 0
              return (
                <div key={rid} className="flex items-center gap-2 text-[11px]">
                  <span className="font-mono-code w-[74px] shrink-0 whitespace-nowrap text-[#8F9BB3]">
                    {rid}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#7F89CF] transition-[width] duration-200"
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                  <span className="font-mono-code w-5 text-right tabular-nums text-[#C4CDE0]">
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main Split: Form + History & Storage */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Run Record Entry Form */}
        <div className="lg:col-span-5">
          <Card
            title={form.editingId ? '更正实测记录' : '登记个人实测记录'}
            subtitle="遵循 DATA_SCHEMA.md run 契约；支持记录未出初稿即放弃的真实失败案例。"
            headerBadge={
              form.editingId ? (
                <Badge tone="accent">编辑中 · {form.editingId}</Badge>
              ) : (
                <Badge tone="neutral">schemaVersion 1</Badge>
              )
            }
          >
            <form onSubmit={handleSubmitRun} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="run-profile-id" className="block text-xs font-medium text-[#A9B4C9]">
                    关联工具配置 ID *
                  </label>
                  <input
                    id="run-profile-id"
                    type="text"
                    list="records-profile-ids"
                    value={form.profileId}
                    onChange={(e) => setForm((f) => ({ ...f, profileId: e.target.value }))}
                    placeholder="如：profile-tool-01"
                    className="font-mono-code w-full rounded-lg border border-slate-400/18 bg-[#0C0F16] px-3 py-2 text-xs text-[#EEF1F7] placeholder:text-[#5F6A80]"
                  />
                  <datalist id="records-profile-ids">
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.tool} ({p.version})
                      </option>
                    ))}
                  </datalist>
                </div>

                <div className="space-y-1">
                  <label htmlFor="run-case-id" className="block text-xs font-medium text-[#A9B4C9]">
                    脱敏材料编号 (caseId) *
                  </label>
                  <input
                    id="run-case-id"
                    type="text"
                    value={form.caseId}
                    onChange={(e) => setForm((f) => ({ ...f, caseId: e.target.value }))}
                    placeholder="如：data-02 / report-01"
                    className="font-mono-code w-full rounded-lg border border-slate-400/18 bg-[#0C0F16] px-3 py-2 text-xs text-[#EEF1F7] placeholder:text-[#5F6A80]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="run-rubric" className="block text-xs font-medium text-[#A9B4C9]">
                    验收清单 (rubricId)
                  </label>
                  <select
                    id="run-rubric"
                    value={form.rubricId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, rubricId: e.target.value as RubricId }))
                    }
                    className="w-full rounded-lg border border-slate-400/18 bg-[#0C0F16] px-3 py-2 text-xs text-[#EEF1F7]"
                  >
                    {RUBRIC_IDS.map((id) => (
                      <option key={id} value={id}>
                        {RUBRIC_LABELS[id]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <span className="block text-xs font-medium text-[#A9B4C9]">最终交付结果</span>
                  <div
                    className="grid grid-cols-2 gap-1.5"
                    role="radiogroup"
                    aria-label="最终交付结果"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={form.outcome === 'accepted'}
                      onClick={() => handleOutcomeChange('accepted')}
                      className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                        form.outcome === 'accepted'
                          ? 'border-[#4EA88C]/50 bg-[#4EA88C]/15 text-[#9EE0CA]'
                          : 'border-slate-400/16 bg-[#0C0F16] text-[#8E99B0]'
                      }`}
                    >
                      接受交付
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={form.outcome === 'abandoned'}
                      onClick={() => handleOutcomeChange('abandoned')}
                      className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                        form.outcome === 'abandoned'
                          ? 'border-[#C76B78]/55 bg-[#C76B78]/16 text-[#F0AEB7]'
                          : 'border-slate-400/16 bg-[#0C0F16] text-[#8E99B0]'
                      }`}
                    >
                      放弃交付
                    </button>
                  </div>
                </div>
              </div>

              {/* Abandoned Without Draft Contract Toggle */}
              {form.outcome === 'abandoned' && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#C99A52]/28 bg-[#C99A52]/10 p-3 text-xs text-[#E4C187]">
                  <input
                    type="checkbox"
                    checked={form.abandonedWithoutDraft}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        abandonedWithoutDraft: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[#7F89CF]"
                  />
                  <span>
                    <strong className="font-medium text-[#F0D3A1]">未出初稿即放弃</strong>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-[#D7BA8B]">
                      勾选后，初稿检查（checks）、生成耗时（genMin）与返工耗时（reworkMin）将同时置为{' '}
                      <code className="font-mono-code">null</code>；额外费用仍独立记录。
                    </span>
                  </span>
                </label>
              )}

              {/* 4-Item Rubric Checklist */}
              <fieldset
                disabled={isNoDraftLocked}
                className={`space-y-2 rounded-lg border border-slate-400/14 bg-[#0D1017] p-3.5 ${
                  isNoDraftLocked ? 'opacity-50' : ''
                }`}
              >
                <legend className="px-1 text-xs font-medium text-[#B3BED4]">
                  初稿四项验收检查（{form.rubricId}）
                  {isNoDraftLocked && (
                    <span className="ml-1.5 font-mono-code text-[11px] text-[#C99A52]">
                      已置为 null
                    </span>
                  )}
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {checklistItems.map((label, idx) => (
                    <label
                      key={label}
                      className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-400/12 bg-[#131824] px-2.5 py-2 text-xs text-[#D3DBEC]"
                    >
                      <input
                        type="checkbox"
                        checked={form.checks[idx]}
                        onChange={(e) => {
                          const nextChecks = [...form.checks] as RubricChecksTuple
                          nextChecks[idx] = e.target.checked
                          setForm((f) => ({ ...f, checks: nextChecks }))
                        }}
                        className="h-3.5 w-3.5 accent-[#7F89CF]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Timing & Extra Cost */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="run-gen-min" className="block text-xs text-[#A9B4C9]">
                    生成耗时 (min)
                  </label>
                  <input
                    id="run-gen-min"
                    type="number"
                    min={0}
                    step="0.5"
                    disabled={isNoDraftLocked}
                    value={isNoDraftLocked ? '' : form.genMin}
                    onChange={(e) => setForm((f) => ({ ...f, genMin: e.target.value }))}
                    placeholder={isNoDraftLocked ? 'null' : '如 3'}
                    className="font-mono-code w-full rounded-lg border border-slate-400/18 bg-[#0C0F16] px-3 py-2 text-xs tabular-nums text-[#EEF1F7] disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="run-rework-min" className="block text-xs text-[#A9B4C9]">
                    人工返工 (min)
                  </label>
                  <input
                    id="run-rework-min"
                    type="number"
                    min={0}
                    step="0.5"
                    disabled={isNoDraftLocked}
                    value={isNoDraftLocked ? '' : form.reworkMin}
                    onChange={(e) => setForm((f) => ({ ...f, reworkMin: e.target.value }))}
                    placeholder={isNoDraftLocked ? 'null' : '0 有效'}
                    className="font-mono-code w-full rounded-lg border border-slate-400/18 bg-[#0C0F16] px-3 py-2 text-xs tabular-nums text-[#EEF1F7] disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="run-extra-cny" className="block text-xs text-[#A9B4C9]">
                    新增费用 (¥)
                  </label>
                  <input
                    id="run-extra-cny"
                    type="number"
                    min={0}
                    step="0.1"
                    disabled={form.extraCnyUnknown}
                    value={form.extraCnyUnknown ? '' : form.extraCny}
                    onChange={(e) => setForm((f) => ({ ...f, extraCny: e.target.value }))}
                    placeholder={form.extraCnyUnknown ? 'null' : '0'}
                    className="font-mono-code w-full rounded-lg border border-slate-400/18 bg-[#0C0F16] px-3 py-2 text-xs tabular-nums text-[#EEF1F7] disabled:opacity-50"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#9AA5BC]">
                <input
                  type="checkbox"
                  checked={form.extraCnyUnknown}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, extraCnyUnknown: e.target.checked }))
                  }
                  className="h-3.5 w-3.5 accent-[#7F89CF]"
                />
                <span>本次额外费用未知（按数据契约记录为 null）</span>
              </label>

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#C76B78]/35 bg-[#C76B78]/12 px-3 py-2 text-xs text-[#EBA8B1]"
                >
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#6F79C6] px-4 py-2.5 text-xs font-medium text-[#F7F8FD] transition-colors hover:bg-[#7E88D4]"
                >
                  <PlusIcon className="h-4 w-4" />
                  <span>{form.editingId ? '保存更正到会话草稿' : '记录到当前会话草稿'}</span>
                </button>
                {form.editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...DEFAULT_RUN_FORM, profileId: profiles[0]?.id ?? '' })
                      setFormError(null)
                    }}
                    className="rounded-lg border border-slate-400/20 px-3 py-2.5 text-xs text-[#A9B4C9] hover:bg-slate-400/10"
                  >
                    取消编辑
                  </button>
                )}
              </div>
            </form>
          </Card>
        </div>

        {/* Right: History & Storage Contract */}
        <div className="space-y-6 lg:col-span-7">
          {/* History List */}
          <Card
            title="个人实测历史"
            subtitle="查看、更正或删除已录入记录。接入领域算法后，每次变更将从全部有效记录无重复重算。"
            headerAction={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="按清单筛选历史"
                  value={filterRubric}
                  onChange={(e) => setFilterRubric(e.target.value as RubricId | 'all')}
                  className="rounded-md border border-slate-400/18 bg-[#0D1017] px-2 py-1 text-xs text-[#CBD3E4]"
                >
                  <option value="all">全部清单</option>
                  {RUBRIC_IDS.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="按交付结果筛选历史"
                  value={filterOutcome}
                  onChange={(e) => setFilterOutcome(e.target.value as RunOutcome | 'all')}
                  className="rounded-md border border-slate-400/18 bg-[#0D1017] px-2 py-1 text-xs text-[#CBD3E4]"
                >
                  <option value="all">全部结果</option>
                  <option value="accepted">接受交付</option>
                  <option value="abandoned">放弃交付</option>
                </select>
              </div>
            }
          >
            {filteredRuns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-400/18 bg-[#0D1017]/80 px-5 py-8 text-center">
                <DatabaseIcon className="mx-auto h-7 w-7 text-[#6E7A94]" />
                <h3 className="mt-3 text-sm font-medium text-[#E4E9F4]">
                  {runs.length === 0 ? '个人实测库当前为空' : '当前筛选条件下无记录'}
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#8792A9]">
                  可在左侧表单录入真实运行结果（包括未出初稿的放弃案例）体验前端交互；持久化保存与刷新恢复将在 Codex 接入{' '}
                  <code className="font-mono-code text-[#AEB6EE]">src/storage/</code> 后生效。
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRuns.map((run) => {
                  const isNoDraft =
                    run.outcome === 'abandoned' &&
                    run.checks === null &&
                    run.genMin === null &&
                    run.reworkMin === null
                  const passedCount = run.checks ? run.checks.filter(Boolean).length : null

                  return (
                    <article
                      key={run.id}
                      className="rounded-xl border border-slate-400/14 bg-[#0D1017] p-4 transition-colors hover:border-slate-400/24"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-code text-xs font-semibold text-[#EEF1F7]">
                              {run.caseId}
                            </span>
                            <Badge tone={run.outcome === 'accepted' ? 'eligible' : 'excluded'} dot>
                              {run.outcome === 'accepted' ? '已接受' : '已放弃'}
                            </Badge>
                            {isNoDraft && <Badge tone="warning">未出初稿 (null)</Badge>}
                            <span className="font-mono-code text-[11px] text-[#8E99B2]">
                              {run.rubricId}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8994AB]">
                            <span>
                              配置：<code className="font-mono-code text-[#B8C2D8]">{run.profileId}</code>
                            </span>
                            <span className="font-mono-code text-[11px] text-[#707B93]">
                              {run.createdAt.slice(0, 19).replace('T', ' ')}Z
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditRun(run)}
                            className="rounded-md border border-slate-400/16 bg-[#151A26] px-2.5 py-1 text-[11px] text-[#C4CDE0] hover:border-[#7F89CF]/45 hover:text-[#F1F4FB]"
                          >
                            更正
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRun(run.id)}
                            aria-label={`删除实测记录 ${run.caseId}`}
                            className="rounded-md p-1.5 text-[#7F8AA1] hover:bg-[#C76B78]/14 hover:text-[#E398A2]"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/10 pt-2.5 text-xs">
                        {/* 4-dot check matrix */}
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[#7F8AA1]">初稿检查：</span>
                          {run.checks ? (
                            <div className="flex items-center gap-1">
                              {run.checks.map((ok, i) => (
                                <span
                                  key={i}
                                  title={`${RUBRIC_CHECKS[run.rubricId][i]}：${ok ? '通过' : '未通过'}`}
                                  className={`h-2.5 w-2.5 rounded-full ${
                                    ok ? 'bg-[#5CB699]' : 'bg-[#C76B78]/70'
                                  }`}
                                />
                              ))}
                              <span className="ml-1 font-mono-code text-[11px] text-[#C2CCE0]">
                                {passedCount}/4
                              </span>
                            </div>
                          ) : (
                            <span className="font-mono-code text-[11px] text-[#C99A52]">null</span>
                          )}
                        </div>

                        {/* Metric pills */}
                        <div className="flex flex-wrap items-center gap-3 font-mono-code text-[11px] tabular-nums text-[#AEB8CE]">
                          <span>生成 {run.genMin !== null ? `${run.genMin}m` : 'null'}</span>
                          <span>返工 {run.reworkMin !== null ? `${run.reworkMin}m` : 'null'}</span>
                          <span>
                            费用 {run.extraCny !== null ? `¥${run.extraCny}` : 'null'}
                          </span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Storage & JSON Import / Export Contract Panel */}
          <Card
            title="个人数据导入导出与持久化接口"
            subtitle="遵循单一版本键 taskpilot.personal.v1（UTF-8 JSON，不含原始任务文本与 AI 回答，单次导入上限 1 MiB）。"
            headerBadge={
              <Badge tone={isStorageConnected ? 'eligible' : 'warning'}>
                {isStorageConnected ? 'localStorage 已接入' : 'src/storage/ 待接入'}
              </Badge>
            }
          >
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowJsonExport((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/20 bg-[#151A26] px-3 py-2 text-xs font-medium text-[#DDE3F2] transition-colors hover:border-[#7F89CF]/45 hover:bg-[#1B2232]"
                >
                  <DownloadIcon className="h-3.5 w-3.5 text-[#9AA3E6]" />
                  <span>{showJsonExport ? '收起草稿快照 JSON' : '预览会话草稿 JSON'}</span>
                </button>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-400/18 bg-[#0D1017] px-3 py-2 text-xs font-medium text-[#B8C2D8] transition-colors hover:border-slate-400/32 hover:text-[#EEF1F7]">
                  <UploadIcon className="h-3.5 w-3.5 text-[#8E99B2]" />
                  <span>选择 JSON 导入（待接入校验）</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFileSelected}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setSimulateStorageError((prev) => !prev)}
                  className={`rounded-lg border px-3 py-2 text-xs transition-colors ${
                    simulateStorageError
                      ? 'border-[#C76B78]/45 bg-[#C76B78]/14 text-[#F2BCC3]'
                      : 'border-slate-400/16 bg-[#0D1017] text-[#8F9BB3] hover:text-[#CBD3E4]'
                  }`}
                >
                  {simulateStorageError ? '关闭存储失败预览' : '预览存储失败提示'}
                </button>
              </div>

              {importNotice && (
                <div className="rounded-lg border border-[#C99A52]/28 bg-[#C99A52]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#E4C187]">
                  {importNotice}
                </div>
              )}

              {showJsonExport && (
                <div className="rounded-lg border border-slate-400/14 bg-[#0A0C12] p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono-code text-[11px] text-[#95A0B8]">
                      taskpilot.personal.v1 · 会话快照预览（schemaVersion: 1）
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyExportJson}
                      className="inline-flex items-center gap-1 rounded border border-slate-400/18 bg-[#151A25] px-2 py-1 text-[11px] text-[#DCE2F0] hover:border-[#7F89CF]/45"
                    >
                      {copiedJson ? (
                        <>
                          <CheckIcon className="h-3 w-3 text-[#7ACBB0]" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon className="h-3 w-3 text-[#9AA3E6]" />
                          <span>复制 JSON</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="font-mono-code max-h-64 overflow-auto text-[11px] leading-relaxed text-[#B7C1D7]">
                    {JSON.stringify(exportSnapshot, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
