import { useState } from 'react'
import {
  CAPABILITY_TAGS,
  DEFAULT_WEIGHTS,
  DIMENSION_LIST,
  RUBRIC_CHECKS,
  TASK_TYPE_LIST,
  TASK_TYPE_META,
  WEIGHT_PRESETS,
} from '../constants'
import type {
  ActiveView,
  BenchmarkRun,
  CapabilityTag,
  CollaborationRoles,
  ExtraFeeState,
  RecommendationItem,
  TaskDraft,
  TaskPilotDomainAdapter,
  TaskType,
  ToolProfile,
  TriState,
  WeightConfig,
  WeightKey,
} from '../contracts'
import { Badge } from '../components/Badge'
import { Card } from '../components/Card'
import { CollaborationPanel } from '../components/CollaborationPanel'
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CodeBracketIcon,
  LayersIcon,
  PlusIcon,
  RotateIcon,
  TrashIcon,
} from '../components/Icons'
import { RecommendationCard } from '../components/RecommendationCard'
import { WeightDistributionBar } from '../components/WeightDistributionBar'

interface WorkbenchViewProps {
  draft: TaskDraft
  onDraftChange: (next: TaskDraft) => void
  weights: WeightConfig
  onWeightsChange: (next: WeightConfig) => void
  profiles: ToolProfile[]
  onAddProfile: (profile: ToolProfile) => void
  onDeleteProfile: (id: string) => void
  runs: BenchmarkRun[]
  roles: CollaborationRoles
  onRolesChange: (next: CollaborationRoles) => void
  onNavigateView: (view: ActiveView) => void
  domainAdapter?: TaskPilotDomainAdapter
}

interface ProfileFormState {
  tool: string
  version: string
  channel: string
  accessPlan: string
  available: TriState
  extraFee: ExtraFeeState
  capabilities: Record<CapabilityTag, TriState>
  evidence: string
  checkedAt: string
}

const INITIAL_PROFILE_FORM: ProfileFormState = {
  tool: '',
  version: '',
  channel: 'web',
  accessPlan: '',
  available: 'yes',
  extraFee: 'zero',
  capabilities: {
    table: 'unknown',
    chart: 'unknown',
    'file-input': 'unknown',
    'repo-edit': 'unknown',
  },
  evidence: '',
  checkedAt: '2026-12-26',
}

function getTagRole(draft: TaskDraft, tag: CapabilityTag): 'none' | 'required' | 'preferred' {
  if (draft.requiredTags.includes(tag)) return 'required'
  if (draft.preferredTags.includes(tag)) return 'preferred'
  return 'none'
}

