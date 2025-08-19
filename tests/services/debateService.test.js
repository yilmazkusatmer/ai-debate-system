import { DebateService } from '../../src/client/src/services/debateService.js';

// Mock fetch for testing
global.fetch = jest.fn();

describe('DebateService', () => {
  let debateService;

  beforeEach(() => {
    debateService = new DebateService();
    fetch.mockClear();
  });

  describe('validateConfig', () => {
    test('should validate correct configuration', () => {
      const validConfig = {
        topic: 'Valid debate topic',
        rounds: 5,
        maxSecondsPerTurn: 15
      };

      const result = debateService.validateConfig(validConfig);
      
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should reject empty topic', () => {
      const invalidConfig = {
        topic: '',
        rounds: 5
      };

      const result = debateService.validateConfig(invalidConfig);
      
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Topic is required');
    });

    test('should reject topic that is too long', () => {
      const invalidConfig = {
        topic: 'A'.repeat(201),
        rounds: 5
      };

      const result = debateService.validateConfig(invalidConfig);
      
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Topic must be less than 200 characters');
    });

    test('should reject invalid round count', () => {
      const invalidConfig = {
        topic: 'Valid topic',
        rounds: 10
      };

      const result = debateService.validateConfig(invalidConfig);
      
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Rounds must be between 3 and 7');
    });

    test('should reject invalid max seconds per turn', () => {
      const invalidConfig = {
        topic: 'Valid topic',
        rounds: 5,
        maxSecondsPerTurn: 30
      };

      const result = debateService.validateConfig(invalidConfig);
      
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Max seconds per turn must be between 12 and 22');
    });
  });

  describe('getDefaultConfig', () => {
    test('should return valid default configuration', () => {
      const config = debateService.getDefaultConfig();
      
      expect(config).toEqual({
        topic: '',
        rounds: 5,
        maxSecondsPerTurn: 20,
        language: 'de-DE',
        voices: {
          a: 'nova',
          b: 'onyx'
        },
        styleHints: {
          backchannels: true,
          humor: 'medium'
        }
      });

      const validation = debateService.validateConfig({ 
        ...config, 
        topic: 'Test topic' 
      });
      expect(validation.valid).toBe(true);
    });
  });

  describe('estimateDuration', () => {
    test('should calculate correct duration estimation', () => {
      const config = {
        rounds: 3,
        maxSecondsPerTurn: 20
      };

      const result = debateService.estimateDuration(config);
      
      // 3 rounds * 2 turns * 20 seconds + 3 rounds * 10 seconds buffer = 150 seconds
      expect(result.seconds).toBe(150);
      expect(result.minutes).toBe(3); // Math.ceil(150/60)
      expect(result.formatted).toBe('2m 30s');
    });

    test('should handle missing config', () => {
      const result = debateService.estimateDuration(null);
      expect(result).toBe(0);
    });
  });

  describe('formatDuration', () => {
    test('should format seconds only', () => {
      expect(debateService.formatDuration(45)).toBe('45s');
    });

    test('should format minutes only', () => {
      expect(debateService.formatDuration(120)).toBe('2m');
    });

    test('should format minutes and seconds', () => {
      expect(debateService.formatDuration(90)).toBe('1m 30s');
    });
  });

  describe('formatTopic', () => {
    test('should capitalize first letter and trim whitespace', () => {
      expect(debateService.formatTopic('  test topic  ')).toBe('Test topic');
    });

    test('should handle empty topic', () => {
      expect(debateService.formatTopic('')).toBe('');
      expect(debateService.formatTopic(null)).toBe('');
    });
  });

  describe('getAvailableVoices', () => {
    test('should return array of voice options', () => {
      const voices = debateService.getAvailableVoices();
      
      expect(Array.isArray(voices)).toBe(true);
      expect(voices.length).toBeGreaterThan(0);
      expect(voices[0]).toHaveProperty('id');
      expect(voices[0]).toHaveProperty('name');
      expect(voices[0]).toHaveProperty('gender');
    });
  });

  describe('getPresetTopics', () => {
    test('should return array of preset topics', () => {
      const topics = debateService.getPresetTopics();
      
      expect(Array.isArray(topics)).toBe(true);
      expect(topics.length).toBeGreaterThan(0);
      expect(typeof topics[0]).toBe('string');
    });
  });
});