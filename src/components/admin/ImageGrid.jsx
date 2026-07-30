import { useMemo } from 'react'
import { ImageCard } from './ImageCard'
import { groupImagesByDate } from '../../utils/imageUtils'

// 图片网格/瀑布流展示
// 支持 grid 网格、waterfall 瀑布流、timeline 按时间分组
export function ImageGrid({
  images,
  selectedIds,
  onSelect,
  onOpen,
  viewMode = 'grid', // grid | waterfall | timeline
  emptyHint = '暂无图片',
}) {
  const selectedSet = useMemo(
    () => new Set(selectedIds || []),
    [selectedIds],
  )

  // 时间线视图：按日期分组
  if (viewMode === 'timeline') {
    const groups = groupImagesByDate(images)
    if (groups.length === 0) {
      return <EmptyState hint={emptyHint} />
    }
    return (
      <div className="space-y-8">
        {groups.map(([date, imgs]) => (
          <div key={date}>
            <div className="flex items-center gap-3 mb-3 sticky top-0 z-10 bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur py-2">
              <div className="w-3 h-3 rounded-full bg-brand-500" />
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {date}
              </h3>
              <span className="text-xs text-slate-400">{imgs.length} 张</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {imgs.map((img) => (
                <ImageCard
                  key={img.id}
                  image={img}
                  selected={selectedSet.has(img.id)}
                  onSelect={onSelect}
                  onOpen={onOpen}
                  viewMode="grid"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  // 瀑布流视图
  if (viewMode === 'waterfall') {
    if (images.length === 0) return <EmptyState hint={emptyHint} />
    return (
      <div className="masonry">
        {images.map((img) => (
          <div key={img.id} className="masonry-item">
            <ImageCard
              image={img}
              selected={selectedSet.has(img.id)}
              onSelect={onSelect}
              onOpen={onOpen}
              viewMode="waterfall"
            />
          </div>
        ))}
      </div>
    )
  }

  // 默认网格视图
  if (images.length === 0) return <EmptyState hint={emptyHint} />
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      {images.map((img) => (
        <ImageCard
          key={img.id}
          image={img}
          selected={selectedSet.has(img.id)}
          onSelect={onSelect}
          onOpen={onOpen}
          viewMode="grid"
        />
      ))}
    </div>
  )
}

function EmptyState({ hint }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <svg
        width="64"
        height="64"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <polyline points="21 15 16 10 5 21" />
      </svg>
      <p className="mt-3 text-sm">{hint}</p>
    </div>
  )
}