export function WorkbenchView({
  draft,
  onDraftChange,
  weights,
  onWeightsChange,
  profiles,
  onAddProfile,
  onDeleteProfile,
  runs,
  roles,
  onRolesChange,
  onNavigateView,
  domainAdapter,
}: WorkbenchViewProps) {
  const [validationError, setValidationError] = useState<string | null>(null)
  const [requestPreparedAt, setRequestPreparedAt] = useState<string | null>(null)
  const [showContractJson, setShowContractJson] = useState(false)
  const [showProfileDrawer, setShowProfileDrawer] = useState(false)
  const [profileForm, setProfileForm] = useState<ProfileFormState>(INITIAL_PROFILE_FORM)
  const [profileFormError, setProfileFormError] = useState<string | null>(null)

  const trimmedLength = draft.text.trim().length
  const fitDisabled = draft.preferredTags.length === 0
  const effectiveWeightSum =
    weights.quality +
    (fitDisabled ? 0 : weights.fit) +
    weights.speed +
    weights.cost +
    weights.rework
  const rawWeightSum =
    weights.quality + weights.fit + weights.speed + weights.cost + weights.rework

  const selectedTypeMeta = draft.taskType ? TASK_TYPE_META[draft.taskType] : null
  const currentRubricId = selectedTypeMeta?.rubricId ?? null
  const currentRubricChecks = currentRubricId ? RUBRIC_CHECKS[currentRubricId] : null

  const isEngineConnected =
    domainAdapter?.integrationStatus === 'connected' && Boolean(domainAdapter.recommend)

  const connectedResults: RecommendationItem[] | null =
    isEngineConnected && domainAdapter?.recommend
      ? domainAdapter.recommend({
          draft,
          preferences: { weights, zeroExtraOnly: draft.zeroExtraOnly },
          profiles,
          runs,
          dataset: 'personal',
        })
      : null

  const draftProfileCards: RecommendationItem[] = profiles.map((profile) => {
    const profileRuns = runs.filter(
      (r) => r.profileId === profile.id && (!currentRubricId || r.rubricId === currentRubricId),
    )
    return {
      profileId: profile.id,
      profile,
      status: 'needs-verification',
      evidenceStage: 'engine-pending',
      reasons: [
        '已录入前端会话工具配置草稿；硬条件筛选与五维综合评分待 Codex 接入 src/domain/ 后执行',
        `当前会话同清单记录数：${profileRuns.length} 条（不生成虚假预估分）`,
      ],
      missingFields: [],
      sampleCount: profileRuns.length,
      isSmallSample: profileRuns.length > 0 && profileRuns.length <= 2,
      contributions: DIMENSION_LIST.map((dim) => ({
        key: dim.key,
        rawScore: null,
        weight: dim.key === 'fit' && fitDisabled ? 0 : weights[dim.key],
        contribution: null,
        note: '待算法接入',
      })),
      score: null,
      dataset: 'personal',
      limitations: ['算法模块尚未接入，当前仅展示配置与原始元信息'],
    }
  })

  function handleSetTagRole(tag: CapabilityTag, nextRole: 'none' | 'required' | 'preferred') {
    const required = draft.requiredTags.filter((t) => t !== tag)
    const preferred = draft.preferredTags.filter((t) => t !== tag)
    if (nextRole === 'required') required.push(tag)
    if (nextRole === 'preferred') preferred.push(tag)
    onDraftChange({
      ...draft,
      requiredTags: required,
      preferredTags: preferred,
    })
  }

  function handleWeightChange(key: WeightKey, value: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number.isNaN(value) ? 0 : value)))
    onWeightsChange({
      ...weights,
      [key]: clamped,
    })
  }

  function handlePrepareEvaluation() {
    if (trimmedLength === 0) {
      setValidationError('请先输入 1–2000 字的任务描述，空白任务无法提交评估。')
      setRequestPreparedAt(null)
      return
    }
    if (trimmedLength > 2000) {
      setValidationError('任务描述不能超过 2000 字符，请精简后再提交。')
      setRequestPreparedAt(null)
      return
    }
    if (rawWeightSum === 0 || effectiveWeightSum === 0) {
      setValidationError('当前有效权重合计为 0，请至少将一项有效评价维度调整为大于 0。')
      setRequestPreparedAt(null)
      return
    }
    setValidationError(null)
    setRequestPreparedAt(new Date().toLocaleTimeString('zh-CN', { hour12: false }))
  }

  function handleFillExample(type: TaskType) {
    const meta = TASK_TYPE_META[type]
    onDraftChange({
      ...draft,
      text: meta.examplePrompt,
      taskType: type,
      preferredTags: type === 'data' ? ['table', 'chart'] : type === 'code' ? ['repo-edit'] : ['file-input'],
      requiredTags: [],
    })
    setValidationError(null)
  }

  function handleCreateProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!profileForm.tool.trim() || !profileForm.version.trim()) {
      setProfileFormError('请填写工具名称与版本号（版本变更应新建配置以保留旧实测归属）。')
      return
    }
    const slug = profileForm.tool
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const generatedId = `profile-${slug || 'tool'}-${String(profiles.length + 1).padStart(2, '0')}`
    const newProfile: ToolProfile = {
      id: generatedId.slice(0, 64),
      tool: profileForm.tool.trim(),
      version: profileForm.version.trim(),
      channel: profileForm.channel.trim() || 'web',
      accessPlan: profileForm.accessPlan.trim() || '未填写套餐',
      available: profileForm.available,
      extraFee: profileForm.extraFee,
      capabilities: { ...profileForm.capabilities },
      evidence: profileForm.evidence.trim() || '人工自填草稿',
      checkedAt: profileForm.checkedAt || '2026-12-26',
    }
    onAddProfile(newProfile)
    setProfileForm(INITIAL_PROFILE_FORM)
    setProfileFormError(null)
    setShowProfileDrawer(false)
  }

  const contractPreviewPayload = {
    schemaVersion: 1,
    algorithmVersion: 'v1',
    dataset: 'personal',
    taskDraft: {
      textLength: trimmedLength,
      note: '原始任务文本仅驻留内存，不写入 taskpilot.personal.v1',
      taskType: draft.taskType,
      rubricId: currentRubricId,
      requiredTags: draft.requiredTags,
      preferredTags: draft.preferredTags,
      zeroExtraOnly: draft.zeroExtraOnly,
    },
    preferences: {
      weights,
      effectiveWeightSum,
      zeroExtraOnly: draft.zeroExtraOnly,
    },
    personalInventory: {
      profileCount: profiles.length,
      runCount: runs.length,
    },
  }

  return (
    <div className="tp-view-enter space-y-6">
      {/* View Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent" dot>
              推荐工作台
            </Badge>
            <Badge tone="warning">算法引擎待 Codex 接入</Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F3F5FB] sm:text-[26px]">
            TaskPilot AI · 任务匹配与决策工作台
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#929DB4]">
            输入待交付任务并设定预算、能力约束与五维偏好；系统输出可解释筛选依据与单/双角色协作模板。
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateView('demo')}
          className="inline-flex items-center gap-2 rounded-lg border border-[#9486D1]/35 bg-[#9486D1]/12 px-3.5 py-2 text-xs font-medium text-[#D0C6F5] transition-colors hover:border-[#9486D1]/55 hover:bg-[#9486D1]/18"
        >
          <span>查看演示模式（文档合成算例）</span>
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Inputs & Controls */}
        <div className="space-y-6 lg:col-span-5">
          {/* 1. Task Description */}
          <Card
            title="1. 任务描述"
            subtitle="描述目标交付物、精度要求与时间限制，支持 1–2000 字符。"
            headerAction={
              <span
                className={`font-mono-code text-xs tabular-nums ${
                  trimmedLength > 2000 ? 'text-[#E398A2]' : 'text-[#7F8BA3]'
                }`}
              >
                {trimmedLength} / 2000
              </span>
            }
          >
            <div className="space-y-3">
              <label htmlFor="workbench-task-input" className="sr-only">
                任务描述文本
              </label>
              <textarea
                id="workbench-task-input"
                rows={4}
                value={draft.text}
                onChange={(e) => {
                  onDraftChange({ ...draft, text: e.target.value })
                  if (validationError) setValidationError(null)
                }}
                placeholder="例如：我需要写一份实验报告，要求结构严谨、事实准确、尽量少人工修改，且本次没有额外预算……"
                className="w-full resize-y rounded-lg border border-slate-400/16 bg-[#0C0F16] px-3.5 py-2.5 text-sm leading-relaxed text-[#EEF1F7] placeholder:text-[#5F6A80] transition-colors focus:border-[#7F89CF]/65 focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#7B869D]">填入示例：</span>
                  {TASK_TYPE_LIST.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleFillExample(item.id)}
                      className="rounded-md border border-slate-400/14 bg-[#161B26] px-2 py-0.5 text-[11px] text-[#B4BFDA] transition-colors hover:border-[#7F89CF]/40 hover:text-[#EEF1F7]"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {draft.text.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onDraftChange({ ...draft, text: '' })}
                    className="text-[11px] text-[#838EA6] hover:text-[#CBD3E4]"
                  >
                    清空
                  </button>
                )}
              </div>

              <p className="text-[11px] leading-relaxed text-[#748098]">
                隐私边界：任务原文仅用于当前页面内存与提示词生成，不会写入本地存储或导出快照。
              </p>
            </div>
          </Card>

          {/* 2. Task Type Confirmation */}
          <Card
            title="2. 任务类型与验收清单"
            subtitle="手动确认主任务类型；关键词自动识别由 Codex 在 src/domain/ 接入后提供建议。"
            headerBadge={<Badge tone="warning">规则分类待接入</Badge>}
          >
            <div className="space-y-3.5">
              <div
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                role="radiogroup"
                aria-label="选择任务类型"
              >
                {TASK_TYPE_LIST.map((item) => {
                  const selected = draft.taskType === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onDraftChange({ ...draft, taskType: item.id })}
                      className={`rounded-lg border p-3 text-left transition-all duration-150 ${
                        selected
                          ? 'border-[#7F89CF]/65 bg-[#7F89CF]/14 text-[#F1F4FB]'
                          : 'border-slate-400/14 bg-[#0E1118] text-[#AEB8CC] hover:border-slate-400/28 hover:bg-[#141925]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-medium">{item.label}</span>
                        {selected && <CheckIcon className="h-3.5 w-3.5 text-[#A7B0F0]" />}
                      </div>
                      <p className="mt-1 font-mono-code text-[11px] text-[#7D89A3]">
                        {item.rubricId}
                      </p>
                    </button>
                  )
                })}
              </div>

              {/* Classification engine placeholder strip */}
              <div className="rounded-lg border border-slate-400/12 bg-[#0D1017] px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#8E99B0]">规则识别状态</span>
                  <span className="font-mono-code text-[11px] text-[#C99A52]">
                    classifyTask() · 待接入
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#7A859D]">
                  当前按手动确认类型生效（用户手选优先级最高）。接入分类词表后将自动展示各类型命中词与并列提示。
                </p>
              </div>

              {/* Active Rubric Checklist Preview */}
              {currentRubricChecks && currentRubricId && (
                <div className="rounded-lg border border-slate-400/12 bg-[#141824]/75 p-3">
                  <div className="flex items-center justify-between text-[11px] text-[#98A3B8]">
                    <span>关联验收清单（每项 25 分 · Q 维度依据）</span>
                    <span className="font-mono-code text-[#A5AEEB]">{currentRubricId}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {currentRubricChecks.map((check, index) => (
                      <div
                        key={check}
                        className="flex items-center gap-1.5 rounded-md bg-[#0E1118] px-2.5 py-1.5 text-xs text-[#C6CFE1]"
                      >
                        <span className="font-mono-code text-[10px] text-[#7F89CF]">
                          0{index + 1}
                        </span>
                        <span className="truncate">{check}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* 3. Budget & Capability Constraints */}
          <Card
            title="3. 预算与能力约束"
            subtitle="必需能力用于第一层硬筛选；偏好能力计入第二层功能匹配 F。同标签必需优先。"
          >
            <div className="space-y-4">
              {/* Budget Segmented Control */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#A9B4C9]">预算限制</span>
                <div
                  className="grid grid-cols-2 gap-2"
                  role="radiogroup"
                  aria-label="预算限制选择"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={draft.zeroExtraOnly}
                    onClick={() => onDraftChange({ ...draft, zeroExtraOnly: true })}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      draft.zeroExtraOnly
                        ? 'border-[#7F89CF]/60 bg-[#7F89CF]/15 text-[#F1F4FB]'
                        : 'border-slate-400/14 bg-[#0D1017] text-[#98A3B8] hover:border-slate-400/26'
                    }`}
                  >
                    <div className="text-xs font-medium">零额外支出 (¥0)</div>
                    <div className="mt-0.5 text-[11px] text-[#7E89A1]">
                      排除明确收费项
                    </div>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!draft.zeroExtraOnly}
                    onClick={() => onDraftChange({ ...draft, zeroExtraOnly: false })}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      !draft.zeroExtraOnly
                        ? 'border-[#7F89CF]/60 bg-[#7F89CF]/15 text-[#F1F4FB]'
                        : 'border-slate-400/14 bg-[#0D1017] text-[#98A3B8] hover:border-slate-400/26'
                    }`}
                  >
                    <div className="text-xs font-medium">不限额外预算</div>
                    <div className="mt-0.5 text-[11px] text-[#7E89A1]">
                      按 C 维度权衡费用
                    </div>
                  </button>
                </div>
              </div>

              {/* Capability Matrix */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#A9B4C9]">能力标签设置</span>
                  <span className="text-[11px] text-[#77839A]">
                    必需 {draft.requiredTags.length} · 偏好 {draft.preferredTags.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-400/10 rounded-lg border border-slate-400/14 bg-[#0D1017]">
                  {CAPABILITY_TAGS.map((tag) => {
                    const role = getTagRole(draft, tag.id)
                    return (
                      <div
                        key={tag.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-[#DFE5F2]">
                            <span>{tag.label}</span>
                            <span className="font-mono-code text-[10px] text-[#748099]">
                              {tag.id}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#737F96]">{tag.shortDesc}</p>
                        </div>

                        <div
                          className="inline-flex shrink-0 rounded-md border border-slate-400/14 bg-[#121621] p-0.5 text-[11px]"
                          role="group"
                          aria-label={`${tag.label}能力约束`}
                        >
                          {(
                            [
                              { id: 'none', label: '不限' },
                              { id: 'preferred', label: '偏好' },
                              { id: 'required', label: '必需' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSetTagRole(tag.id, opt.id)}
                              className={`rounded px-2 py-1 font-medium transition-colors ${
                                role === opt.id
                                  ? opt.id === 'required'
                                    ? 'bg-[#7F89CF]/28 text-[#ECEFFE]'
                                    : opt.id === 'preferred'
                                      ? 'bg-[#5FA8A0]/22 text-[#BDEAE5]'
                                      : 'bg-slate-400/16 text-[#E2E8F5]'
                                  : 'text-[#7F8AA2] hover:text-[#CBD3E4]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </Card>

          {/* 4. 5-Dimension Weights */}
          <Card
            title="4. 五维评价权重"
            subtitle="0–100 整数权重，按有效权重合计归一化计算贡献分。"
            headerAction={
              <button
                type="button"
                onClick={() => onWeightsChange({ ...DEFAULT_WEIGHTS })}
                className="inline-flex items-center gap-1 rounded-md border border-slate-400/16 bg-[#151A26] px-2 py-1 text-[11px] text-[#A8B3C9] transition-colors hover:border-slate-400/30 hover:text-[#EEF1F7]"
              >
                <RotateIcon className="h-3 w-3" />
                <span>重置</span>
              </button>
            }
          >
            <div className="space-y-4">
              {/* Presets */}
              <div className="flex flex-wrap gap-1.5">
                {WEIGHT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onWeightsChange({ ...preset.weights })}
                    className="rounded-md border border-slate-400/14 bg-[#141824] px-2.5 py-1 text-[11px] font-medium text-[#B3BED4] transition-colors hover:border-[#7F89CF]/45 hover:text-[#EEF1F7]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <WeightDistributionBar weights={weights} fitDisabled={fitDisabled} />

              {/* Zero-weight validation alert (AC-04) */}
              {(rawWeightSum === 0 || effectiveWeightSum === 0) && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-[#C76B78]/35 bg-[#C76B78]/12 px-3 py-2.5 text-xs text-[#EBA8B1]"
                >
                  <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#DF8693]" />
                  <div>
                    有效权重合计为 0：请至少保留一项大于 0 的有效评价维度后再进行评分计算。
                  </div>
                </div>
              )}

              {/* Sliders */}
              <div className="space-y-3">
                {DIMENSION_LIST.map((dim) => {
                  const isFitInactive = dim.key === 'fit' && fitDisabled
                  const value = weights[dim.key]
                  return (
                    <div
                      key={dim.key}
                      className={`space-y-1.5 rounded-lg border border-slate-400/10 bg-[#0D1017] px-3 py-2.5 ${
                        isFitInactive ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`weight-slider-${dim.key}`}
                          className="flex items-center gap-2 text-xs font-medium text-[#DCE2F0]"
                        >
                          <span
                            className="inline-flex h-5 w-5 items-center justify-center rounded font-mono-code text-[11px] font-semibold text-[#0B0D12]"
                            style={{ backgroundColor: dim.colorHex }}
                          >
                            {dim.code}
                          </span>
                          <span>{dim.label}</span>
                          {isFitInactive && (
                            <span className="text-[10px] font-normal text-[#C99A52]">
                              未选偏好标签 · 暂移除
                            </span>
                          )}
                        </label>

                        <input
                          aria-label={`${dim.label}权重数值`}
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          value={value}
                          onChange={(e) => handleWeightChange(dim.key, Number(e.target.value))}
                          className="font-mono-code w-14 rounded border border-slate-400/18 bg-[#151A25] px-2 py-0.5 text-right text-xs tabular-nums text-[#EEF1F7] focus:border-[#7F89CF]/60 focus:outline-none"
                        />
                      </div>

                      <input
                        id={`weight-slider-${dim.key}`}
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={value}
                        onChange={(e) => handleWeightChange(dim.key, Number(e.target.value))}
                        className="tp-slider w-full"
                      />
                      <p className="text-[11px] text-[#748097]">{dim.formulaHint}</p>
                    </div>
                  )
                })}
              </div>

              {/* Action Trigger */}
              <div className="space-y-2 pt-1">
                {validationError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-[#C76B78]/35 bg-[#C76B78]/12 px-3 py-2 text-xs text-[#EBA8B1]"
                  >
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{validationError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePrepareEvaluation}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#6F79C6] px-4 py-2.5 text-sm font-medium text-[#F7F8FD] transition-colors hover:bg-[#7E88D4] active:bg-[#656FB9]"
                >
                  <LayersIcon className="h-4 w-4" />
                  <span>校验条件并生成推荐请求</span>
                </button>

                {requestPreparedAt && !validationError && (
                  <p className="text-center text-[11px] text-[#8CC5B4]">
                    已于 {requestPreparedAt} 校验通过当前任务契约（推荐排序待 Codex 接入 src/domain/ 后自动执行）
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Results, Profiles & Collaboration */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Recommendation Results Panel */}
          <Card
            title="推荐结果与可解释分析"
            subtitle="遵循两层决策流：先执行硬条件筛选（符合条件 / 待核实 / 排除），再对有同类实测的候选计算五维得分。"
            headerBadge={
              <Badge tone={isEngineConnected ? 'eligible' : 'warning'} dot>
                {isEngineConnected ? '领域引擎已连接' : '核心算法待接入'}
              </Badge>
            }
            headerAction={
              <button
                type="button"
                onClick={() => setShowContractJson((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-400/16 bg-[#151A25] px-2.5 py-1 text-xs text-[#AEB8CE] transition-colors hover:border-[#7F89CF]/45 hover:text-[#EEF1F7]"
                aria-expanded={showContractJson}
              >
                <CodeBracketIcon className="h-3.5 w-3.5 text-[#9AA3E6]" />
                <span>{showContractJson ? '隐藏契约载荷' : '查看接口载荷'}</span>
              </button>
            }
          >
            <div className="space-y-4">
              {/* Pipeline Status Strip */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-400/12 bg-[#0D1017] px-3 py-2.5">
                  <div className="text-[11px] text-[#7D889F]">数据源模式</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-[#E4E9F4]">个人实测库</span>
                    <span className="font-mono-code text-[11px] text-[#98A3B8]">personal</span>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-400/12 bg-[#0D1017] px-3 py-2.5">
                  <div className="text-[11px] text-[#7D889F]">个人工具 / 实测数</div>
                  <div className="mt-1 font-mono-code text-xs font-medium tabular-nums text-[#E4E9F4]">
                    {profiles.length} 配置 · {runs.length} 条记录
                  </div>
                </div>
                <div className="rounded-lg border border-slate-400/12 bg-[#0D1017] px-3 py-2.5">
                  <div className="text-[11px] text-[#7D889F]">当前验收清单</div>
                  <div className="mt-1 font-mono-code text-xs font-medium text-[#A9B1EC]">
                    {currentRubricId ?? '待确认任务类型'}
                  </div>
                </div>
              </div>

              {/* Developer Contract JSON Drawer */}
              {showContractJson && (
                <div className="rounded-lg border border-[#7F89CF]/25 bg-[#0A0D14] p-3.5">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-[#9AA3E6]">
                    <span>预留给 Codex · domainAdapter.recommend() 输入载荷预览</span>
                    <span className="font-mono-code">schemaVersion: 1</span>
                  </div>
                  <pre className="font-mono-code overflow-x-auto text-[11px] leading-relaxed text-[#B9C3D8]">
                    {JSON.stringify(contractPreviewPayload, null, 2)}
                  </pre>
                </div>
              )}

              {/* Results Body */}
              {connectedResults ? (
                <div className="space-y-3">
                  {connectedResults.map((item, idx) => (
                    <RecommendationCard
                      key={item.profileId}
                      item={item}
                      rank={item.status === 'eligible' && item.score !== null ? idx + 1 : undefined}
                    />
                  ))}
                </div>
              ) : profiles.length === 0 ? (
                /* Honest Empty / Pending State */
                <div className="rounded-xl border border-dashed border-slate-400/20 bg-[#0D1017]/80 p-6 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#7F89CF]/30 bg-[#7F89CF]/12 text-[#9FA8E8]">
                    <LayersIcon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-[#EEF1F7]">
                    暂无个人推荐结果（核心评分算法待接入）
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#8C97AE]">
                    个人工具库与实测记录起始为空，演示合成数据严格隔离且不参与个人统计。第三阶段专注界面与交互契约，
                    <strong className="font-medium text-[#C5CEE0]">不会伪造推荐分数</strong>。
                  </p>

                  {/* Three Decision Buckets Architecture Preview */}
                  <div className="mx-auto mt-4 grid max-w-lg grid-cols-3 gap-2 text-left">
                    <div className="rounded-lg border border-[#4EA88C]/22 bg-[#4EA88C]/6 px-2.5 py-2">
                      <div className="text-[11px] font-medium text-[#7ACBB0]">符合条件</div>
                      <div className="mt-0.5 font-mono-code text-[11px] text-[#7D8A9E]">
                        eligible · 0
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#C99A52]/22 bg-[#C99A52]/6 px-2.5 py-2">
                      <div className="text-[11px] font-medium text-[#E2BA7B]">待核实</div>
                      <div className="mt-0.5 font-mono-code text-[11px] text-[#7D8A9E]">
                        verify · 0
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#C76B78]/22 bg-[#C76B78]/6 px-2.5 py-2">
                      <div className="text-[11px] font-medium text-[#E398A2]">已排除</div>
                      <div className="mt-0.5 font-mono-code text-[11px] text-[#7D8A9E]">
                        excluded · 0
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigateView('demo')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6F79C6] px-3.5 py-2 text-xs font-medium text-[#F7F8FD] transition-colors hover:bg-[#7E88D4]"
                    >
                      <span>体验演示模式（虚构示例）</span>
                      <ArrowRightIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowProfileDrawer(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/20 bg-[#161B27] px-3.5 py-2 text-xs font-medium text-[#D6DDF0] transition-colors hover:border-[#7F89CF]/45 hover:bg-[#1C2232]"
                    >
                      <PlusIcon className="h-3.5 w-3.5" />
                      <span>添加个人工具配置草稿</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Draft Profiles Present, Engine Pending */
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-lg border border-[#C99A52]/28 bg-[#C99A52]/10 px-3.5 py-2.5 text-xs text-[#E4C187]">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#D8AA60]" />
                    <span>
                      已展示你录入的 {profiles.length} 项个人工具配置草稿。核心筛选与五维评分将由 Codex 接入{' '}
                      <code className="font-mono-code text-[#F2D8A7]">src/domain/</code> 后自动计算，当前总分保持留空。
                    </span>
                  </div>
                  {draftProfileCards.map((item) => (
                    <RecommendationCard key={item.profileId} item={item} />
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* 2. Personal Tool Profile Draft Panel */}
          <Card
            title="个人工具能力配置"
            subtitle="维护你本人可访问的工具版本、渠道、费用与能力核实状态（yes / no / unknown）。"
            headerBadge={
              <Badge tone="neutral">会话草稿 · {profiles.length} 项</Badge>
            }
            headerAction={
              <button
                type="button"
                onClick={() => setShowProfileDrawer((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#7F89CF]/38 bg-[#7F89CF]/14 px-2.5 py-1 text-xs font-medium text-[#CFD5FA] transition-colors hover:bg-[#7F89CF]/22"
                aria-expanded={showProfileDrawer}
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>{showProfileDrawer ? '收起表单' : '新增配置'}</span>
              </button>
            }
          >
            <div className="space-y-4">
              {showProfileDrawer && (
                <form
                  onSubmit={handleCreateProfile}
                  className="space-y-3.5 rounded-lg border border-[#7F89CF]/26 bg-[#0D1017] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#E5EAF5]">
                      新建工具配置（符合 ToolProfile 契约）
                    </span>
                    <span className="text-[11px] text-[#7D88A0]">仅暂存于当前会话内存</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="prof-tool" className="text-xs text-[#9FAAC0]">
                        工具名称 *
                      </label>
                      <input
                        id="prof-tool"
                        type="text"
                        value={profileForm.tool}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, tool: e.target.value }))
                        }
                        placeholder="如：我的工作助手 A"
                        className="w-full rounded-md border border-slate-400/18 bg-[#131824] px-3 py-1.5 text-xs text-[#EEF1F7] placeholder:text-[#5F6A80]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prof-version" className="text-xs text-[#9FAAC0]">
                        版本 / 模型标识 *
                      </label>
                      <input
                        id="prof-version"
                        type="text"
                        value={profileForm.version}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, version: e.target.value }))
                        }
                        placeholder="如：2026-12 / v1"
                        className="w-full rounded-md border border-slate-400/18 bg-[#131824] px-3 py-1.5 text-xs text-[#EEF1F7] placeholder:text-[#5F6A80]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prof-channel" className="text-xs text-[#9FAAC0]">
                        使用渠道
                      </label>
                      <input
                        id="prof-channel"
                        type="text"
                        value={profileForm.channel}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, channel: e.target.value }))
                        }
                        placeholder="web / desktop / cli"
                        className="w-full rounded-md border border-slate-400/18 bg-[#131824] px-3 py-1.5 text-xs text-[#EEF1F7]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prof-plan" className="text-xs text-[#9FAAC0]">
                        套餐 / 访问方案
                      </label>
                      <input
                        id="prof-plan"
                        type="text"
                        value={profileForm.accessPlan}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, accessPlan: e.target.value }))
                        }
                        placeholder="如：校园免费版 / 已购月卡"
                        className="w-full rounded-md border border-slate-400/18 bg-[#131824] px-3 py-1.5 text-xs text-[#EEF1F7] placeholder:text-[#5F6A80]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prof-available" className="text-xs text-[#9FAAC0]">
                        当前可访问性
                      </label>
                      <select
                        id="prof-available"
                        value={profileForm.available}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            available: e.target.value as TriState,
                          }))
                        }
                        className="w-full rounded-md border border-slate-400/18 bg-[#131824] px-2.5 py-1.5 text-xs text-[#EEF1F7]"
                      >
                        <option value="yes">yes · 确认可访问</option>
                        <option value="no">no · 不可访问</option>
                        <option value="unknown">unknown · 待核实</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prof-fee" className="text-xs text-[#9FAAC0]">
                        本次新增费用属性
                      </label>
                      <select
                        id="prof-fee"
                        value={profileForm.extraFee}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            extraFee: e.target.value as ExtraFeeState,
                          }))
                        }
                        className="w-full rounded-md border border-slate-400/18 bg-[#131824] px-2.5 py-1.5 text-xs text-[#EEF1F7]"
                      >
                        <option value="zero">zero · 已知零额外支出</option>
                        <option value="positive">positive · 明确产生新增收费</option>
                        <option value="unknown">unknown · 费用未知</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs text-[#9FAAC0]">能力核实三态（缺失或 unknown 将触发待核实）</span>
                    <div className="grid grid-cols-2 gap-2">
                      {CAPABILITY_TAGS.map((tag) => (
                        <div
                          key={tag.id}
                          className="flex items-center justify-between gap-2 rounded-md border border-slate-400/12 bg-[#131824] px-2.5 py-1.5"
                        >
                          <label
                            htmlFor={`prof-cap-${tag.id}`}
                            className="text-[11px] text-[#CBD3E4]"
                          >
                            {tag.label}
                          </label>
                          <select
                            id={`prof-cap-${tag.id}`}
                            value={profileForm.capabilities[tag.id]}
                            onChange={(e) =>
                              setProfileForm((p) => ({
                                ...p,
                                capabilities: {
                                  ...p.capabilities,
                                  [tag.id]: e.target.value as TriState,
                                },
                              }))
                            }
                            className="rounded border border-slate-400/18 bg-[#0D1017] px-1.5 py-0.5 font-mono-code text-[11px] text-[#DCE2F0]"
                          >
                            <option value="yes">yes</option>
                            <option value="no">no</option>
                            <option value="unknown">unknown</option>
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="prof-evidence" className="text-xs text-[#9FAAC0]">
                        核对说明
                      </label>
                      <input
                        id="prof-evidence"
                        type="text"
                        value={profileForm.evidence}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, evidence: e.target.value }))
                        }
                        placeholder="如：本人客户端实测确认"
                        className="w-full rounded-md border border-slate-400/18 bg-[#131824] px-3 py-1.5 text-xs text-[#EEF1F7] placeholder:text-[#5F6A80]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="prof-checked-at" className="text-xs text-[#9FAAC0]">
                        核对日期 (YYYY-MM-DD)
                      </label>
                      <input
                        id="prof-checked-at"
                        type="date"
                        value={profileForm.checkedAt}
                        onChange={(e) =>
                          setProfileForm((p) => ({ ...p, checkedAt: e.target.value }))
                        }
                        className="font-mono-code w-full rounded-md border border-slate-400/18 bg-[#131824] px-3 py-1.5 text-xs text-[#EEF1F7]"
                      />
                    </div>
                  </div>

                  {profileFormError && (
                    <p role="alert" className="text-xs text-[#E398A2]">
                      {profileFormError}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowProfileDrawer(false)}
                      className="rounded-md border border-slate-400/18 px-3 py-1.5 text-xs text-[#A9B4C9] hover:bg-slate-400/10"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="rounded-md bg-[#6F79C6] px-3.5 py-1.5 text-xs font-medium text-[#F7F8FD] hover:bg-[#7E88D4]"
                    >
                      保存到会话草稿
                    </button>
                  </div>
                </form>
              )}

              {profiles.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-400/12 bg-[#0D1017] px-3.5 py-3 text-xs text-[#8994AB]">
                  <span>当前尚未添加个人工具配置。版本、渠道或套餐变更时建议新建配置。</span>
                  <button
                    type="button"
                    onClick={() => setShowProfileDrawer(true)}
                    className="inline-flex items-center gap-1 font-medium text-[#A4ADEC] hover:text-[#CBD1FA]"
                  >
                    <span>立即添加</span>
                    <ChevronDownIcon className="h-3.5 w-3.5 -rotate-90" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {profiles.map((prof) => (
                    <div
                      key={prof.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/12 bg-[#0D1017] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#E8EDF7]">{prof.tool}</span>
                          <span className="font-mono-code text-[11px] text-[#8E99B2]">
                            {prof.version} · {prof.channel}
                          </span>
                          <Badge tone={prof.extraFee === 'zero' ? 'eligible' : prof.extraFee === 'positive' ? 'warning' : 'neutral'}>
                            fee: {prof.extraFee}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-code text-[#828EA7]">
                          {CAPABILITY_TAGS.map((tag) => {
                            const val = prof.capabilities[tag.id] ?? 'unknown'
                            return (
                              <span
                                key={tag.id}
                                className="rounded bg-[#151A26] px-1.5 py-0.5 text-[10px]"
                              >
                                {tag.id}:{val}
                              </span>
                            )
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteProfile(prof.id)}
                        aria-label={`删除配置 ${prof.tool}`}
                        className="rounded-md p-1.5 text-[#7F8AA1] transition-colors hover:bg-[#C76B78]/14 hover:text-[#E398A2]"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* 3. Prompt & Dual-Role Collaboration */}
          <CollaborationPanel
            draft={draft}
            profiles={profiles}
            roles={roles}
            onRolesChange={onRolesChange}
          />
        </div>
      </div>
    </div>
  )
}
