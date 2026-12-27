import { useRef, useState } from 'react'
import type { DataPackageSnapshot, TaskPilotStorageAdapter } from '../contracts'
import { BackupDownload } from './BackupDownload'
import { errorMessage, IMPORT_LIMIT } from '../../storage/snapshot'
import { Card } from './Card'

interface Props {
  snapshot: DataPackageSnapshot
  adapter: TaskPilotStorageAdapter
  onImport: (snapshot: DataPackageSnapshot, base: DataPackageSnapshot) => Promise<string>
}

const button = 'rounded-lg border border-slate-400/25 bg-[#151A25] px-3 py-2 text-xs'

export function PersonalBackup({ snapshot, adapter, onImport }: Props) {
  const [preview, setPreview] = useState<{ base: DataPackageSnapshot; next: DataPackageSnapshot; skipped: number } | null>(null)
  const [notice, setNotice] = useState('')
  const selection = useRef(0)
  async function choose(file?: File) {
    const token = ++selection.current
    setPreview(null)
    setNotice('')
    if (!file) return
    try {
      if (file.size > IMPORT_LIMIT) throw new Error('文件超过 1 MiB')
      const raw = await file.text()
      if (token !== selection.current) return
      const result = adapter.validateAndImportJson?.(raw, snapshot)
      if (!result?.ok || !result.snapshot) throw new Error(result?.errors?.join('；') || '无法校验备份')
      setPreview({ base: snapshot, next: result.snapshot, skipped: result.skipped ?? 0 })
    } catch (e) { if (token === selection.current) setNotice(errorMessage(e)) }
  }
  return (
    <Card title="个人数据备份与恢复" subtitle="UTF-8 JSON · 单次导入上限 1 MiB。选择文件后可预览合并结果。">
      <div className="flex flex-wrap gap-2">
        <BackupDownload snapshot={snapshot} className={button} label="下载个人备份" />
        <label className={button + ' cursor-pointer focus-within:outline-2'}>
          选择 JSON 备份
          <input className="sr-only" type="file" accept=".json,application/json" onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            void choose(file)
          }} />
        </label>
      </div>
      {preview && <div className="mt-3 space-y-2 text-sm">
        <p>预览：新增 {preview.next.profiles.length - preview.base.profiles.length} 个配置、
          {preview.next.runs.length - preview.base.runs.length} 条记录，跳过 {preview.skipped} 个相同条目。
          {preview.base.profiles.length || preview.base.runs.length ? '保留本地偏好。' : '恢复备份偏好。'}</p>
        <button className={button} type="button" onClick={async () => {
          const error = await onImport(preview.next, preview.base)
          if (error) setNotice(error)
        }}>确认写入备份</button>
        <button className={button} type="button" onClick={() => { setPreview(null); setNotice('') }}>取消</button>
      </div>}
      {notice && <p role="alert" className="mt-3 break-words text-sm text-amber-300">{notice}</p>}
    </Card>
  )
}
