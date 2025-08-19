import { LLMService } from '../../src/server/services/llmService.js';

// Mock OpenAI
const mockOpenAI = {
  chat: {
    completions: {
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
  },
  debate: {
    defaultConfig: {
      maxSecondsPerTurn: 20
    }
  }
};

jest.mock('../../../config.js', () => mockConfig, { virtual: true });

describe('LLMService', () => {
  let llmService;

  beforeEach(() => {
    llmService = new LLMService();
    jest.clearAllMocks();
  });

  describe('generateResponse', () => {
    test('should generate response with valid prompt', async () => {
      // Mock successful OpenAI response
      const mockResponse = {
        choices: [{
          message: {
            content: 'This is a test response from the AI.'
          }
        }]
      };
      
      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const prompt = {
        system: 'You are a debate participant.',
        role: 'Alexandra argues for the topic',
        userPrompt: 'Argue for remote work benefits'
      };

      const result = await llmService.generateResponse(prompt);

      expect(result).toBe('This is a test response from the AI.');
      expect(mockOpenAI.chat.completions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: prompt.system
            },
            {
              role: 'user',
              content: `${prompt.role}\n\n${prompt.userPrompt}`
            }
          ]
        })
      );
    });

    test('should handle GPT-5 model correctly', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: 'GPT-5 response'
          }
        }]
      };
      
      // Mock GPT-5 response method
      llmService.generateGPT5Response = jest.fn().mockResolvedValue('GPT-5 response');

      const prompt = {
        system: 'System prompt',
        role: 'Role',
        userPrompt: 'User prompt'
      };

      const result = await llmService.generateResponse(prompt, 'gpt-5-turbo');

      expect(result).toBe('GPT-5 response');
      expect(llmService.generateGPT5Response).toHaveBeenCalledWith(prompt, 'gpt-5-turbo');
    });

    test('should handle OpenAI API errors gracefully', async () => {
      mockOpenAI.chat.completions.create.mockRejectedValue(new Error('API Error'));

      const prompt = {
        system: 'System',
        role: 'Role',
        userPrompt: 'Prompt'
      };

      await expect(llmService.generateResponse(prompt)).rejects.toThrow('API Error');
    });

    test('should handle empty response', async () => {
      const mockResponse = {
        choices: []
      };
      
      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const prompt = {
        system: 'System',
        role: 'Role',
        userPrompt: 'Prompt'
      };

      await expect(llmService.generateResponse(prompt)).rejects.toThrow('Empty response from OpenAI');
    });
  });

  describe('calculateMaxTokens', () => {
    test('should calculate tokens based on max seconds', () => {
      const result = llmService.calculateMaxTokens(20);
      
      // Should return a reasonable token count for 20 seconds
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThan(1000); // Reasonable upper bound
    });

    test('should handle zero seconds', () => {
      const result = llmService.calculateMaxTokens(0);
      expect(result).toBeGreaterThan(0); // Should have minimum tokens
    });
  });

  describe('internal methods', () => {
    test('should have openai client initialized', () => {
      expect(llmService.openai).toBeDefined();
    });

    test('should calculate max tokens correctly', () => {
      const result = llmService.calculateMaxTokens(20);
      expect(typeof result).toBe('number');
      expect(result).toBeGreaterThan(0);
      expect(result).toBeLessThan(1000);
    });
  });
});
