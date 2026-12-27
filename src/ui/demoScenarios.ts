import type {
  CapabilityTag,
  DataPackageSnapshot,
  RecommendationItem,
  ToolProfile,
  WeightConfig,
} from './contracts'

/**
 * 严格对应 docs/DATA_SCHEMA.md 第 3 节「完整合成演示包」的只读夹具。
 * 所有配置、耗时、费用与检查结果均为虚构合成值，不代表任何真实 AI 产品。
 */
export const DOCUMENTED_DEMO_SNAPSHOT: DataPackageSnapshot = {
  schemaVersion: 1,
  algorithmVersion: 'v1',
  dataset: 'demo',
  preferences: {
    weights: { quality: 30, fit: 25, speed: 15, cost: 10, rework: 20 },
    zeroExtraOnly: false,
  },
  profiles: [
    {
      id: 'demo-a',
      tool: '示例甲',
      version: 'fixture-1',
      channel: 'web',
      accessPlan: '演示甲套餐',
      available: 'yes',
      extraFee: 'zero',
      capabilities: { table: 'yes', chart: 'yes' },
      evidence: '合成夹具',
      checkedAt: '2026-01-01',
    },
    {
      id: 'demo-b',
      tool: '示例乙',
      version: 'fixture-1',
      channel: 'web',
      accessPlan: '演示乙套餐',
      available: 'yes',
      extraFee: 'positive',
      capabilities: { table: 'yes', chart: 'no' },
      evidence: '合成夹具',
      checkedAt: '2026-01-01',
    },
  ],
  runs: [
    {
      id: 'demo-r1',
      profileId: 'demo-a',
      caseId: 'data-01',
      rubricId: 'data-v1',
      createdAt: '2026-01-01T10:00:00Z',
      checks: [true, true, true, false],
      outcome: 'accepted',
      genMin: 2,
      reworkMin: 12,
      extraCny: 0,
    },
    {
      id: 'demo-r2',
      profileId: 'demo-b',
      caseId: 'data-01',
      rubricId: 'data-v1',
      createdAt: '2026-01-01T11:00:00Z',
      checks: [true, true, true, true],
      outcome: 'accepted',
      genMin: 3,
      reworkMin: 2,
      extraCny: 2,
    },
  ],
}

export type DemoScenarioId =
  | 'default-unbounded'
  | 'cost-only'
  | 'zero-budget'
  | 'unknown-chart'

export interface DocumentedDemoScenario {
  id: DemoScenarioId
  shortTitle: string
  title: string
  acceptanceRef: string
  summary: string
  taskText: string
  taskType: 'data'
  rubricId: 'data-v1'
  zeroExtraOnly: boolean
  requiredTags: CapabilityTag[]
  preferredTags: CapabilityTag[]
  weights: WeightConfig
  /** 严格来自 docs/ALGORITHM.md 第 4 节手算对照表，静态展示不做运行期算法推算 */
  results: RecommendationItem[]
  footnote: string
}

const DEMO_A: ToolProfile = DOCUMENTED_DEMO_SNAPSHOT.profiles[0]
const DEMO_B: ToolProfile = DOCUMENTED_DEMO_SNAPSHOT.profiles[1]
const DEMO_B_UNKNOWN_CHART: ToolProfile = {
  ...DEMO_B,
  capabilities: { table: 'yes', chart: 'unknown' },
  evidence: '合成夹具（演示将 chart 改为 unknown 的待核实态）',
}

const DEMO_A_DEFAULT_ITEM: RecommendationItem = {
  profileId: 'demo-a',
  profile: DEMO_A,
  status: 'eligible',
  evidenceStage: 'scored',
  reasons: [
    '满足硬条件：可访问、无额外费用（zero）、必需标签为空',
    '能力核实完整：支持 table 与 chart 两项偏好能力（F = 100）',
    '返工耗时 12 分钟使 R 维度降至 40，拉低综合总分',
  ],
  missingFields: [],
  sampleCount: 1,
  isSmallSample: true,
  contributions: [
    { key: 'quality', rawScore: 75, weight: 30, contribution: 22.5 },
    { key: 'fit', rawScore: 100, weight: 25, contribution: 25.0 },
    { key: 'speed', rawScore: 80, weight: 15, contribution: 12.0 },
    { key: 'cost', rawScore: 100, weight: 10, contribution: 10.0 },
    { key: 'rework', rawScore: 40, weight: 20, contribution: 8.0 },
  ],
  score: 77.5,
  dataset: 'demo',
  latestMetricsSummary: {
    genMin: 2,
    extraCny: 0,
    reworkMin: 12,
    passedChecks: 3,
  },
  limitations: ['仅 1 条合成样本（小样本）', '初稿 4 项检查仅通过 3 项，需较多人工返工'],
}

