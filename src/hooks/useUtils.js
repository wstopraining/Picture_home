import { useState, useEffect, useRef, useCallback } from 'react'

// 懒加载 Hook：使用 IntersectionObserver 判断元素是否进入视口
export function useLazyLoad(options = {}) {
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    // 如果浏览器不支持 IntersectionObserver，直接显示
    if (!('IntersectionObserver' in window)) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(element)
        }
      },
      {
        root: options.root || null,
        rootMargin: options.rootMargin || '200px',
        threshold: options.threshold || 0,
      },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [options.root, options.rootMargin, options.threshold])

  return [ref, isVisible]
}

// Object URL 管理 Hook：自动在卸载时释放内存
export function useObjectUrl(blob) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (!blob) {
      setUrl('')
      return
    }
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [blob])

  return url
}

// 键盘快捷键 Hook
export function useKeyPress(callback, keys = []) {
  const savedCallback = useRef(callback)

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    function handler(e) {
      if (keys.length === 0 || keys.includes(e.key)) {
        savedCallback.current(e)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [keys])

  return
}

// 本地存储 Hook（用于 UI 偏好）
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })

  const setStoredValue = useCallback(
    (newValue) => {
      try {
        setValue((prev) => {
          const val =
            typeof newValue === 'function' ? newValue(prev) : newValue
          window.localStorage.setItem(key, JSON.stringify(val))
          return val
        })
      } catch (e) {
        console.error('localStorage 写入失败:', e)
      }
    },
    [key],
  )

  return [value, setStoredValue]
}
