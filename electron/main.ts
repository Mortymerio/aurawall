import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, net, screen, dialog, protocol } from 'electron'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import { setWallpaper, getMonitorCount } from './wallpaper'
import { pipeline } from 'node:stream'
import { promisify } from 'node:util'
import Store from 'electron-store'

// Register media protocol before app is ready
protocol.registerSchemesAsPrivileged([
  { scheme: 'media', privileges: { bypassCSP: true, secure: true, supportFetchAPI: true, stream: true } }
])

const store = new Store()
const streamPipeline = promisify(pipeline)

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.APP_ROOT = path.join(__dirname, '..')

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null = null
let tray: Tray | null = null
let rotationInterval: NodeJS.Timeout | null = null

// Load settings from store
let intervalMinutes = store.get('intervalMinutes', 30) as number
let lastRotationTime = Date.now()
let autoRotate = store.get('autoRotate', true) as boolean
let autoLaunch = store.get('autoLaunch', false) as boolean
let dynamicMode = store.get('dynamicMode', true) as boolean
let gamingMode = store.get('gamingMode', true) as boolean
let weatherData = { condition: 'clear', temp: 20 }
let activeSources = store.get('activeSources', ['unsplash']) as string[]
let localFolderPath = store.get('localFolderPath', '') as string
let monitorSettings = store.get('monitorSettings', {}) as Record<number, string[]>
let history = store.get('history', []) as any[]
let favorites = store.get('favorites', []) as any[]

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'AuraWall',
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    frame: false, 
    transparent: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    show: false,
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
    // win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }

  win.once('ready-to-show', () => {
    win?.show()
    win?.focus()
  })

  win.on('closed', () => {
    win = null
  })
}

function createTray() {
  const iconPath = path.join(process.env.VITE_PUBLIC, 'icon.png')
  const icon = nativeImage.createFromPath(iconPath)
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon.resize({ width: 16, height: 16 }))
  
  const updateTrayMenu = () => {
    const contextMenu = Menu.buildFromTemplate([
      { label: 'AuraWall Premium', enabled: false },
      { type: 'separator' },
      { label: 'Next Wallpaper (All)', click: rotateAllWallpapers },
      { 
        label: autoRotate ? '⏸ Pause Rotation' : '▶ Resume Rotation', 
        click: () => {
          autoRotate = !autoRotate
          store.set('autoRotate', autoRotate)
          if (autoRotate) startRotation()
          else stopRotation()
          updateTrayMenu()
        } 
      },
      { type: 'separator' },
      { label: 'Open AuraWall', click: () => win?.show() },
      { label: 'Settings', click: () => {
        win?.show()
        win?.webContents.send('nav-to', 'settings')
      }},
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() }
    ])
    tray?.setContextMenu(contextMenu)
  }

  updateTrayMenu()
  tray.setToolTip('AuraWall - Premium Background Switcher')
  
  tray.on('double-click', () => {
    if (win) win.show()
    else createWindow()
  })
}

// IPC Handlers
// IPC Handlers for Settings
ipcMain.handle('select-local-folder', async () => {
  const result = await dialog.showOpenDialog(win!, {
    properties: ['openDirectory']
  })
  if (!result.canceled) {
    localFolderPath = result.filePaths[0]
    store.set('localFolderPath', localFolderPath)
    return localFolderPath
  }
  return null
})

ipcMain.handle('trigger-monitor-refresh', async (_, monitorIndex: number) => {
  await refreshMonitor(monitorIndex)
  return true
})

ipcMain.handle('get-app-stats', async () => {
  const tempDir = path.join(app.getPath('userData'), 'wallpapers')
  let cacheSize = 0
  if (fs.existsSync(tempDir)) {
    const files = fs.readdirSync(tempDir)
    files.forEach(f => {
      const stats = fs.statSync(path.join(tempDir, f))
      cacheSize += stats.size
    })
  }

  const nextRotation = lastRotationTime + (intervalMinutes * 60 * 1000)
  const remainingSeconds = Math.max(0, Math.floor((nextRotation - Date.now()) / 1000))

  return {
    cacheSizeMB: (cacheSize / (1024 * 1024)).toFixed(1),
    remainingSeconds,
    totalIntervalSeconds: intervalMinutes * 60,
    swapsCount: history.length
  }
})

ipcMain.handle('get-settings', () => {
  return {
    intervalMinutes,
    autoRotate,
    autoLaunch,
    dynamicMode,
    gamingMode,
    activeSources,
    monitorSettings,
    localFolderPath
  }
})

