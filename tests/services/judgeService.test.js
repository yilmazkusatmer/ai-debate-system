import { JudgeService } from '../../src/server/services/judgeService.js';

describe('JudgeService', () => {
  let judgeService;

  beforeEach(() => {
    judgeService = new JudgeService();
  });

  describe('parseScores', () => {
    test('should parse valid JSON scores correctly', () => {
      const validJson = `{
        "alexandra": {
          "emotionality": 8,
          "creativity": 7,
          "persuasiveness": 9,
          "humor": 6,
          "rhetoric": 8
        },
        "benjamin": {
          "emotionality": 7,
          "creativity": 6,
          "persuasiveness": 7,
          "humor": 5,
          "rhetoric": 7
        }
      }`;

      const result = judgeService.parseScores(validJson);

      expect(result).toEqual({
        alexandra: {
          emotionality: 8,
          creativity: 7,
          persuasiveness: 9,
          humor: 6,
          rhetoric: 8,
          total: 38
        },
        benjamin: {
          emotionality: 7,
          creativity: 6,
          persuasiveness: 7,
          humor: 5,
          rhetoric: 7,
          total: 32
        }
      });
    });

    test('should return null for invalid JSON', () => {
      const invalidJson = 'not valid json';
      const result = judgeService.parseScores(invalidJson);
      expect(result).toBeNull();
    });

    test('should handle missing properties with defaults', () => {
      const partialJson = `{
        "alexandra": {
          "emotionality": 8
        },
        "benjamin": {}
      }`;

      const result = judgeService.parseScores(partialJson);
      
      expect(result.alexandra.emotionality).toBe(8);
      expect(result.alexandra.creativity).toBe(5); // default
      expect(result.benjamin.emotionality).toBe(5); // default
    });
  });

  describe('getDefaultScores', () => {
    test('should return balanced default scores', () => {
      const result = judgeService.getDefaultScores();
      
      expect(result).toEqual({
        alexandra: {
          emotionality: 5,
          creativity: 5,
          persuasiveness: 5,
          humor: 5,
          rhetoric: 5,
          total: 25
        },
        benjamin: {
          emotionality: 5,
          creativity: 5,
          persuasiveness: 5,
          humor: 5,
          rhetoric: 5,
          total: 25
        }
      });
    });
  });

  describe('num', () => {
    test('should clamp values between 0 and 10', () => {
      expect(judgeService.num(-5)).toBe(0);
      expect(judgeService.num(15)).toBe(10);
      expect(judgeService.num(7)).toBe(7);
    });

    test('should handle non-numeric values', () => {
      expect(judgeService.num('invalid')).toBe(5);
      expect(judgeService.num(null)).toBe(0); // Number(null) = 0
      expect(judgeService.num(undefined)).toBe(5); // Number(undefined) = NaN
    });

    test('should round decimal values', () => {
      expect(judgeService.num(7.3)).toBe(7);
      expect(judgeService.num(7.8)).toBe(8);
    });
  });
});