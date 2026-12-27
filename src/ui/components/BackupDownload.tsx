import { useState } from 'react'
import type { DataPackageSnapshot } from '../contracts'
import { backupParts, downloadJson } from '../../storage/backup'
import { errorMessage, exportJson } from '../../storage/snapshot'

export function BackupDownload({ snapshot, label, className }: {
  snapshot: DataPackageSnapshot; label: string; className?: string
}) {
  const [plan, setPlan] = useState<{ source: DataPackageSnapshot; parts: string[]; error?: string }>()
  function download() {
    try {
      const parts = backupParts(snapshot)
      if (parts.length === 1) downloadJson(parts[0])
      else setPlan({ source: snapshot, parts })
    } catch (error) {
      setPlan({ source: snapshot, error: errorMessage(error), parts: [] })
    }
  }
  return <>
    <button type="button" className={className} onClick={download}>{label}</button>
    {plan?.source === snapshot && <div className="basis-full space-y-2 text-xs" role="status">
      {plan.error ? <>
        <p>{plan.error}</p>
        <button onClick={() => downloadJson(exportJson(snapshot))}>下载完整原始 JSON</button>
      </> : <>
        <p>备份超过 1 MiB。请下载全部 {plan.parts.length} 份，并按编号逐份恢复。</p>
        <div className="flex flex-wrap gap-3">{plan.parts.map((part, i) => (
          <button type="button" key={i} onClick={() => downloadJson(part, '-part-' + (i + 1) + '-of-' + plan.parts.length)}>
            下载第 {i + 1} 份
          </button>
        ))}</div>
      </>}
    </div>}
  </>
}
