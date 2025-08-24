class MusicScheduler {
    constructor() {
        console.log('🎵 MusicScheduler constructor called');
        this.schedules = [];
        this.musicLibrary = [];
        this.currentPlaying = null;
        this.currentSort = 'soon'; // Default sort
        this.countdownInterval = null;
        this.init();
    }

    async init() {
        console.log('🔧 Initializing MusicScheduler...');
        await this.loadSchedules();
        console.log(`📋 Loaded ${this.schedules.length} schedules`);
        this.setupEventListeners();
        this.setupIPCListeners();
        this.renderSchedules();
        this.startScheduleChecker();
        console.log('✅ MusicScheduler initialization complete');
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchView(item.dataset.view);
            });
        });

        // Modal controls
        document.getElementById('add-schedule-btn').addEventListener('click', () => {
            this.openScheduleModal();
        });

        document.getElementById('create-first-schedule').addEventListener('click', () => {
            this.openScheduleModal();
        });

        document.getElementById('close-modal').addEventListener('click', () => {
            this.closeScheduleModal();
        });

        document.getElementById('cancel-schedule').addEventListener('click', () => {
            this.closeScheduleModal();
        });

        // Schedule form
        document.getElementById('schedule-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveSchedule();
        });

        document.getElementById('browse-music').addEventListener('click', () => {
            this.selectMusicFile();
        });

        // Music player
        document.getElementById('stop-btn').addEventListener('click', (e) => {
            console.log('⏹️ Stop button clicked');
            e.preventDefault();
            e.stopPropagation();
            this.stopMusic();
        });

        // Music library
        document.getElementById('add-music-btn').addEventListener('click', () => {
            this.addMusicToLibrary();
        });

        // Sort dropdown
        document.getElementById('sort-select').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.renderSchedules();
        });

        // Click outside modal to close
        document.getElementById('schedule-modal').addEventListener('click', (e) => {
            if (e.target.id === 'schedule-modal') {
                this.closeScheduleModal();
            }
        });
    }

    setupIPCListeners() {
        // Listen for music events from main process
        if (window.electronAPI && window.electronAPI.onMusicStarted) {
            window.electronAPI.onMusicStarted((fileName) => {
                console.log(`Music started: ${fileName}`);
                this.updateMusicPlayer(fileName, true);
            });
        }

        if (window.electronAPI && window.electronAPI.onMusicError) {
            window.electronAPI.onMusicError((error) => {
                console.error('Music error from main process:', error);
                this.showNotification(`Music error: ${error}`, 'error');
                this.updateMusicPlayer('Error playing music', false);
            });
        }
    }

    switchView(viewName) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-view="${viewName}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(`${viewName}-view`).classList.add('active');

        // Load specific content
        if (viewName === 'music-library') {
            this.renderMusicLibrary();
        }
    }

    async loadSchedules() {
        try {
            this.schedules = await window.electronAPI.getSchedules();
        } catch (error) {
            console.error('Error loading schedules:', error);
            this.schedules = [];
        }
    }

    renderSchedules() {
        const schedulesList = document.getElementById('schedules-list');
        const emptyState = document.getElementById('empty-state');

        if (this.schedules.length === 0) {
            schedulesList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        schedulesList.style.display = 'grid';
        emptyState.style.display = 'none';
        
        // Sort schedules
        const sortedSchedules = this.sortSchedules(this.schedules, this.currentSort);
        
        schedulesList.innerHTML = sortedSchedules.map(schedule => 
            this.createScheduleCard(schedule)
        ).join('');

        // Add event listeners to action buttons
        sortedSchedules.forEach(schedule => {
            document.getElementById(`delete-${schedule.id}`).addEventListener('click', () => {
                this.deleteSchedule(schedule.id);
            });
        });

        // Start countdown timers
        this.startCountdownTimers();
    }

    createScheduleCard(schedule) {
        const date = new Date(schedule.date + 'T' + schedule.time);
        const formattedTime = date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });

        const musicFileName = schedule.musicFile ? schedule.musicFile.split('/').pop() : 'No file selected';
        const repeatText = this.getRepeatText(schedule.repeat);
        const countdownId = `countdown-${schedule.id}`;

        return `
            <div class="schedule-card compact" data-schedule-id="${schedule.id}">
                <div class="schedule-card-header">
                    <div class="schedule-title-section">
                        <h3 class="schedule-card-title">${schedule.name}</h3>
                        <div class="schedule-time-section">
                            <span class="schedule-time">${formattedTime}</span>
                            <span class="schedule-repeat">${repeatText}</span>
                        </div>
                    </div>
                    <div class="schedule-card-actions">
                        <button class="icon-btn danger" id="delete-${schedule.id}" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="schedule-footer">
                    <div class="schedule-countdown" id="${countdownId}">
                        <i class="fas fa-clock"></i>
                        <span class="countdown-text">Loading...</span>
                    </div>
                    <div class="schedule-music">
                        <i class="fas fa-music"></i>
                        <span>${musicFileName}</span>
                    </div>
                </div>
            </div>
        `;
    }

    getRepeatText(repeat) {
        switch (repeat) {
            case 'weekly': return 'Weekly';
            case 'biweekly': return 'Bi-weekly';
            case 'triweekly': return 'Tri-weekly';
            case 'monthly': return 'Monthly';
            case 'monthly-date': return 'Monthly (same date)';
            case 'yearly': return 'Yearly';
            default: return 'Once';
        }
    }

    sortSchedules(schedules, sortBy) {
        const sortedSchedules = [...schedules];
        
        switch (sortBy) {
            case 'soon':
                return sortedSchedules.sort((a, b) => {
                    const timeA = this.getNextExecutionTime(a);
                    const timeB = this.getNextExecutionTime(b);
                    return timeA - timeB;
                });
            case 'recent':
                return sortedSchedules.sort((a, b) => {
                    const createdA = new Date(a.created || 0);
                    const createdB = new Date(b.created || 0);
                    return createdB - createdA;
                });
            case 'alphabetical':
                return sortedSchedules.sort((a, b) => a.name.localeCompare(b.name));
            default:
                return sortedSchedules;
        }
    }

    getNextExecutionTime(schedule) {
        const now = new Date();
        const scheduleTime = new Date(schedule.date + 'T' + schedule.time);
        
        if (schedule.repeat === 'none') {
            return scheduleTime;
        }
        
        // For repeating schedules, find next execution
        let nextExecution = new Date(scheduleTime);
        
        // If the original time hasn't passed yet, return it
        if (scheduleTime > now) {
            return scheduleTime;
        }
        
        const daysDiff = Math.floor((now - scheduleTime) / (1000 * 60 * 60 * 24));
        let intervalDays = 0;
        
        switch (schedule.repeat) {
            case 'weekly':
                intervalDays = 7;
                break;
            case 'biweekly':
                intervalDays = 14;
                break;
            case 'triweekly':
                intervalDays = 21;
                break;
            case 'monthly':
                intervalDays = 28;
                break;
            case 'monthly-date':
                // Handle monthly by date separately
                return this.getNextMonthlyDate(schedule, now);
            case 'yearly':
                // Handle yearly separately  
                return this.getNextYearlyDate(schedule, now);
        }
        
        if (intervalDays > 0) {
            // Calculate how many complete intervals have passed
            const intervalsPassed = Math.floor(daysDiff / intervalDays);
            
            // Get the next occurrence
            nextExecution.setDate(scheduleTime.getDate() + (intervalsPassed + 1) * intervalDays);
            
            // If we're still in the past or the exact same time as now, add one more interval
            if (nextExecution <= now) {
                nextExecution.setDate(nextExecution.getDate() + intervalDays);
            }
        }
        
        return nextExecution;
    }

    getNextMonthlyDate(schedule, now) {
        const scheduleTime = new Date(schedule.date + 'T' + schedule.time);
        let nextExecution = new Date(scheduleTime);
        
        // If original hasn't passed yet, return it
        if (scheduleTime > now) {
            return scheduleTime;
        }
        
        // Get the target date and time
        const targetDate = scheduleTime.getDate();
        const targetTime = scheduleTime.getTime() % (24 * 60 * 60 * 1000); // time of day in ms
        
        // Start from next month
        nextExecution.setMonth(nextExecution.getMonth() + 1);
        nextExecution.setDate(1); // Start from first of month
        
        // Find next occurrence
        while (nextExecution <= now) {
            nextExecution.setMonth(nextExecution.getMonth() + 1);
        }
        
        // Set to target date, handling month-end edge cases
        const lastDayOfMonth = new Date(nextExecution.getFullYear(), nextExecution.getMonth() + 1, 0).getDate();
        const actualDate = Math.min(targetDate, lastDayOfMonth);
        nextExecution.setDate(actualDate);
        
        // Set the time
        nextExecution.setHours(scheduleTime.getHours(), scheduleTime.getMinutes(), scheduleTime.getSeconds(), 0);
        
        // If we're still in the past, try next month
        if (nextExecution <= now) {
            nextExecution.setMonth(nextExecution.getMonth() + 1);
            const nextLastDay = new Date(nextExecution.getFullYear(), nextExecution.getMonth() + 1, 0).getDate();
            nextExecution.setDate(Math.min(targetDate, nextLastDay));
        }
        
        return nextExecution;
    }

    getNextYearlyDate(schedule, now) {
        const scheduleTime = new Date(schedule.date + 'T' + schedule.time);
        let nextExecution = new Date(scheduleTime);
        
        // If original hasn't passed yet, return it
        if (scheduleTime > now) {
            return scheduleTime;
        }
        
        // Move to next year
        nextExecution.setFullYear(nextExecution.getFullYear() + 1);
        
        // Keep going until we're in the future
        while (nextExecution <= now) {
            nextExecution.setFullYear(nextExecution.getFullYear() + 1);
        }
        
        return nextExecution;
    }

    startCountdownTimers() {
        // Clear existing timers
        if (this.countdownInterval) {
            clearInterval(this.countdownInterval);
        }
        
        // Update countdowns every second
        this.countdownInterval = setInterval(() => {
            this.updateCountdowns();
        }, 1000);
        
        // Initial update
        this.updateCountdowns();
    }

    updateCountdowns() {
        this.schedules.forEach(schedule => {
            const countdownElement = document.getElementById(`countdown-${schedule.id}`);
            if (countdownElement) {
                const nextTime = this.getNextExecutionTime(schedule);
                const now = new Date();
                const diff = nextTime - now;
                
                const countdownText = countdownElement.querySelector('.countdown-text');
                
                // Check if it's a non-repeating schedule that has passed
                if (schedule.repeat === 'none' && nextTime < now) {
                    countdownText.textContent = 'Played';
                    countdownElement.classList.remove('urgent');
                    countdownElement.classList.add('played');
                    return;
                }
                
                if (diff <= 0 && schedule.repeat !== 'none') {
                    countdownText.textContent = 'Ready to play!';
                    countdownElement.classList.add('urgent');
                } else if (diff <= 0) {
                    countdownText.textContent = 'Ready to play!';
                    countdownElement.classList.add('urgent');
                } else {
                    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                    
                    let countdownStr = '';
                    
                    // Add day name if it's for repeating schedules
                    if (schedule.repeat !== 'none' && days >= 0) {
                        const dayName = nextTime.toLocaleDateString('en-US', { weekday: 'long' });
                        const prefix = this.getRepeatPrefix(schedule.repeat);
                        
                        if (days > 0) {
                            countdownStr = `${prefix} ${dayName} - ${days}d ${hours}h ${minutes}m`;
                        } else if (hours > 0) {
                            countdownStr = `${prefix} ${dayName} - ${hours}h ${minutes}m ${seconds}s`;
                        } else if (minutes > 0) {
                            countdownStr = `${prefix} ${dayName} - ${minutes}m ${seconds}s`;
                        } else {
                            countdownStr = `${prefix} ${dayName} - ${seconds}s`;
                            countdownElement.classList.add('urgent');
                        }
                    } else {
                        // For one-time schedules, show regular countdown
                        if (days > 0) {
                            const dayName = nextTime.toLocaleDateString('en-US', { weekday: 'long' });
                            countdownStr = `${dayName} - ${days}d ${hours}h ${minutes}m`;
                        } else if (hours > 0) {
                            countdownStr = `${hours}h ${minutes}m ${seconds}s`;
                        } else if (minutes > 0) {
                            countdownStr = `${minutes}m ${seconds}s`;
                        } else {
                            countdownStr = `${seconds}s`;
                            countdownElement.classList.add('urgent');
                        }
                    }
                    
                    countdownText.textContent = countdownStr;
                    
                    if (diff > 60000) { // More than 1 minute
                        countdownElement.classList.remove('urgent');
                    }
                    countdownElement.classList.remove('played');
                }
            }
        });
    }

    getRepeatPrefix(repeat) {
        switch (repeat) {
            case 'weekly': return 'Every';
            case 'biweekly': return 'Every 2nd';
            case 'triweekly': return 'Every 3rd';
            case 'monthly': return 'Every 4th';
            case 'monthly-date': return 'Every';
            case 'yearly': return 'Every';
            default: return '';
        }
    }

    openScheduleModal() {
        document.getElementById('schedule-modal').classList.add('active');
        
        // Set default date to today
        const today = new Date();
        const dateString = today.toISOString().split('T')[0];
        document.getElementById('schedule-date').value = dateString;
        
        // Set default time to current time + 1 hour
        const defaultTime = new Date(today.getTime() + 60 * 60 * 1000);
        const timeString = defaultTime.toTimeString().slice(0, 5);
        document.getElementById('schedule-time').value = timeString;
    }

    closeScheduleModal() {
        document.getElementById('schedule-modal').classList.remove('active');
        document.getElementById('schedule-form').reset();
        document.getElementById('music-file-path').value = '';
    }

    async selectMusicFile() {
        try {
            const filePath = await window.electronAPI.selectMusicFile();
            if (filePath) {
                document.getElementById('music-file-path').value = filePath;
            }
        } catch (error) {
            console.error('Error selecting music file:', error);
        }
    }

    async saveSchedule() {
        const formData = new FormData(document.getElementById('schedule-form'));
        const scheduleData = {
            name: formData.get('schedule-name') || document.getElementById('schedule-name').value,
            date: formData.get('schedule-date') || document.getElementById('schedule-date').value,
            time: formData.get('schedule-time') || document.getElementById('schedule-time').value,
            musicFile: document.getElementById('music-file-path').value,
            repeat: document.querySelector('input[name="repeat"]:checked').value,
            created: new Date().toISOString()
        };

        if (!scheduleData.name || !scheduleData.date || !scheduleData.time || !scheduleData.musicFile) {
            alert('Please fill in all required fields');
            return;
        }

        try {
            const savedSchedule = await window.electronAPI.saveSchedule(scheduleData);
            this.schedules.push(savedSchedule);
            this.renderSchedules();
            this.closeScheduleModal();
            
            // Show success message
            this.showNotification('Schedule created successfully!', 'success');
        } catch (error) {
            console.error('Error saving schedule:', error);
            this.showNotification('Error creating schedule', 'error');
        }
    }

    async deleteSchedule(scheduleId) {
        if (!confirm('Are you sure you want to delete this schedule?')) {
            return;
        }

        try {
            await window.electronAPI.deleteSchedule(scheduleId);
            this.schedules = this.schedules.filter(s => s.id !== scheduleId);
            this.renderSchedules();
            this.showNotification('Schedule deleted successfully!', 'success');
        } catch (error) {
            console.error('Error deleting schedule:', error);
            this.showNotification('Error deleting schedule', 'error');
        }
    }

    async playSchedule(schedule) {
        if (!schedule.musicFile) {
            this.showNotification('No song file selected for this schedule', 'error');
            return;
        }

        try {
            await this.playMusic(schedule.musicFile);
            this.showNotification(`Playing: ${schedule.name}`, 'success');
        } catch (error) {
            console.error('Error playing music:', error);
            this.showNotification('Error playing music', 'error');
        }
    }

    async playMusic(filePath) {
        try {
            await window.electronAPI.playMusic(filePath);
            this.currentPlaying = filePath;
            this.updateMusicPlayer(filePath.split('/').pop(), true);
        } catch (error) {
            console.error('Error playing music:', error);
            throw error;
        }
    }

    async stopMusic() {
        try {
            console.log('🛑 Stopping music...');
            await window.electronAPI.stopMusic();
            this.currentPlaying = null;
            this.updateMusicPlayer('No song playing', false);
            console.log('✅ Music stopped successfully');
        } catch (error) {
            console.error('❌ Error stopping music:', error);
        }
    }


    updateMusicPlayer(trackName, isPlaying) {
        const player = document.getElementById('music-player');
        const trackElement = document.getElementById('current-track');
        
        trackElement.textContent = trackName;
        
        if (isPlaying) {
            player.classList.add('active');
        } else {
            player.classList.remove('active');
        }
    }

    startScheduleChecker() {
        // Check every 5 seconds for more responsive scheduling
        this.scheduleInterval = setInterval(() => {
            this.checkSchedules();
        }, 5000);
        
        // Also check immediately
        this.checkSchedules();
        
        console.log('Schedule checker started - checking every 5 seconds');
    }

    checkSchedules() {
        const now = new Date();
        const currentTime = now.getHours().toString().padStart(2, '0') + ':' + 
                           now.getMinutes().toString().padStart(2, '0');
        const currentDate = now.toISOString().split('T')[0];

        console.log(`\n🕐 SCHEDULE CHECK: ${currentTime} on ${currentDate}`);
        console.log(`Total schedules to check: ${this.schedules.length}`);

        if (this.schedules.length === 0) {
            console.log('❌ No schedules found!');
            return;
        }

        this.schedules.forEach((schedule, index) => {
            console.log(`\n📋 Schedule ${index + 1}: ${schedule.name}`);
            console.log(`   🎯 Target: ${schedule.time} on ${schedule.date}`);
            console.log(`   🔄 Repeat: ${schedule.repeat}`);
            console.log(`   🎵 File: ${schedule.musicFile}`);
            console.log(`   ⏰ Last played: ${schedule.lastPlayed || 'never'}`);
            
            const shouldPlay = this.shouldPlaySchedule(schedule, currentDate, currentTime);
            console.log(`   ✅ Should play now: ${shouldPlay}`);
            
            if (shouldPlay) {
                console.log(`🚀 PLAYING SCHEDULED MUSIC: ${schedule.name}`);
                
                // Mark as played BEFORE playing to prevent double execution
                schedule.lastPlayed = `${currentDate}-${currentTime}`;
                console.log(`   📝 Marked as played: ${schedule.lastPlayed}`);
                
                this.playSchedule(schedule).then(() => {
                    console.log(`✅ Successfully started: ${schedule.name}`);
                    this.showNotification(`🎵 Playing scheduled music: ${schedule.name}`, 'info');
                }).catch(error => {
                    console.error(`❌ Error playing scheduled music: ${error}`);
                    this.showNotification(`Error playing ${schedule.name}: ${error.message}`, 'error');
                });
            }
        });
        
        console.log(`🔄 Schedule check completed\n`);
    }

    shouldPlaySchedule(schedule, currentDate, currentTime) {
        console.log(`      🔍 Checking if should play:`);
        
        // Don't play if already played in this minute
        const playKey = `${currentDate}-${currentTime}`;
        console.log(`      📅 Play key: ${playKey}, Last played: ${schedule.lastPlayed}`);
        
        if (schedule.lastPlayed === playKey) {
            console.log(`      ⏭️  Already played this minute - skipping`);
            return false;
        }

        console.log(`      ⏰ Time check: ${schedule.time} vs ${currentTime}`);
        if (schedule.time !== currentTime) {
            console.log(`      ❌ Time doesn't match - skipping`);
            return false;
        }

        if (schedule.repeat === 'none') {
            console.log(`      📅 One-time schedule: ${schedule.date} vs ${currentDate}`);
            const matches = schedule.date === currentDate;
            console.log(`      ${matches ? '✅' : '❌'} Date match: ${matches}`);
            return matches;
        }

        // Check if it's a repeat schedule
        const scheduleDate = new Date(schedule.date + 'T00:00:00');
        const now = new Date(currentDate + 'T00:00:00');
        const daysDiff = Math.floor((now - scheduleDate) / (1000 * 60 * 60 * 24));
        
        console.log(`      🔄 Repeat check: daysDiff=${daysDiff}, repeat=${schedule.repeat}`);
        
        if (daysDiff < 0) {
            console.log(`      ⏳ Schedule date hasn't arrived yet`);
            return false;
        }
        
        let shouldPlay = false;
        switch (schedule.repeat) {
            case 'weekly':
                shouldPlay = daysDiff % 7 === 0;
                console.log(`      📅 Weekly: ${daysDiff} % 7 = ${daysDiff % 7} → ${shouldPlay}`);
                break;
            case 'biweekly':
                shouldPlay = daysDiff % 14 === 0;
                console.log(`      📅 Biweekly: ${daysDiff} % 14 = ${daysDiff % 14} → ${shouldPlay}`);
                break;
            case 'triweekly':
                shouldPlay = daysDiff % 21 === 0;
                console.log(`      📅 Triweekly: ${daysDiff} % 21 = ${daysDiff % 21} → ${shouldPlay}`);
                break;
            case 'monthly':
                shouldPlay = daysDiff % 28 === 0;
                console.log(`      📅 Monthly: ${daysDiff} % 28 = ${daysDiff % 28} → ${shouldPlay}`);
                break;
            case 'monthly-date':
                // Check if it's the same date of month
                const scheduleDate = new Date(schedule.date + 'T' + schedule.time);
                const now = new Date(currentDate + 'T' + currentTime);
                shouldPlay = scheduleDate.getDate() === now.getDate();
                console.log(`      📅 Monthly (same date): target=${scheduleDate.getDate()}, current=${now.getDate()} → ${shouldPlay}`);
                break;
            case 'yearly':
                // Check if it's the same date and month of year
                const scheduleYearDate = new Date(schedule.date + 'T' + schedule.time);
                const nowYear = new Date(currentDate + 'T' + currentTime);
                shouldPlay = scheduleYearDate.getDate() === nowYear.getDate() && 
                           scheduleYearDate.getMonth() === nowYear.getMonth();
                console.log(`      📅 Yearly: target=${scheduleYearDate.getMonth()}/${scheduleYearDate.getDate()}, current=${nowYear.getMonth()}/${nowYear.getDate()} → ${shouldPlay}`);
                break;
            default:
                console.log(`      ❌ Unknown repeat type: ${schedule.repeat}`);
                return false;
        }
        
        return shouldPlay;
    }

    async addMusicToLibrary() {
        try {
            const filePath = await window.electronAPI.selectMusicFile();
            if (filePath) {
                const fileName = filePath.split('/').pop();
                this.musicLibrary.push({ path: filePath, name: fileName });
                this.renderMusicLibrary();
                this.showNotification('Song added to library!', 'success');
            }
        } catch (error) {
            console.error('Error adding music to library:', error);
        }
    }

    renderMusicLibrary() {
        const musicList = document.getElementById('music-list');
        
        if (this.musicLibrary.length === 0) {
            musicList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-music"></i>
                    <h3>No songs in library</h3>
                    <p>Add your first song file to get started</p>
                </div>
            `;
            return;
        }

        musicList.innerHTML = this.musicLibrary.map((music, index) => `
            <div class="music-item">
                <div class="music-item-info">
                    <i class="fas fa-music"></i>
                    <span>${music.name}</span>
                </div>
                <div class="music-item-actions">
                    <button class="icon-btn" onclick="app.playMusic('${music.path}')" title="Play">
                        <i class="fas fa-play"></i>
                    </button>
                    <button class="icon-btn danger" onclick="app.removeMusicFromLibrary(${index})" title="Remove">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    removeMusicFromLibrary(index) {
        if (confirm('Remove this song from library?')) {
            this.musicLibrary.splice(index, 1);
            this.renderMusicLibrary();
            this.showNotification('Song removed from library', 'success');
        }
    }

    showNotification(message, type = 'info') {
        // Create a simple notification system
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#ff4757' : type === 'success' ? '#2ed573' : '#5352ed'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 12px;
            z-index: 10000;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
            transform: translateX(400px);
            transition: all 0.3s ease;
        `;
        notification.textContent = message;

        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM loaded, initializing MusicScheduler...');
    window.app = new MusicScheduler();
    console.log('✅ MusicScheduler initialized');
});