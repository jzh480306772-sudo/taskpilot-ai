import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HomePage as Application, type HomePageProps } from '../src/ui/HomePage'
import { createStorageAdapter } from '../src/storage/personal'

let adapter: ReturnType<typeof createStorageAdapter>
beforeEach(() => {
  let saved: string | null = null
  const store = { getItem: () => saved, setItem: (_key: string, value: string) => { saved = value } }
  adapter = createStorageAdapter(() => store, async write => write())
})

function HomePage(props: HomePageProps) {
  return <Application {...props} storageAdapter={adapter} />
}

afterEach(() => {
  cleanup()
})

describe('TaskPilot AI 核心引擎与视图联调', () => {
  it('允许录入按秒计时换算的分钟数和精确到分的实际费用', () => {
    render(<HomePage initialView="records" />)
    for (const [label, value] of [
      [/生成耗时 \(min\)/, '0.75'],
      [/人工返工 \(min\)/, '1.25'],
      [/新增费用/, '0.03'],
    ] as const) {
      const field = screen.getByLabelText(label) as HTMLInputElement
      fireEvent.change(field, { target: { value } })
      expect(field.validity.stepMismatch).toBe(false)
      expect(field.checkValidity()).toBe(true)
    }
  })

  it('默认进入推荐工作台，主区域显示标题并空库提示待实测', () => {
    render(<HomePage />)

    const main = screen.getByRole('main')
    const heading = within(main).getByRole('heading', { level: 1 })
    expect(heading.textContent).toContain('TaskPilot AI')
    expect(screen.getByText('个人工具库为空 · 待实测')).toBeDefined()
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

  it('实测记录视图支持未出初稿的 null 契约，刷新后从个人库恢复', async () => {
    const view = render(<HomePage initialView="records" />)

    expect(screen.getByText('无返工时间记录')).toBeDefined()
    expect(screen.getByText('个人实测库当前为空')).toBeDefined()

    // 拒绝 demo- 前缀
    fireEvent.change(screen.getByLabelText(/关联工具配置 ID/), {
      target: { value: 'demo-a' },
    })
    fireEvent.change(screen.getByLabelText(/脱敏材料编号/), {
      target: { value: 'data-02' },
    })
    fireEvent.click(screen.getByRole('button', { name: '保存实测记录' }))
    expect(screen.getByRole('alert').textContent).toContain('demo- 前缀保留给只读演示数据')

    const nav = screen.getByRole('navigation', { name: '主视图导航' })
    fireEvent.click(within(nav).getByRole('button', { name: /工作台/ }))
    fireEvent.click(screen.getByRole('button', { name: '新增配置' }))
    fireEvent.change(screen.getByLabelText(/工具名称/), { target: { value: '测试配置' } })
    fireEvent.change(screen.getByLabelText(/版本 \/ 模型标识/), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: '保存工具配置' }))
    fireEvent.click(within(nav).getByRole('button', { name: /实测/ }))
    fireEvent.change(screen.getByLabelText(/脱敏材料编号/), { target: { value: 'data-02' } })
    fireEvent.change(screen.getByLabelText(/新增费用/), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('radio', { name: '放弃交付' }))
    fireEvent.click(screen.getByLabelText(/未出初稿即放弃/))

    const genInput = screen.getByLabelText('生成耗时 (min)') as HTMLInputElement
    const reworkInput = screen.getByLabelText('人工返工 (min)') as HTMLInputElement
    expect(genInput.disabled).toBe(true)
    expect(reworkInput.disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: '保存实测记录' }))
    expect(screen.getByText('data-02')).toBeDefined()
    expect(screen.getByText('未出初稿 (null)')).toBeDefined()
    // 未出初稿记录不含返工时间观测，统计卡仍显示“无返工时间记录”
    expect(screen.getByText('无返工时间记录')).toBeDefined()
    await waitFor(() => expect(screen.queryByText('个人数据未保存')).toBeNull())
    view.unmount()
    render(<HomePage initialView="records" />)
    expect(screen.getByText('data-02')).toBeDefined()
    expect(screen.getByText('未出初稿 (null)')).toBeDefined()
  })

  it('AC-06 执行与复核模板可复制；剪贴板失败时保留可选文本', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('unavailable'))
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    try {
      render(<HomePage />)
      fireEvent.click(screen.getByRole('button', { name: '写作任务' }))
      for (const role of ['执行', '复核']) {
        const field = screen.getByLabelText(role + '提示词模板内容') as HTMLTextAreaElement
        expect(field.value).toMatch(/目标[\s\S]*约束[\s\S]*交付物[\s\S]*writing-v1/)
        fireEvent.click(screen.getByRole('button', { name: '复制' + role + '模板' }))
        expect(writeText).toHaveBeenLastCalledWith(field.value)
        await screen.findByText(role === '执行' ? '已复制' : /剪贴板不可用/)
        expect(field.disabled).toBe(false)
      }
    } finally {
      if (original) Object.defineProperty(navigator, 'clipboard', original)
      else Reflect.deleteProperty(navigator, 'clipboard')
    }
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
