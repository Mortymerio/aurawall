"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electron", {
  getMonitors: () => electron.ipcRenderer.invoke("get-monitors"),
  setWallpaper: (imagePath, monitorIndex, fitMode) => electron.ipcRenderer.invoke("set-wallpaper", imagePath, monitorIndex, fitMode),
  triggerMonitorRefresh: (monitorIndex) => electron.ipcRenderer.invoke("trigger-monitor-refresh", monitorIndex),
  getSettings: () => electron.ipcRenderer.invoke("get-settings"),
  saveSettings: (settings) => electron.ipcRenderer.invoke("save-settings", settings),
  getHistory: () => electron.ipcRenderer.invoke("get-history"),
  clearHistory: () => electron.ipcRenderer.invoke("clear-history"),
  getAppStats: () => electron.ipcRenderer.invoke("get-app-stats"),
  getFavorites: () => electron.ipcRenderer.invoke("get-favorites"),
  toggleFavorite: (item) => electron.ipcRenderer.invoke("toggle-favorite", item),
  selectLocalFolder: () => electron.ipcRenderer.invoke("select-local-folder"),
  selectFolder: () => electron.ipcRenderer.invoke("select-local-folder"),
  windowControl: (action) => electron.ipcRenderer.send("window-control", action),
  // Event listeners
  onMainMessage: (callback) => {
    electron.ipcRenderer.on("main-process-message", (_event, message) => callback(message));
  },
  onHistoryUpdated: (callback) => {
    electron.ipcRenderer.on("history-updated", (_event, history) => callback(history));
  },
  onFavoritesUpdated: (callback) => {
    electron.ipcRenderer.on("favorites-updated", (_event, favorites) => callback(favorites));
  },
  onWeatherUpdated: (callback) => {
    electron.ipcRenderer.on("weather-updated", (_event, weather) => callback(weather));
  }
});
