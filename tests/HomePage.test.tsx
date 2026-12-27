import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { HomePage } from '../src/ui/HomePage'

it('在首页主区域显示项目名称和当前阶段', () => {
  render(<HomePage />)

  const heading = screen.getByRole('heading', { level: 1, name: 'TaskPilot AI' })
  expect(screen.getByRole('main').contains(heading)).toBe(true)
  expect(screen.getByText('本地开发首页 · 第二阶段基础工程')).toBeDefined()
})
