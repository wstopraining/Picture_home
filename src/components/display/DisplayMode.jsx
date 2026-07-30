import { useState, useEffect, useCallback, useMemo } from 'react'
import { Icon } from '../common/Icon'
import { useLazyLoad, useObjectUrl } from '../../hooks/useUtils'
import { Lightbox } from '../viewer/Lightbox'
import { formatDate } from '../../utils/imageUtils'

// 对外展示模式（访客视图）
// 提供三种浏览模式：网格 / 瀑布流 / 幻灯片 / 相册
export function DisplayMode({ images, tags, folders, onExit, onUpdate }) {
  const [mode, setMode] = useState('waterfall') // waterfall | grid | slideshow | album
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const [selectedTag, setSelectedTag] = useState(null)

  // 按标签筛选
  const filteredImages = useMemo(() => {
    if (!selectedTag) return images
    return images.filter((img) => img.tags?.includes(selectedTag))
  }, [images, selectedTag])

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col">
      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-30 bg-slate-900/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <button
            onClick={onExit}
            className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
          >
            <Icon name="arrowLeft" size={20} />
            <span className="text-sm">返回管理</span>
          </button>

          <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
            <ModeTab
              active={mode === 'waterfall'}
              onClick={() => setMode('waterfall')}
              icon="layers"
              label="瀑布流"
            />
            <ModeTab
              active={mode === 'grid'}
              onClick={() => setMode('grid')}
              icon="grid"
              label="网格"
            />
            <ModeTab
              active={mode === 'album'}
              onClick={() => setMode('album')}
              icon="image"
              label="相册"
            />
            <ModeTab
              active={mode === 'slideshow'}
              onClick={() => setMode('slideshow')}
              icon="play"
              label="幻灯片"
            />
          </div>

          {selectedTag && (
            <button
              onClick={() => setSelectedTag(null)}
              className="text-sm text-brand-300 hover:text-brand-200 flex items-center gap-1"
            >
              #{selectedTag}
              <Icon name="x" size={14} />
            </button>
          )}
        </div>

        {/* 标签筛选条 */}
        {tags.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 pb-2 flex gap-2 overflow-x-auto no-scrollbar">
            {tags.map((tag) => (
              <button
                key={tag.id}
                onClick={() =>
                  setSelectedTag(selectedTag === tag.name ? null : tag.name)
                }
                className={`shrink-0 px-3 py-1 text-xs rounded-full transition-colors ${
                  selectedTag === tag.name
                    ? 'bg-brand-600 text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* 主内容 */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        {filteredImages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 text-white/40">
            <Icon name="image" size={64} />
            <p className="mt-4">暂无可展示的图片</p>
          </div>
        ) : mode === 'waterfall' ? (
          <WaterfallView
            images={filteredImages}
            onOpen={(idx) => setLightboxIndex(idx)}
          />
        ) : mode === 'grid' ? (
          <GridView
            images={filteredImages}
            onOpen={(idx) => setLightboxIndex(idx)}
          />
        ) : mode === 'album' ? (
          <AlbumView
            images={filteredImages}
            onOpen={(idx) => setLightboxIndex(idx)}
          />
        ) : (
          <SlideshowView images={filteredImages} onExit={() => setMode('waterfall')} />
        )}
      </main>

      {/* 灯箱 */}
      {lightboxIndex !== null && (
        <Lightbox
          images={filteredImages}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
          onUpdate={onUpdate}
          tags={tags}
        />
      )}
    </div>
  )
}

function ModeTab({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
        active
          ? 'bg-white text-slate-900'
          : 'text-white/70 hover:text-white hover:bg-white/10'
      }`}
    >
      <Icon name={icon} size={16} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

// 瀑布流视图
function WaterfallView({ images, onOpen }) {
  return (
    <div className="masonry">
      {images.map((img, idx) => (
        <button
          key={img.id}
          onClick={() => onOpen(idx)}
          className="masonry-item group block w-full rounded-xl overflow-hidden bg-white/5 relative"
        >
          <LazyImage image={img} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
            <div className="text-left">
              <div className="text-sm font-medium truncate">
                {img.title || img.name}
              </div>
              <div className="text-xs text-white/60">{formatDate(img.createdAt)}</div>
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}

// 网格视图
function GridView({ images, onOpen }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
      {images.map((img, idx) => (
        <button
          key={img.id}
          onClick={() => onOpen(idx)}
          className="group aspect-square rounded-xl overflow-hidden bg-white/5 relative"
        >
          <LazyImage image={img} cover />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
            <div className="text-left text-sm font-medium truncate w-full">
              {img.title || img.name}
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}

// 相册视图：带标题和说明文字
function AlbumView({ images, onOpen }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {images.map((img, idx) => (
        <button
          key={img.id}
          onClick={() => onOpen(idx)}
          className="group text-left rounded-2xl overflow-hidden bg-white/5 hover:bg-white/10 transition-colors"
        >
          <div className="aspect-video overflow-hidden">
            <LazyImage image={img} cover />
          </div>
          <div className="p-4">
            <h3 className="font-semibold text-white truncate">
              {img.title || img.name}
            </h3>
            {img.description ? (
              <p className="text-sm text-white/60 mt-1 line-clamp-2">
                {img.description}
              </p>
            ) : (
              <p className="text-sm text-white/40 mt-1 italic">未添加说明</p>
            )}
            <div className="flex items-center gap-2 mt-3 text-xs text-white/40">
              <Icon name="calendar" size={12} />
              {formatDate(img.createdAt)}
              {img.tags?.length > 0 && (
                <>
                  <span>·</span>
                  <div className="flex gap-1 overflow-hidden">
                    {img.tags.slice(0, 2).map((t) => (
                      <span key={t} className="text-white/50">
                        #{t}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  )
}

// 幻灯片视图：全屏自动播放，带转场效果
function SlideshowView({ images, onExit }) {
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [transitioning, setTransitioning] = useState(false)
  const image = images[current]
  const imageUrl = useObjectUrl(image?.blob)

  const goNext = useCallback(() => {
    setTransitioning(true)
    setTimeout(() => {
      setCurrent((c) => (c + 1) % images.length)
      setTransitioning(false)
    }, 300)
  }, [images.length])

  const goPrev = useCallback(() => {
    setTransitioning(true)
    setTimeout(() => {
      setCurrent((c) => (c - 1 + images.length) % images.length)
      setTransitioning(false)
    }, 300)
  }, [images.length])

  // 自动播放
  useEffect(() => {
    if (!playing) return
    const timer = setInterval(goNext, 4000)
    return () => clearInterval(timer)
  }, [playing, goNext])

  // 键盘控制
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowLeft') goPrev()
      else if (e.key === 'ArrowRight') goNext()
      else if (e.key === ' ') {
        e.preventDefault()
        setPlaying((p) => !p)
      } else if (e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [goNext, goPrev, onExit])

  if (!image) return null

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* 图片 */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        <img
          key={current}
          src={imageUrl}
          alt={image.title || image.name}
          className={`max-w-full max-h-full object-contain transition-all duration-500 ${
            transitioning
              ? 'opacity-0 scale-105'
              : 'opacity-100 scale-100'
          }`}
        />

        {/* 左右导航 */}
        <button
          onClick={goPrev}
          className="absolute left-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <Icon name="chevronLeft" size={32} />
        </button>
        <button
          onClick={goNext}
          className="absolute right-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          <Icon name="chevronRight" size={32} />
        </button>

        {/* 退出按钮 */}
        <button
          onClick={onExit}
          className="absolute top-6 right-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="退出幻灯片 (Esc)"
        >
          <Icon name="x" size={24} />
        </button>

        {/* 进度指示 */}
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 flex gap-1.5">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? 'w-8 bg-white' : 'w-1.5 bg-white/40'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 底部标题和控制 */}
      <div className="absolute bottom-0 inset-x-0 p-8 bg-gradient-to-t from-black/80 to-transparent">
        <div className="max-w-3xl mx-auto text-center">
          {image.title && (
            <h2 className="text-2xl font-bold text-white mb-1">{image.title}</h2>
          )}
          {image.description && (
            <p className="text-white/70 mb-3">{image.description}</p>
          )}
          <div className="flex items-center justify-center gap-4">
            <span className="text-sm text-white/50">
              {current + 1} / {images.length}
            </span>
            <button
              onClick={() => setPlaying((p) => !p)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <Icon name={playing ? 'pause' : 'play'} size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// 懒加载图片组件
function LazyImage({ image, cover = false }) {
  const [ref, isVisible] = useLazyLoad()
  const thumbnailUrl = useObjectUrl(isVisible ? image.thumbnail : null)

  return (
    <div
      ref={ref}
      className={`w-full h-full ${cover ? 'object-cover' : ''} bg-white/5`}
    >
      {isVisible && thumbnailUrl ? (
        <img
          src={thumbnailUrl}
          alt={image.title || image.name}
          loading="lazy"
          className={`w-full h-full ${cover ? 'object-cover' : 'object-contain'} transition-transform duration-500 group-hover:scale-105`}
        />
      ) : (
        <div className="w-full h-full aspect-square animate-pulse bg-white/5" />
      )}
    </div>
  )
}
