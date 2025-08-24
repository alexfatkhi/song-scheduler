const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let mainWindow;
let musicProcess = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1a1a1a',
    show: false
  });

  mainWindow.loadFile('index.html');
  
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (musicProcess) {
    musicProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC handlers for music and scheduling
ipcMain.handle('select-music-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Audio Files', extensions: ['mp3', 'wav', 'flac', 'm4a', 'aac'] }
    ]
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle('save-schedule', async (event, schedule) => {
  const dataPath = path.join(app.getPath('userData'), 'schedules.json');
  
  try {
    let schedules = [];
    if (fs.existsSync(dataPath)) {
      const data = fs.readFileSync(dataPath, 'utf8');
      schedules = JSON.parse(data);
    }
    
    schedule.id = Date.now().toString();
    schedules.push(schedule);
    
    fs.writeFileSync(dataPath, JSON.stringify(schedules, null, 2));
    return schedule;
  } catch (error) {
    console.error('Error saving schedule:', error);
    throw error;
  }
});

ipcMain.handle('get-schedules', async () => {
  const dataPath = path.join(app.getPath('userData'), 'schedules.json');
  
  try {
    if (fs.existsSync(dataPath)) {
      const data = fs.readFileSync(dataPath, 'utf8');
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error('Error loading schedules:', error);
    return [];
  }
});

ipcMain.handle('delete-schedule', async (event, scheduleId) => {
  const dataPath = path.join(app.getPath('userData'), 'schedules.json');
  
  try {
    if (fs.existsSync(dataPath)) {
      const data = fs.readFileSync(dataPath, 'utf8');
      let schedules = JSON.parse(data);
      schedules = schedules.filter(s => s.id !== scheduleId);
      fs.writeFileSync(dataPath, JSON.stringify(schedules, null, 2));
    }
    return true;
  } catch (error) {
    console.error('Error deleting schedule:', error);
    throw error;
  }
});

ipcMain.handle('play-music', async (event, filePath) => {
  try {
    console.log(`\n=== ATTEMPTING TO PLAY MUSIC ===`);
    console.log(`File path: ${filePath}`);
    console.log(`Platform: ${process.platform}`);
    
    if (musicProcess) {
      console.log('Killing existing music process');
      musicProcess.kill();
      musicProcess = null;
    }
    
    // Check if file exists
    if (!fs.existsSync(filePath)) {
      const error = `Music file not found: ${filePath}`;
      console.error(error);
      if (mainWindow) {
        mainWindow.webContents.send('music-error', error);
      }
      throw new Error(error);
    }
    
    console.log(`File exists: ${fs.existsSync(filePath)}`);
    const stats = fs.statSync(filePath);
    console.log(`File size: ${stats.size} bytes`);
    
    // Try different audio players based on platform
    let command, args;
    
    if (process.platform === 'darwin') {
      command = 'afplay';
      args = [filePath];
    } else if (process.platform === 'win32') {
      command = 'powershell';
      args = ['-c', `(New-Object Media.SoundPlayer "${filePath}").PlaySync()`];
    } else {
      // Linux - try multiple players
      const players = ['paplay', 'aplay', 'mpg123', 'ffplay'];
      command = players[0];
      args = [filePath];
    }
    
    console.log(`Using command: ${command} ${args.join(' ')}`);
    
    musicProcess = spawn(command, args, {
      stdio: ['ignore', 'pipe', 'pipe']
    });
    
    console.log(`Music process PID: ${musicProcess.pid}`);
    
    musicProcess.stdout.on('data', (data) => {
      console.log(`Audio player stdout: ${data.toString().trim()}`);
    });
    
    musicProcess.stderr.on('data', (data) => {
      const errorMsg = data.toString().trim();
      console.log(`Audio player stderr: ${errorMsg}`);
      if (mainWindow) {
        mainWindow.webContents.send('music-error', `Player stderr: ${errorMsg}`);
      }
    });
    
    musicProcess.on('error', (error) => {
      console.error('Music process error:', error);
      if (mainWindow) {
        mainWindow.webContents.send('music-error', `Process error: ${error.message}`);
      }
    });
    
    musicProcess.on('close', (code) => {
      console.log(`Audio player process exited with code ${code}`);
      if (code !== 0 && code !== null) {
        const error = `Audio player exited with code ${code}`;
        console.error(error);
        if (mainWindow) {
          mainWindow.webContents.send('music-error', error);
        }
      }
      musicProcess = null;
    });
    
    // Wait a moment to see if process starts successfully
    await new Promise((resolve, reject) => {
      let resolved = false;
      
      const timeout = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          if (musicProcess && !musicProcess.killed) {
            console.log('Music process started successfully');
            resolve();
          } else {
            reject(new Error('Music process failed to start'));
          }
        }
      }, 200);
      
      musicProcess.on('error', (error) => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          reject(error);
        }
      });
      
      musicProcess.on('spawn', () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          console.log('Music process spawned successfully');
          resolve();
        }
      });
    });
    
    // Send success notification to renderer
    if (mainWindow) {
      const fileName = path.basename(filePath);
      mainWindow.webContents.send('music-started', fileName);
      console.log(`Sent music-started event: ${fileName}`);
    }
    
    console.log('=== MUSIC PLAY COMPLETED ===\n');
    return true;
  } catch (error) {
    console.error('=== ERROR PLAYING MUSIC ===');
    console.error(error);
    if (mainWindow) {
      mainWindow.webContents.send('music-error', error.message);
    }
    throw error;
  }
});

ipcMain.handle('stop-music', async () => {
  if (musicProcess) {
    musicProcess.kill();
    musicProcess = null;
  }
  return true;
});