const DEMO_B_DEFAULT_ITEM: RecommendationItem = {
  profileId: 'demo-b',
  profile: DEMO_B,
  status: 'eligible',
  evidenceStage: 'scored',
  reasons: [
    '满足硬条件：当前预算不限，可访问，必需标签为空',
    '初稿质量满分（4/4，Q = 100）且返工仅 2 分钟（R = 90），默认权重下领先',
    '偏好标签 chart 已确认不支持（no），故 F = 50',
  ],
  missingFields: [],
  sampleCount: 1,
  isSmallSample: true,
  contributions: [
    { key: 'quality', rawScore: 100, weight: 30, contribution: 30.0 },
    { key: 'fit', rawScore: 50, weight: 25, contribution: 12.5 },
    { key: 'speed', rawScore: 70, weight: 15, contribution: 10.5 },
    { key: 'cost', rawScore: 80, weight: 10, contribution: 8.0 },
    { key: 'rework', rawScore: 90, weight: 20, contribution: 18.0 },
  ],
  score: 79.0,
  dataset: 'demo',
  latestMetricsSummary: {
    genMin: 3,
    extraCny: 2,
    reworkMin: 2,
    passedChecks: 4,
  },
  limitations: ['仅 1 条合成样本（小样本）', '存在 ¥2 额外支出，切换零额外预算将被排除'],
}

