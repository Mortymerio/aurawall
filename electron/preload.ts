import { contextBridge, ipcRenderer } from 'electron'

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
  getMonitors: () => ipcRenderer.invoke('get-monitors'),
  setWallpaper: (imagePath: string, monitorIndex: number, fitMode?: string) => ipcRenderer.invoke('set-wallpaper', imagePath, monitorIndex, fitMode),
  triggerMonitorRefresh: (monitorIndex: number) => ipcRenderer.invoke('trigger-monitor-refresh', monitorIndex),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: any) => ipcRenderer.invoke('save-settings', settings),
  getHistory: () => ipcRenderer.invoke('get-history'),
  clearHistory: () => ipcRenderer.invoke('clear-history'),
  getAppStats: () => ipcRenderer.invoke('get-app-stats'),
  getFavorites: () => ipcRenderer.invoke('get-favorites'),
  toggleFavorite: (item: any) => ipcRenderer.invoke('toggle-favorite', item),
  selectLocalFolder: () => ipcRenderer.invoke('select-local-folder'),
  selectFolder: () => ipcRenderer.invoke('select-local-folder'),
  windowControl: (action: 'minimize' | 'maximize' | 'close') => ipcRenderer.send('window-control', action),
  
  // Event listeners
  onMainMessage: (callback: (message: string) => void) => {
    ipcRenderer.on('main-process-message', (_event, message) => callback(message))
  },
  onHistoryUpdated: (callback: (history: any[]) => void) => {
    ipcRenderer.on('history-updated', (_event, history) => callback(history))
  },
  onFavoritesUpdated: (callback: (favorites: any[]) => void) => {
    ipcRenderer.on('favorites-updated', (_event, favorites) => callback(favorites))
  },
  onWeatherUpdated: (callback: (weather: any) => void) => {
    ipcRenderer.on('weather-updated', (_event, weather) => callback(weather))
  }
})
