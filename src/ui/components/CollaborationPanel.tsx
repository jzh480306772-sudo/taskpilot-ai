import { useState } from 'react'
import { CAPABILITY_TAGS, RUBRIC_CHECKS, TASK_TYPE_META } from '../constants'
import type { CollaborationRoles, TaskDraft, ToolProfile } from '../contracts'
import { Badge } from './Badge'
import { Card } from './Card'
import { ArrowRightIcon, CheckIcon, CopyIcon, ShieldCheckIcon } from './Icons'

interface CollaborationPanelProps {
  draft: TaskDraft
  profiles: ToolProfile[]
  roles: CollaborationRoles
  onRolesChange: (next: CollaborationRoles) => void
}

function buildExecutorPrompt(draft: TaskDraft, executorName: string, isDual: boolean): string {
  const typeMeta = draft.taskType ? TASK_TYPE_META[draft.taskType] : null
  const rubricId = typeMeta?.rubricId
  const checks = rubricId ? RUBRIC_CHECKS[rubricId] : ['请先确认任务类型以选择验收清单']
  const taskBody = draft.text.trim() || '（待补充：请在左侧输入具体任务描述）'

  const requiredLabels = draft.requiredTags
    .map((id) => CAPABILITY_TAGS.find((t) => t.id === id)?.label ?? id)
    .join('、')
  const preferredLabels = draft.preferredTags
    .map((id) => CAPABILITY_TAGS.find((t) => t.id === id)?.label ?? id)
    .join('、')

  const lines = [
    `【角色】${isDual ? '步骤 1 / 执行角色' : '单工具执行'}（目标工具：${executorName || '待用户指定'}）`,
    `【任务类型】${typeMeta ? `${typeMeta.label}（${typeMeta.id}）` : '待确认'}`,
    '',
    '【一、任务目标】',
    taskBody,
    '',
    '【二、边界与约束】',
    `- 预算约束：${draft.zeroExtraOnly ? '本次零额外人民币支出（仅使用当前免费或已购套餐内能力）' : '预算不限（如涉及额外付费调用请先说明）'}`,
    `- 必需能力：${requiredLabels || '无额外硬性标签要求'}`,
    `- 偏好能力：${preferredLabels || '无'}`,
    '- 不得编造未提供的数据、引用或运行结果；不确定项请显式标注待人工核对。',
    '',
    '【三、预期交付物】',
    `- ${typeMeta ? typeMeta.deliverableHint : '可直接进入人工验收的完整初稿'}`,
    isDual ? '- 交付初稿末尾附带“自查摘要”，便于复核角色逐项校验。' : '- 交付完成后附带简短核对要点说明。',
    '',
    `【四、初稿验收清单（${rubricId ?? '待确认'}）】`,
    ...checks.map((item, idx) => `${idx + 1}. [ ] ${item}`),
  ]

  return lines.join('\n')
}

function buildReviewerPrompt(draft: TaskDraft, reviewerName: string, executorName: string): string {
  const typeMeta = draft.taskType ? TASK_TYPE_META[draft.taskType] : null
  const rubricId = typeMeta?.rubricId
  const checks = rubricId ? RUBRIC_CHECKS[rubricId] : ['请先确认任务类型以选择验收清单']
  const taskBody = draft.text.trim() || '（待补充：请在左侧输入具体任务描述）'

  return [
    `【角色】步骤 2 / 复核角色（目标工具：${reviewerName || '待用户指定'}）`,
    `【审核对象】由「${executorName || '执行工具'}」产出的初稿内容`,
    '',
    '【一、复核目标】',
    `对照原任务“${taskBody.slice(0, 120)}${taskBody.length > 120 ? '…' : ''}”，严格挑错并指出影响人工交付的缺陷，不直接重写无关内容。`,
    '',
    '【二、复核约束】',
    '- 逐条给出“通过 / 不通过”判断与证据位置，不可泛泛而谈。',
    '- 重点标注事实错误、计算或单位失误、遗漏约束与不可复现步骤。',
    '',
    '【三、预期交付物】',
    '- 问题清单（按严重度排序）、最小修订建议，以及是否建议人工直接接受的结论。',
    '',
    `【四、逐项核验清单（${rubricId ?? '待确认'}）】`,
    ...checks.map((item, idx) => `${idx + 1}. 核验「${item}」：是否达标？若未达标请指出具体位置与修改建议。`),
    '',
    '【五、最终决策】复核完成后由人工确认验收结果，并在「实测记录」中录入耗时与返工数据。',
  ].join('\n')
}

