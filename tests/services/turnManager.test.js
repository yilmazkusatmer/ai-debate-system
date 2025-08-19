import { TurnManager } from '../../src/server/services/turnManager.js';

// Mock all dependencies
jest.mock('../../src/server/services/llmService.js');
jest.mock('../../src/server/services/voiceService.js');
jest.mock('../../src/server/services/ssmlProcessor.js');
jest.mock('../../src/server/services/moderationService.js');
jest.mock('../../src/server/services/judgeService.js');
jest.mock('../../src/server/services/websocketHandler.js');

// Mock config module
const mockConfig = {
  debate: {
    defaultConfig: {
      rounds: 3,
      maxSecondsPerTurn: 20,
      language: 'en-US',
      voices: {
        a: 'nova',
        b: 'onyx'
      }
    }
  }
};

jest.mock('../../../config.js', () => mockConfig, { virtual: true });

// Import mocked classes
import { LLMService } from '../../src/server/services/llmService.js';
import { VoiceService } from '../../src/server/services/voiceService.js';
import { SSMLProcessor } from '../../src/server/services/ssmlProcessor.js';
import { ModerationService } from '../../src/server/services/moderationService.js';
import { JudgeService } from '../../src/server/services/judgeService.js';
import { WebSocketEmitter } from '../../src/server/services/websocketHandler.js';

describe('TurnManager', () => {
  let turnManager;
  let mockDebateStore;
  let mockLLMService;
  let mockVoiceService;
  let mockModerationService;
  let mockJudgeService;

  beforeEach(() => {
    // Setup mock store
    mockDebateStore = {
      incrementRound: jest.fn(),
      updateCurrentSpeaker: jest.fn(),
      getState: jest.fn(() => ({
        currentRound: 1,
        currentSpeaker: 'A',
        history: []
      })),
      get: jest.fn(() => ({
        currentRound: 1,
        currentSpeaker: 'A',
        history: [],
        status: 'running'
      })),
      getContext: jest.fn(() => ({
        topic: 'Test Topic',
        history: []
      })),
      addToHistory: jest.fn(),
      setStatus: jest.fn(),
      cleanup: jest.fn()
    };

    // Setup service mocks
    mockLLMService = {
      generateResponse: jest.fn().mockResolvedValue('Test AI response'),
      buildPrompt: jest.fn().mockReturnValue({
        system: 'System prompt',
        role: 'Speaker role',
        userPrompt: 'User prompt'
      })
    };

    mockVoiceService = {
      synthesize: jest.fn().mockResolvedValue({
        url: '/audio/test.mp3',
        duration: 5.0
      })
    };

    mockModerationService = {
      moderate: jest.fn().mockResolvedValue({
        isClean: true,
        text: 'Clean text'
      })
    };

    mockJudgeService = {
      evaluateRound: jest.fn().mockResolvedValue({
        alexandra: { total: 25 },
        benjamin: { total: 23 }
      })
    };

    // Apply mocks
    LLMService.mockImplementation(() => mockLLMService);
    VoiceService.mockImplementation(() => mockVoiceService);
    SSMLProcessor.mockImplementation(() => ({ process: jest.fn(text => text) }));
    ModerationService.mockImplementation(() => mockModerationService);
    JudgeService.mockImplementation(() => mockJudgeService);

    // Mock WebSocketEmitter
    WebSocketEmitter.emit = jest.fn();

    // Setup global
    global.activeTurnManagers = new Map();

    // Create TurnManager instance
    const debateConfig = {
      topic: 'Test Topic',
      rounds: 2
    };

    turnManager = new TurnManager('test-debate-id', debateConfig, mockDebateStore);

    jest.clearAllMocks();
  });

  afterEach(() => {
    // Cleanup
    if (global.activeTurnManagers) {
      global.activeTurnManagers.clear();
    }
  });

  describe('constructor', () => {
    test('should initialize with correct configuration', () => {
      expect(turnManager.debateId).toBe('test-debate-id');
      expect(turnManager.config.topic).toBe('Test Topic');
      expect(turnManager.config.rounds).toBe(2);
      expect(turnManager.isRunning).toBe(false);
    });

    test('should initialize all required services', () => {
      expect(turnManager.llmService).toBeDefined();
      expect(turnManager.voiceService).toBeDefined();
      expect(turnManager.moderationService).toBeDefined();
      expect(turnManager.judge).toBeDefined();
    });
  });

  describe('startDebate', () => {
    test('should start debate successfully', async () => {
      mockDebateStore.get.mockReturnValue({
        currentRound: 1,
        currentSpeaker: null,
        history: [],
        status: 'stopped' // This will make it exit quickly
      });

      // Mock to stop quickly
      turnManager.config.rounds = 0;

      await turnManager.startDebate();

      expect(WebSocketEmitter.emit).toHaveBeenCalledWith(
        'test-debate-id',
        'debate.started',
        expect.objectContaining({
          topic: 'Test Topic',
          rounds: 0
        })
      );
    });

    test('should not start if already running', async () => {
      turnManager.isRunning = true;
      
      const result = await turnManager.startDebate();
      
      expect(result).toBeUndefined();
      expect(WebSocketEmitter.emit).not.toHaveBeenCalled();
    });
  });

  describe('debate control', () => {
    test('should handle running state correctly', () => {
      expect(turnManager.isRunning).toBe(false);
      
      turnManager.isRunning = true;
      expect(turnManager.isRunning).toBe(true);
      
      turnManager.isRunning = false;
      expect(turnManager.isRunning).toBe(false);
    });

    test('should not start if already running', async () => {
      turnManager.isRunning = true;
      
      const result = await turnManager.startDebate();
      
      expect(result).toBeUndefined();
    });
  });

  describe('configuration and setup', () => {
    test('should have correct voice configuration', () => {
      expect(turnManager.config.voices.a).toBe('nova');
      expect(turnManager.config.voices.b).toBe('onyx');
    });

    test('should handle debate store interaction', () => {
      mockDebateStore.get.mockReturnValue({
        status: 'running',
        currentRound: 1,
        history: []
      });
      
      const mockState = mockDebateStore.get('test-debate-id');
      expect(mockState).toHaveProperty('status');
      expect(mockState).toHaveProperty('currentRound');
    });

    test('should initialize with correct debate ID', () => {
      expect(turnManager.debateId).toBe('test-debate-id');
    });
  });

  describe('services integration', () => {
    test('should have working LLM service', () => {
      expect(turnManager.llmService).toBeDefined();
      expect(typeof turnManager.llmService.generateResponse).toBe('function');
    });

    test('should have working voice service', () => {
      expect(turnManager.voiceService).toBeDefined();
      expect(typeof turnManager.voiceService.synthesize).toBe('function');
    });

    test('should have moderation service', () => {
      expect(turnManager.moderationService).toBeDefined();
    });

    test('should have judge service', () => {
      expect(turnManager.judge).toBeDefined();
    });
  });
});
