import { useState, useMemo } from 'react'
import { Icon } from '../common/Icon'
import { Modal, ConfirmDialog } from '../common/Modal'
import { formatBytes } from '../../utils/imageUtils'

// 侧边栏：文件夹树、标签列表、时间线筛选
export function Sidebar({
  folders,
  tags,
  stats,
  images,
  selectedFolderId,
  selectedTag,
  selectedDateRange,
  onSelectFolder,
  onSelectTag,
  onSelectDateRange,
  onAddFolder,
  onRenameFolder,
  onDeleteFolder,
  onDeleteTag,
  onClose,
  isMobile = false,
}) {
  const [folderModalOpen, setFolderModalOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [newFolderParent, setNewFolderParent] = useState(null)
  const [renamingId, setRenamingId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [deleteFolderId, setDeleteFolderId] = useState(null)
  const [deleteTagName, setDeleteTagName] = useState(null)
  const [expandedFolders, setExpandedFolders] = useState(new Set())

  // 构建文件夹树
  const buildFolderTree = (parentId = null) => {
    return folders
      .filter((f) => f.parentId === parentId)
      .sort((a, b) => a.name.localeCompare(b.name))
  }

  const toggleExpand = (id) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleAddFolder = () => {
    if (newFolderName.trim()) {
      onAddFolder(newFolderName.trim(), newFolderParent)
      setNewFolderName('')
      setNewFolderParent(null)
      setFolderModalOpen(false)
    }
  }

  const handleRename = (id, name) => {
    onRenameFolder(id, name)
    setRenamingId(null)
  }

  // 收集所有日期用于时间线筛选
  const dateOptions = useMemo(() => {
    const dates = new Set()
    images.forEach((img) => {
      const d = new Date(img.createdAt)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      dates.add(key)
    })
    return Array.from(dates).sort((a, b) => b.localeCompare(a))
  }, [images])

  const monthOptions = useMemo(() => {
    const months = new Set()
    dateOptions.forEach((d) => months.add(d.substring(0, 7)))
    return Array.from(months)
  }, [dateOptions])

  const renderFolderTree = (parentId = null, level = 0) => {
    const children = buildFolderTree(parentId)
    if (children.length === 0 && level === 0) {
      return (
        <p className="text-xs text-slate-400 px-2 py-3">
          暂无文件夹，点击上方按钮创建
        </p>
      )
    }
    return children.map((folder) => {
      const subFolders = buildFolderTree(folder.id)
      const hasChildren = subFolders.length > 0
      const isExpanded = expandedFolders.has(folder.id)
      const imageCount = images.filter((i) => i.folderId === folder.id).length
      return (
        <div key={folder.id}>
          <div
            className="group flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            style={{ paddingLeft: `${8 + level * 16}px` }}
            onClick={() => onSelectFolder(folder.id)}
          >
            {hasChildren ? (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  toggleExpand(folder.id)
                }}
                className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <Icon
                  name="chevronRight"
                  size={14}
                  className={`transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                />
              </button>
            ) : (
              <span className="w-5" />
            )}
            <Icon
              name="folder"
              size={16}
              className={
                selectedFolderId === folder.id
                  ? 'text-brand-500'
                  : 'text-slate-400'
              }
            />
            {renamingId === folder.id ? (
              <input
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onBlur={() => handleRename(folder.id, renameValue)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRename(folder.id, renameValue)
                  if (e.key === 'Escape') setRenamingId(null)
                }}
                onClick={(e) => e.stopPropagation()}
                className="flex-1 min-w-0 text-sm bg-white dark:bg-slate-900 border border-brand-400 rounded px-1 py-0 outline-none text-slate-700 dark:text-slate-200"
              />
            ) : (
              <span
                className={`flex-1 min-w-0 truncate text-sm ${
                  selectedFolderId === folder.id
                    ? 'text-brand-600 dark:text-brand-400 font-medium'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
                onDoubleClick={(e) => {
                  e.stopPropagation()
                  setRenamingId(folder.id)
                  setRenameValue(folder.name)
                }}
              >
                {folder.name}
              </span>
            )}
            <span className="text-xs text-slate-400">{imageCount}</span>
            <div className="opacity-0 group-hover:opacity-100 flex items-center">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setNewFolderParent(folder.id)
                  setFolderModalOpen(true)
                }}
                className="p-0.5 text-slate-400 hover:text-brand-500"
                title="新建子文件夹"
              >
                <Icon name="folderPlus" size={14} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setDeleteFolderId(folder.id)
                }}
                className="p-0.5 text-slate-400 hover:text-red-500"
                title="删除文件夹"
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
          </div>
          {hasChildren && isExpanded && renderFolderTree(folder.id, level + 1)}
        </div>
      )
    })
  }

  return (
    <aside
      className={`flex flex-col h-full bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 ${isMobile ? 'w-72' : 'w-64'}`}
    >
      {/* 顶部：统计概览 */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="py-2">
            <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {stats.imageCount}
            </div>
            <div className="text-xs text-slate-400">图片</div>
          </div>
          <div className="py-2 border-x border-slate-100 dark:border-slate-700">
            <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {stats.folderCount}
            </div>
            <div className="text-xs text-slate-400">文件夹</div>
          </div>
          <div className="py-2">
            <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {stats.tagCount}
            </div>
            <div className="text-xs text-slate-400">标签</div>
          </div>
        </div>
        <div className="mt-2 text-center text-xs text-slate-400">
          总占用 {formatBytes(stats.totalBytes)}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        {/* 文件夹区 */}
        <div>
          <div className="flex items-center justify-between mb-2 px-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Icon name="folder" size={14} />
              文件夹
            </h3>
            <button
              onClick={() => {
                setNewFolderParent(null)
                setFolderModalOpen(true)
              }}
              className="p-1 text-slate-400 hover:text-brand-500 rounded"
              title="新建文件夹"
            >
              <Icon name="plus" size={14} />
            </button>
          </div>
          <div
            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg cursor-pointer ${
              selectedFolderId === null && !selectedTag && !selectedDateRange
                ? 'bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            onClick={() => onSelectFolder(null)}
          >
            <Icon name="home" size={16} />
            <span className="flex-1 text-sm">全部图片</span>
            <span className="text-xs text-slate-400">{images.length}</span>
          </div>
          {renderFolderTree()}
        </div>

        {/* 标签区 */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center gap-1">
            <Icon name="tag" size={14} />
            标签
          </h3>
          {tags.length === 0 ? (
            <p className="text-xs text-slate-400 px-2 py-3">暂无标签</p>
          ) : (
            <div className="flex flex-wrap gap-1.5 px-1">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => onSelectTag(tag.name === selectedTag ? null : tag.name)}
                  className={`group inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md transition-colors ${
                    selectedTag === tag.name
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                  }`}
                >
                  {tag.name}
                  <span
                    onClick={(e) => {
                      e.stopPropagation()
                      setDeleteTagName(tag.name)
                    }}
                    className={`ml-1 ${selectedTag === tag.name ? 'opacity-70 hover:opacity-100' : 'opacity-0 group-hover:opacity-70'}`}
                  >
                    <Icon name="x" size={12} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 时间线区 */}
        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 px-2 flex items-center gap-1">
            <Icon name="calendar" size={14} />
            时间线
          </h3>
          {monthOptions.length === 0 ? (
            <p className="text-xs text-slate-400 px-2 py-3">暂无记录</p>
          ) : (
            <div className="space-y-1">
              {monthOptions.map((month) => (
                <button
                  key={month}
                  onClick={() =>
                    onSelectDateRange(
                      selectedDateRange === month ? null : month,
                    )
                  }
                  className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-sm transition-colors ${
                    selectedDateRange === month
                      ? 'bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-400" />
                  {month}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 新建文件夹弹窗 */}
      <Modal
        open={folderModalOpen}
        onClose={() => setFolderModalOpen(false)}
        title="新建文件夹"
        maxWidth="max-w-sm"
      >
        <div className="space-y-3">
          {newFolderParent && (
            <p className="text-sm text-slate-500">
              父文件夹：{folders.find((f) => f.id === newFolderParent)?.name}
            </p>
          )}
          <input
            autoFocus
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddFolder()
            }}
            placeholder="输入文件夹名称"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setFolderModalOpen(false)}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              取消
            </button>
            <button
              onClick={handleAddFolder}
              className="px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg"
            >
              创建
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteFolderId}
        onClose={() => setDeleteFolderId(null)}
        onConfirm={() => onDeleteFolder(deleteFolderId)}
        title="删除文件夹"
        message="删除文件夹后，其中的图片将被移至「未分类」，子文件夹也会一并删除。确定继续吗？"
        confirmText="删除"
        danger
      />
      <ConfirmDialog
        open={!!deleteTagName}
        onClose={() => setDeleteTagName(null)}
        onConfirm={() => onDeleteTag(deleteTagName)}
        title="删除标签"
        message={`将删除标签「${deleteTagName}」，并从所有图片中移除该标签。确定继续吗？`}
        confirmText="删除"
        danger
      />
    </aside>
  )
}
