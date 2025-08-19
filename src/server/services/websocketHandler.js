/**
 * WebSocket handler for real-time communication
 */
export class WebSocketHandler {
  constructor(io) {
    this.io = io;
    this.connectedClients = new Map();
    this.debateRooms = new Map();
  }

  /**
   * Initialize WebSocket event handlers
   */
  initialize() {
    this.io.on('connection', (socket) => {
      console.log(`Client connected: ${socket.id}`);
      
      // Store client info
      this.connectedClients.set(socket.id, {
        socket: socket,
        debateId: null,
        connectedAt: new Date().toISOString()
      });

      // Handle joining a debate room
      socket.on('join_debate', (data) => {
        this.handleJoinDebate(socket, data);
      });

      // Handle leaving a debate room
      socket.on('leave_debate', (data) => {
        this.handleLeaveDebate(socket, data);
      });

      // Handle audience prompts (optional feature)
      socket.on('audience.prompt', (data) => {
        this.handleAudiencePrompt(socket, data);
      });

      // Handle voting (optional feature)
      socket.on('vote.cast', (data) => {
        this.handleVoteCast(socket, data);
      });

      // Handle audio finished event
      socket.on('audio.finished', (data) => {
        this.handleAudioFinished(socket, data);
      });

      // Handle client heartbeat
      socket.on('ping', () => {
        socket.emit('pong');
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        this.handleDisconnect(socket);
      });

      // Send welcome message
      socket.emit('connected', {
        socketId: socket.id,
        serverTime: new Date().toISOString(),
        message: 'Connected to AI Debate System'
      });
    });

    console.log('WebSocket handler initialized');
  }

  /**
   * Handle client joining a debate room
   */
  handleJoinDebate(socket, data) {
    try {
      const { debateId } = data;
      
      if (!debateId) {
        socket.emit('error', { message: 'Debate ID required' });
        return;
      }

      // Leave previous room if any
      const client = this.connectedClients.get(socket.id);
      if (client && client.debateId) {
        socket.leave(client.debateId);
      }

      // Join new room
      socket.join(debateId);
      client.debateId = debateId;

      // Track room members
      if (!this.debateRooms.has(debateId)) {
        this.debateRooms.set(debateId, new Set());
      }
      this.debateRooms.get(debateId).add(socket.id);

      console.log(`Client ${socket.id} joined debate ${debateId}`);
      
      socket.emit('debate.joined', { 
        debateId,
        roomSize: this.debateRooms.get(debateId).size
      });

      // Notify others in the room
      socket.to(debateId).emit('audience.joined', {
        audienceCount: this.debateRooms.get(debateId).size
      });

    } catch (error) {
      console.error('Error handling join debate:', error);
      socket.emit('error', { message: 'Failed to join debate' });
    }
  }

  /**
   * Handle client leaving a debate room
   */
  handleLeaveDebate(socket, data) {
    try {
      const { debateId } = data;
      const client = this.connectedClients.get(socket.id);
      
      if (client && client.debateId === debateId) {
        socket.leave(debateId);
        client.debateId = null;

        // Remove from room tracking
        if (this.debateRooms.has(debateId)) {
          this.debateRooms.get(debateId).delete(socket.id);
          
          // Clean up empty rooms
          if (this.debateRooms.get(debateId).size === 0) {
            this.debateRooms.delete(debateId);
          } else {
            // Notify remaining audience
            socket.to(debateId).emit('audience.left', {
              audienceCount: this.debateRooms.get(debateId).size
            });
          }
        }

        console.log(`Client ${socket.id} left debate ${debateId}`);
        socket.emit('debate.left', { debateId });
      }

    } catch (error) {
      console.error('Error handling leave debate:', error);
      socket.emit('error', { message: 'Failed to leave debate' });
    }
  }

  /**
   * Handle audience prompts (future feature)
   */
  handleAudiencePrompt(socket, data) {
    try {
      const client = this.connectedClients.get(socket.id);
      if (!client || !client.debateId) {
        socket.emit('error', { message: 'Not in a debate room' });
        return;
      }

      const { text } = data;
      if (!text || text.trim().length === 0) {
        socket.emit('error', { message: 'Prompt text required' });
        return;
      }

      console.log(`Audience prompt from ${socket.id}: ${text.substring(0, 100)}`);
      
      // For now, just acknowledge. In the future, this could influence the debate
      socket.emit('prompt.received', { 
        message: 'Prompt received',
        text: text.substring(0, 100) + (text.length > 100 ? '...' : '')
      });

    } catch (error) {
      console.error('Error handling audience prompt:', error);
      socket.emit('error', { message: 'Failed to process prompt' });
    }
  }

