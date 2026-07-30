import { useState } from 'react'
import { useGallery } from './hooks/useGallery'
import { AdminConsole } from './components/admin/AdminConsole'
import { DisplayMode } from './components/display/DisplayMode'

// 应用根组件
// 在「管理控制台」与「对外展示」两种模式间切换
export default function App() {
  const gallery = useGallery()
  const [mode, setMode] = useState('admin') // admin | display

  if (mode === 'display') {
    return (
      <DisplayMode
        images={gallery.images}
        tags={gallery.tags}
        folders={gallery.folders}
        onExit={() => setMode('admin')}
        onUpdate={gallery.updateImage}
      />
    )
  }

  return (
    <AdminConsole
      gallery={gallery}
      onSwitchToDisplay={() => setMode('display')}
    />
  )
}