ipcMain.handle('save-settings', (_event, newSettings) => {
  if (newSettings.intervalMinutes !== undefined) {
    intervalMinutes = newSettings.intervalMinutes
    store.set('intervalMinutes', intervalMinutes)
  }
  if (newSettings.autoRotate !== undefined) {
    autoRotate = newSettings.autoRotate
    store.set('autoRotate', autoRotate)
    if (autoRotate) startRotation()
    else stopRotation()
  }
  if (newSettings.dynamicMode !== undefined) {
    dynamicMode = newSettings.dynamicMode
    store.set('dynamicMode', dynamicMode)
  }
  if (newSettings.autoLaunch !== undefined) {
    autoLaunch = newSettings.autoLaunch
    store.set('autoLaunch', autoLaunch)
    app.setLoginItemSettings({
      openAtLogin: autoLaunch,
      path: app.getPath('exe')
    })
  }
  if (newSettings.activeSources !== undefined) {
    activeSources = newSettings.activeSources
    store.set('activeSources', activeSources)
  }
  if (newSettings.monitorSettings !== undefined) {
    monitorSettings = newSettings.monitorSettings
    store.set('monitorSettings', monitorSettings)
  }
  return true
})

ipcMain.handle('get-history', () => history)

ipcMain.handle('clear-history', () => {
  history = []
  store.set('history', [])
  return true
})

ipcMain.handle('get-favorites', () => favorites)

ipcMain.handle('toggle-favorite', (_event, item) => {
  const index = favorites.findIndex(f => f.url === item.url)
  if (index > -1) {
    favorites.splice(index, 1)
  } else {
    favorites.unshift({ ...item, isFavorite: true })
  }
  store.set('favorites', favorites)
  
  // Sync back to history items too
  history = history.map(h => h.url === item.url ? { ...h, isFavorite: index === -1 } : h)
  store.set('history', history)
  
  if (win) {
    win.webContents.send('history-updated', history)
    win.webContents.send('favorites-updated', favorites)
  }
  return index === -1 // Returns true if added, false if removed
})

ipcMain.handle('get-monitors', async () => {
  const displays = screen.getAllDisplays().sort((a, b) => a.bounds.x - b.bounds.x)
  return displays.map((d, i) => ({
    index: i,
    id: d.id,
    width: d.bounds.width,
    height: d.bounds.height,
    isVertical: d.bounds.height > d.bounds.width
  }))
})

ipcMain.handle('set-wallpaper', async (_event, source, monitorIndex, fitMode) => {
  try {
    let finalPath = source
    
    if (source.startsWith('http')) {
      const tempDir = path.join(app.getPath('userData'), 'wallpapers')
      if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir)
      
      finalPath = path.join(tempDir, `monitor_${monitorIndex}.jpg`)
      
      const response = await fetch(source)
      if (!response.ok) throw new Error(`Failed to fetch image: ${response.statusText}`)
      const arrayBuffer = await response.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      fs.writeFileSync(finalPath, buffer)
    }

    const monitorConfig = monitorSettings[monitorIndex] as any
    const currentFitMode = (monitorConfig && !Array.isArray(monitorConfig)) ? monitorConfig.fitMode : 'fill'
    const finalFitMode = fitMode || currentFitMode
    await setWallpaper(finalPath, monitorIndex, finalFitMode)
    return true
  } catch (error) {
    console.error('IPC set-wallpaper error:', error)
    throw error
  }
})

ipcMain.on('window-control', (_event, action) => {
  if (!win) return
  switch (action) {
    case 'minimize': win.minimize(); break
    case 'maximize': win.isMaximized() ? win.unmaximize() : win.maximize(); break
    case 'close': win.hide(); break // Hide instead of close to keep app in tray
  }
})

