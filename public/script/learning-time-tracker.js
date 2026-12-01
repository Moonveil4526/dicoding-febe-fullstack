// ===================================
// LEARNING TIME TRACKER
// Auto-track waktu belajar user di course detail
// ===================================

class LearningTimeTracker {
  constructor(courseId) {
    this.courseId = courseId;
    this.startTime = Date.now();
    this.saveInterval = null;
    this.isActive = true;
    
    console.log("⏱️ Learning Time Tracker started for course:", courseId);
    
    // Auto-save setiap 30 detik
    this.startAutoSave();
    
    // Save saat user meninggalkan halaman
    this.setupBeforeUnload();
    
    // Pause tracking jika tab tidak aktif
    this.setupVisibilityChange();
  }

  startAutoSave() {
    this.saveInterval = setInterval(() => {
      if (this.isActive) {
        this.saveTime();
      }
    }, 30000); // 30 detik
  }

  setupBeforeUnload() {
    window.addEventListener('beforeunload', () => {
      this.saveTime(true); // Force synchronous save
    });
  }

  setupVisibilityChange() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        // Tab tidak aktif, pause tracking
        this.isActive = false;
        this.saveTime();
        console.log("⏸️ Tracking paused (tab hidden)");
      } else {
        // Tab aktif kembali, resume tracking
        this.isActive = true;
        this.startTime = Date.now(); // Reset start time
        console.log("▶️ Tracking resumed (tab visible)");
      }
    });
  }

  async saveTime(isSync = false) {
    const currentTime = Date.now();
    const durationSeconds = Math.floor((currentTime - this.startTime) / 1000);
    
    // Minimal 1 detik untuk disimpan
    if (durationSeconds < 1) {
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      console.warn("⚠️ Token tidak ada, tidak bisa save learning time");
      return;
    }

    const data = {
      course_id: this.courseId,
      duration_seconds: durationSeconds
    };

    console.log("💾 Saving learning time:", data);

    try {
      if (isSync) {
        // Synchronous request saat beforeunload
        const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
        navigator.sendBeacon(
          '/api/learning-time/save',
          blob
        );
      } else {
        // Async request normal
        const response = await fetch('/api/learning-time/save', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(data)
        });

        const result = await response.json();
        
        if (result.success) {
          console.log("✅ Learning time saved:", result.data);
          // Reset start time setelah berhasil save
          this.startTime = Date.now();
        } else {
          console.error("❌ Failed to save learning time:", result.message);
        }
      }
    } catch (error) {
      console.error("❌ Error saving learning time:", error);
    }
  }

  stop() {
    if (this.saveInterval) {
      clearInterval(this.saveInterval);
    }
    this.saveTime();
    console.log("⏹️ Learning Time Tracker stopped");
  }
}

// Export untuk digunakan di course_detail.js
window.LearningTimeTracker = LearningTimeTracker;
