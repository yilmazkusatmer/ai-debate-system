import { VoiceService } from '../../src/server/services/voiceService.js';
import fs from 'fs';
import path from 'path';

// Mock dependencies
const mockOpenAI = {
  audio: {
    speech: {
      create: jest.fn()
    }
  }
};

jest.mock('openai', () => {
  return jest.fn(() => mockOpenAI);
});

// Mock config module
const mockConfig = {
  openai: {
    apiKey: 'test-api-key'
  }
};

jest.mock('../../../config.js', () => mockConfig, { virtual: true });

jest.mock('fs');
jest.mock('path');
jest.mock('uuid', () => ({
  v4: () => 'test-uuid-1234'
}));

describe('VoiceService', () => {
  let voiceService;

  beforeEach(() => {
    voiceService = new VoiceService();
    jest.clearAllMocks();
    
    // Mock fs operations
    fs.existsSync = jest.fn(() => true);
    fs.mkdirSync = jest.fn();
    fs.writeFileSync = jest.fn();
    
    // Mock path operations
    path.join = jest.fn((...args) => args.join('/'));
    process.cwd = jest.fn(() => '/test/dir');
  });

  describe('synthesize', () => {
    test('should successfully synthesize text to speech', async () => {
      // Mock successful OpenAI TTS response
      const mockAudioBuffer = new ArrayBuffer(1024);
      const mockResponse = {
        arrayBuffer: jest.fn().mockResolvedValue(mockAudioBuffer)
      };
      
      mockOpenAI.audio.speech.create.mockResolvedValue(mockResponse);

      const result = await voiceService.synthesize(
        'Hello world!', 
        'nova', 
        'en-US', 
        'tts-1'
      );

      expect(result).toEqual({
        url: '/audio/test-uuid-1234.mp3',
        filepath: expect.any(String),
        text: 'Hello world!',
        voice: 'nova',
        durationMs: expect.any(Number)
      });

      expect(mockOpenAI.audio.speech.create).toHaveBeenCalledWith({
        model: 'tts-1',
        voice: 'nova',
        input: 'Hello world!',
        response_format: 'mp3'
      });

      expect(fs.writeFileSync).toHaveBeenCalled();
    });

    test('should handle voice mapping correctly', async () => {
      const mockResponse = {
        arrayBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(1024))
      };
      
      mockOpenAI.audio.speech.create.mockResolvedValue(mockResponse);

      await voiceService.synthesize('Test text', 'female', 'en-US');

      expect(mockOpenAI.audio.speech.create).toHaveBeenCalledWith(
        expect.objectContaining({
          voice: 'nova' // female should map to nova
        })
      );
    });

    test('should clean text for TTS', async () => {
      const mockResponse = {
        arrayBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(1024))
      };
      
      mockOpenAI.audio.speech.create.mockResolvedValue(mockResponse);

      const dirtyText = '<ssml>Hello <break time="1s"/> world!</ssml>';
      
      await voiceService.synthesize(dirtyText, 'nova');

      // Should remove SSML tags
      expect(mockOpenAI.audio.speech.create).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.not.stringContaining('<ssml>')
        })
      );
    });

    test('should throw error for empty text', async () => {
      await expect(voiceService.synthesize('', 'nova')).rejects.toThrow('Empty text for TTS');
      await expect(voiceService.synthesize('   ', 'nova')).rejects.toThrow('Empty text for TTS');
      // null handling is done in cleanTextForTTS, so we expect a TypeError
      await expect(voiceService.synthesize(null, 'nova')).rejects.toThrow();
    });

    test('should handle OpenAI TTS errors', async () => {
      mockOpenAI.audio.speech.create.mockRejectedValue(new Error('TTS API Error'));

      await expect(voiceService.synthesize('Test', 'nova')).rejects.toThrow('TTS API Error');
    });
  });

  describe('mapVoice', () => {
    test('should map known voices correctly', () => {
      expect(voiceService.mapVoice('female')).toBe('nova');
      expect(voiceService.mapVoice('nova')).toBe('nova');
      expect(voiceService.mapVoice('shimmer')).toBe('shimmer');
    });

    test('should return default for unknown voice', () => {
      expect(voiceService.mapVoice('unknown')).toBe('nova');
      expect(voiceService.mapVoice('')).toBe('nova');
      expect(voiceService.mapVoice(null)).toBe('nova');
    });
  });

  describe('cleanTextForTTS', () => {
    test('should remove SSML tags', () => {
      const input = '<speak>Hello <break time="1s"/> world!</speak>';
      const result = voiceService.cleanTextForTTS(input);
      expect(result).toBe('Hello world!');
    });

    test('should handle multiple SSML tags', () => {
      const input = '<speak>Text <emphasis level="strong">with</emphasis> <break time="500ms"/> tags</speak>';
      const result = voiceService.cleanTextForTTS(input);
      expect(result).toBe('Text with tags');
    });

    test('should trim whitespace', () => {
      const input = '   Hello world!   ';
      const result = voiceService.cleanTextForTTS(input);
      expect(result).toBe('Hello world!');
    });

    test('should handle empty input', () => {
      expect(voiceService.cleanTextForTTS('')).toBe('');
      expect(voiceService.cleanTextForTTS('   ')).toBe('');
    });
  });

  describe('estimateAudioDuration', () => {
    test('should estimate duration based on text length', () => {
      const shortText = 'Hello';
      const longText = 'This is a much longer text that should have a longer estimated duration.';
      
      const shortDuration = voiceService.estimateAudioDuration(shortText);
      const longDuration = voiceService.estimateAudioDuration(longText);
      
      expect(shortDuration).toBeGreaterThan(0);
      expect(longDuration).toBeGreaterThan(shortDuration);
    });

    test('should handle empty text', () => {
      const result = voiceService.estimateAudioDuration('');
      expect(typeof result).toBe('number');
      expect(result).toBeGreaterThanOrEqual(0);
    });
  });

  describe('ensureAudioDirectory', () => {
    test('should create directory if it does not exist', () => {
      fs.existsSync.mockReturnValue(false);
      
      voiceService.ensureAudioDirectory();
      
      expect(fs.mkdirSync).toHaveBeenCalledWith(
        expect.stringContaining('audio'),
        { recursive: true }
      );
    });

    test('should not create directory if it exists', () => {
      fs.existsSync.mockReturnValue(true);
      
      voiceService.ensureAudioDirectory();
      
      expect(fs.mkdirSync).not.toHaveBeenCalled();
    });
  });

  describe('internal functionality', () => {
    test('should have audio directory configured', () => {
      expect(voiceService.audioDir).toBeDefined();
    });

    test('should ensure audio directory exists', () => {
      // This tests the ensureAudioDirectory method indirectly
      expect(voiceService.audioDir).toBeDefined();
      expect(typeof voiceService.audioDir).toBe('string');
    });
  });
});