async function fetchWeather() {
  try {
    // Get IP-based location first
    const geoRes = await fetch('https://ipapi.co/json/')
    const geoData: any = await geoRes.json()
    
    if (geoData.latitude && geoData.longitude) {
      const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${geoData.latitude}&longitude=${geoData.longitude}&current_weather=true`)
      const wData: any = await weatherRes.json()
      
      const code = wData.current_weather.weathercode
      let condition = 'clear'
      if (code >= 1 && code <= 3) condition = 'cloudy'
      else if (code >= 45 && code <= 48) condition = 'foggy'
      else if (code >= 51 && code <= 67) condition = 'rainy'
      else if (code >= 71 && code <= 77) condition = 'snowy'
      else if (code >= 80 && code <= 99) condition = 'stormy'
      
      weatherData = { condition, temp: wData.current_weather.temperature }
      if (win) win.webContents.send('weather-updated', weatherData)
    }
  } catch (e) {
    console.error('Weather fetch error:', e)
  }
}

async function fetchFromWallhaven(overrideQuery?: string, orientation?: 'landscape' | 'portrait') {
  try {
    const categories = store.get('wallhaven_categories', '111') as string
    const purity = store.get('wallhaven_purity', '100') as string
    const query = overrideQuery !== undefined ? overrideQuery : (store.get('wallhaven_query', '') as string)
    
    const ratios = orientation === 'portrait' ? '9x16,10x16' : '16x9,16x10'
    const url = `https://wallhaven.cc/api/v1/search?categories=${categories}&purity=${purity}&sorting=random&ratios=${ratios}&q=${encodeURIComponent(query)}`
    
    const response = await fetch(url)
    const data: any = await response.json()
    
    if (data.data && data.data.length > 0) {
      // Pick the first random one from the results
      return data.data[0].path
    }
    return null
  } catch (e) {
    console.error('Wallhaven fetch error:', e)
    return null
  }
}

async function rotateAllWallpapers() {
  lastRotationTime = Date.now()
  // Gaming Mode Check: Skip if a fullscreen app is active
  if (gamingMode) {
    const isFullscreen = await checkFullscreen()
    if (isFullscreen) {
      console.log('Skipping rotation: Fullscreen app detected.')
      return
    }
  }

  const displays = screen.getAllDisplays()
  const hour = new Date().getHours()
  
  if (dynamicMode) await fetchWeather()
  
  for (let i = 0; i < displays.length; i++) {
    await refreshMonitor(i)
  }
}

async function refreshMonitor(monitorIndex: number) {
  const displays = screen.getAllDisplays().sort((a, b) => a.bounds.x - b.bounds.x)
  const display = displays[monitorIndex]
  if (!display) return

  const hour = new Date().getHours()
  let dynamicQuery = ''
  
  if (dynamicMode) {
    const timeContext = hour >= 6 && hour < 9 ? 'sunrise morning' :
                        hour >= 9 && hour < 18 ? 'day nature bright' :
                        hour >= 18 && hour < 21 ? 'sunset golden hour' : 'night stars'
    dynamicQuery = `${timeContext} ${weatherData.condition}`
  }

  const isVertical = display.bounds.height > display.bounds.width
  const orientation = isVertical ? 'portrait' : 'landscape'
  const monitorConfig = monitorSettings[monitorIndex] as any
  const monitorSources = (monitorConfig && !Array.isArray(monitorConfig)) 
    ? monitorConfig.sources 
    : (Array.isArray(monitorConfig) ? monitorConfig : activeSources)
  
  if (!monitorSources || monitorSources.length === 0) return

  const isUltra = (monitorConfig && !Array.isArray(monitorConfig)) ? !!monitorConfig.isUltraWide : false
  const res = isUltra ? '3840x1080' : '1920x1080'
  let imageUrl = `https://source.unsplash.com/random/${res}?${encodeURIComponent(dynamicQuery)}&orientation=${orientation}&sig=${Date.now()}`
  
  const sourceId = monitorSources[Math.floor(Math.random() * monitorSources.length)]
  
  if (sourceId === 'local' && localFolderPath) {
    const files = fs.readdirSync(localFolderPath).filter(f => 
      ['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(f).toLowerCase())
    )
    if (files.length > 0) {
      imageUrl = path.join(localFolderPath, files[Math.floor(Math.random() * files.length)])
    }
  } else if (sourceId === 'wallhaven') {
    const userQuery = store.get('wallhaven_query', '') as string
    const finalQuery = dynamicMode ? `${userQuery} ${dynamicQuery}`.trim() : userQuery
    const wallPath = await fetchFromWallhaven(finalQuery, orientation as 'landscape' | 'portrait')
    if (wallPath) imageUrl = wallPath
  } else if (sourceId === 'nasa') {
    try {
      const nasaRes = await fetch('https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY')
      const data: any = await nasaRes.json()
      if (data.hdurl || data.url) imageUrl = data.hdurl || data.url
    } catch (e) { console.error('NASA fetch failed', e) }
  } else if (sourceId === 'bing') {
    try {
      const bingRes = await fetch('https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=en-US')
      const data: any = await bingRes.json()
      if (data.images && data.images.length > 0) {
        imageUrl = `https://www.bing.com${data.images[0].url}`.replace('1920x1080', '3840x2160')
      }
    } catch (e) { console.error('Bing fetch failed', e) }
  } else if (sourceId === 'pexels') {
    const [w, h] = res.split('x')
    imageUrl = `https://picsum.photos/${w}/${h}?sig=${Date.now()}`
  }
  
  try {
    await setWallpaperFromUrl(imageUrl, monitorIndex)
  } catch (e) {
    console.error('Refresh failed for monitor', monitorIndex, e)
  }
}

async function setWallpaperFromUrl(source: string, monitorIndex: number) {
  let finalPath = source
  if (source.startsWith('http')) {
    const tempDir = path.join(app.getPath('userData'), 'wallpapers')
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir)
    
    // Use unique filename to avoid file locks and cache issues
    const filename = `wall_${monitorIndex}_${Date.now()}.jpg`
    finalPath = path.join(tempDir, filename)
    
    const response = await fetch(source)
    const arrayBuffer = await response.arrayBuffer()
    fs.writeFileSync(finalPath, Buffer.from(arrayBuffer))
  }
  
  // Add to history with media protocol for UI preview
  const previewUrl = finalPath.startsWith('http') 
    ? finalPath 
    : `media:///${finalPath.replace(/\\/g, '/')}`
    
  console.log(`[AuraWall] Applying wallpaper: ${finalPath}`)
  console.log(`[AuraWall] History Preview URL: ${previewUrl}`)

  addToHistory({
    url: previewUrl,
    timestamp: Date.now(),
    monitorIndex
  })

  const monitorConfig = monitorSettings[monitorIndex] as any
  const fitMode = (monitorConfig && !Array.isArray(monitorConfig)) ? monitorConfig.fitMode : 'fill'
  await setWallpaper(finalPath, monitorIndex, fitMode)
}

function addToHistory(item: any) {
  // Prevent duplicate consecutive URLs
  if (history.length > 0 && history[0].url === item.url) return
  
  history.unshift(item)
  if (history.length > 50) history.pop()
  store.set('history', history)
  
  // Send update to renderer if window exists
  if (win) win.webContents.send('history-updated', history)
}

function startRotation() {
  if (rotationInterval) clearInterval(rotationInterval)
  rotationInterval = setInterval(rotateAllWallpapers, intervalMinutes * 60 * 1000)
}

function stopRotation() {
  if (rotationInterval) clearInterval(rotationInterval)
  rotationInterval = null
}

app.whenReady().then(() => {
  // Register the actual protocol handler
  protocol.handle('media', async (request) => {
    console.log(`[Protocol] Request: ${request.url}`)
    try {
      const url = new URL(request.url)
      let decodedPath = decodeURIComponent(url.pathname)
      
      if (process.platform === 'win32' && decodedPath.startsWith('/')) {
        decodedPath = decodedPath.substring(1)
      }
      
      console.log(`[Protocol] Reading file: ${decodedPath}`)
      if (!fs.existsSync(decodedPath)) {
        console.error(`[Protocol] File not found: ${decodedPath}`)
        return new Response(Buffer.alloc(0), { status: 404 })
      }
      const data = await fs.promises.readFile(decodedPath)
      return new Response(data)
    } catch (e) {
      console.error('[Protocol] Error reading file:', e)
      return new Response('Not Found', { status: 404 })
    }
  })

  createWindow()
  createTray()
  startRotation()
})

app.on('window-all-closed', () => {
  // Overriding default behavior to keep app running in tray
  if (process.platform !== 'darwin') {
    // app.quit() 
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

async function checkFullscreen() {
  // Simple check via PowerShell for the foreground window state
  const psScript = `
    Add-Type -AssemblyName System.Windows.Forms
    Add-Type -TypeDefinition @'
      using System;
      using System.Runtime.InteropServices;
      [StructLayout(LayoutKind.Sequential)]
      public struct RECT { public int Left, Top, Right, Bottom; }
      public class User32 {
        [DllImport("user32.dll")]
        public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")]
        public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
      }
'@
    $fg = [User32]::GetForegroundWindow()
    $rect = New-Object RECT
    [User32]::GetWindowRect($fg, [ref]$rect)
    $width = $rect.Right - $rect.Left
    $height = $rect.Bottom - $rect.Top
    
    $screen = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
    if ($width -ge $screen.Width -and $height -ge $screen.Height) { "true" } else { "false" }
  `
  try {
    const { exec } = require('child_process')
    const util = require('util')
    const execAsync = util.promisify(exec)
    const { stdout } = await execAsync(`powershell -Command "${psScript.replace(/"/g, '\\"')}"`)
    return stdout.trim() === 'true'
  } catch {
    return false
  }
}
