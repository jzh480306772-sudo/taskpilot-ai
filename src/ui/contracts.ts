/**
 * TaskPilot AI — 第三阶段 UI 组件接口与数据契约（与 docs/DATA_SCHEMA.md schemaVersion 1 对齐）
 *
 * 说明：
 * 本文件仅定义前端视图与组件的数据结构、展示状态与服务适配器接口，
 * 不包含任何核心推荐评分、规则分类或 localStorage 存储实现。
 * 后续 Codex 接入 src/domain/、src/data/ 与 src/storage/ 时，
 * 可直接实现 TaskPilotDomainAdapter / TaskPilotStorageAdapter 并注入应用层。
 */

export type ActiveView = 'workbench' | 'records' | 'demo'

export type DatasetKind = 'demo' | 'personal'

export type TaskType = 'writing' | 'data' | 'code'

export type RubricId = 'writing-v1' | 'data-v1' | 'code-v1'

export type CapabilityTag = 'table' | 'chart' | 'file-input' | 'repo-edit'

export type TriState = 'yes' | 'no' | 'unknown'

export type ExtraFeeState = 'zero' | 'positive' | 'unknown'

export type RunOutcome = 'accepted' | 'abandoned'

export type WeightKey = 'quality' | 'fit' | 'speed' | 'cost' | 'rework'

export type CandidateStatus = 'eligible' | 'needs-verification' | 'excluded'

export type IntegrationPhaseStatus = 'pending-codex' | 'connected'

export interface WeightConfig {
  quality: number
  fit: number
  speed: number
  cost: number
  rework: number
}

export interface Preferences {
  weights: WeightConfig
  zeroExtraOnly: boolean
}

export interface TaskDraft {
  /** 去首尾空白后长度 1–2000 字符；仅在内存中使用，不持久化 */
  text: string
  taskType: TaskType | null
  requiredTags: CapabilityTag[]
  preferredTags: CapabilityTag[]
  zeroExtraOnly: boolean
}

export interface ToolProfile {
  id: string
  tool: string
  version: string
  channel: string
  accessPlan: string
  available: TriState
  extraFee: ExtraFeeState
  capabilities: Partial<Record<CapabilityTag, TriState>>
  evidence: string
  /** YYYY-MM-DD */
  checkedAt: string
}

export type RubricChecksTuple = [boolean, boolean, boolean, boolean]

export interface BenchmarkRun {
  id: string
  profileId: string
  /** 脱敏材料编号，不含原始任务文本 */
  caseId: string
  rubricId: RubricId
  /** ISO 8601 带时区时间戳 */
  createdAt: string
  /** 未出初稿即放弃时，checks / genMin / reworkMin 必须同时为 null */
  checks: RubricChecksTuple | null
  outcome: RunOutcome
  genMin: number | null
  reworkMin: number | null
  /** 有限非负数或 null（费用未知） */
  extraCny: number | null
}

export interface DataPackageSnapshot {
  schemaVersion: 1
  algorithmVersion: 'v1'
  dataset: DatasetKind
  preferences: Preferences
  profiles: ToolProfile[]
  runs: BenchmarkRun[]
}

/** 规则分类输出契约（对应 docs/ARCHITECTURE.md 分类函数） */
export interface ClassificationPreview {
  status: 'unconnected' | 'suggested' | 'ambiguous' | 'manual'
  suggestedType: TaskType | null
  matchedKeywords: Partial<Record<TaskType, string[]>>
  confirmedType: TaskType | null
  note: string
}

/** 单维度得分与加权贡献（对应 docs/ALGORITHM.md 五维评分） */
export interface DimensionBreakdown {
  key: WeightKey
  /** 0–100 原始维度分；若维度被移除或待核实则为 null */
  rawScore: number | null
  /** 实际参与计算的权重 */
  weight: number
  /** 对总分的贡献分（rawScore * weight / effectiveWeightSum） */
  contribution: number | null
  /** 跳过或缺失说明 */
  note?: string
}

/** 推荐结果条目（对应 docs/ARCHITECTURE.md 推荐函数契约） */
export interface RecommendationItem {
  rank?: number
  tied?: boolean
  profileId: string
  profile: ToolProfile
  status: CandidateStatus
  /** 待实测 / 小样本 / 已核验等状态提示 */
  evidenceStage: 'scored' | 'awaiting-runs' | 'awaiting-verification' | 'excluded' | 'engine-pending'
  reasons: string[]
  missingFields: string[]
  sampleCount: number
  isSmallSample: boolean
  contributions: DimensionBreakdown[]
  /** 无证据、待核实、排除项或算法未接入时为 null */
  score: number | null
  dataset: DatasetKind
  /** 仅用于展示原始观测摘要（可追溯） */
  latestMetricsSummary?: {
    genMin: number | null
    extraCny: number | null
    reworkMin: number | null
    passedChecks: number | null
  }
  limitations?: string[]
}

/** 同组历史统计摘要（对应 docs/ALGORITHM.md 历史统计） */
export interface GroupStatsSummary {
  totalRuns: number
  acceptedCount: number
  abandonedCount: number
  noDraftCount: number
  /** 0–100 百分比；无记录时为 null */
  firstPassRate: number | null
  /** 分钟；无返工时间观测时为 null，界面显示“无返工时间记录” */
  medianReworkMin: number | null
}

/** 双角色协作角色配置 */
export interface CollaborationRoles {
  mode: 'single' | 'dual'
  executorTool: string
  reviewerTool: string
}

/**
 * 预留给 Codex 接入的核心领域服务接口
 * 第三阶段 UI 不直接执行分类、筛选和评分算法；
 * 接入后只需通过 props 或 context 注入此适配器即可驱动工作台实时计算。
 */
export interface TaskPilotDomainAdapter {
  readonly integrationStatus: IntegrationPhaseStatus
  classifyTask?: (text: string, manualType: TaskType | null) => ClassificationPreview
  recommend?: (params: {
    draft: TaskDraft
    preferences: Preferences
    profiles: ToolProfile[]
    runs: BenchmarkRun[]
    dataset: DatasetKind
  }) => RecommendationItem[]
  summarizeRuns?: (runs: BenchmarkRun[], rubricId?: RubricId) => GroupStatsSummary
}

/**
 * 预留给 Codex 接入的浏览器本地存储接口（taskpilot.personal.v1）
 */
export interface TaskPilotStorageAdapter {
  readonly integrationStatus: IntegrationPhaseStatus
  readonly storageKey: 'taskpilot.personal.v1'
  loadPersonalSnapshot?: () => DataPackageSnapshot | null
  savePersonalSnapshot?: (snapshot: DataPackageSnapshot, repair?: boolean) =>
    StorageWriteResult | Promise<StorageWriteResult>
  hasExternalChange?: () => boolean
  validateAndImportJson?: (rawJson: string, local?: DataPackageSnapshot) => {
    ok: boolean
    errors?: string[]
    conflictIds?: string[]
    snapshot?: DataPackageSnapshot
    skipped?: number
  }
  exportSnapshotJson?: (snapshot: DataPackageSnapshot) => string
}

export interface StorageWriteResult {
  ok: boolean
  error?: string
  conflict?: boolean
}
