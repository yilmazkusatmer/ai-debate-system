/**
 * Audio Manager for handling TTS playback and lip sync
 */
export class AudioManager {
  constructor() {
    this.audioContext = null;
    this.analyser = null;
    this.currentAudio = null;
    this.lipSyncCallbacks = new Map();
    this.isInitialized = false;
  }

  /**
   * Initialize Web Audio API
   */
  async initialize() {
    try {
      // Create audio context
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // Create analyser for lip sync
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;
      
      this.isInitialized = true;
      console.log('Audio Manager initialized');
      
    } catch (error) {
      console.error('Failed to initialize Audio Manager:', error);
      throw error;
    }
  }

  /**
   * Play audio from URL
   */
  async playAudio(audioUrl, speaker) {
    try {
      // Resume audio context if suspended (required by browser policies)
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      // Stop current audio if playing
      if (this.currentAudio) {
        this.currentAudio.pause();
        this.currentAudio = null;
      }

      // Create new audio element
      const audio = new Audio(audioUrl);
      audio.crossOrigin = 'anonymous';
      
      // Setup audio for analysis
      const source = this.audioContext.createMediaElementSource(audio);
      source.connect(this.analyser);
      this.analyser.connect(this.audioContext.destination);

      // Store current audio
      this.currentAudio = audio;

      // Promise to handle audio loading and playing
      return new Promise((resolve, reject) => {
        audio.addEventListener('canplaythrough', () => {
          audio.play()
            .then(() => {
              console.log(`Playing audio for speaker ${speaker}`);
              resolve();
            })
            .catch(reject);
        });

        audio.addEventListener('error', (error) => {
          console.error('Audio playback error:', error);
          reject(error);
        });

        audio.addEventListener('ended', () => {
          console.log(`Audio ended for speaker ${speaker}`);
          this.stopLipSync(speaker);
        });

        // Load the audio
        audio.load();
      });

    } catch (error) {
      console.error('Error playing audio:', error);
      throw error;
    }
  }

  /**
   * Start lip sync animation based on audio analysis
   */
  startLipSync(speaker) {
    if (!this.analyser || !this.isInitialized) {
      console.warn('Audio Manager not initialized, skipping lip sync');
      return;
    }

    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    let animationId;
    
    const animate = () => {
      if (!this.currentAudio || this.currentAudio.paused || this.currentAudio.ended) {
        this.stopLipSync(speaker);
        return;
      }

      // Get frequency data
      this.analyser.getByteFrequencyData(dataArray);
      
      // Calculate audio energy (RMS)
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i] * dataArray[i];
      }
      const rms = Math.sqrt(sum / bufferLength);
      
      // Normalize to 0-1 range
      const normalizedEnergy = Math.min(rms / 128, 1);
      
      // Apply to avatar
      this.updateAvatarMouth(speaker, normalizedEnergy);
      
      animationId = requestAnimationFrame(animate);
      // Persist latest frame id for proper cancellation
      this.lipSyncCallbacks.set(speaker, animationId);
    };

    // Start animation
    animate();
  }

  /**
   * Stop lip sync animation
   */
  stopLipSync(speaker) {
    const animationId = this.lipSyncCallbacks.get(speaker);
    if (animationId) {
      cancelAnimationFrame(animationId);
      this.lipSyncCallbacks.delete(speaker);
    }
    
    // Reset mouth to closed position
    this.updateAvatarMouth(speaker, 0);
  }

  /**
   * Update avatar mouth based on audio energy
   */
  updateAvatarMouth(speaker, energy) {
    // Find avatar element
    const avatarElement = document.querySelector(`[data-speaker="${speaker}"]`);
    if (!avatarElement) return;

    // Apply avatar scale/brightness for subtle liveliness
    const scale = 1 + (energy * 0.08);
    avatarElement.style.transform = `scale(${scale})`;
    avatarElement.style.filter = `brightness(${1 + energy * 0.2})`;

    // Speaking state toggle
    if (energy > 0.1) avatarElement.classList.add('speaking');
    else avatarElement.classList.remove('speaking');

    // Update mouth element state via classes (works for CSS shapes or sprite images)
    const mouthElement = avatarElement.querySelector('.avatar-mouth');
    if (mouthElement) {
      const state = energy > 0.6 ? 'mouth-open' : energy > 0.25 ? 'mouth-mid' : 'mouth-closed';
      mouthElement.classList.remove('mouth-open', 'mouth-mid', 'mouth-closed');
      mouthElement.classList.add(state);
    }
  }

  /**
   * Set volume
   */
  setVolume(volume) {
    if (this.currentAudio) {
      this.currentAudio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Get current volume
   */
  getVolume() {
    return this.currentAudio ? this.currentAudio.volume : 1;
  }

  /**
   * Mute/unmute audio
   */
  setMuted(muted) {
    if (this.currentAudio) {
      this.currentAudio.muted = muted;
    }
  }

  /**
   * Check if audio is muted
   */
  isMuted() {
    return this.currentAudio ? this.currentAudio.muted : false;
  }

  /**
   * Stop current audio
   */
  stop() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    
    // Stop all lip sync animations
    for (const speaker of this.lipSyncCallbacks.keys()) {
      this.stopLipSync(speaker);
    }
  }

  /**
   * Test audio capabilities
   */
  async testAudio() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      // Test audio context
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      // Create test oscillator
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      oscillator.frequency.setValueAtTime(440, this.audioContext.currentTime); // A4 note
      gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
      
      oscillator.start();
      oscillator.stop(this.audioContext.currentTime + 0.2); // 200ms beep
      
      return true;

    } catch (error) {
      console.error('Audio test failed:', error);
      return false;
    }
  }

  /**
   * Get audio capabilities info
   */
  getCapabilities() {
    return {
      webAudioSupported: !!(window.AudioContext || window.webkitAudioContext),
      audioElementSupported: !!window.HTMLAudioElement,
      contextState: this.audioContext ? this.audioContext.state : 'not-initialized',
      sampleRate: this.audioContext ? this.audioContext.sampleRate : null,
      isInitialized: this.isInitialized
    };
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    // Stop current audio
    this.stop();
    
    // Close audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
    
    this.audioContext = null;
    this.analyser = null;
    this.isInitialized = false;
    
    console.log('Audio Manager cleaned up');
  }

  /**
   * Handle user interaction (required for audio autoplay)
   */
  async handleUserInteraction() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
        console.log('Audio context resumed after user interaction');
      } catch (error) {
        console.error('Failed to resume audio context:', error);
      }
    }
  }
}
