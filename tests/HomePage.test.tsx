import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { HomePage } from '../src/ui/HomePage'

afterEach(() => {
  cleanup()
})

describe('TaskPilot AI 第三阶段 UI 界面与交互', () => {
  it('默认进入推荐工作台，主区域显示标题并明确提示算法待接入且不伪造评分', () => {
    render(<HomePage />)

    const main = screen.getByRole('main')
    const heading = within(main).getByRole('heading', { level: 1 })
    expect(heading.textContent).toContain('TaskPilot AI')
    expect(screen.getByText('暂无个人推荐结果（核心评分算法待接入）')).toBeDefined()
  })

  it('推荐工作台拦截空白提交、支持权重全零校验并实时生成双角色提示词', () => {
    render(<HomePage />)

    // 空白提交应被拦截
    fireEvent.click(screen.getByRole('button', { name: '校验条件并生成推荐请求' }))
    expect(screen.getByRole('alert').textContent).toContain('请先输入 1–2000 字的任务描述')

    // 全零权重预设应触发校验提示
    fireEvent.click(screen.getByRole('button', { name: '全零校验态' }))
    expect(screen.getByText(/有效权重合计为 0/)).toBeDefined()

    // 切换任务类型为写作后，双角色提示词同步更新为 writing-v1 清单
    fireEvent.click(screen.getByRole('radio', { name: /写作任务/ }))
    const executorPrompt = screen.getByLabelText('执行提示词模板内容') as HTMLTextAreaElement
    const reviewerPrompt = screen.getByLabelText('复核提示词模板内容') as HTMLTextAreaElement
    expect(executorPrompt.value).toContain('writing-v1')
    expect(executorPrompt.value).toContain('指定结构')
    expect(reviewerPrompt.value).toContain('复核角色')
  })

  it('实测记录视图默认空库显示无返工时间记录，并支持未出初稿即放弃的 null 契约', () => {
    render(<HomePage initialView="records" />)

    expect(screen.getByText('无返工时间记录')).toBeDefined()
    expect(screen.getByText('个人实测库当前为空')).toBeDefined()

    // 拒绝 demo- 前缀
    fireEvent.change(screen.getByLabelText(/关联工具配置 ID/), {
      target: { value: 'demo-a' },
    })
    fireEvent.change(screen.getByLabelText(/脱敏材料编号/), {
      target: { value: 'data-02' },
    })
    fireEvent.click(screen.getByRole('button', { name: '记录到当前会话草稿' }))
    expect(screen.getByRole('alert').textContent).toContain('demo- 前缀保留给只读演示数据')

    // 录入一条未出初稿即放弃、费用为 0 的合法记录
    fireEvent.change(screen.getByLabelText(/关联工具配置 ID/), {
      target: { value: 'profile-01' },
    })
    fireEvent.click(screen.getByRole('radio', { name: '放弃交付' }))
    fireEvent.click(screen.getByLabelText(/未出初稿即放弃/))

    const genInput = screen.getByLabelText('生成耗时 (min)') as HTMLInputElement
    const reworkInput = screen.getByLabelText('人工返工 (min)') as HTMLInputElement
    expect(genInput.disabled).toBe(true)
    expect(reworkInput.disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: '记录到当前会话草稿' }))
    expect(screen.getByText('data-02')).toBeDefined()
    expect(screen.getByText('未出初稿 (null)')).toBeDefined()
    // 未出初稿记录不含返工时间观测，统计卡仍显示“无返工时间记录”
    expect(screen.getByText('无返工时间记录')).toBeDefined()
  })

  it('演示模式明确标注虚构示例并准确展示文档四组合成算例', () => {
    render(<HomePage />)

    // 通过顶部导航切换到演示模式
    const nav = screen.getByRole('navigation', { name: '主视图导航' })
    fireEvent.click(within(nav).getByRole('button', { name: /演示/ }))

    expect(screen.getByText('虚构示例 · 只读合成数据')).toBeDefined()

    // 场景 1：默认权重 乙 79.0 / 甲 77.5
    expect(screen.getAllByText('79.0').length).toBeGreaterThan(0)
    expect(screen.getAllByText('77.5').length).toBeGreaterThan(0)

    // 场景 2：仅看成本 甲 100.0 / 乙 80.0
    fireEvent.click(screen.getByRole('tab', { name: /仅看成本/ }))
    expect(screen.getAllByText('100.0').length).toBeGreaterThan(0)
    expect(screen.getAllByText('80.0').length).toBeGreaterThan(0)

    // 场景 3：零额外预算 乙被排除
    fireEvent.click(screen.getByRole('tab', { name: /零额外预算/ }))
    expect(screen.getAllByText('已排除').length).toBeGreaterThan(0)

    // 场景 4：偏好能力缺失 乙待核实并列出 chart
    fireEvent.click(screen.getByRole('tab', { name: /能力待核实/ }))
    expect(screen.getAllByText('待核实').length).toBeGreaterThan(0)
    expect(screen.getByText(/缺失或未核实项/)).toBeDefined()
    expect(screen.getByText('chart')).toBeDefined()
  })
})
