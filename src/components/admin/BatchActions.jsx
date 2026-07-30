import { useState } from 'react'
import { Icon } from '../common/Icon'
import { Modal } from '../common/Modal'
import { TagInput } from '../common/TagInput'
import { formatBytes } from '../../utils/imageUtils'

// 批量操作工具栏：选中图片后浮现
// 支持：批量打标签、移动到文件夹、删除、取消选择
export function BatchActions({
  selectedCount,
  selectedImages,
  folders,
  tags,
  onBatchAddTags,
  onBatchMoveToFolder,
  onBatchDelete,
  onClearSelection,
}) {
  const [tagModalOpen, setTagModalOpen] = useState(false)
  const [moveModalOpen, setMoveModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [newTags, setNewTags] = useState([])
  const [targetFolder, setTargetFolder] = useState(null)

  if (selectedCount === 0) return null

  const totalSize = selectedImages.reduce((sum, img) => sum + (img.size || 0), 0)

  return (
    <>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3 animate-[slideUp_0.2s_ease]">
        <div className="flex items-center gap-2 pr-3 border-r border-slate-200 dark:border-slate-700">
          <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-600 dark:text-brand-400 flex items-center justify-center text-sm font-semibold">
            {selectedCount}
          </div>
          <div className="text-sm">
            <div className="font-medium text-slate-700 dark:text-slate-200">
              已选中 {selectedCount} 张
            </div>
            <div className="text-xs text-slate-400">
              {formatBytes(totalSize)}
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            setNewTags([])
            setTagModalOpen(true)
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <Icon name="tag" size={16} />
          打标签
        </button>

        <button
          onClick={() => {
            setTargetFolder(null)
            setMoveModalOpen(true)
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <Icon name="move" size={16} />
          移动
        </button>

        <button
          onClick={() => setDeleteModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
        >
          <Icon name="trash" size={16} />
          删除
        </button>

        <button
          onClick={onClearSelection}
          className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          title="取消选择"
        >
          <Icon name="x" size={18} />
        </button>
      </div>

      {/* 批量打标签弹窗 */}
      <Modal
        open={tagModalOpen}
        onClose={() => setTagModalOpen(false)}
        title={`为 ${selectedCount} 张图片添加标签`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            选择或输入要添加的标签，将追加到所选图片上（不会移除已有标签）。
          </p>
          <TagInput
            value={newTags}
            onChange={setNewTags}
            suggestions={tags}
            placeholder="输入新标签后回车"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setTagModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              取消
            </button>
            <button
              onClick={() => {
                onBatchAddTags(newTags)
                setTagModalOpen(false)
              }}
              disabled={newTags.length === 0}
              className="px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg"
            >
              添加标签
            </button>
          </div>
        </div>
      </Modal>

      {/* 批量移动弹窗 */}
      <Modal
        open={moveModalOpen}
        onClose={() => setMoveModalOpen(false)}
        title={`移动 ${selectedCount} 张图片到文件夹`}
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          <div className="max-h-64 overflow-y-auto space-y-1">
            <button
              onClick={() => setTargetFolder(null)}
              className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-colors ${
                targetFolder === null
                  ? 'bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon name="home" size={16} />
              未分类
            </button>
            {folders.map((folder) => (
              <button
                key={folder.id}
                onClick={() => setTargetFolder(folder.id)}
                className={`flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-colors ${
                  targetFolder === folder.id
                    ? 'bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon name="folder" size={16} />
                {folder.name}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setMoveModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              取消
            </button>
            <button
              onClick={() => {
                onBatchMoveToFolder(targetFolder)
                setMoveModalOpen(false)
              }}
              className="px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg"
            >
              移动
            </button>
          </div>
        </div>
      </Modal>

      {/* 删除确认 */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="确认删除"
        maxWidth="max-w-md"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
          确定要删除选中的 {selectedCount} 张图片吗？此操作不可恢复。
        </p>
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setDeleteModalOpen(false)}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
          >
            取消
          </button>
          <button
            onClick={() => {
              onBatchDelete()
              setDeleteModalOpen(false)
            }}
            className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white rounded-lg"
          >
            确认删除
          </button>
        </div>
      </Modal>
    </>
  )
}
