import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const file = process.argv[2]
if (!file) {
  console.error('用法：node code/phase6/check-bookings.mjs <solution.mjs 路径>')
  process.exit(2)
}

const fixed = [[610, 630], [600, 620], [630, 640], [650, 655], [610, 630]]
const edges = [
  [[], 0],
  [[[1439, 1440]], 1],
  [[[0, 1440], [5, 8], [0, 1440]], 1440],
  [[[8, 12], [2, 5], [5, 8]], 10],
  [[[12, 15], [1, 3]], 5],
  [[[4, 8], [1, 5], [7, 11]], 10],
]
let busyMinutes
function check(label, run) {
  try {
    run()
    console.log('通过', label)
  } catch (error) {
    console.error('未通过', label, error.message)
    process.exitCode = 1
  }
}

function verify(intervals, expected) {
  const input = structuredClone(intervals)
  assert.equal(busyMinutes(input), expected)
  assert.deepEqual(input, intervals, '调用后输入发生改变')
}

try {
  const solution = await import(pathToFileURL(resolve(file)).href)
  busyMinutes = solution.busyMinutes
} catch (error) {
  console.error('模块加载失败', error.message)
}
check('1 能运行', () => {
  assert.equal(typeof busyMinutes, 'function')
  busyMinutes(structuredClone(fixed))
})
check('2 主要功能正确', () => verify(fixed, 45))
check('3 边界用例通过', () => {
  for (const [intervals, expected] of edges) verify(intervals, expected)
})
console.log('4 复现说明：请单独运行回答给出的命令，再人工判定。')
