import { keywords } from '../data/rules'
import type { ClassificationPreview, TaskType } from '../ui/contracts'

export function classifyTask(text: string, manualType: TaskType | null): ClassificationPreview {
  const input = text.trim().toLowerCase()
  const matchedKeywords: ClassificationPreview['matchedKeywords'] = {}
  const leaders: TaskType[] = []
  let best = 0
  for (const type of Object.keys(keywords) as TaskType[]) {
    const hits = keywords[type].filter(word => input.includes(word))
    matchedKeywords[type] = hits
    if (!hits.length || hits.length < best) continue
    if (hits.length > best) leaders.length = 0
    best = hits.length
    leaders.push(type)
  }
  const suggestedType = leaders.length === 1 ? leaders[0] : null
  const status = manualType ? 'manual' : suggestedType ? 'suggested' : 'ambiguous'
  let note = best ? '多个类型命中数并列，请手选主任务。' : '未命中关键词，请手选主任务。'
  if (!input) note = '请输入任务描述。'
  else if (manualType) note = '已使用你确认的任务类型。'
  else if (suggestedType) note = '已识别建议类型，提交时确认或点击其他类型更正。'
  return { status, suggestedType, confirmedType: manualType, matchedKeywords, note }
}
