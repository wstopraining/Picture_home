import { useState } from 'react'
import { Icon } from '../common/Icon'
import { exportDatabase } from '../../db/database'
import { downloadBlob } from '../../utils/imageUtils'
import { formatBytes } from '../../utils/imageUtils'

// 高级功能侧滑面板
// 包含：数据导出、压缩质量设置、显示偏好等
export function AdvancedPanel({ open, onClose, stats, onReload }) {
  const [compressQuality, setCompressQuality] = useState(
    () => Number(localStorage.getItem('compressQuality')) || 0.8,
  )
  const [exporting, setExporting] = useState(false)

  const handleExport = async () => {
    setExporting(true)
    try {
      const data = await exportDatabase()
      const blob = new Blob([JSON.stringify(data)], {
        type: 'application/json',
      })
      downloadBlob(
        blob,
        `image-gallery-backup-${new Date().toISOString().slice(0, 10)}.json`,
      )
    } catch (e) {
      alert('导出失败：' + e.message)
    } finally {
      setExporting(false)
    }
  }

  const handleSaveQuality = (value) => {
    setCompressQuality(value)
    localStorage.setItem('compressQuality', String(value))
  }

  return (
    <>
      {/* 遮罩 */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={onClose}
        />
      )}
      {/* 侧滑面板 */}
      <div
        className={`fixed top-0 right-0 h-full w-80 bg-white dark:bg-slate-800 shadow-2xl z-50 transform transition-transform duration-300 flex flex-col ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Icon name="settings" size={20} />
            高级设置
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
          >
            <Icon name="x" size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* 存储统计 */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              存储统计
            </h3>
            <div className="space-y-2 text-sm">
              <StatRow label="图片总数" value={`${stats.imageCount} 张`} />
              <StatRow label="文件夹数" value={`${stats.folderCount} 个`} />
              <StatRow label="标签数" value={`${stats.tagCount} 个`} />
              <StatRow
                label="占用空间"
                value={formatBytes(stats.totalBytes)}
              />
            </div>
          </section>

          {/* 上传设置 */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              上传设置
            </h3>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-slate-600 dark:text-slate-300">
                    压缩质量
                  </label>
                  <span className="text-sm font-medium text-brand-600 dark:text-brand-400">
                    {Math.round(compressQuality * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="1"
                  step="0.05"
                  value={compressQuality}
                  onChange={(e) =>
                    handleSaveQuality(Number(e.target.value))
                  }
                  className="w-full accent-brand-600"
                />
                <p className="text-xs text-slate-400 mt-1">
                  数值越低压缩率越高，文件越小但画质越低。建议 75%-85%。
                </p>
              </div>
            </div>
          </section>

          {/* 数据管理 */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              数据管理
            </h3>
            <div className="space-y-2">
              <button
                onClick={handleExport}
                disabled={exporting}
                className="flex items-center gap-2 w-full px-3 py-2.5 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 rounded-lg text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Icon name="download" size={16} />
                {exporting ? '导出中...' : '导出备份（JSON）'}
              </button>
              <button
                onClick={onReload}
                className="flex items-center gap-2 w-full px-3 py-2.5 text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Icon name="rotate" size={16} />
                刷新数据
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-3 leading-relaxed">
              所有数据存储在浏览器本地（IndexedDB）。清除浏览器缓存将导致数据丢失，建议定期导出备份。
            </p>
          </section>

          {/* 快捷键说明 */}
          <section>
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              快捷键
            </h3>
            <div className="space-y-1.5 text-sm">
              <ShortcutRow keys="Ctrl/Cmd + 点击" desc="选中图片" />
              <ShortcutRow keys="← →" desc="灯箱中切换图片" />
              <ShortcutRow keys="I" desc="灯箱中显示/隐藏信息" />
              <ShortcutRow keys="Esc" desc="关闭弹窗" />
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

function StatRow({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <span className="font-medium text-slate-700 dark:text-slate-200">
        {value}
      </span>
    </div>
  )
}

function ShortcutRow({ keys, desc }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-500 dark:text-slate-400">{desc}</span>
      <kbd className="px-2 py-0.5 text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded border border-slate-200 dark:border-slate-600">
        {keys}
      </kbd>
    </div>
  )
}
