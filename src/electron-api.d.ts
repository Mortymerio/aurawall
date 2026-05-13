export interface IElectronAPI {
  getMonitors: () => Promise<any[]>;
  setWallpaper: (imagePath: string, monitorIndex: number, fitMode?: string) => Promise<boolean>;
  triggerMonitorRefresh: (monitorIndex: number) => Promise<boolean>;
  getSettings: () => Promise<any>;
  saveSettings: (settings: any) => Promise<boolean>;
  getHistory: () => Promise<any[]>;
  clearHistory: () => Promise<boolean>;
  getAppStats: () => Promise<any>;
  getFavorites: () => Promise<any[]>;
  toggleFavorite: (item: any) => Promise<boolean>;
  selectLocalFolder: () => Promise<string | null>;
  selectFolder: () => Promise<string | null>;
  windowControl: (action: 'minimize' | 'maximize' | 'close') => void;
  onMainMessage: (callback: (message: string) => void) => void;
  onHistoryUpdated: (callback: (history: any[]) => void) => void;
  onFavoritesUpdated: (callback: (favorites: any[]) => void) => void;
  onWeatherUpdated: (callback: (weather: any) => void) => void;
}

declare global {
  interface Window {
    electron: IElectronAPI;
  }
}
