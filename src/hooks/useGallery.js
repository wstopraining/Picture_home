import { useState, useEffect, useCallback } from 'react'
import {
  db,
  getAllImages,
  addImages,
  updateImage,
  deleteImage,
  deleteImages,
  getAllFolders,
  addFolder,
  renameFolder,
  deleteFolder,
  getFolderPath,
  getAllTags,
  addTag,
  deleteTag,
  getStats,
  getSetting,
  setSetting,
} from '../db/database'

// 主数据管理 Hook
// 统一管理图片、文件夹、标签的加载与变更
export function useGallery() {
  const [images, setImages] = useState([])
  const [folders, setFolders] = useState([])
  const [tags, setTags] = useState([])
  const [stats, setStats] = useState({
    imageCount: 0,
    folderCount: 0,
    tagCount: 0,
    totalBytes: 0,
  })
  const [loading, setLoading] = useState(true)

  // 重新加载所有数据
  const reload = useCallback(async () => {
    setLoading(true)
    try {
      const [imgs, flds, tgs, sts] = await Promise.all([
        getAllImages(),
        getAllFolders(),
        getAllTags(),
        getStats(),
      ])
      setImages(imgs)
      setFolders(flds)
      setTags(tgs)
      setStats(sts)
    } catch (e) {
      console.error('加载数据失败:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  // ============ 图片操作 ============

  const handleAddImages = useCallback(
    async (processedImages) => {
      await addImages(processedImages)
      await reload()
    },
    [reload],
  )

  const handleUpdateImage = useCallback(
    async (id, changes) => {
      await updateImage(id, changes)
      await reload()
    },
    [reload],
  )

  const handleDeleteImage = useCallback(
    async (id) => {
      await deleteImage(id)
      await reload()
    },
    [reload],
  )

  const handleDeleteImages = useCallback(
    async (ids) => {
      await deleteImages(ids)
      await reload()
    },
    [reload],
  )

  // ============ 文件夹操作 ============

  const handleAddFolder = useCallback(
    async (name, parentId = null) => {
      await addFolder(name, parentId)
      await reload()
    },
    [reload],
  )

  const handleRenameFolder = useCallback(
    async (id, name) => {
      await renameFolder(id, name)
      await reload()
    },
    [reload],
  )

  const handleDeleteFolder = useCallback(
    async (id) => {
      await deleteFolder(id)
      await reload()
    },
    [reload],
  )

  const handleGetFolderPath = useCallback(async (folderId) => {
    return getFolderPath(folderId)
  }, [])

  // ============ 标签操作 ============

  const handleAddTag = useCallback(
    async (name) => {
      const id = await addTag(name)
      await reload()
      return id
    },
    [reload],
  )

  const handleDeleteTag = useCallback(
    async (name) => {
      await deleteTag(name)
      await reload()
    },
    [reload],
  )

  // 批量给图片打标签
  const handleBatchAddTags = useCallback(
    async (imageIds, newTags) => {
      const tx = db.transaction('rw', db.images, async () => {
        for (const id of imageIds) {
          const img = await db.images.get(id)
          if (img) {
            const merged = [...new Set([...(img.tags || []), ...newTags])]
            await db.images.update(id, { tags: merged })
          }
        }
      })
      await tx
      // 同步新增标签
      for (const t of newTags) {
        await addTag(t)
      }
      await reload()
    },
    [reload],
  )

  // 批量移动图片到文件夹
  const handleBatchMoveToFolder = useCallback(
    async (imageIds, folderId) => {
      const tx = db.transaction('rw', db.images, async () => {
        for (const id of imageIds) {
          await db.images.update(id, { folderId })
        }
      })
      await tx
      await reload()
    },
    [reload],
  )

  // ============ 设置 ============

  const handleGetSetting = useCallback(async (key, defaultValue) => {
    return getSetting(key, defaultValue)
  }, [])

  const handleSetSetting = useCallback(
    async (key, value) => {
      await setSetting(key, value)
    },
    [],
  )

  return {
    images,
    folders,
    tags,
    stats,
    loading,
    reload,
    // 图片
    addImages: handleAddImages,
    updateImage: handleUpdateImage,
    deleteImage: handleDeleteImage,
    deleteImages: handleDeleteImages,
    // 文件夹
    addFolder: handleAddFolder,
    renameFolder: handleRenameFolder,
    deleteFolder: handleDeleteFolder,
    getFolderPath: handleGetFolderPath,
    // 标签
    addTag: handleAddTag,
    deleteTag: handleDeleteTag,
    batchAddTags: handleBatchAddTags,
    batchMoveToFolder: handleBatchMoveToFolder,
    // 设置
    getSetting: handleGetSetting,
    setSetting: handleSetSetting,
  }
}
