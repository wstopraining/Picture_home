import { useState, useEffect, useCallback } from 'react'
import { Icon } from '../common/Icon'
import { useObjectUrl } from '../../hooks/useUtils'
import { formatBytes, formatDateTime, downloadBlob } from '../../utils/imageUtils'
import { TagInput } from '../common/TagInput'

// 大图查看器 / 灯箱
// 支持左右切换、键盘导航、显示元数据、编辑标题描述标签、下载
export function Lightbox({
  images,
  currentIndex,
  onClose,
  onNavigate,
  onUpdate,
  onDelete,
  onEdit,
  tags,
}) {
  const [showInfo, setShowInfo] = useState(true)
  const [editing, setEditing] = useState(false)
  const image = images[currentIndex]

  const imageUrl = useObjectUrl(image?.blob)

  const goPrev = useCallback(() => {
    if (currentIndex > 0) onNavigate(currentIndex - 1)
  }, [currentIndex, onNavigate])

  const goNext = useCallback(() => {
    if (currentIndex < images.length - 1) onNavigate(currentIndex + 1)
  }, [currentIndex, images.length, onNavigate])

  // 键盘导航
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowLeft') goPrev()
      else if (e.key === 'ArrowRight') goNext()
      else if (e.key === 'Escape') onClose()
      else if (e.key === 'i') setShowInfo((s) => !s)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [goPrev, goNext, onClose])

  // 切换图片时重置编辑状态
  useEffect(() => {
    setEditing(false)
  }, [currentIndex])

  if (!image) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between px-4 py-3 text-white/90">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            title="关闭 (Esc)"
          >
            <Icon name="x" size={22} />
          </button>
          <span className="text-sm text-white/70">
            {currentIndex + 1} / {images.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowInfo((s) => !s)}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            title="显示/隐藏信息 (I)"
          >
            <Icon name="layers" size={20} />
          </button>
          <button
            onClick={() => onEdit?.(image)}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            title="编辑图片"
          >
            <Icon name="edit" size={20} />
          </button>
          <button
            onClick={() => downloadBlob(image.blob, image.name)}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            title="下载"
          >
            <Icon name="download" size={20} />
          </button>
        </div>
      </div>

      {/* 主图区域 */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        {/* 左右导航 */}
        {currentIndex > 0 && (
          <button
            onClick={goPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-10"
          >
            <Icon name="chevronLeft" size={28} />
          </button>
        )}
        {currentIndex < images.length - 1 && (
          <button
            onClick={goNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-10"
          >
            <Icon name="chevronRight" size={28} />
          </button>
        )}

        {/* 图片 */}
        <img
          src={imageUrl}
          alt={image.title || image.name}
          className="max-w-full max-h-full object-contain select-none"
          draggable={false}
        />
      </div>

      {/* 底部信息面板 */}
      {showInfo && (
        <div className="bg-black/80 backdrop-blur text-white px-6 py-4 max-h-[35vh] overflow-y-auto">
          {editing ? (
            <EditPanel
              image={image}
              tags={tags}
              onSave={async (changes) => {
                await onUpdate(image.id, changes)
                setEditing(false)
              }}
              onCancel={() => setEditing(false)}
              onDelete={async () => {
                await onDelete(image.id)
                onClose()
              }}
            />
          ) : (
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex-1 min-w-[200px]">
                <h2 className="text-lg font-semibold mb-1">
                  {image.title || image.name}
                </h2>
                {image.description && (
                  <p className="text-sm text-white/70 mb-2 whitespace-pre-wrap">
                    {image.description}
                  </p>
                )}
                {image.tags && image.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {image.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 text-xs bg-white/15 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-xs text-white/60 space-y-1 min-w-[180px]">
                <InfoRow label="文件名" value={image.name} />
                <InfoRow
                  label="尺寸"
                  value={`${image.width} × ${image.height}`}
                />
                <InfoRow label="大小" value={formatBytes(image.size)} />
                <InfoRow label="类型" value={image.mimeType} />
                <InfoRow label="上传时间" value={formatDateTime(image.createdAt)} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-white/40">{label}</span>
      <span className="text-white/80 text-right truncate max-w-[120px]">
        {value}
      </span>
    </div>
  )
}

function EditPanel({ image, tags, onSave, onCancel, onDelete }) {
  const [title, setTitle] = useState(image.title || '')
  const [description, setDescription] = useState(image.description || '')
  const [tagList, setTagList] = useState(image.tags || [])

  return (
    <div className="space-y-3 max-w-2xl mx-auto">
      <div>
        <label className="block text-xs text-white/60 mb-1">标题</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm outline-none focus:border-brand-400"
        />
      </div>
      <div>
        <label className="block text-xs text-white/60 mb-1">说明文字</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm outline-none focus:border-brand-400 resize-none"
        />
      </div>
      <div>
        <label className="block text-xs text-white/60 mb-1">标签</label>
        <TagInput
          value={tagList}
          onChange={setTagList}
          suggestions={tags}
        />
      </div>
      <div className="flex justify-between gap-2 pt-2">
        <button
          onClick={onDelete}
          className="px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
        >
          删除图片
        </button>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 text-sm text-white/70 hover:bg-white/10 rounded-lg"
          >
            取消
          </button>
          <button
            onClick={() =>
              onSave({ title, description, tags: tagList })
            }
            className="px-4 py-1.5 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  )
}