export function CollaborationPanel({
  draft,
  profiles,
  roles,
  onRolesChange,
}: CollaborationPanelProps) {
  const [copyFeedback, setCopyFeedback] = useState<Record<string, 'copied' | 'fallback' | null>>({})

  const executorPrompt = buildExecutorPrompt(
    draft,
    roles.executorTool,
    roles.mode === 'dual',
  )
  const reviewerPrompt = buildReviewerPrompt(
    draft,
    roles.reviewerTool,
    roles.executorTool,
  )

  async function handleCopy(key: 'executor' | 'reviewer', content: string) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(content)
        setCopyFeedback((prev) => ({ ...prev, [key]: 'copied' }))
      } else {
        setCopyFeedback((prev) => ({ ...prev, [key]: 'fallback' }))
      }
    } catch {
      setCopyFeedback((prev) => ({ ...prev, [key]: 'fallback' }))
    }

    window.setTimeout(() => {
      setCopyFeedback((prev) => ({ ...prev, [key]: null }))
    }, 2400)
  }

  const profileSuggestions = profiles.map((p) => `${p.tool} (${p.version})`)

  return (
    <Card
      title="提示词与双角色协作方案"
      subtitle="按当前任务目标、约束、交付物与验收清单生成结构化模板，支持单工具执行或「执行 → 复核」双角色分工。"
      headerBadge={<Badge tone="accent">AC-06 模板就绪</Badge>}
      headerAction={
        <div
          className="inline-flex rounded-lg border border-slate-400/16 bg-[#0D1017] p-0.5 text-xs"
          role="group"
          aria-label="协作模式选择"
        >
          <button
            type="button"
            onClick={() => onRolesChange({ ...roles, mode: 'single' })}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              roles.mode === 'single'
                ? 'bg-[#7F89CF]/22 text-[#E8ECFA]'
                : 'text-[#8C97AE] hover:text-[#D1D8E8]'
            }`}
          >
            单工具
          </button>
          <button
            type="button"
            onClick={() => onRolesChange({ ...roles, mode: 'dual' })}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              roles.mode === 'dual'
                ? 'bg-[#7F89CF]/22 text-[#E8ECFA]'
                : 'text-[#8C97AE] hover:text-[#D1D8E8]'
            }`}
          >
            执行 → 复核
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Workflow Flow Indicator */}
        {roles.mode === 'dual' && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-400/12 bg-[#141824] px-3.5 py-2.5 text-xs text-[#B6C0D6]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#CDD4FA]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#7F89CF]/25 font-mono-code text-[10px]">
                1
              </span>
              执行角色产出初稿
            </span>
            <ArrowRightIcon className="h-3.5 w-3.5 text-[#69748A]" />
            <span className="inline-flex items-center gap-1.5 font-medium text-[#95CCC0]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#4EA88C]/20 font-mono-code text-[10px]">
                2
              </span>
              复核角色按清单审校
            </span>
            <ArrowRightIcon className="h-3.5 w-3.5 text-[#69748A]" />
            <span className="inline-flex items-center gap-1.5 text-[#9EA8BE]">
              <ShieldCheckIcon className="h-3.5 w-3.5 text-[#8E98B0]" />
              人工最终验收并记入实测
            </span>
          </div>
        )}

        {/* Role Tool Pickers */}
        <div
          className={`grid grid-cols-1 gap-3 ${roles.mode === 'dual' ? 'sm:grid-cols-2' : ''}`}
        >
          <div className="space-y-1.5">
            <label
              htmlFor="collab-executor-tool"
              className="block text-xs font-medium text-[#A9B4C9]"
            >
              {roles.mode === 'dual' ? '步骤 1 · 执行角色工具' : '执行工具名称'}
            </label>
            <input
              id="collab-executor-tool"
              type="text"
              list="taskpilot-profile-options"
              value={roles.executorTool}
              onChange={(e) => onRolesChange({ ...roles, executorTool: e.target.value })}
              placeholder="例如：个人已配置的工具或自定义名称"
              className="w-full rounded-lg border border-slate-400/16 bg-[#0D1017] px-3 py-2 text-sm text-[#EEF1F7] placeholder:text-[#5F6A80] focus:border-[#7F89CF]/60 focus:outline-none"
            />
          </div>

          {roles.mode === 'dual' && (
            <div className="space-y-1.5">
              <label
                htmlFor="collab-reviewer-tool"
                className="block text-xs font-medium text-[#A9B4C9]"
              >
                步骤 2 · 复核角色工具
              </label>
              <input
                id="collab-reviewer-tool"
                type="text"
                list="taskpilot-profile-options"
                value={roles.reviewerTool}
                onChange={(e) => onRolesChange({ ...roles, reviewerTool: e.target.value })}
                placeholder="建议选择不同模型/渠道做交叉核验"
                className="w-full rounded-lg border border-slate-400/16 bg-[#0D1017] px-3 py-2 text-sm text-[#EEF1F7] placeholder:text-[#5F6A80] focus:border-[#7F89CF]/60 focus:outline-none"
              />
            </div>
          )}

          <datalist id="taskpilot-profile-options">
            {profileSuggestions.map((label) => (
              <option key={label} value={label} />
            ))}
          </datalist>
        </div>

        {/* Prompt Blocks */}
        <div className="space-y-3.5">
          {/* Executor Prompt */}
          <div className="rounded-lg border border-slate-400/14 bg-[#0D1017] p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#CBD3E6]">
                {roles.mode === 'dual' ? '步骤 1 · 执行提示词模板' : '单工具任务提示词模板'}
              </span>
              <div className="flex items-center gap-2">
                {copyFeedback.executor === 'fallback' && (
                  <span className="text-[11px] text-[#E2BA7B]">
                    剪贴板不可用，请在下方文本框手动全选复制
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy('executor', executorPrompt)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-400/18 bg-[#171C28] px-2.5 py-1 text-xs font-medium text-[#DDE3F2] transition-colors hover:border-[#7F89CF]/45 hover:bg-[#1E2434]"
                >
                  {copyFeedback.executor === 'copied' ? (
                    <>
                      <CheckIcon className="h-3.5 w-3.5 text-[#7ACBB0]" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon className="h-3.5 w-3.5 text-[#9AA3E6]" />
                      <span>复制执行模板</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <textarea
              aria-label="执行提示词模板内容"
              readOnly
              rows={9}
              value={executorPrompt}
              className="font-mono-code w-full resize-y rounded-md border border-slate-400/10 bg-[#0A0C11] p-3 text-xs leading-relaxed text-[#C7D0E2] select-all focus:border-[#7F89CF]/50 focus:outline-none"
            />
          </div>

          {/* Reviewer Prompt */}
          {roles.mode === 'dual' && (
            <div className="rounded-lg border border-[#4EA88C]/20 bg-[#0D1017] p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#A4D8C7]">
                  步骤 2 · 复核提示词模板
                </span>
                <div className="flex items-center gap-2">
                  {copyFeedback.reviewer === 'fallback' && (
                    <span className="text-[11px] text-[#E2BA7B]">
                      剪贴板不可用，请在下方文本框手动全选复制
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy('reviewer', reviewerPrompt)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#4EA88C]/28 bg-[#142020] px-2.5 py-1 text-xs font-medium text-[#CBECE1] transition-colors hover:border-[#4EA88C]/50 hover:bg-[#192A29]"
                  >
                    {copyFeedback.reviewer === 'copied' ? (
                      <>
                        <CheckIcon className="h-3.5 w-3.5 text-[#7ACBB0]" />
                        <span>已复制</span>
                      </>
                    ) : (
                      <>
                        <CopyIcon className="h-3.5 w-3.5 text-[#7ACBB0]" />
                        <span>复制复核模板</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <textarea
                aria-label="复核提示词模板内容"
                readOnly
                rows={8}
                value={reviewerPrompt}
                className="font-mono-code w-full resize-y rounded-md border border-slate-400/10 bg-[#0A0C11] p-3 text-xs leading-relaxed text-[#C7D0E2] select-all focus:border-[#4EA88C]/50 focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
