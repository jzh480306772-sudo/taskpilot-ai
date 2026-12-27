import type { BenchmarkRun, GroupStatsSummary, RubricId } from '../ui/contracts'

/** A revision replaces the observation with the same ID before grouping. */
export function uniqueRuns(runs: BenchmarkRun[]) {
  return [...new Map(runs.map(run => [run.id, run])).values()]
}

export function summarizeRuns(runs: BenchmarkRun[], rubricId?: RubricId): GroupStatsSummary {
  const group = uniqueRuns(runs).filter(run => !rubricId || run.rubricId === rubricId)
  const accepted = group.filter(run => run.outcome === 'accepted')
  const passed = accepted.filter(run => run.checks?.every(Boolean)).length
  const times = group.map(run => run.reworkMin).filter((t): t is number => t !== null).sort((a, b) => a - b)
  const mid = Math.floor(times.length / 2)
  return {
    totalRuns: group.length,
    acceptedCount: accepted.length,
    abandonedCount: group.length - accepted.length,
    noDraftCount: group.filter(run => run.outcome === 'abandoned' && run.checks === null).length,
    firstPassRate: group.length ? passed * 100 / group.length : null,
    medianReworkMin: times.length ? (times[mid] + times[Math.floor((times.length - 1) / 2)]) / 2 : null,
  }
}
