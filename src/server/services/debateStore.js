/**
 * In-memory storage for debate states
 * In production, this could be replaced with Redis or a database
 */
export class DebateStore {
  constructor() {
    this.debates = new Map();
    this.cleanup();
  }

  /**
   * Store a debate state
   */
  set(debateId, debateState) {
    this.debates.set(debateId, { 
      ...debateState, 
      lastUpdated: new Date().toISOString() 
    });
  }

  /**
   * Get a debate state
   */
  get(debateId) {
    return this.debates.get(debateId);
  }

  /**
   * Update debate status
   */
  setStatus(debateId, status) {
    const debate = this.get(debateId);
    if (debate) {
      debate.status = status;
      debate.lastUpdated = new Date().toISOString();
      this.set(debateId, debate);
    }
  }

  /**
   * Add utterance to history
   */
  addUtterance(debateId, speaker, text) {
    const debate = this.get(debateId);
    if (debate) {
      const utterance = {
        speaker,
        text,
        ts: new Date().toISOString()
      };
      
      debate.history.push(utterance);
      
      if (speaker === 'A') {
        debate.lastUtteranceA = text;
      } else {
        debate.lastUtteranceB = text;
      }
      
      debate.lastUpdated = new Date().toISOString();
      this.set(debateId, debate);
    }
  }

  /**
   * Increment current round
   */
  incrementRound(debateId) {
    const debate = this.get(debateId);
    if (debate) {
      debate.currentRound++;
      debate.lastUpdated = new Date().toISOString();
      this.set(debateId, debate);
    }
  }

  /**
   * Get debate context for AI (last few exchanges)
   */
  getContext(debateId, maxEntries = 6) {
    const debate = this.get(debateId);
    if (!debate) return [];
    
    return debate.history.slice(-maxEntries);
  }

  /**
   * Delete a debate
   */
  delete(debateId) {
    this.debates.delete(debateId);
  }

  /**
   * Get all active debates
   */
  getActiveDebates() {
    return Array.from(this.debates.values()).filter(
      debate => debate.status === 'running'
    );
  }

  /**
   * Clean up old debates (older than 1 hour)
   */
  cleanup() {
    setInterval(() => {
      const now = Date.now();
      const oneHourAgo = now - (60 * 60 * 1000);
      
      for (const [debateId, debate] of this.debates.entries()) {
        const lastUpdated = new Date(debate.lastUpdated).getTime();
        if (lastUpdated < oneHourAgo) {
          console.log(`Cleaning up old debate: ${debateId}`);
          this.delete(debateId);
        }
      }
    }, 10 * 60 * 1000); // Run cleanup every 10 minutes
  }
}
