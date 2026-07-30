import { useState, useRef, useEffect, useCallback } from 'react'
import { Modal } from '../common/Modal'
import { Icon } from '../common/Icon'
import {
  rotateImage,
  cropImage,
  resizeImage,
  generateThumbnail,
  downloadBlob,
  formatBytes,
} from '../../utils/imageUtils'

// 图片编辑器：旋转、裁剪、调整大小
// 所有操作均在客户端通过 canvas 完成
export function ImageEditor({ open, image, onClose, onSave }) {
  const [currentBlob, setCurrentBlob] = useState(null)
  const [rotation, setRotation] = useState(0)
  const [mode, setMode] = useState('rotate') // rotate | crop | resize
  const [busy, setBusy] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [crop, setCrop] = useState(null)
  const [resizeWidth, setResizeWidth] = useState(0)
  const [resizeHeight, setResizeHeight] = useState(0)
  const [keepAspect, setKeepAspect] = useState(true)
  const aspectRef = useRef(1)
  const imgRef = useRef(null)
  const cropRef = useRef(null)
  const dragStart = useRef(null)

  // 初始化
  useEffect(() => {
    if (open && image) {
      setCurrentBlob(image.blob)
      setRotation(0)
      setMode('rotate')
      setCrop(null)
      setResizeWidth(image.width || 0)
      setResizeHeight(image.height || 0)
      aspectRef.current = (image.width || 1) / (image.height || 1)
    }
  }, [open, image])

  // 预览 URL
  useEffect(() => {
    if (!currentBlob) {
      setPreviewUrl('')
      return
    }
    const url = URL.createObjectURL(currentBlob)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [currentBlob])

  // 旋转操作
  const handleRotate = useCallback(async (degrees) => {
    if (!currentBlob) return
    setBusy(true)
    try {
      const rotated = await rotateImage(currentBlob, degrees)
      setCurrentBlob(rotated)
      setRotation((r) => (r + degrees) % 360)
      // 旋转后交换宽高
      setResizeWidth((w) => {
        const newH = w
        setResizeHeight(newH)
        return newH
      })
    } catch (e) {
      alert('旋转失败：' + e.message)
    } finally {
      setBusy(false)
    }
  }, [currentBlob])

  // 裁剪框拖拽逻辑
  const initCropDrag = (e) => {
    if (mode !== 'crop' || !imgRef.current) return
    const rect = imgRef.current.getBoundingClientRect()
    const startX = e.clientX - rect.left
    const startY = e.clientY - rect.top
    dragStart.current = { startX, startY }
    setCrop({ x: startX, y: startY, width: 0, height: 0 })
    const onMove = (ev) => {
      const x = ev.clientX - rect.left
      const y = ev.clientY - rect.top
      setCrop({
        x: Math.min(dragStart.current.startX, x),
        y: Math.min(dragStart.current.startY, y),
        width: Math.abs(x - dragStart.current.startX),
        height: Math.abs(y - dragStart.current.startY),
      })
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  // 执行裁剪
  const handleApplyCrop = async () => {
    if (!crop || !imgRef.current || !image) return
    setBusy(true)
    try {
      const rect = imgRef.current.getBoundingClientRect()
      const scaleX = (image.width || rect.width) / rect.width
      const scaleY = (image.height || rect.height) / rect.height
      const realCrop = {
        x: crop.x * scaleX,
        y: crop.y * scaleY,
        width: crop.width * scaleX,
        height: crop.height * scaleY,
      }
      const cropped = await cropImage(currentBlob, realCrop)
      setCurrentBlob(cropped)
      setResizeWidth(Math.round(realCrop.width))
      setResizeHeight(Math.round(realCrop.height))
      aspectRef.current = realCrop.width / realCrop.height
      setCrop(null)
      setMode('rotate')
    } catch (e) {
      alert('裁剪失败：' + e.message)
    } finally {
      setBusy(false)
    }
  }

  // 执行调整大小
  const handleApplyResize = async () => {
    if (!currentBlob) return
    setBusy(true)
    try {
      const resized = await resizeImage(currentBlob, resizeWidth, resizeHeight)
      setCurrentBlob(resized)
    } catch (e) {
      alert('调整大小失败：' + e.message)
    } finally {
      setBusy(false)
    }
  }

  // 调整宽度时保持比例
  const handleWidthChange = (w) => {
    setResizeWidth(w)
    if (keepAspect) {
      setResizeHeight(Math.round(w / aspectRef.current))
    }
  }
  const handleHeightChange = (h) => {
    setResizeHeight(h)
    if (keepAspect) {
      setResizeWidth(Math.round(h * aspectRef.current))
    }
  }

  // 保存
  const handleSave = async () => {
    if (!currentBlob || !image) return
    setBusy(true)
    try {
      const thumbnail = await generateThumbnail(currentBlob, 320)
      // 获取新尺寸
      const dims = await new Promise((resolve) => {
        const img = new Image()
        img.onload = () =>
          resolve({
            width: img.naturalWidth,
            height: img.naturalHeight,
          })
        img.src = URL.createObjectURL(currentBlob)
      })
      await onSave({
        id: image.id,
        changes: {
          blob: currentBlob,
          thumbnail,
          size: currentBlob.size,
          width: dims.width,
          height: dims.height,
        },
      })
      onClose()
    } catch (e) {
      alert('保存失败：' + e.message)
    } finally {
      setBusy(false)
    }
  }

  if (!image) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`编辑图片 - ${image.name}`}
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        {/* 模式切换 */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 pb-3">
          <ModeButton
            active={mode === 'rotate'}
            onClick={() => setMode('rotate')}
            icon="rotate"
            label="旋转"
          />
          <ModeButton
            active={mode === 'crop'}
            onClick={() => setMode('crop')}
            icon="crop"
            label="裁剪"
          />
          <ModeButton
            active={mode === 'resize'}
            onClick={() => setMode('resize')}
            icon="maximize"
            label="调整大小"
          />
        </div>

        {/* 预览区 */}
        <div className="relative bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center min-h-[300px] max-h-[50vh]">
          {busy && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10">
              <div className="w-10 h-10 border-3 border-white/30 border-t-white rounded-full animate-spin" />
            </div>
          )}
          <img
            ref={imgRef}
            src={previewUrl}
            alt="preview"
            className="max-w-full max-h-[50vh] object-contain select-none"
            style={{ transform: `rotate(${rotation}deg)` }}
            onMouseDown={initCropDrag}
            draggable={false}
          />
          {/* 裁剪框 */}
          {mode === 'crop' && crop && crop.width > 5 && (
            <div
              className="absolute border-2 border-brand-400 bg-brand-400/20 pointer-events-none"
              style={{
                left: `${crop.x}px`,
                top: `${crop.y}px`,
                width: `${crop.width}px`,
                height: `${crop.height}px`,
              }}
            />
          )}
          {mode === 'crop' && !crop && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <p className="text-white/60 text-sm bg-black/40 px-3 py-1 rounded">
                在图片上拖拽以选择裁剪区域
              </p>
            </div>
          )}
        </div>

        {/* 操作面板 */}
        <div className="flex flex-wrap items-center gap-3">
          {mode === 'rotate' && (
            <>
              <button
                onClick={() => handleRotate(-90)}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200 disabled:opacity-50"
              >
                <Icon name="rotate" size={16} className="scale-x-[-1]" />
                左转 90°
              </button>
              <button
                onClick={() => handleRotate(90)}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200 disabled:opacity-50"
              >
                <Icon name="rotate" size={16} />
                右转 90°
              </button>
            </>
          )}

          {mode === 'crop' && (
            <>
              <button
                onClick={() => setCrop(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200"
              >
                重置选区
              </button>
              <button
                onClick={handleApplyCrop}
                disabled={busy || !crop || crop.width < 10}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg text-sm"
              >
                应用裁剪
              </button>
            </>
          )}

          {mode === 'resize' && (
            <>
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-600 dark:text-slate-300">
                  宽
                </label>
                <input
                  type="number"
                  value={resizeWidth}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="w-24 px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 rounded-lg text-slate-700 dark:text-slate-200"
                />
                <span className="text-slate-400">px</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-600 dark:text-slate-300">
                  高
                </label>
                <input
                  type="number"
                  value={resizeHeight}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="w-24 px-2 py-1.5 text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 rounded-lg text-slate-700 dark:text-slate-200"
                />
                <span className="text-slate-400">px</span>
              </div>
              <label className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepAspect}
                  onChange={(e) => setKeepAspect(e.target.checked)}
                  className="rounded"
                />
                保持比例
              </label>
              <button
                onClick={handleApplyResize}
                disabled={busy}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg text-sm"
              >
                应用
              </button>
            </>
          )}

          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs text-slate-400">
              当前大小 {formatBytes(currentBlob?.size || 0)}
            </span>
            <button
              onClick={() => currentBlob && downloadBlob(currentBlob, image.name)}
              className="px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              下载
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={busy}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-lg text-sm"
            >
              保存修改
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

function ModeButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        active
          ? 'bg-brand-600 text-white'
          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
      }`}
    >
      <Icon name={icon} size={16} />
      {label}
    </button>
  )
}