export const DOCUMENTED_DEMO_SCENARIOS: DocumentedDemoScenario[] = [
  {
    id: 'default-unbounded',
    shortTitle: '默认权重',
    title: '默认均衡权重 · 预算不限',
    acceptanceRef: 'AC-03 / ALGORITHM §4',
    summary: '按默认权重（Q30 / F25 / E15 / C10 / R20）评估数据分析任务。示例乙凭满分初稿与低返工以 79.0 领先示例甲 77.5。',
    taskText: '分析一组实验数据，制作图表并写出结论（文档合成演示任务）',
    taskType: 'data',
    rubricId: 'data-v1',
    zeroExtraOnly: false,
    requiredTags: [],
    preferredTags: ['table', 'chart'],
    weights: { quality: 30, fit: 25, speed: 15, cost: 10, rework: 20 },
    results: [DEMO_B_DEFAULT_ITEM, DEMO_A_DEFAULT_ITEM],
    footnote: '数值严格对照 docs/ALGORITHM.md §4 算例表：乙 30 + 12.5 + 10.5 + 8 + 18 = 79.0；甲 22.5 + 25 + 12 + 10 + 8 = 77.5。',
  },
  {
    id: 'cost-only',
    shortTitle: '仅看成本',
    title: '极端偏好 · 仅成本权重（C = 100）',
    acceptanceRef: 'AC-03 / ALGORITHM §4',
    summary: '将额外成本权重设为 100、其余归零后，无新增支出的示例甲以 100.0 反超存在 ¥2 支出的示例乙（80.0）。',
    taskText: '分析一组实验数据，制作图表并写出结论（仅看成本权重对照）',
    taskType: 'data',
    rubricId: 'data-v1',
    zeroExtraOnly: false,
    requiredTags: [],
    preferredTags: ['table', 'chart'],
    weights: { quality: 0, fit: 0, speed: 0, cost: 100, rework: 0 },
    results: [
      {
        ...DEMO_A_DEFAULT_ITEM,
        reasons: [
          '仅计算有效正权重维度：额外成本 C（权重 100）',
          '本次新增费用 ¥0，C = 100，综合得分 100.0',
        ],
        contributions: [
          { key: 'quality', rawScore: 75, weight: 0, contribution: 0, note: '权重为 0' },
          { key: 'fit', rawScore: 100, weight: 0, contribution: 0, note: '权重为 0（跳过）' },
          { key: 'speed', rawScore: 80, weight: 0, contribution: 0, note: '权重为 0' },
          { key: 'cost', rawScore: 100, weight: 100, contribution: 100.0 },
          { key: 'rework', rawScore: 40, weight: 0, contribution: 0, note: '权重为 0' },
        ],
        score: 100.0,
      },
      {
        ...DEMO_B_DEFAULT_ITEM,
        reasons: [
          '仅计算有效正权重维度：额外成本 C（权重 100）',
          '本次新增费用 ¥2，按 100 × (1 − 2/10) 得 80.0',
        ],
        contributions: [
          { key: 'quality', rawScore: 100, weight: 0, contribution: 0, note: '权重为 0' },
          { key: 'fit', rawScore: 50, weight: 0, contribution: 0, note: '权重为 0（跳过）' },
          { key: 'speed', rawScore: 70, weight: 0, contribution: 0, note: '权重为 0' },
          { key: 'cost', rawScore: 80, weight: 100, contribution: 80.0 },
          { key: 'rework', rawScore: 90, weight: 0, contribution: 0, note: '权重为 0' },
        ],
        score: 80.0,
      },
    ],
    footnote: 'F 权重为 0 时跳过偏好能力核验，因此仅成本权重下即使某项偏好能力未知，乙仍得 80.0。',
  },
  {
    id: 'zero-budget',
    shortTitle: '零额外预算',
    title: '硬条件筛选 · 本次零额外人民币支出',
    acceptanceRef: 'AC-02 / ALGORITHM §4',
    summary: '开启零额外预算后，第一层硬筛选直接排除明确收费的示例乙（extraFee: positive），仅示例甲进入评分并保留 77.5。',
    taskText: '分析一组实验数据，制作图表并写出结论（零额外预算硬筛选对照）',
    taskType: 'data',
    rubricId: 'data-v1',
    zeroExtraOnly: true,
    requiredTags: [],
    preferredTags: ['table', 'chart'],
    weights: { quality: 30, fit: 25, speed: 15, cost: 10, rework: 20 },
    results: [
      DEMO_A_DEFAULT_ITEM,
      {
        ...DEMO_B_DEFAULT_ITEM,
        status: 'excluded',
        evidenceStage: 'excluded',
        reasons: [
          '硬条件排除：当前要求本次零额外支出，但该配置 extraFee 为 positive（明确收费）',
          '排除项不进入第二层五维评分，总分留空',
        ],
        missingFields: [],
        contributions: [
          { key: 'quality', rawScore: null, weight: 30, contribution: null, note: '已排除' },
          { key: 'fit', rawScore: null, weight: 25, contribution: null, note: '已排除' },
          { key: 'speed', rawScore: null, weight: 15, contribution: null, note: '已排除' },
          { key: 'cost', rawScore: null, weight: 10, contribution: null, note: '已排除' },
          { key: 'rework', rawScore: null, weight: 20, contribution: null, note: '已排除' },
        ],
        score: null,
        limitations: ['因零额外预算约束被第一层硬条件筛除'],
      },
    ],
    footnote: '依据 docs/ALGORITHM.md §2：存在明确不符合硬条件时，排除优先于待核实，且排除项总分为空。',
  },
  {
    id: 'unknown-chart',
    shortTitle: '能力待核实',
    title: '缺失字段校验 · 示例乙 chart 为 unknown',
    acceptanceRef: 'AC-04 / ALGORITHM §4',
    summary: '将示例乙的 chart 偏好能力设为 unknown（或移除）且 F 权重 > 0 时，系统拒绝伪造 F 分数，将其列入待核实并留空总分。',
    taskText: '分析一组实验数据，制作图表并写出结论（偏好能力缺失对照）',
    taskType: 'data',
    rubricId: 'data-v1',
    zeroExtraOnly: false,
    requiredTags: [],
    preferredTags: ['table', 'chart'],
    weights: { quality: 30, fit: 25, speed: 15, cost: 10, rework: 20 },
    results: [
      DEMO_A_DEFAULT_ITEM,
      {
        ...DEMO_B_DEFAULT_ITEM,
        profile: DEMO_B_UNKNOWN_CHART,
        status: 'needs-verification',
        evidenceStage: 'awaiting-verification',
        reasons: [
          '存在正权重维度证据不全：偏好标签 chart 为 unknown（未核实）且 F 权重为 25 > 0',
          '为避免猜测能力得分，候选列入待核实且总分留空；核实 chart 后可重算',
          '若切换至仅成本权重（F = 0），则跳过 F 维度，乙仍得 80.0',
        ],
        missingFields: ['chart'],
        contributions: [
          { key: 'quality', rawScore: 100, weight: 30, contribution: 30.0 },
          { key: 'fit', rawScore: null, weight: 25, contribution: null, note: '缺失 chart 核验' },
          { key: 'speed', rawScore: 70, weight: 15, contribution: 10.5 },
          { key: 'cost', rawScore: 80, weight: 10, contribution: 8.0 },
          { key: 'rework', rawScore: 90, weight: 20, contribution: 18.0 },
        ],
        score: null,
        limitations: ['缺少偏好能力 chart 的核实状态，当前不输出综合总分'],
      },
    ],
    footnote: '严格遵循 docs/PRD.md AC-04：未知偏好能力与缺失字段均标示为待核实并列出缺失项，不得用猜测值补齐总分。',
  },
]
