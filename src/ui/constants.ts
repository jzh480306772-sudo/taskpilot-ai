import type { CapabilityTag, RubricId, TaskType, WeightConfig, WeightKey } from './contracts'

export const DEFAULT_WEIGHTS: WeightConfig = {
  quality: 30,
  fit: 25,
  speed: 15,
  cost: 10,
  rework: 20,
}

export interface TaskTypeMeta {
  id: TaskType
  label: string
  englishLabel: string
  rubricId: RubricId
  description: string
  examplePrompt: string
  deliverableHint: string
}

export const TASK_TYPE_META: Record<TaskType, TaskTypeMeta> = {
  writing: {
    id: 'writing',
    label: '写作任务',
    englishLabel: 'writing',
    rubricId: 'writing-v1',
    description: '实验报告、总结提炼、文档与文案撰写',
    examplePrompt: '整理一份课程实验报告初稿，要求结构完整、事实准确、贴合给定材料要点且尽量减少人工修改，无额外预算。',
    deliverableHint: '结构完整、事实可核对、字数符合要求的中文文档初稿',
  },
  data: {
    id: 'data',
    label: '数据分析',
    englishLabel: 'data',
    rubricId: 'data-v1',
    description: '数据表清洗、统计拟合、图表与结论输出',
    examplePrompt: '分析一组实验数据，制作关键趋势图表并写出有数据支撑的结论摘要，希望零额外预算完成。',
    deliverableHint: '核对后的统计表格、图表方案及带数据引用的结论说明',
  },
  code: {
    id: 'code',
    label: '编程开发',
    englishLabel: 'code',
    rubricId: 'code-v1',
    description: '代码编写、问题调试、脚本与前端页面实现',
    examplePrompt: '为一个数据处理脚本补充边界测试用例并排查异常退出问题，同时给出清晰的本地复现与验证步骤。',
    deliverableHint: '可运行代码变更、核心与边界测试结果及复现说明',
  },
}

export const TASK_TYPE_LIST: TaskTypeMeta[] = [
  TASK_TYPE_META.writing,
  TASK_TYPE_META.data,
  TASK_TYPE_META.code,
]

export const RUBRIC_CHECKS: Record<RubricId, [string, string, string, string]> = {
  'writing-v1': ['指定结构', '事实正确', '材料要点', '长度'],
  'data-v1': ['输入正确', '计算正确', '单位正确', '结论有数据支持'],
  'code-v1': ['能运行', '主要功能正确', '边界用例通过', '复现说明'],
}

export const RUBRIC_LABELS: Record<RubricId, string> = {
  'writing-v1': '写作验收清单（writing-v1）',
  'data-v1': '数据分析验收清单（data-v1）',
  'code-v1': '编程验收清单（code-v1）',
}

export interface CapabilityTagMeta {
  id: CapabilityTag
  label: string
  shortDesc: string
}

export const CAPABILITY_TAGS: CapabilityTagMeta[] = [
  { id: 'table', label: '表格', shortDesc: '结构化表格解析与生成' },
  { id: 'chart', label: '图表', shortDesc: '统计图表绘制与导出' },
  { id: 'file-input', label: '文件输入', shortDesc: '直接上传文档/数据文件' },
  { id: 'repo-edit', label: '项目文件编辑', shortDesc: '多文件代码库读取与修改' },
]

export interface DimensionMeta {
  key: WeightKey
  code: 'Q' | 'F' | 'E' | 'C' | 'R'
  label: string
  defaultWeight: number
  formulaHint: string
  colorHex: string
  bgClass: string
}

export const DIMENSION_LIST: DimensionMeta[] = [
  {
    key: 'quality',
    code: 'Q',
    label: '初稿质量',
    defaultWeight: 30,
    formulaHint: '四项初稿检查每通过一项得 25 分',
    colorHex: '#8892E0',
    bgClass: 'bg-[#8892E0]',
  },
  {
    key: 'fit',
    code: 'F',
    label: '功能匹配',
    defaultWeight: 25,
    formulaHint: '已确认支持的偏好标签数 ÷ 偏好标签总数 × 100',
    colorHex: '#6E9ECF',
    bgClass: 'bg-[#6E9ECF]',
  },
  {
    key: 'speed',
    code: 'E',
    label: '生成效率',
    defaultWeight: 15,
    formulaHint: '100 × max(0, 1 − 生成分钟 / 10)',
    colorHex: '#5FA8A0',
    bgClass: 'bg-[#5FA8A0]',
  },
  {
    key: 'cost',
    code: 'C',
    label: '额外成本',
    defaultWeight: 10,
    formulaHint: '100 × max(0, 1 − 新增费用元 / 10)',
    colorHex: '#B69566',
    bgClass: 'bg-[#B69566]',
  },
  {
    key: 'rework',
    code: 'R',
    label: '人工返工',
    defaultWeight: 20,
    formulaHint: '100 × max(0, 1 − 返工分钟 / 20)',
    colorHex: '#A784C9',
    bgClass: 'bg-[#A784C9]',
  },
]

export const WEIGHT_PRESETS: Array<{
  id: string
  label: string
  weights: WeightConfig
}> = [
  {
    id: 'default',
    label: '默认均衡',
    weights: { quality: 30, fit: 25, speed: 15, cost: 10, rework: 20 },
  },
  {
    id: 'cost-only',
    label: '仅看成本',
    weights: { quality: 0, fit: 0, speed: 0, cost: 100, rework: 0 },
  },
  {
    id: 'quality-rework',
    label: '重质量少返工',
    weights: { quality: 45, fit: 10, speed: 5, cost: 5, rework: 35 },
  },
  {
    id: 'zero-test',
    label: '全零校验态',
    weights: { quality: 0, fit: 0, speed: 0, cost: 0, rework: 0 },
  },
]
