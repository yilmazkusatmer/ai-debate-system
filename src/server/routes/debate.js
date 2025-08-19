import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { TurnManager } from '../services/turnManager.js';
import { DebateStore } from '../services/debateStore.js';

const router = express.Router();
const debateStore = new DebateStore();

/**
 * POST /debate/start
 * Start a new debate session
 */
router.post('/start', async (req, res) => {
  try {
    const debateConfig = req.body;
    const debateId = uuidv4();
    
    // Validate configuration
    if (!debateConfig.topic || debateConfig.topic.trim().length === 0) {
      return res.status(400).json({ 
        error: 'Topic is required and cannot be empty' 
      });
    }

    // Create debate state
    const debateState = {
      id: debateId,
      config: debateConfig,
      currentRound: 0,
      lastUtteranceA: '',
      lastUtteranceB: '',
      history: [],
      status: 'running',
      createdAt: new Date().toISOString()
    };

    // Store debate state
    debateStore.set(debateId, debateState);

    // Initialize turn manager
    const turnManager = new TurnManager(debateId, debateConfig, debateStore);
    
    // Start debate asynchronously
    setImmediate(() => {
      turnManager.startDebate().catch(error => {
        console.error(`Error in debate ${debateId}:`, error);
        debateStore.setStatus(debateId, 'error');
      });
    });

    res.json({
      debateId,
      status: 'running',
      config: debateConfig
    });

  } catch (error) {
    console.error('Error starting debate:', error);
    res.status(500).json({ 
      error: 'Failed to start debate',
      details: error.message 
    });
  }
});

/**
 * POST /debate/stop
 * Stop an ongoing debate
 */
router.post('/stop', async (req, res) => {
  try {
    const { debateId } = req.body;
    
    if (!debateId) {
      return res.status(400).json({ 
        error: 'Debate ID is required' 
      });
    }

    const debate = debateStore.get(debateId);
    if (!debate) {
      return res.status(404).json({ 
        error: 'Debate not found' 
      });
    }

    // Update status
    debateStore.setStatus(debateId, 'stopped');

    res.json({
      debateId,
      status: 'stopped'
    });

  } catch (error) {
    console.error('Error stopping debate:', error);
    res.status(500).json({ 
      error: 'Failed to stop debate',
      details: error.message 
    });
  }
});

/**
 * GET /debate/:id/status
 * Get current debate status
 */
router.get('/:id/status', (req, res) => {
  try {
    const debateId = req.params.id;
    const debate = debateStore.get(debateId);
    
    if (!debate) {
      return res.status(404).json({ 
        error: 'Debate not found' 
      });
    }

    res.json({
      debateId,
      status: debate.status,
      currentRound: debate.currentRound,
      totalRounds: debate.config.rounds,
      history: debate.history
    });

  } catch (error) {
    console.error('Error getting debate status:', error);
    res.status(500).json({ 
      error: 'Failed to get debate status',
      details: error.message 
    });
  }
});

export { router as DebateRouter };
