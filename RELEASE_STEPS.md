# 📋 Steps to Release Song Scheduler

## 1. Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `song-scheduler`
3. Make it **Public**
4. **Don't** initialize with README (we already have one)
5. Click "Create repository"

## 2. Push Code to GitHub

```bash
git remote add origin https://github.com/alexfatkhi/song-scheduler.git
git branch -M main
git push -u origin main
```

## 3. Create GitHub Release

1. Go to your repo: `https://github.com/alexfatkhi/song-scheduler`
2. Click **"Releases"** (right side)
3. Click **"Create a new release"**
4. **Tag version:** `v1.0.0`
5. **Release title:** `Song Scheduler v1.0.0`
6. **Description:** Copy from below ⬇️

```markdown
## 🎵 Song Scheduler v1.0.0

First release of Song Scheduler - A beautiful music scheduling application.

### ✨ Features
- 🎵 Schedule music to play at specific times
- 🔄 Recurring schedules (weekly, monthly, yearly)
- 📱 Beautiful modern dark interface
- ⏰ Live countdown timers
- 🎧 Support for MP3, WAV, FLAC, M4A, AAC files

### 📥 Downloads
Choose the right installer for your system:

**Windows**: Download `Song Scheduler Setup 1.0.0.exe`
**macOS (Intel)**: Download `Song Scheduler-1.0.0.dmg` 
**macOS (Apple Silicon)**: Download `Song Scheduler-1.0.0-arm64.dmg`
```

7. **Upload files** from `dist/` folder:
   - `Song Scheduler Setup 1.0.0.exe`
   - `Song Scheduler-1.0.0.dmg`
   - `Song Scheduler-1.0.0-arm64.dmg`

8. Click **"Publish release"**

## 4. Update README Links

After release is published, update README.md with real download links:

```markdown
### For Windows
📥 **[Download Song Scheduler Setup 1.0.0.exe](https://github.com/alexfatkhi/song-scheduler/releases/download/v1.0.0/Song%20Scheduler%20Setup%201.0.0.exe)**

### For macOS
📥 **[Download Song Scheduler-1.0.0.dmg](https://github.com/alexfatkhi/song-scheduler/releases/download/v1.0.0/Song%20Scheduler-1.0.0.dmg)** (Intel Mac)

📥 **[Download Song Scheduler-1.0.0-arm64.dmg](https://github.com/alexfatkhi/song-scheduler/releases/download/v1.0.0/Song%20Scheduler-1.0.0-arm64.dmg)** (Apple Silicon)
```

## 5. Final Result

After following these steps:
- ✅ People can visit your GitHub repo
- ✅ Click on download links = instant download
- ✅ Professional looking release page
- ✅ Direct download URLs that work

## 🎯 Final URLs will be:
- **Repo:** https://github.com/alexfatkhi/song-scheduler
- **Releases:** https://github.com/alexfatkhi/song-scheduler/releases
- **Direct downloads:** 
  - Windows: `https://github.com/alexfatkhi/song-scheduler/releases/download/v1.0.0/Song%20Scheduler%20Setup%201.0.0.exe`
  - Mac Intel: `https://github.com/alexfatkhi/song-scheduler/releases/download/v1.0.0/Song%20Scheduler-1.0.0.dmg`
  - Mac M1/M2: `https://github.com/alexfatkhi/song-scheduler/releases/download/v1.0.0/Song%20Scheduler-1.0.0-arm64.dmg`