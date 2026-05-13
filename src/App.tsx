import React, { useState, useEffect } from 'react'
import { 
  Monitor, 
  Image as ImageIcon, 
  Settings, 
  History, 
  Plus, 
  X, 
  Minimize2, 
  Square, 
  Power,
  ChevronRight,
  Globe,
  HardDrive,
  RefreshCw,
  Layers,
  LayoutDashboard,
  Clock,
  Sparkles,
  Camera,
  Rocket,
  Sun
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from './utils/cn'
import { useWallpaper } from './hooks/useWallpaper'

const SOURCES = [
  { id: 'unsplash', name: 'Unsplash', icon: <Camera size={18} />, description: 'World-class photography', color: '#0ea5e9' },
  { id: 'wallhaven', name: 'Wallhaven', icon: <ImageIcon size={18} />, description: 'Professional wallpapers', color: '#8b5cf6' },
  { id: 'pexels', name: 'Random Arts', icon: <Sparkles size={18} />, description: 'Curated high-res discovery', color: '#10b981' },
  { id: 'nasa', name: 'NASA Space', icon: <Rocket size={18} />, description: 'Deep space & cosmos', color: '#ef4444' },
  { id: 'bing', name: 'Bing Daily', icon: <Sun size={18} />, description: 'Daily world landscapes', color: '#f59e0b' },
  { id: 'local', name: 'Local Library', icon: <HardDrive size={18} />, description: 'Your personal collection', color: '#6366f1' },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('monitors')
  const [selectedSource, setSelectedSource] = useState<string | null>(null)
  const [monitors, setMonitors] = useState<any[]>([])
  const [weather, setWeather] = useState<any>({ condition: 'loading...', temp: '--' })
  const [history, setHistory] = useState<any[]>([])
  const [favorites, setFavorites] = useState<any[]>([])
  const [historySubTab, setHistorySubTab] = useState<'recent' | 'favorites'>('recent')
  const [settings, setSettings] = useState<any>({
    intervalMinutes: 30,
    autoRotate: true,
    autoLaunch: false,
    dynamicMode: true,
    gamingMode: true,
    localFolderPath: '',
    activeSources: ['unsplash'],
    monitorSettings: {}
  })
  const [appStats, setAppStats] = useState<any>({ cacheSizeMB: '0.0', remainingSeconds: 0, totalIntervalSeconds: 1800, swapsCount: 0 })
  const { changeWallpaper, changing } = useWallpaper()

  useEffect(() => {
    window.electron.getMonitors().then(setMonitors)
    window.electron.getSettings().then(setSettings)
    window.electron.getHistory().then(setHistory)
    window.electron.getFavorites().then(setFavorites)

    // Poll stats
    const statsInterval = setInterval(() => {
      window.electron.getAppStats().then(setAppStats)
    }, 1000)

    window.electron.onHistoryUpdated((newHistory) => {
      setHistory(newHistory)
    })
    window.electron.onFavoritesUpdated((newFavorites) => {
      setFavorites(newFavorites)
    })
    window.electron.onWeatherUpdated((newWeather) => {
      setWeather(newWeather)
    })

    return () => clearInterval(statsInterval)
  }, [])

  const updateSetting = (key: string, value: any) => {
    const newSettings = { ...settings, [key]: value }
    setSettings(newSettings)
    window.electron.saveSettings(newSettings)
  }

  const handleWindowAction = (action: 'minimize' | 'maximize' | 'close') => {
    window.electron.windowControl(action)
  }

  return (
    <div className="flex w-full h-full p-4 gap-4 bg-transparent overflow-hidden">
      {/* Sidebar Flotante */}
      <motion.nav 
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-20 lg:w-64 glass-panel flex flex-col items-center lg:items-stretch py-8 px-4 gap-10"
      >
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 bg-gradient-to-br from-sky-400 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Layers size={22} className="text-white" />
          </div>
          <div className="hidden lg:block">
            <h1 className="font-bold text-lg leading-none">AuraWall</h1>
            <span className="text-[10px] text-sky-400 font-bold tracking-widest uppercase">Premium Edition</span>
          </div>
        </div>

        <div className="flex flex-col gap-1 w-full">
          <SidebarItem active={activeTab === 'monitors'} onClick={() => setActiveTab('monitors')} icon={<LayoutDashboard size={20} />} label="Dashboard" />
          <SidebarItem active={activeTab === 'sources'} onClick={() => setActiveTab('sources')} icon={<Globe size={20} />} label="Library" />
          <SidebarItem active={activeTab === 'history'} onClick={() => setActiveTab('history')} icon={<History size={20} />} label="Chronology" />
          <SidebarItem active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} icon={<Settings size={20} />} label="Preferences" />
        </div>

        <div className="mt-auto space-y-4">
          <div className="hidden lg:block p-5 rounded-2xl bg-gradient-to-br from-white/[0.03] to-transparent border border-white/5 relative overflow-hidden group">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-sky-500/10 flex items-center justify-center">
                  <Clock size={12} className="text-sky-400" />
                </div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Next Swap</span>
              </div>
              <span className="text-[10px] font-mono text-sky-400 font-bold">
                {Math.floor(appStats.remainingSeconds / 60)}:{(appStats.remainingSeconds % 60).toString().padStart(2, '0')}
              </span>
            </div>
            
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden relative">
              <motion.div 
                initial={false}
                animate={{ width: `${(1 - appStats.remainingSeconds / appStats.totalIntervalSeconds) * 100}%` }}
                className="h-full bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 relative z-10" 
              />
              {/* Shimmer effect */}
              <motion.div 
                animate={{ x: ['-100%', '100%'] }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                className="absolute inset-0 z-20 bg-gradient-to-r from-transparent via-white/10 to-transparent w-1/2"
              />
            </div>
            
            <div className="mt-3 flex justify-between items-center">
              <span className="text-[9px] text-zinc-600 font-bold uppercase">Automated Switch</span>
              <div className="flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-sky-500 animate-pulse" />
                <span className="text-[9px] text-sky-500/80 font-bold">Active</span>
              </div>
            </div>
          </div>
          
          {/* Compact Session Intelligence */}
          <div className="glass-panel p-4 mb-2 border-dashed border-sky-500/10 group relative overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={12} className="text-sky-400" />
              <h3 className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">Session Intelligence</h3>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <span className="text-[9px] font-bold text-zinc-600 uppercase">Total Swaps</span>
                <p className="text-xl font-black text-white leading-none">{appStats.swapsCount}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/5">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-bold text-zinc-600 uppercase block">Storage</span>
                  <p className="text-[10px] font-bold text-zinc-300">{appStats.cacheSizeMB}MB</p>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[8px] font-bold text-zinc-600 uppercase block">Engine</span>
                  <p className="text-[10px] font-bold text-emerald-500">Live <span className="animate-pulse">●</span></p>
                </div>
              </div>
            </div>
          </div>
          
          <SidebarItem 
            icon={<Power size={20} />} 
            label="Quit App" 
            onClick={() => handleWindowAction('close')}
            className="text-red-400/70 hover:text-red-400 hover:bg-red-400/5"
          />
        </div>
      </motion.nav>

      {/* Main Area */}
      <div className="flex-1 flex flex-col gap-4 overflow-hidden">
        {/* TitleBar & Search */}
        <header className="h-16 flex justify-between items-center px-4 titlebar">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-bold tracking-tight">
              {activeTab === 'monitors' && "Control Center"}
              {activeTab === 'sources' && "Image Repositories"}
              {activeTab === 'history' && "Recent Archives"}
              {activeTab === 'settings' && "Global Config"}
            </h2>
          </div>
          
          <div className="flex gap-2">
            <button onClick={() => handleWindowAction('minimize')} className="w-8 h-8 flex items-center justify-center hover:bg-white/5 rounded-lg transition-colors">
              <Minimize2 size={16} className="text-zinc-500" />
            </button>
            <button onClick={() => handleWindowAction('close')} className="w-8 h-8 flex items-center justify-center hover:bg-red-500/20 group rounded-lg transition-colors">
              <X size={16} className="text-zinc-500 group-hover:text-red-400" />
            </button>
          </div>
        </header>

        {/* Content Bento Grid */}
        <main className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <AnimatePresence mode="wait">
            {activeTab === 'monitors' && (
              <motion.div 
                key="monitors"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 xl:grid-cols-2 gap-6"
              >
                {monitors && monitors.length > 0 ? monitors.map((m, i) => {
                  const currentWall = (history || []).find(h => h.monitorIndex === i)
                  return (
                    <MonitorWidget 
                      key={m.id || i} 
                      index={i} 
                      isVertical={m.isVertical}
                      isChanging={changing && (changing as any)[i]}
                      currentWallpaper={currentWall?.url}
                      onChange={() => changeWallpaper(i)}
                      monitorFit={(settings.monitorSettings[i] && !Array.isArray(settings.monitorSettings[i])) ? settings.monitorSettings[i].fitMode : 'fill'}
                      monitorIsUltra={(settings.monitorSettings[i] && !Array.isArray(settings.monitorSettings[i])) ? !!settings.monitorSettings[i].isUltraWide : false}
                      monitorSources={(settings.monitorSettings[i] && !Array.isArray(settings.monitorSettings[i])) 
                        ? settings.monitorSettings[i].sources 
                        : (Array.isArray(settings.monitorSettings[i]) ? settings.monitorSettings[i] : settings.activeSources)}
                      onUpdateFit={(fit: string) => {
                        const current = settings.monitorSettings[i]
                        const sources = (current && !Array.isArray(current)) ? current.sources : (Array.isArray(current) ? current : settings.activeSources)
                        const isUltraWide = (current && !Array.isArray(current)) ? !!current.isUltraWide : false
                        const newMonitorSettings = { ...settings.monitorSettings, [i]: { sources, fitMode: fit, isUltraWide } }
                        updateSetting('monitorSettings', newMonitorSettings)
                        if (currentWall?.url) changeWallpaper(i, currentWall.url); else changeWallpaper(i)
                      }}
                      onUpdateUltra={(ultra: boolean) => {
                        const current = settings.monitorSettings[i]
                        const sources = (current && !Array.isArray(current)) ? current.sources : (Array.isArray(current) ? current : settings.activeSources)
                        const fitMode = (current && !Array.isArray(current)) ? current.fitMode : 'fill'
                        const newMonitorSettings = { ...settings.monitorSettings, [i]: { sources, fitMode, isUltraWide: ultra } }
                        updateSetting('monitorSettings', newMonitorSettings)
                        if (currentWall?.url) changeWallpaper(i, currentWall.url); else changeWallpaper(i)
                      }}
                      onUpdateSources={(sources: string[]) => {
                        const current = settings.monitorSettings[i]
                        const fitMode = (current && !Array.isArray(current)) ? current.fitMode : 'fill'
                        const isUltraWide = (current && !Array.isArray(current)) ? !!current.isUltraWide : false
                        const newMonitorSettings = { ...settings.monitorSettings, [i]: { sources, fitMode, isUltraWide } }
                        updateSetting('monitorSettings', newMonitorSettings)
                      }}
                    />
                  )
                }) : (
                  <div className="col-span-full py-20 text-center glass-panel border-dashed border-white/5">
                    <Monitor size={48} className="mx-auto mb-4 text-zinc-700" />
                    <p className="text-zinc-500 font-medium">Detecting displays...</p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'sources' && !selectedSource && (
              <motion.div 
                key="sources-list"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {SOURCES.map(source => (
                  <SourceCard 
                    key={source.id} 
                    {...source} 
                    isActive={settings.activeSources.includes(source.id)}
                    onToggle={() => {
                      const newSources = settings.activeSources.includes(source.id)
                        ? settings.activeSources.filter((id: string) => id !== source.id)
                        : [...settings.activeSources, source.id]
                      updateSetting('activeSources', newSources)
                    }}
                    onConfig={() => setSelectedSource(source.id)}
                  />
                ))}
              </motion.div>
            )}

            {activeTab === 'sources' && selectedSource && (
              <motion.div 
                key="source-config-modal"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="glass-panel p-8 max-w-2xl space-y-8"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold flex items-center gap-3">
                    {SOURCES.find(s => s.id === selectedSource)?.icon}
                    {SOURCES.find(s => s.id === selectedSource)?.name} Setup
                  </h3>
                  <button onClick={() => setSelectedSource(null)} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
                    <X size={20} />
                  </button>
                </div>

                {selectedSource === 'wallhaven' ? (
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Search Keywords</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Cyberpunk, Nature, Minimal..."
                        className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 focus:border-sky-500/50 outline-none transition-all"
                        value={settings.wallhaven_query || ''}
                        onChange={(e) => updateSetting('wallhaven_query', e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      {['General', 'Anime', 'People'].map((label, idx) => (
                        <CategoryToggle 
                          key={label}
                          label={label} 
                          active={settings.wallhaven_categories?.[idx] === '1'} 
                          onClick={() => {
                            const cats = settings.wallhaven_categories || '111'
                            const next = cats[idx] === '1' ? '0' : '1'
                            let newCats = cats.split('')
                            newCats[idx] = next
                            updateSetting('wallhaven_categories', newCats.join(''))
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ) : selectedSource === 'local' ? (
                  <div className="space-y-6">
                    <div className="p-10 rounded-2xl bg-white/5 border border-dashed border-white/10 text-center space-y-4">
                      <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                        <HardDrive size={32} />
                      </div>
                      <div>
                        <h4 className="font-bold">Select Local Folder</h4>
                        <p className="text-sm text-zinc-500 truncate max-w-xs mx-auto">
                          {settings.localFolderPath || "No folder selected"}
                        </p>
                      </div>
                      <button 
                        onClick={() => {
                          window.electron.selectFolder().then((path: string | null) => {
                            if (path) updateSetting('localFolderPath', path)
                          })
                        }}
                        className="btn-primary mx-auto"
                      >
                        Browse Folder
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="p-12 rounded-2xl bg-white/5 border border-white/5 text-center space-y-6">
                      <div className="w-20 h-20 bg-sky-500/10 text-sky-500 rounded-full flex items-center justify-center mx-auto animate-pulse">
                        <Sparkles size={40} />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold">Intelligent Discovery</h4>
                        <p className="text-sm text-zinc-500 max-w-xs mx-auto">
                          This source is fully automated and uses our advanced cloud engine to fetch the best content for your setup.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <button 
                  onClick={() => setSelectedSource(null)}
                  className="btn-primary w-full"
                >
                  Save & Return
                </button>
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div 
                key="history"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setHistorySubTab('recent')}
                      className={cn(
                        "text-xl font-bold transition-all",
                        historySubTab === 'recent' ? "text-white" : "text-zinc-600 hover:text-zinc-400"
                      )}
                    >
                      Recent Archives
                    </button>
                    <button 
                      onClick={() => setHistorySubTab('favorites')}
                      className={cn(
                        "text-xl font-bold flex items-center gap-2 transition-all",
                        historySubTab === 'favorites' ? "text-sky-400" : "text-zinc-600 hover:text-zinc-400"
                      )}
                    >
                      The Vault
                      <div className="px-1.5 py-0.5 rounded-md bg-sky-500/10 text-[10px] font-black">{favorites.length}</div>
                    </button>
                  </div>
                  {historySubTab === 'recent' && (
                    <button 
                      onClick={() => {
                        window.electron.clearHistory().then(() => setHistory([]))
                      }}
                      className="text-xs font-bold text-red-400 hover:text-red-300 transition-colors"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {(historySubTab === 'recent' ? history : favorites).map((item, idx) => (
                    <HistoryItem 
                      key={item.timestamp + idx} 
                      item={item} 
                      onReapply={() => changeWallpaper(item.monitorIndex, item.url)}
                      onToggleFavorite={() => window.electron.toggleFavorite(item)}
                    />
                  ))}
                  {(historySubTab === 'recent' ? history : favorites).length === 0 && (
                    <div className="col-span-full py-20 text-center glass-panel border-dashed border-white/5">
                      <Sparkles size={48} className="mx-auto mb-4 text-zinc-700" />
                      <p className="text-zinc-500 font-medium">Nothing here yet.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-2xl space-y-8"
              >
                <section className="glass-panel p-8 space-y-6">
                  <h3 className="text-xl font-bold flex items-center gap-3">
                    <Clock className="text-sky-400" />
                    Automation Engine
                  </h3>
                  
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div>
                      <h4 className="font-bold">Automatic Rotation</h4>
                      <p className="text-xs text-zinc-500">Enable or disable background cycling.</p>
                    </div>
                    <button 
                      onClick={() => updateSetting('autoRotate', !settings.autoRotate)}
                      className={cn(
                        "w-12 h-6 rounded-full transition-all relative",
                        settings.autoRotate ? "bg-sky-500" : "bg-zinc-700"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                        settings.autoRotate ? "right-1" : "left-1"
                      )} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div>
                      <h4 className="font-bold">Launch at Startup</h4>
                      <p className="text-xs text-zinc-500">Open AuraWall when you start Windows.</p>
                    </div>
                    <button 
                      onClick={() => updateSetting('autoLaunch', !settings.autoLaunch)}
                      className={cn(
                        "w-12 h-6 rounded-full transition-all relative",
                        settings.autoLaunch ? "bg-emerald-500" : "bg-zinc-700"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                        settings.autoLaunch ? "right-1" : "left-1"
                      )} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div>
                      <h4 className="font-bold">Dynamic Atmosphere</h4>
                      <p className="text-xs text-zinc-500">Sync wallpapers with the current time of day.</p>
                    </div>
                    <button 
                      onClick={() => updateSetting('dynamicMode', !settings.dynamicMode)}
                      className={cn(
                        "w-12 h-6 rounded-full transition-all relative",
                        settings.dynamicMode ? "bg-indigo-500" : "bg-zinc-700"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                        settings.dynamicMode ? "right-1" : "left-1"
                      )} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div>
                      <h4 className="font-bold">Gaming Intelligence</h4>
                      <p className="text-xs text-zinc-500">Pause rotation when fullscreen apps are active.</p>
                    </div>
                    <button 
                      onClick={() => updateSetting('gamingMode', !settings.gamingMode)}
                      className={cn(
                        "w-12 h-6 rounded-full transition-all relative",
                        settings.gamingMode ? "bg-amber-500" : "bg-zinc-700"
                      )}
                    >
                      <div className={cn(
                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                        settings.gamingMode ? "right-1" : "left-1"
                      )} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-end">
                      <h4 className="font-bold text-sm">Interval Frequency</h4>
                      <span className="text-sky-400 font-bold text-lg">{settings.intervalMinutes} min</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="1440" 
                      value={settings.intervalMinutes}
                      onChange={(e) => updateSetting('intervalMinutes', parseInt(e.target.value))}
                      className="w-full h-2 bg-white/5 rounded-lg appearance-none cursor-pointer accent-sky-500"
                    />
                    <div className="flex justify-between text-[10px] text-zinc-600 font-bold uppercase">
                      <span>1 min</span>
                      <span>24 hours</span>
                    </div>
                  </div>
                </section>

                <section className="glass-panel p-8 space-y-6">
                  <h3 className="text-xl font-bold flex items-center gap-3">
                    <Sparkles className="text-sky-400" />
                    Experimental
                  </h3>
                  <div className="p-4 rounded-2xl border border-dashed border-sky-500/20 text-center">
                    <p className="text-sm text-zinc-500">More advanced features coming soon (Dynamic transitions, Weather-based walls, etc.)</p>
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

function SidebarItem({ icon, label, active, onClick, className }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "sidebar-item w-full flex items-center gap-4 p-3.5 rounded-xl transition-all group",
        active ? "bg-sky-500/10 text-sky-400" : "text-zinc-500 hover:text-zinc-200 hover:bg-white/5",
        className
      )}
    >
      <div className={cn("transition-transform duration-300 group-hover:scale-110", active && "drop-shadow-[0_0_8px_rgba(56,189,248,0.5)]")}>
        {icon}
      </div>
      <span className="hidden lg:block font-semibold text-sm tracking-wide">{label}</span>
      {active && <motion.div layoutId="nav-pill" className="ml-auto w-1 h-1 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />}
    </button>
  )
}

function MonitorWidget({ index, isVertical, isChanging, currentWallpaper, onChange, monitorSources, onUpdateSources, monitorFit, onUpdateFit, monitorIsUltra, onUpdateUltra }: any) {
  const [showSettings, setShowSettings] = useState(false)
  
  const fitModes = [
    { id: 'fill', label: 'Fill', desc: 'Cover screen' },
    { id: 'fit', label: 'Fit', desc: 'See full image' },
    { id: 'stretch', label: 'Stretch', desc: 'Force full size' },
    { id: 'center', label: 'Center', desc: 'Actual size' }
  ]

  return (
    <div className="glass-panel p-8 group transition-all hover:border-sky-500/20">
      <div className="flex justify-between items-start mb-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 flex items-center justify-center text-sky-400">
            <Monitor size={24} />
          </div>
          <div>
            <h3 className="font-bold text-xl">Display {index + 1}</h3>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                {isVertical ? 'Portrait' : 'Landscape'} • Index {index}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
              showSettings ? "bg-sky-500 text-white" : "bg-white/5 text-zinc-400 hover:bg-white/10"
            )}
          >
            <Layers size={18} />
          </button>
          <button 
            onClick={onChange}
            className="w-10 h-10 rounded-xl bg-white/5 text-zinc-400 hover:bg-white/10 flex items-center justify-center transition-all"
          >
            <RefreshCw size={18} className={cn(isChanging && "animate-spin")} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-6 space-y-6"
          >
            {/* Fit Modes */}
            <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Display Mode</h4>
                <button 
                  onClick={() => onUpdateUltra(!monitorIsUltra)}
                  className={cn(
                    "flex items-center gap-2 px-2 py-1 rounded-lg transition-all border",
                    monitorIsUltra ? "bg-sky-500/20 border-sky-500/50 text-sky-400" : "bg-white/5 border-white/5 text-zinc-600"
                  )}
                >
                  <span className="text-[8px] font-bold uppercase tracking-tighter">UltraWide Mode</span>
                  <div className={cn("w-1.5 h-1.5 rounded-full", monitorIsUltra ? "bg-sky-400 animate-pulse" : "bg-zinc-700")} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {fitModes.map(mode => (
                  <button
                    key={mode.id}
                    onClick={() => onUpdateFit(mode.id)}
                    className={cn(
                      "flex flex-col items-start p-3 rounded-xl transition-all border text-left",
                      monitorFit === mode.id 
                        ? "bg-sky-500/20 border-sky-500/50" 
                        : "bg-white/5 border-white/5 hover:border-white/10"
                    )}
                  >
                    <span className={cn("text-xs font-bold", monitorFit === mode.id ? "text-sky-400" : "text-zinc-300")}>{mode.label}</span>
                    <span className="text-[9px] text-zinc-500">{mode.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Repositories */}
            <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-3">
              <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Targeted Repositories</h4>
              <div className="flex flex-wrap gap-2">
                {SOURCES.map(source => {
                  const isActive = monitorSources.includes(source.id)
                  return (
                    <button
                      key={source.id}
                      onClick={() => {
                        const newSources = isActive
                          ? monitorSources.filter((id: string) => id !== source.id)
                          : [...monitorSources, source.id]
                        onUpdateSources(newSources)
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border",
                        isActive 
                          ? "bg-sky-500/20 border-sky-500/50 text-sky-400" 
                          : "bg-white/5 border-white/5 text-zinc-600 hover:text-zinc-400"
                      )}
                    >
                      {source.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={cn(
        "relative rounded-2xl overflow-hidden border border-white/10 group-hover:border-sky-500/30 transition-all shadow-2xl mx-auto",
        isVertical ? "aspect-[9/16] max-w-[240px]" : "aspect-video"
      )}>
        <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px] z-0" />
        
        {isChanging && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md">
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}>
              <RefreshCw size={40} className="text-sky-400" />
            </motion.div>
            <span className="text-[10px] font-bold text-sky-400 mt-4 tracking-[0.2em] uppercase">Updating...</span>
          </div>
        )}

        <div className="absolute bottom-0 left-0 w-full p-5 z-10 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-1.5 py-0.5 rounded-md bg-sky-500/20 text-[9px] font-black text-sky-400 uppercase">
                  {currentWallpaper?.includes('wallhaven') ? 'Wallhaven' : 'Unsplash'}
                </span>
                <span className="text-[10px] text-zinc-400 font-medium">Auto-Curated</span>
              </div>
              <h4 className="font-bold text-sm truncate w-48">Atmospheric Composition</h4>
            </div>
          </div>
        </div>

        {/* Abstract Background Mock */}
        <div className="w-full h-full bg-gradient-to-br from-indigo-900/20 to-sky-900/20 flex items-center justify-center relative">
          {currentWallpaper ? (
            <motion.img 
              key={currentWallpaper}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              src={currentWallpaper} 
              alt="Current Wallpaper" 
              className={cn(
                "absolute inset-0 w-full h-full",
                monitorFit === 'fill' && "object-cover",
                monitorFit === 'fit' && "object-contain",
                monitorFit === 'stretch' && "object-fill",
                monitorFit === 'center' && "object-none"
              )}
            />
          ) : (
            <ImageIcon size={60} className="text-white/5" />
          )}
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <button 
          onClick={onChange}
          className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
        >
          {isChanging ? "Synthesizing..." : "Instant Swap"}
        </button>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className={cn(
            "w-12 h-12 glass-panel border-white/5 flex items-center justify-center transition-colors",
            showSettings ? "bg-sky-500 text-white" : "hover:bg-white/5"
          )}
        >
          <Settings size={18} className={cn(showSettings ? "text-white" : "text-zinc-400")} />
        </button>
      </div>
    </div>
  )
}

function SourceCard({ name, description, icon, color, isActive, onToggle, onConfig }: any) {
  return (
    <div 
      className={cn(
        "glass-panel p-6 group relative overflow-hidden transition-all",
        isActive ? "border-sky-500/50 shadow-[0_0_30px_rgba(56,189,248,0.05)]" : "opacity-60 grayscale"
      )}
    >
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-current opacity-[0.03] blur-3xl group-hover:opacity-[0.08] transition-opacity" style={{ color }} />
      
      <div className="flex justify-between items-start mb-4">
        <div 
          onClick={onToggle}
          className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center transition-transform group-hover:scale-110 cursor-pointer" 
          style={{ color }}
        >
          {icon}
        </div>
        <div className="flex gap-2">
          {isActive && (
            <button 
              onClick={onConfig}
              className="p-2 hover:bg-white/5 rounded-xl transition-colors text-zinc-500 hover:text-white"
            >
              <Settings size={16} />
            </button>
          )}
          <div 
            onClick={onToggle}
            className={cn(
              "flex items-center gap-1.5 px-2 py-1 rounded-lg transition-colors cursor-pointer",
              isActive ? "bg-emerald-500/10 text-emerald-500" : "bg-white/5 text-zinc-500"
            )}
          >
            <div className={cn("w-1.5 h-1.5 rounded-full bg-current", isActive && "animate-pulse")} />
            <span className="text-[9px] font-bold uppercase tracking-widest">{isActive ? "Active" : "Disabled"}</span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-bold text-lg mb-1 group-hover:text-sky-400 transition-colors">{name}</h3>
        <p className="text-xs text-zinc-500 leading-relaxed mb-4">{description}</p>
      </div>

      <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest group-hover:gap-4 transition-all">
        Enter Library <ChevronRight size={14} className="text-sky-400" />
      </div>
    </div>
  )
}

function CategoryToggle({ label, active, onClick }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "px-4 py-3 rounded-xl border font-bold text-xs transition-all",
        active ? "bg-sky-500/10 border-sky-500 text-sky-400" : "bg-white/5 border-white/5 text-zinc-500 hover:border-white/10"
      )}
    >
      {label}
    </button>
  )
}

function HistoryItem({ item, onReapply, onToggleFavorite }: any) {
  const date = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="glass-panel p-2 group cursor-pointer relative overflow-hidden"
    >
      <div className="aspect-[16/10] rounded-xl overflow-hidden mb-2 bg-zinc-900 border border-white/5 relative group/item">
        <img 
          src={item.url} 
          alt="History" 
          className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity"
          loading="lazy"
        />
        
        {/* Central Reapply Button */}
        <div 
          onClick={(e) => {
            e.stopPropagation()
            onReapply(item.url, item.monitorIndex)
          }}
          className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all bg-black/40 backdrop-blur-[2px] z-20"
        >
          <motion.div 
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="w-12 h-12 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-xl shadow-sky-500/20 cursor-pointer"
          >
            <RefreshCw size={20} />
          </motion.div>
        </div>
        
        {/* Star Button */}
        <button 
          onClick={(e) => {
            e.stopPropagation()
            onToggleFavorite()
          }}
          className={cn(
            "absolute top-2 right-2 z-30 p-2 rounded-lg transition-all",
            item.isFavorite ? "bg-sky-500 text-white shadow-lg shadow-sky-500/20 scale-110" : "bg-black/40 text-white/40 hover:text-white"
          )}
        >
          <Sparkles size={14} fill={item.isFavorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="px-1 flex justify-between items-center">
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-tighter">Display {item.monitorIndex + 1}</span>
        <span className="text-[10px] font-bold text-sky-400">{date}</span>
      </div>
    </motion.div>
  )
}