  /**
   * Handle vote casting
   */
  handleVoteCast(socket, data) {
    try {
      const client = this.connectedClients.get(socket.id);
      if (!client || !client.debateId) {
        socket.emit('error', { message: 'Not in a debate room' });
        return;
      }

      const { choice } = data;
      if (!['A', 'B'].includes(choice)) {
        socket.emit('error', { message: 'Invalid vote choice' });
        return;
      }

      const debateId = client.debateId;
      
      // Store vote (in production, use proper storage)
      if (!this.votes) this.votes = new Map();
      if (!this.votes.has(debateId)) {
        this.votes.set(debateId, new Map());
      }
      
      this.votes.get(debateId).set(socket.id, {
        choice,
        timestamp: new Date().toISOString()
      });

      console.log(`Vote cast by ${socket.id}: ${choice} for debate ${debateId}`);
      
      socket.emit('vote.confirmed', { choice });

      // Broadcast vote update to room (without revealing individual votes)
      const debateVotes = this.votes.get(debateId);
      const voteCounts = this.calculateVoteCounts(debateVotes);
      
      this.io.to(debateId).emit('vote.update', voteCounts);

    } catch (error) {
      console.error('Error handling vote cast:', error);
      socket.emit('error', { message: 'Failed to cast vote' });
    }
  }

  /**
   * Handle audio finished event from frontend
   */
  handleAudioFinished(socket, data) {
    try {
      const client = this.connectedClients.get(socket.id);
      if (!client || !client.debateId) {
        socket.emit('error', { message: 'Not in a debate room' });
        return;
      }

      const { speaker } = data;
      if (!['A', 'B'].includes(speaker)) {
        socket.emit('error', { message: 'Invalid speaker' });
        return;
      }

      const debateId = client.debateId;
      
      console.log(`🔊 Frontend reports audio finished: Speaker ${speaker} in debate ${debateId}`);
      
      // Find the TurnManager for this debate and notify it
      if (global.activeTurnManagers && global.activeTurnManagers.has(debateId)) {
        const turnManager = global.activeTurnManagers.get(debateId);
        turnManager.onAudioFinished(speaker);
      }

    } catch (error) {
      console.error('Error handling audio finished:', error);
      socket.emit('error', { message: 'Failed to process audio finished' });
    }
  }

  /**
   * Handle client disconnection
   */
  handleDisconnect(socket) {
    try {
      const client = this.connectedClients.get(socket.id);
      
      if (client && client.debateId) {
        // Remove from debate room
        const debateId = client.debateId;
        
        if (this.debateRooms.has(debateId)) {
          this.debateRooms.get(debateId).delete(socket.id);
          
          if (this.debateRooms.get(debateId).size === 0) {
            this.debateRooms.delete(debateId);
          } else {
            // Notify remaining audience
            socket.to(debateId).emit('audience.left', {
              audienceCount: this.debateRooms.get(debateId).size
            });
          }
        }
      }

      this.connectedClients.delete(socket.id);
      console.log(`Client disconnected: ${socket.id}`);

    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  }

  /**
   * Calculate vote counts without revealing individual votes
   */
  calculateVoteCounts(debateVotes) {
    const counts = { A: 0, B: 0, total: 0 };
    
    if (debateVotes) {
      for (const vote of debateVotes.values()) {
        counts[vote.choice]++;
        counts.total++;
      }
    }
    
    return counts;
  }

  /**
   * Get connected clients count
   */
  getConnectionStats() {
    return {
      totalConnections: this.connectedClients.size,
      activeDebates: this.debateRooms.size,
      roomSizes: Array.from(this.debateRooms.values()).map(room => room.size)
    };
  }

  /**
   * Broadcast to all clients in a debate room
   */
  broadcastToDebate(debateId, event, data) {
    this.io.to(debateId).emit(event, data);
  }

  /**
   * Send message to specific client
   */
  sendToClient(socketId, event, data) {
    const client = this.connectedClients.get(socketId);
    if (client) {
      client.socket.emit(event, data);
    }
  }
}

/**
 * Singleton instance for WebSocket emission from other services
 */
class WebSocketEmitter {
  static instance = null;

  static setInstance(wsHandler) {
    this.instance = wsHandler;
  }

  static emit(debateId, event, data) {
    if (this.instance) {
      this.instance.broadcastToDebate(debateId, event, data);
    } else {
      console.warn('WebSocket emitter not initialized');
    }
  }

  static getStats() {
    return this.instance ? this.instance.getConnectionStats() : null;
  }
}

export { WebSocketEmitter };
