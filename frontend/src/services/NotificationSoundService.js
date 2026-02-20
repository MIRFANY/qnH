/**
 * Notification Sound Service
 * Generates continuous beep sound for order alerts
 * - Frequency: 800Hz sine wave
 * - Duration: 500ms per beep
 * - Interval: Repeats every 1 second
 * - Stops only on manual action (Accept/Reject)
 */

class NotificationSoundService {
  constructor() {
    this.audioContext = null;
    this.oscillator = null;
    this.gainNode = null;
    this.isPlaying = false;
    this.beepIntervalId = null;
    this.beepFrequency = 800; // Hz
    this.beepDuration = 500; // milliseconds
    this.beepVolume = 0.5; // 50% volume
    this.beepInterval = 1000; // 1 second
  }

  /**
   * Initialize Web Audio API
   */
  initializeAudio() {
    if (!this.audioContext) {
      // Use window.AudioContext or webkit.AudioContext for cross-browser support
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContext();
    }
  }

  /**
   * Start continuous beep sound
   * @param {number} frequency - Frequency in Hz (default: 800Hz)
   * @param {number} duration - Duration of each beep in ms (default: 500ms)
   * @param {number} volume - Volume level 0-1 (default: 0.5)
   */
  startBeep(frequency = 800, duration = 500, volume = 0.5) {
    // Resume audio context if suspended (required for user interaction)
    if (this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }

    this.beepFrequency = frequency;
    this.beepDuration = duration;
    this.beepVolume = volume;
    this.isPlaying = true;

    // Start first beep immediately
    this.playBeep();

    // Schedule subsequent beeps
    this.beepIntervalId = setInterval(() => {
      if (this.isPlaying) {
        this.playBeep();
      }
    }, this.beepInterval);

    console.log(`🔊 Beep notification started - Frequency: ${frequency}Hz, Volume: ${volume * 100}%`);
  }

  /**
   * Play single beep
   */
  playBeep() {
    try {
      // Create oscillator for sine wave
      this.oscillator = this.audioContext.createOscillator();
      this.oscillator.type = "sine"; // Sine wave produces smooth tone
      this.oscillator.frequency.value = this.beepFrequency;

      // Create gain node for volume control
      this.gainNode = this.audioContext.createGain();
      this.gainNode.gain.value = this.beepVolume;

      // Connect: Oscillator → Gain → Speaker
      this.oscillator.connect(this.gainNode);
      this.gainNode.connect(this.audioContext.destination);

      // Schedule beep duration
      this.oscillator.start(this.audioContext.currentTime);
      this.oscillator.stop(this.audioContext.currentTime + this.beepDuration / 1000);
    } catch (error) {
      console.error("Error playing beep:", error);
    }
  }

  /**
   * Stop continuous beep sound
   */
  stopBeep() {
    this.isPlaying = false;

    if (this.beepIntervalId) {
      clearInterval(this.beepIntervalId);
      this.beepIntervalId = null;
    }

    try {
      if (this.oscillator) {
        this.oscillator.stop();
        this.oscillator.disconnect();
        this.oscillator = null;
      }

      if (this.gainNode) {
        this.gainNode.disconnect();
        this.gainNode = null;
      }
    } catch (error) {
      console.error("Error stopping beep:", error);
    }

    console.log("✅ Beep notification stopped");
  }

  /**
   * Check if beep is currently playing
   */
  isBeeping() {
    return this.isPlaying;
  }

  /**
   * Update beep volume (0-1)
   */
  setVolume(volume) {
    this.beepVolume = Math.min(1, Math.max(0, volume));
    if (this.gainNode) {
      this.gainNode.gain.value = this.beepVolume;
    }
  }

  /**
   * Get current volume
   */
  getVolume() {
    return this.beepVolume;
  }
}

// Export singleton instance
const notificationSoundService = new NotificationSoundService();
notificationSoundService.initializeAudio();

export default notificationSoundService;
