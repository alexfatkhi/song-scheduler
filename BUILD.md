# Song Scheduler - Build Instructions

## Distribusi untuk Windows & Mac

### Persiapan
1. Install dependencies:
   ```bash
   npm install
   ```

### Build untuk Mac
```bash
npm run build-mac
```
Akan menghasilkan:
- `dist/Song Scheduler-1.0.0.dmg` - File installer untuk Mac

### Build untuk Windows  
```bash
npm run build-win
```
Akan menghasilkan:
- `dist/Song Scheduler Setup 1.0.0.exe` - File installer untuk Windows

### Build untuk kedua platform sekaligus
```bash
npm run build-all
```

## Hasil Build

Setelah build berhasil, file-file berikut akan tersedia di folder `dist/`:

### Mac
- **Song Scheduler-1.0.0.dmg** - Download dan double-click untuk install

### Windows  
- **Song Scheduler Setup 1.0.0.exe** - Download dan double-click untuk install

## Cara Distribusi

1. Upload file `.dmg` dan `.exe` ke Google Drive, Dropbox, atau hosting file lainnya
2. Share link download kepada user
3. User tinggal download dan install seperti aplikasi biasa

## Catatan
- File DMG untuk Mac sekitar 114MB
- File EXE untuk Windows akan sekitar 120-130MB
- Aplikasi akan berjalan native di setiap platform
- Tidak perlu install Node.js atau dependencies lain di komputer target