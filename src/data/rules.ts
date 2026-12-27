import type { RubricId, TaskType, WeightConfig, WeightKey } from '../ui/contracts'

export const keywords: Record<TaskType, readonly string[]> = {
  writing: ['报告', '总结', '文案'],
  data: ['数据', '图表', '拟合'],
  code: ['代码', '调试', '网页'],
}

export const DEFAULT_WEIGHTS: WeightConfig = {
  quality: 30,
  fit: 25,
  speed: 15,
  cost: 10,
  rework: 20,
}

export const COST_ONLY_WEIGHTS: WeightConfig = { quality: 0, fit: 0, speed: 0, cost: 100, rework: 0 }
export const weightKeys = Object.keys(DEFAULT_WEIGHTS) as WeightKey[]
export const rubrics: Record<TaskType, RubricId> = {
  writing: 'writing-v1', data: 'data-v1', code: 'code-v1',
}
