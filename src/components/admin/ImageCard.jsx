import { memo } from 'react'
import { Icon } from '../common/Icon'
import { useLazyLoad, useObjectUrl } from '../../hooks/useUtils'
import { formatBytes, formatDate } from '../../utils/imageUtils'

// 单张图片卡片
// 支持懒加载缩略图、选中状态、悬浮操作
export const ImageCard = memo(function ImageCard({
  image,
  selected,
  onSelect,
  onOpen,
  viewMode = 'grid', // grid | waterfall
}) {
  const [ref, isVisible] = useLazyLoad()
  const thumbnailUrl = useObjectUrl(isVisible ? image.thumbnail : null)

  const aspectRatio = image.width && image.height
    ? image.width / image.height
    : 1

  return (
    <div
      ref={ref}
      className={`group relative rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-700 cursor-pointer transition-all ${
        viewMode === 'waterfall' ? '' : 'aspect-square'
      } ${selected ? 'ring-2 ring-brand-500 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-900' : ''}`}
      style={
        viewMode === 'waterfall' && image.width && image.height
          ? { aspectRatio: `${aspectRatio}` }
          : undefined
      }
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) {
          onSelect?.(image.id, e)
        } else {
          onOpen?.(image)
        }
      }}
    >
      {/* 占位骨架 */}
      {!isVisible && (
        <div className="absolute inset-0 animate-pulse bg-slate-200 dark:bg-slate-700" />
      )}

      {/* 缩略图 */}
      {thumbnailUrl && (
        <img
          src={thumbnailUrl}
          alt={image.title || image.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      )}

      {/* 选中勾选标记 */}
      <button
        onClick={(e) => {
          e.stopPropagation()
          onSelect?.(image.id, e)
        }}
        className={`absolute top-2 left-2 w-6 h-6 rounded-md flex items-center justify-center transition-all ${
          selected
            ? 'bg-brand-600 text-white opacity-100'
            : 'bg-black/30 text-white opacity-0 group-hover:opacity-100 hover:bg-black/50'
        }`}
      >
        {selected && <Icon name="check" size={16} />}
      </button>

      {/* 悬浮信息层 */}
      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="text-white text-sm font-medium truncate">
          {image.title || image.name}
        </div>
        <div className="flex items-center gap-2 text-white/70 text-xs mt-0.5">
          <span>{formatDate(image.createdAt)}</span>
          <span>·</span>
          <span>{formatBytes(image.size)}</span>
        </div>
        {image.tags && image.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {image.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-1.5 py-0.5 text-[10px] bg-white/20 text-white rounded"
              >
                {tag}
              </span>
            ))}
            {image.tags.length > 3 && (
              <span className="text-[10px] text-white/70">
                +{image.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
})
