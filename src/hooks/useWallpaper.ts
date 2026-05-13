import { useState } from 'react'

export const useWallpaper = () => {
  const [changing, setChanging] = useState<Record<number, boolean>>({})

  const changeWallpaper = async (monitorIndex: number, source?: string) => {
    setChanging(prev => ({ ...prev, [monitorIndex]: true }))
    try {
      if (source) {
        // If a specific source is provided (e.g. from history), use set-wallpaper
        await window.electron.setWallpaper(source, monitorIndex)
      } else {
        // Otherwise, trigger a random refresh for that monitor
        await window.electron.triggerMonitorRefresh(monitorIndex)
      }
      return true
    } catch (error) {
      console.error('Failed to change wallpaper:', error)
      return false
    } finally {
      setChanging(prev => ({ ...prev, [monitorIndex]: false }))
    }
  }

  return { changeWallpaper, changing }
}
