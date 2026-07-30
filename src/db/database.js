import Dexie from 'dexie'

// 图片管理数据库
// 使用 IndexedDB 通过 Dexie.js 管理本地图片、文件夹、标签
export const db = new Dexie('ImageGalleryDB')

// 定义数据库结构
// images: 图片主表，存储元数据 + Blob 数据
// folders: 文件夹表，支持嵌套（通过 parentId）
// tags: 标签表，去重存储所有标签
db.version(1).stores({
  images:
    '++id, name, folderId, createdAt, *tags, size, width, height, mimeType',
  folders: '++id, name, parentId, createdAt',
  tags: '++id, &name, createdAt',
  settings: '&key',
})

// ============ 图片操作 ============

// 添加单张图片
export async function addImage(imageData) {
  return db.images.add({
    name: imageData.name,
    folderId: imageData.folderId || null,
    tags: imageData.tags || [],
    title: imageData.title || '',
    description: imageData.description || '',
    blob: imageData.blob,
    thumbnail: imageData.thumbnail,
    size: imageData.size,
    width: imageData.width,
    height: imageData.height,
    mimeType: imageData.mimeType,
    createdAt: imageData.createdAt || new Date().toISOString(),
  })
}

// 批量添加图片
export async function addImages(images) {
  return db.images.bulkAdd(
    images.map((img) => ({
      name: img.name,
      folderId: img.folderId || null,
      tags: img.tags || [],
      title: img.title || '',
      description: img.description || '',
      blob: img.blob,
      thumbnail: img.thumbnail,
      size: img.size,
      width: img.width,
      height: img.height,
      mimeType: img.mimeType,
      createdAt: img.createdAt || new Date().toISOString(),
    })),
  )
}

// 获取所有图片（按创建时间倒序）
export async function getAllImages() {
  return db.images.orderBy('createdAt').reverse().toArray()
}

// 根据 ID 获取图片
export async function getImage(id) {
  return db.images.get(id)
}

// 根据文件夹获取图片
export async function getImagesByFolder(folderId) {
  if (folderId === null || folderId === undefined) {
    return db.images.where('folderId').equals(null).reverse().toArray()
  }
  return db.images.where('folderId').equals(folderId).reverse().toArray()
}

// 更新图片
export async function updateImage(id, changes) {
  return db.images.update(id, changes)
}

// 删除图片
export async function deleteImage(id) {
  return db.images.delete(id)
}

// 批量删除图片
export async function deleteImages(ids) {
  return db.images.bulkDelete(ids)
}

// 按标签搜索图片
export async function getImagesByTag(tag) {
  return db.images.where('tags').equals(tag).reverse().toArray()
}

// ============ 文件夹操作 ============

// 创建文件夹
export async function addFolder(name, parentId = null) {
  const id = await db.folders.add({
    name,
    parentId,
    createdAt: new Date().toISOString(),
  })
  return id
}

// 获取所有文件夹
export async function getAllFolders() {
  return db.folders.orderBy('createdAt').toArray()
}

// 获取子文件夹
export async function getSubFolders(parentId = null) {
  if (parentId === null || parentId === undefined) {
    return db.folders.where('parentId').equals(null).toArray()
  }
  return db.folders.where('parentId').equals(parentId).toArray()
}

// 重命名文件夹
export async function renameFolder(id, name) {
  return db.folders.update(id, { name })
}

// 删除文件夹（同时将内部图片的 folderId 置空，并删除子文件夹）
export async function deleteFolder(id) {
  const tx = db.transaction('rw', db.folders, db.images, async () => {
    // 将该文件夹下的图片移至未分类
    await db.images.where('folderId').equals(id).modify({ folderId: null })
    // 递归删除子文件夹
    const children = await db.folders.where('parentId').equals(id).toArray()
    for (const child of children) {
      await deleteFolder(child.id)
    }
    await db.folders.delete(id)
  })
  await tx
}

// 获取文件夹路径（用于面包屑）
export async function getFolderPath(folderId) {
  const path = []
  let currentId = folderId
  while (currentId !== null && currentId !== undefined) {
    const folder = await db.folders.get(currentId)
    if (!folder) break
    path.unshift(folder)
    currentId = folder.parentId
  }
  return path
}

// ============ 标签操作 ============

// 添加标签（去重）
export async function addTag(name) {
  try {
    const id = await db.tags.add({
      name,
      createdAt: new Date().toISOString(),
    })
    return id
  } catch (e) {
    // 标签已存在
    const existing = await db.tags.where('name').equals(name).first()
    return existing?.id
  }
}

// 获取所有标签
export async function getAllTags() {
  return db.tags.orderBy('createdAt').toArray()
}

// 删除标签（同时从所有图片中移除该标签）
export async function deleteTag(name) {
  const tx = db.transaction('rw', db.tags, db.images, async () => {
    // 从所有图片中移除该标签
    const images = await db.images.where('tags').equals(name).toArray()
    for (const img of images) {
      const newTags = img.tags.filter((t) => t !== name)
      await db.images.update(img.id, { tags: newTags })
    }
    await db.tags.where('name').equals(name).delete()
  })
  await tx
}

// ============ 统计 ============

export async function getStats() {
  const [imageCount, folderCount, tagCount] = await Promise.all([
    db.images.count(),
    db.folders.count(),
    db.tags.count(),
  ])
  const totalSize = await db.images.toCollection().primaryKeys()
  let totalBytes = 0
  const allImages = await db.images.toArray()
  for (const img of allImages) {
    totalBytes += img.size || 0
  }
  return {
    imageCount,
    folderCount,
    tagCount,
    totalBytes,
  }
}

// ============ 设置 ============

export async function getSetting(key, defaultValue = null) {
  const setting = await db.settings.get(key)
  return setting?.value ?? defaultValue
}

export async function setSetting(key, value) {
  return db.settings.put({ key, value })
}

// 导出/导入数据库（用于备份）
export async function exportDatabase() {
  const [images, folders, tags, settings] = await Promise.all([
    db.images.toArray(),
    db.folders.toArray(),
    db.tags.toArray(),
    db.settings.toArray(),
  ])
  return { images, folders, tags, settings, version: 1 }
}
