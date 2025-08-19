/**
 * Service for handling debate API calls
 */
export class DebateService {
  constructor() {
    this.baseUrl = '/api';
  }

  /**
   * Start a new debate
   */
  async startDebate(config) {
    try {
      const response = await fetch(`${this.baseUrl}/debate/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      return await response.json();

    } catch (error) {
      console.error('Error starting debate:', error);
      throw error;
    }
  }

  /**
   * Stop an ongoing debate
   */
  async stopDebate(debateId) {
    try {
      const response = await fetch(`${this.baseUrl}/debate/stop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ debateId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      return await response.json();

    } catch (error) {
      console.error('Error stopping debate:', error);
      throw error;
    }
  }

  /**
   * Get debate status
   */
  async getDebateStatus(debateId) {
    try {
      const response = await fetch(`${this.baseUrl}/debate/${debateId}/status`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      return await response.json();

    } catch (error) {
      console.error('Error getting debate status:', error);
      throw error;
    }
  }

  /**
   * Validate debate configuration
   */
  validateConfig(config) {
    const errors = [];

    if (!config.topic || config.topic.trim().length === 0) {
      errors.push('Topic is required');
    }

    if (config.topic && config.topic.length > 200) {
      errors.push('Topic must be less than 200 characters');
    }

    if (config.rounds && (config.rounds < 3 || config.rounds > 7)) {
      errors.push('Rounds must be between 3 and 7');
    }

    if (config.maxSecondsPerTurn && (config.maxSecondsPerTurn < 12 || config.maxSecondsPerTurn > 22)) {
      errors.push('Max seconds per turn must be between 12 and 22');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get default configuration
   */
  getDefaultConfig() {
    return {
      topic: '',
      rounds: 5,
      maxSecondsPerTurn: 20,
      language: 'de-DE',
      voices: {
        a: 'nova', // female voice
        b: 'onyx'  // male voice
      },
      styleHints: {
        backchannels: true,
        humor: 'medium'
      }
    };
  }

  /**
   * Get available voices
   */
  getAvailableVoices() {
    return [
      { id: 'nova', name: 'Nova (Weiblich)', gender: 'female' },
      { id: 'shimmer', name: 'Shimmer (Weiblich)', gender: 'female' },
      { id: 'onyx', name: 'Onyx (Männlich)', gender: 'male' },
      { id: 'echo', name: 'Echo (Männlich)', gender: 'male' },
      { id: 'alloy', name: 'Alloy (Neutral)', gender: 'neutral' },
      { id: 'fable', name: 'Fable (Britisch)', gender: 'male' }
    ];
  }

  /**
   * Get preset debate topics
   */
  getPresetTopics() {
    return [
      '4-Tage-Woche',
      'Homeoffice vs. Büro',
      'Künstliche Intelligenz in der Bildung',
      'Datenschutz vs. Convenience',
      'Elektroautos vs. Öffentlicher Verkehr',
      'Social Media: Nutzen oder Schaden?',
      'Grundeinkommen für alle',
      'Videoüberwachung im öffentlichen Raum',
      'Vegane Ernährung als Standard',
      'Digitale Währungen vs. Bargeld'
    ];
  }

  /**
   * Format topic for display
   */
  formatTopic(topic) {
    if (!topic) return '';
    
    // Capitalize first letter and trim
    return topic.trim().charAt(0).toUpperCase() + topic.trim().slice(1);
  }

  /**
   * Estimate debate duration
   */
  estimateDuration(config) {
    if (!config) return 0;
    
    const { rounds = 5, maxSecondsPerTurn = 20 } = config;
    
    // Each round has 2 turns (A and B), plus some buffer time
    const estimatedSeconds = rounds * 2 * maxSecondsPerTurn + (rounds * 10); // 10s buffer per round
    
    return {
      seconds: estimatedSeconds,
      minutes: Math.ceil(estimatedSeconds / 60),
      formatted: this.formatDuration(estimatedSeconds)
    };
  }

  /**
   * Format duration in human readable format
   */
  formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (minutes === 0) {
      return `${remainingSeconds}s`;
    } else if (remainingSeconds === 0) {
      return `${minutes}m`;
    } else {
      return `${minutes}m ${remainingSeconds}s`;
    }
  }

  /**
   * Check server health
   */
  async checkHealth() {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      
      if (!response.ok) {
        throw new Error(`Server health check failed: ${response.status}`);
      }
      
      return await response.json();
      
    } catch (error) {
      console.error('Health check failed:', error);
      throw new Error('Server is not responding');
    }
  }
}
