import { useState, useRef, useCallback } from 'react'
import { Icon } from '../common/Icon'
import { processImageFiles } from '../../utils/imageUtils'
import { formatBytes } from '../../utils/imageUtils'

// 上传区域组件
// 支持：按钮选择、拖拽上传、批量、整个文件夹上传
export function UploadZone({
  onUpload,
  folderId = null,
  defaultTags = [],
  compact = false,
}) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0, name: '' })
  const fileInputRef = useRef(null)
  const folderInputRef = useRef(null)
  const dragCounter = useRef(0)

  const handleFiles = useCallback(
    async (files) => {
      if (!files || files.length === 0) return
      setUploading(true)
      setProgress({ current: 0, total: files.length, name: '' })
      try {
        const processed = await processImageFiles(
          files,
          { folderId, tags: defaultTags },
          (current, total, name) => {
            setProgress({ current, total, name })
          },
        )
        if (processed.length > 0) {
          await onUpload?.(processed)
        }
      } catch (e) {
        console.error('上传失败:', e)
        alert('上传失败：' + e.message)
      } finally {
        setUploading(false)
        setProgress({ current: 0, total: 0, name: '' })
      }
    },
    [onUpload, folderId, defaultTags],
  )

  const handleDragEnter = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current++
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current--
    if (dragCounter.current === 0) {
      setIsDragging(false)
    }
  }, [])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback(
    async (e) => {
      e.preventDefault()
      e.stopPropagation()
      dragCounter.current = 0
      setIsDragging(false)

      const items = e.dataTransfer.items
      const files = []

      if (items && items.length > 0 && items[0].webkitGetAsEntry) {
        // 支持文件夹拖拽
        const entries = []
        for (let i = 0; i < items.length; i++) {
          const entry = items[i].webkitGetAsEntry()
          if (entry) entries.push(entry)
        }
        await readEntriesRecursive(entries, files)
      } else {
        // 普通文件拖拽
        for (let i = 0; i < e.dataTransfer.files.length; i++) {
          files.push(e.dataTransfer.files[i])
        }
      }

      handleFiles(files)
    },
    [handleFiles],
  )

  // 递归读取拖入的文件夹条目
  const readEntriesRecursive = (entries, files) => {
    return new Promise((resolve) => {
      let pending = entries.length
      if (pending === 0) return resolve()

      const checkDone = () => {
        pending--
        if (pending === 0) resolve()
      }

      entries.forEach((entry) => {
        if (entry.isFile) {
          entry.file((file) => {
            if (file.type.startsWith('image/')) {
              files.push(file)
            }
            checkDone()
          }, checkDone)
        } else if (entry.isDirectory) {
          const reader = entry.createReader()
          const readBatch = () => {
            reader.readEntries(async (batch) => {
              if (batch.length === 0) {
                checkDone()
              } else {
                await readEntriesRecursive(batch, files)
                readBatch()
              }
            }, checkDone)
          }
          readBatch()
        } else {
          checkDone()
        }
      })
    })
  }

  const handleFileSelect = (e) => {
    handleFiles(e.target.files)
    e.target.value = '' // 允许重复选择同一文件
  }

  if (compact) {
    return (
      <>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          // webkitdirectory 属性支持选择整个文件夹
          {...{ webkitdirectory: '' }}
          onChange={handleFileSelect}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
        >
          <Icon name="upload" size={18} />
          上传图片
        </button>
        <button
          onClick={() => folderInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-700 dark:text-slate-200 rounded-lg font-medium transition-colors"
          title="上传整个文件夹"
        >
          <Icon name="folder" size={18} />
          文件夹
        </button>
        {uploading && (
          <div className="fixed bottom-4 right-4 z-50 bg-white dark:bg-slate-800 rounded-xl shadow-2xl p-4 min-w-[300px] border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
              <div className="flex-1">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  正在上传 {progress.current}/{progress.total}
                </div>
                <div className="text-xs text-slate-500 truncate max-w-[220px]">
                  {progress.name}
                </div>
              </div>
            </div>
            <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-600 transition-all duration-300"
                style={{
                  width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        )}
      </>
    )
  }

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`relative border-2 border-dashed rounded-2xl transition-all duration-200 ${
        isDragging
          ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20 scale-[1.01]'
          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800/50'
      } ${compact ? 'p-6' : 'p-12'}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...{ webkitdirectory: '' }}
        onChange={handleFileSelect}
        className="hidden"
      />

      <div className="flex flex-col items-center text-center">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-colors ${
            isDragging
              ? 'bg-brand-500 text-white'
              : 'bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400'
          }`}
        >
          <Icon name="upload" size={32} />
        </div>
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-1">
          {isDragging ? '松开鼠标即可上传' : '拖拽图片到此处上传'}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          支持单张、批量、整个文件夹上传，自动压缩并生成缩略图
        </p>
        <div className="flex gap-3 flex-wrap justify-center">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
          >
            <Icon name="image" size={18} />
            选择图片
          </button>
          <button
            onClick={() => folderInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 text-slate-700 dark:text-slate-200 rounded-lg font-medium transition-colors"
          >
            <Icon name="folder" size={18} />
            选择文件夹
          </button>
        </div>
      </div>

      {uploading && (
        <div className="mt-6 max-w-md mx-auto">
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300 mb-2">
            <span>
              正在处理 {progress.current} / {progress.total}
            </span>
            <span>{progress.name}</span>
          </div>
          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-600 transition-all duration-300"
              style={{
                width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
