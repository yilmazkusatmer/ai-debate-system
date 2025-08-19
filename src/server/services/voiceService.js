import OpenAI from 'openai';
import config from '../../../config.js';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

export class VoiceService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: config.openai.apiKey
    });
    
    // Create audio directory if it doesn't exist
    this.audioDir = path.join(process.cwd(), 'public', 'audio');
    this.ensureAudioDirectory();
  }

  /**
   * Synthesize text to speech using OpenAI TTS
   */
  async synthesize(text, voice = 'nova', language = 'de-DE', model = 'tts-1') {
    try {
      // Clean text for TTS (remove SSML tags for now, could be enhanced later)
      const cleanText = this.cleanTextForTTS(text);
      
      if (!cleanText || cleanText.trim().length === 0) {
        throw new Error('Empty text for TTS');
      }

      const response = await this.openai.audio.speech.create({
        model: model,
        voice: this.mapVoice(voice),
        input: cleanText,
        response_format: 'mp3'
      });

      // Generate unique filename
      const filename = `${uuidv4()}.mp3`;
      const filepath = path.join(this.audioDir, filename);
      
      // Save audio file
      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(filepath, buffer);

      // Calculate estimated duration (rough estimate)
      const estimatedDuration = this.estimateAudioDuration(cleanText);

      return {
        url: `/audio/${filename}`,
        filepath: filepath,
        durationMs: estimatedDuration,
        voice: voice,
        text: cleanText
      };

    } catch (error) {
      console.error('Voice Service Error:', error);
      
      if (error.status === 429) {
        throw new Error('TTS rate limit exceeded');
      } else if (error.status === 401) {
        throw new Error('Invalid API key for TTS');
      } else if (error.status >= 500) {
        throw new Error('TTS service unavailable');
      }
      
      throw error;
    }
  }

  /**
   * Map voice names to OpenAI voice options
   */
  mapVoice(voice) {
    const voiceMap = {
      'nova': 'nova',     // Female voice
      'onyx': 'onyx',     // Male voice
      'alloy': 'alloy',   // Neutral
      'echo': 'echo',     // Male
      'fable': 'fable',   // British accent
      'shimmer': 'shimmer' // Female
    };
    
    return voiceMap[voice] || 'nova';
  }

  /**
   * Clean text for TTS processing
   */
  cleanTextForTTS(text) {
    return text
      // Remove SSML-style markup for now
      .replace(/\[pause \d+ms\]/g, ', ')
      .replace(/<[^>]*>/g, '')
      // Clean up multiple spaces and line breaks
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Estimate audio duration based on text length
   * Rough estimate: ~150 words per minute for German
   */
  estimateAudioDuration(text) {
    const words = text.split(/\s+/).length;
    const wordsPerMinute = 150;
    const minutes = words / wordsPerMinute;
    const milliseconds = minutes * 60 * 1000;
    
    // Add some buffer time
    return Math.max(Math.floor(milliseconds * 1.1), 1000);
  }

  /**
   * Create audio directory if it doesn't exist
   */
  ensureAudioDirectory() {
    const publicDir = path.join(process.cwd(), 'public');
    
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    
    if (!fs.existsSync(this.audioDir)) {
      fs.mkdirSync(this.audioDir, { recursive: true });
    }
  }

  /**
   * Clean up old audio files (older than 1 hour)
   */
  cleanupOldFiles() {
    try {
      const files = fs.readdirSync(this.audioDir);
      const now = Date.now();
      const oneHourAgo = now - (60 * 60 * 1000);
      
      files.forEach(file => {
        const filepath = path.join(this.audioDir, file);
        const stats = fs.statSync(filepath);
        
        if (stats.mtime.getTime() < oneHourAgo) {
          fs.unlinkSync(filepath);
          console.log(`Cleaned up old audio file: ${file}`);
        }
      });
    } catch (error) {
      console.error('Error cleaning up audio files:', error);
    }
  }

  /**
   * Start cleanup interval
   */
  startCleanupInterval() {
    // Clean up every 30 minutes
    setInterval(() => {
      this.cleanupOldFiles();
    }, 30 * 60 * 1000);
  }

  /**
   * Synthesize with retry logic
   */
  async synthesizeWithRetry(text, voice, language, maxRetries = 2) {
    let lastError;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.synthesize(text, voice, language);
      } catch (error) {
        lastError = error;
        
        if (attempt < maxRetries) {
          console.warn(`TTS attempt ${attempt + 1} failed, retrying...`, error.message);
          await this.sleep(1000 * (attempt + 1));
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Check if TTS is configured
   */
  isConfigured() {
    return !!config.openai.apiKey && config.openai.apiKey !== 'your_openai_api_key_here';
  }

  /**
   * Get available voices
   */
  getAvailableVoices() {
    return [
      { id: 'nova', name: 'Nova (Female)', gender: 'female' },
      { id: 'onyx', name: 'Onyx (Male)', gender: 'male' },
      { id: 'alloy', name: 'Alloy (Neutral)', gender: 'neutral' },
      { id: 'echo', name: 'Echo (Male)', gender: 'male' },
      { id: 'fable', name: 'Fable (British)', gender: 'male' },
      { id: 'shimmer', name: 'Shimmer (Female)', gender: 'female' }
    ];
  }

  /**
   * Utility: Sleep function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
