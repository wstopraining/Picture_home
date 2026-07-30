import Compressor from 'compressorjs'

// 读取文件为图片元素
export function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = reject
    img.src = url
  })
}

// 压缩图片
// 使用 Compressor.js 进行客户端压缩
export function compressImage(file, options = {}) {
  return new Promise((resolve, reject) => {
    new Compressor(file, {
      quality: options.quality || 0.8,
      maxWidth: options.maxWidth || 2560,
      maxHeight: options.maxHeight || 2560,
      convertSize: options.convertSize || 500000,
      success(result) {
        resolve(result)
      },
      error(err) {
        reject(err)
      },
    })
  })
}

// 生成缩略图（自建简易缩略图生成）
// 通过 canvas 将图片缩小到指定尺寸
export function generateThumbnail(file, maxSize = 320) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        let { width, height } = img
        // 等比缩放
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width)
            width = maxSize
          }
        } else {
          if (height > maxSize) {
            width = Math.round((width * maxSize) / height)
            height = maxSize
          }
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob)
            } else {
              reject(new Error('缩略图生成失败'))
            }
          },
          'image/jpeg',
          0.75,
        )
      }
      img.onerror = reject
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// 获取图片尺寸
export async function getImageDimensions(file) {
  const img = await loadImageFromFile(file)
  return { width: img.naturalWidth, height: img.naturalHeight }
}

// 处理上传的单个文件：压缩 + 缩略图 + 元数据
export async function processImageFile(file, options = {}) {
  try {
    // 获取原始尺寸
    const dimensions = await getImageDimensions(file)

    // 压缩原图
    const compressed = await compressImage(file, {
      quality: options.quality || 0.8,
    })

    // 生成缩略图
    const thumbnail = await generateThumbnail(file, options.thumbnailSize || 320)

    return {
      name: file.name,
      blob: compressed,
      thumbnail,
      size: compressed.size,
      width: dimensions.width,
      height: dimensions.height,
      mimeType: compressed.type || file.type,
      tags: options.tags || [],
      folderId: options.folderId || null,
      title: options.title || '',
      description: options.description || '',
      createdAt: new Date().toISOString(),
    }
  } catch (error) {
    console.error('处理图片失败:', file.name, error)
    throw error
  }
}

// 批量处理图片文件
export async function processImageFiles(files, options = {}, onProgress) {
  const results = []
  const fileArray = Array.from(files).filter((f) => f.type.startsWith('image/'))
  for (let i = 0; i < fileArray.length; i++) {
    try {
      const processed = await processImageFile(fileArray[i], options)
      results.push(processed)
      if (onProgress) onProgress(i + 1, fileArray.length, fileArray[i].name)
    } catch (e) {
      console.error(`处理 ${fileArray[i].name} 失败:`, e)
    }
  }
  return results
}

// 将 Blob 转为 ObjectURL
export function blobToUrl(blob) {
  if (!blob) return ''
  return URL.createObjectURL(blob)
}

// 格式化文件大小
export function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

// 格式化日期
export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const now = new Date()
  const diff = now - d
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`

  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

// 格式化完整日期时间
export function formatDateTime(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${dd} ${hh}:${mm}`
}

// 按日期分组图片
export function groupImagesByDate(images) {
  const groups = {}
  for (const img of images) {
    const d = new Date(img.createdAt)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!groups[key]) groups[key] = []
    groups[key].push(img)
  }
  return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
}

// 按月份分组图片
export function groupImagesByMonth(images) {
  const groups = {}
  for (const img of images) {
    const d = new Date(img.createdAt)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!groups[key]) groups[key] = []
    groups[key].push(img)
  }
  return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
}

// 旋转图片（用于编辑功能）
export function rotateImage(blob, degrees) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (degrees === 90 || degrees === 270) {
        canvas.width = img.naturalHeight
        canvas.height = img.naturalWidth
      } else {
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
      }
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate((degrees * Math.PI) / 180)
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2)
      canvas.toBlob(
        (result) => {
          URL.revokeObjectURL(url)
          result ? resolve(result) : reject(new Error('旋转失败'))
        },
        'image/jpeg',
        0.9,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片加载失败'))
    }
    img.src = url
  })
}

// 裁剪图片
export function cropImage(blob, cropArea) {
  // cropArea: { x, y, width, height } 基于原图坐标
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = cropArea.width
      canvas.height = cropArea.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(
        img,
        cropArea.x,
        cropArea.y,
        cropArea.width,
        cropArea.height,
        0,
        0,
        cropArea.width,
        cropArea.height,
      )
      canvas.toBlob(
        (result) => {
          URL.revokeObjectURL(url)
          result ? resolve(result) : reject(new Error('裁剪失败'))
        },
        'image/jpeg',
        0.9,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片加载失败'))
    }
    img.src = url
  })
}

// 调整图片大小
export function resizeImage(blob, maxWidth, maxHeight) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      const ratio = Math.min(maxWidth / width, maxHeight / height, 1)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (result) => {
          URL.revokeObjectURL(url)
          result ? resolve(result) : reject(new Error('调整大小失败'))
        },
        'image/jpeg',
        0.9,
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片加载失败'))
    }
    img.src = url
  })
}

// 下载 Blob
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
