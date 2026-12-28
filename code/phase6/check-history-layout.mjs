import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const dataFile = fileURLToPath(new URL('../../docs/phase6/public/personal.anonymized.json', import.meta.url))
const data = JSON.parse(await readFile(dataFile, 'utf8'))
const viewports = [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1366, height: 900 }]

async function checkPageWidth(page, name) {
  function measure() {
    const root = document.documentElement
    const main = document.querySelector('main')
    return { viewport: root.clientWidth, page: root.scrollWidth, main: main.scrollWidth, mainWidth: main.clientWidth }
  }
  function assertFits(sizes) {
    assert.equal(sizes.page, sizes.viewport, name + '页面横向溢出')
    assert.equal(sizes.main, sizes.mainWidth, name + '主体横向溢出')
  }
  const sizes = await page.evaluate(measure)
  assertFits(sizes)
  // Check a second time with global clipping disabled, solely in the test page.
  const style = await page.addStyleTag({ content: 'html, body, #root, main { overflow-x: visible !important }' })
  try {
    assertFits(await page.evaluate(measure))
  } finally {
    await style.evaluate(el => el.remove())
  }
  console.log(' ', name, sizes.page + '/' + sizes.viewport + 'px')
}

async function tabTo(page, select, key = 'Tab') {
  await page.keyboard.press(key)
  assert.ok(await select.evaluate(el =>
    el === document.activeElement && el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none',
  ), '键盘应顺序到达筛选框并显示焦点')
}

async function checkFilters(page) {
  const byProfile = page.getByRole('combobox', { name: '按配置筛选历史' })
  const byRubric = page.getByRole('combobox', { name: '按清单筛选历史' })
  const byOutcome = page.getByRole('combobox', { name: '按交付结果筛选历史' })
  const records = page.locator('main article')
  assert.equal(await records.count(), data.runs.length)
  await page.getByRole('button', { name: '保存实测记录' }).focus()
  await tabTo(page, byProfile)

  // Check the full label of every real configuration against available text space.
  for (const profile of data.profiles) {
    await page.keyboard.press('ArrowDown')
    assert.equal(await byProfile.inputValue(), profile.id)
    const matching = data.runs.filter(run => run.profileId === profile.id)
    assert.equal(await records.count(), matching.length)
    assert.ok(await byProfile.evaluate(el => {
      const style = getComputedStyle(el)
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = style.font
      const textWidth = ctx.measureText(el.selectedOptions[0].label).width
      return textWidth + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + 16 <= el.clientWidth
    }), profile.version + ' 选中后应能完整显示')
  }
  for (const select of [byProfile, byRubric, byOutcome]) {
    assert.ok(await select.evaluate(el => {
      const control = el.getBoundingClientRect()
      const header = el.closest('header').getBoundingClientRect()
      return control.width > 0 && control.left >= header.left && control.right <= header.right
    }), '筛选框应位于卡片标题区域内')
  }

  await tabTo(page, byRubric)
  await page.keyboard.press('End')
  await tabTo(page, byOutcome)
  await page.keyboard.press('End')
  assert.equal(await byOutcome.inputValue(), 'abandoned')
  await page.getByText('当前筛选条件下无记录').waitFor()
  await page.keyboard.press('ArrowUp')
  assert.equal(await byOutcome.inputValue(), 'accepted')
  const profileId = await byProfile.inputValue()
  const rubricId = await byRubric.inputValue()
  const matches = data.runs.filter(run => run.profileId === profileId && run.rubricId === rubricId)
  assert.equal(matches.length, 1)
  assert.equal(await records.count(), 1)
  assert.ok((await records.innerText()).includes(matches[0].caseId))
  await page.keyboard.press('Home')
  await tabTo(page, byRubric, 'Shift+Tab')
  await page.keyboard.press('Home')
  await tabTo(page, byProfile, 'Shift+Tab')
  await page.keyboard.press('Home')
  assert.equal(await records.count(), data.runs.length)
}

async function checkViewport(browser, url, viewport) {
  const context = await browser.newContext({ viewport, isMobile: viewport.width < 600 })
  try {
    const page = await context.newPage()
    await page.goto(url)
    const nav = page.getByRole('navigation', { name: '主视图导航' })
    await nav.getByRole('button', { name: /实测/ }).click()
    await page.locator('input[type=file]').setInputFiles(dataFile)
    await page.getByRole('button', { name: '确认写入备份' }).click()
    await page.locator('main article').nth(data.runs.length - 1).waitFor()
    console.log(viewport.width + '×' + viewport.height)
    await checkPageWidth(page, '实测记录')
    await checkFilters(page)

    await nav.getByRole('button', { name: /工作台/ }).click()
    await page.getByLabel('任务描述文本').fill('撰写器材归还通知')
    await page.getByRole('radio', { name: /写作任务/ }).click()
    for (const group of await page.getByRole('group', { name: /能力约束/ }).all()) {
      await group.getByRole('button', { name: '不限', exact: true }).click()
    }
    await page.getByText('98.9', { exact: true }).first().waitFor()
    await checkPageWidth(page, '推荐工作台')
    await nav.getByRole('button', { name: /演示/ }).click()
    await page.getByText('虚构示例 · 只读合成数据').waitFor()
    await checkPageWidth(page, '演示模式')
    await nav.getByRole('button', { name: /实测/ }).click()
    assert.equal(await page.locator('main article').count(), data.runs.length)
  } finally {
    await context.close()
  }
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
try {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    console.log('Edge', browser.version())
    const url = 'http://127.0.0.1:' + server.httpServer.address().port + server.config.base
    for (const viewport of viewports) await checkViewport(browser, url, viewport)
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
