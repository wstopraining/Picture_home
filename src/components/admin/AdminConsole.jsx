import { useState, useMemo, useCallback } from 'react'
import { Icon } from '../common/Icon'
import { UploadZone } from './UploadZone'
import { ImageGrid } from './ImageGrid'
import { Sidebar } from './Sidebar'
import { BatchActions } from './BatchActions'
import { AdvancedPanel } from './AdvancedPanel'
import { Lightbox } from '../viewer/Lightbox'
import { ImageEditor } from '../viewer/ImageEditor'
import { formatBytes } from '../../utils/imageUtils'

// 后台管理主控制台
// 极简控制台风格：搜索框 + 上传 + 统计 + 高级折叠
export function AdminConsole({ gallery, onSwitchToDisplay }) {
  const {
    images,
    folders,
    tags,
    stats,
    loading,
    addImages,
    updateImage,
    deleteImage,
    deleteImages,
    addFolder,
    renameFolder,
    deleteFolder,
    addTag,
    deleteTag,
    getFolderPath,
    batchAddTags,
    batchMoveToFolder,
    reload,
  } = gallery

  const [search, setSearch] = useState('')
  const [selectedFolderId, setSelectedFolderId] = useState(null)
  const [selectedTag, setSelectedTag] = useState(null)
  const [selectedDateRange, setSelectedDateRange] = useState(null)
  const [viewMode, setViewMode] = useState('grid') // grid | waterfall | timeline
  const [selectedIds, setSelectedIds] = useState([])
  const [lightboxImage, setLightboxImage] = useState(null)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [editorImage, setEditorImage] = useState(null)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false) // 移动端侧边栏
  const [folderPath, setFolderPath] = useState([])

  // 筛选 + 搜索
  const filteredImages = useMemo(() => {
    let result = images
    // 文件夹筛选
    if (selectedFolderId !== null) {
      result = result.filter((img) => img.folderId === selectedFolderId)
    }
    // 标签筛选
    if (selectedTag) {
      result = result.filter((img) => img.tags?.includes(selectedTag))
    }
    // 日期筛选（按月份）
    if (selectedDateRange) {
      result = result.filter((img) => {
        const d = new Date(img.createdAt)
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
        return key === selectedDateRange
      })
    }
    // 搜索：匹配名称、标题、描述、标签
    if (search.trim()) {
      const q = search.toLowerCase().trim()
      result = result.filter(
        (img) =>
          img.name?.toLowerCase().includes(q) ||
          img.title?.toLowerCase().includes(q) ||
          img.description?.toLowerCase().includes(q) ||
          img.tags?.some((t) => t.toLowerCase().includes(q)),
      )
    }
    return result
  }, [images, selectedFolderId, selectedTag, selectedDateRange, search])

  // 选中图片的完整对象
  const selectedImages = useMemo(
    () => images.filter((img) => selectedIds.includes(img.id)),
    [images, selectedIds],
  )

  // 切换文件夹时加载路径
  const handleSelectFolder = useCallback(
    async (folderId) => {
      setSelectedFolderId(folderId)
      setSelectedTag(null)
      setSelectedDateRange(null)
      setSidebarOpen(false)
      if (folderId !== null) {
        const path = await getFolderPath(folderId)
        setFolderPath(path)
      } else {
        setFolderPath([])
      }
    },
    [getFolderPath],
  )

  // 选中图片（支持 ctrl/cmd 多选、shift 范围选）
  const handleSelect = useCallback(
    (id, e) => {
      setSelectedIds((prev) => {
        if (e.metaKey || e.ctrlKey) {
          return prev.includes(id)
            ? prev.filter((sid) => sid !== id)
            : [...prev, id]
        }
        if (e.shiftKey && prev.length > 0) {
          const lastId = prev[prev.length - 1]
          const lastIdx = filteredImages.findIndex((i) => i.id === lastId)
          const curIdx = filteredImages.findIndex((i) => i.id === id)
          if (lastIdx !== -1 && curIdx !== -1) {
            const [start, end] = [Math.min(lastIdx, curIdx), Math.max(lastIdx, curIdx)]
            const range = filteredImages.slice(start, end + 1).map((i) => i.id)
            return [...new Set([...prev, ...range])]
          }
        }
        return [id]
      })
    },
    [filteredImages],
  )

  // 打开灯箱
  const handleOpen = useCallback(
    (image) => {
      const idx = filteredImages.findIndex((i) => i.id === image.id)
      setLightboxIndex(idx >= 0 ? idx : 0)
      setLightboxImage(image)
    },
    [filteredImages],
  )

  // 批量操作
  const handleBatchAddTags = useCallback(
    async (newTags) => {
      await batchAddTags(selectedIds, newTags)
      setSelectedIds([])
    },
    [batchAddTags, selectedIds],
  )

  const handleBatchMove = useCallback(
    async (folderId) => {
      await batchMoveToFolder(selectedIds, folderId)
      setSelectedIds([])
    },
    [batchMoveToFolder, selectedIds],
  )

  const handleBatchDelete = useCallback(async () => {
    await deleteImages(selectedIds)
    setSelectedIds([])
  }, [deleteImages, selectedIds])

  // 灯箱中的删除/更新
  const handleLightboxUpdate = useCallback(
    async (id, changes) => {
      await updateImage(id, changes)
      const updated = images.find((i) => i.id === id)
      if (updated) setLightboxImage({ ...updated, ...changes })
    },
    [updateImage, images],
  )

  const handleLightboxDelete = useCallback(
    async (id) => {
      await deleteImage(id)
    },
    [deleteImage],
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50 dark:bg-slate-900">
        <div className="w-12 h-12 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 overflow-hidden">
      {/* 侧边栏 - 桌面端 */}
      <div className="hidden lg:block">
        <Sidebar
          folders={folders}
          tags={tags}
          stats={stats}
          images={images}
          selectedFolderId={selectedFolderId}
          selectedTag={selectedTag}
          selectedDateRange={selectedDateRange}
          onSelectFolder={handleSelectFolder}
          onSelectTag={(t) => {
            setSelectedTag(t)
            setSelectedFolderId(null)
            setSelectedDateRange(null)
          }}
          onSelectDateRange={(d) => {
            setSelectedDateRange(d)
            setSelectedFolderId(null)
            setSelectedTag(null)
          }}
          onAddFolder={addFolder}
          onRenameFolder={renameFolder}
          onDeleteFolder={deleteFolder}
          onDeleteTag={deleteTag}
        />
      </div>

      {/* 侧边栏 - 移动端抽屉 */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">
            <Sidebar
              folders={folders}
              tags={tags}
              stats={stats}
              images={images}
              selectedFolderId={selectedFolderId}
              selectedTag={selectedTag}
              selectedDateRange={selectedDateRange}
              onSelectFolder={handleSelectFolder}
              onSelectTag={(t) => {
                setSelectedTag(t)
                setSidebarOpen(false)
              }}
              onSelectDateRange={(d) => {
                setSelectedDateRange(d)
                setSidebarOpen(false)
              }}
              onAddFolder={addFolder}
              onRenameFolder={renameFolder}
              onDeleteFolder={deleteFolder}
              onDeleteTag={deleteTag}
              isMobile
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部栏 */}
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
          {/* 移动端菜单按钮 */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
          >
            <Icon name="menu" size={20} />
          </button>

          {/* 搜索框 */}
          <div className="flex-1 max-w-md relative">
            <Icon
              name="search"
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索图片名称、标题、标签..."
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400 outline-none focus:ring-2 focus:ring-brand-500/30 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <Icon name="x" size={16} />
              </button>
            )}
          </div>

          {/* 上传按钮 */}
          <UploadZone onUpload={addImages} folderId={selectedFolderId} compact />

          {/* 视图切换 */}
          <div className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
            <ViewBtn
              active={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              icon="grid"
              title="网格"
            />
            <ViewBtn
              active={viewMode === 'waterfall'}
              onClick={() => setViewMode('waterfall')}
              icon="layers"
              title="瀑布流"
            />
            <ViewBtn
              active={viewMode === 'timeline'}
              onClick={() => setViewMode('timeline')}
              icon="calendar"
              title="时间线"
            />
          </div>

          {/* 高级设置 */}
          <button
            onClick={() => setAdvancedOpen(true)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
            title="高级设置"
          >
            <Icon name="settings" size={20} />
          </button>

          {/* 切换到展示模式 */}
          <button
            onClick={onSwitchToDisplay}
            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
            title="对外展示模式"
          >
            <Icon name="eye" size={18} />
            <span className="hidden sm:inline">展示模式</span>
          </button>
        </header>

        {/* 面包屑 + 统计 */}
        <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-2 flex items-center justify-between text-sm">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 min-w-0">
            <button
              onClick={() => handleSelectFolder(null)}
              className="hover:text-brand-600 dark:hover:text-brand-400 shrink-0"
            >
              全部图片
            </button>
            {folderPath.map((f) => (
              <span key={f.id} className="flex items-center gap-1.5 min-w-0">
                <Icon name="chevronRight" size={14} className="shrink-0" />
                <button
                  onClick={() => handleSelectFolder(f.id)}
                  className="hover:text-brand-600 dark:hover:text-brand-400 truncate"
                >
                  {f.name}
                </button>
              </span>
            ))}
            {selectedTag && (
              <span className="flex items-center gap-1.5 shrink-0">
                <Icon name="chevronRight" size={14} />
                <span className="text-brand-600 dark:text-brand-400">
                  #{selectedTag}
                </span>
              </span>
            )}
            {selectedDateRange && (
              <span className="flex items-center gap-1.5 shrink-0">
                <Icon name="chevronRight" size={14} />
                <span className="text-brand-600 dark:text-brand-400">
                  {selectedDateRange}
                </span>
              </span>
            )}
          </div>
          <span className="text-slate-400 shrink-0 ml-3">
            {filteredImages.length} 张 · {formatBytes(
              filteredImages.reduce((s, i) => s + (i.size || 0), 0),
            )}
          </span>
        </div>

        {/* 内容滚动区 */}
        <div className="flex-1 overflow-y-auto p-4">
          {images.length === 0 ? (
            // 首次使用：大上传区
            <div className="max-w-2xl mx-auto mt-8">
              <div className="text-center mb-6">
                <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                  欢迎使用图片管理
                </h1>
                <p className="text-slate-500 dark:text-slate-400">
                  所有图片安全存储在你的浏览器本地，上传一些图片开始吧
                </p>
              </div>
              <UploadZone onUpload={addImages} />
            </div>
          ) : (
            <>
              <ImageGrid
                images={filteredImages}
                selectedIds={selectedIds}
                onSelect={handleSelect}
                onOpen={handleOpen}
                viewMode={viewMode}
                emptyHint={
                  search
                    ? `未找到匹配「${search}」的图片`
                    : '当前筛选条件下没有图片'
                }
              />
            </>
          )}
        </div>
      </div>

      {/* 批量操作浮层 */}
      <BatchActions
        selectedCount={selectedIds.length}
        selectedImages={selectedImages}
        folders={folders}
        tags={tags}
        onBatchAddTags={handleBatchAddTags}
        onBatchMoveToFolder={handleBatchMove}
        onBatchDelete={handleBatchDelete}
        onClearSelection={() => setSelectedIds([])}
      />

      {/* 灯箱 */}
      {lightboxImage && (
        <Lightbox
          images={filteredImages}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxImage(null)}
          onNavigate={(idx) => {
            setLightboxIndex(idx)
            setLightboxImage(filteredImages[idx])
          }}
          onUpdate={handleLightboxUpdate}
          onDelete={handleLightboxDelete}
          onEdit={(img) => {
            setEditorImage(img)
            setLightboxImage(null)
          }}
          tags={tags}
        />
      )}

      {/* 图片编辑器 */}
      <ImageEditor
        open={!!editorImage}
        image={editorImage}
        onClose={() => setEditorImage(null)}
        onSave={async ({ id, changes }) => {
          await updateImage(id, changes)
        }}
      />

      {/* 高级设置面板 */}
      <AdvancedPanel
        open={advancedOpen}
        onClose={() => setAdvancedOpen(false)}
        stats={stats}
        onReload={reload}
      />
    </div>
  )
}

function ViewBtn({ active, onClick, icon, title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-1.5 rounded-md transition-colors ${
        active
          ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
          : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
      }`}
    >
      <Icon name={icon} size={18} />
    </button>
  )
}
