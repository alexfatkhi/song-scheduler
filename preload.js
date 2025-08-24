const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  selectMusicFile: () => ipcRenderer.invoke('select-music-file'),
  saveSchedule: (schedule) => ipcRenderer.invoke('save-schedule', schedule),
  getSchedules: () => ipcRenderer.invoke('get-schedules'),
  deleteSchedule: (id) => ipcRenderer.invoke('delete-schedule', id),
  playMusic: (filePath) => ipcRenderer.invoke('play-music', filePath),
  stopMusic: () => ipcRenderer.invoke('stop-music'),
  
  // Event listeners for music feedback
  onMusicStarted: (callback) => {
    ipcRenderer.on('music-started', (event, fileName) => callback(fileName));
  },
  onMusicError: (callback) => {
    ipcRenderer.on('music-error', (event, error) => callback(error));
  }
});