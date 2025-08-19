import { io } from 'socket.io-client';

/**
 * WebSocket Manager for real-time communication
 */
export class SocketManager {
  constructor() {
    this.socket = null;
    this.eventHandlers = new Map();
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.currentDebateId = null;
  }

  /**
   * Connect to WebSocket server
   */
  async connect() {
    try {
      // Disconnect existing connection
      if (this.socket) {
        this.disconnect();
      }

      // Create new socket connection
      this.socket = io('/', {
        transports: ['websocket', 'polling'],
        upgrade: true,
        rememberUpgrade: true,
        timeout: 10000
      });

      // Setup internal event handlers
      this.setupInternalHandlers();

      // Wait for connection
      return new Promise((resolve, reject) => {
        const connectionTimeout = setTimeout(() => {
          reject(new Error('Connection timeout'));
        }, 10000);

        this.socket.on('connected', (data) => {
          clearTimeout(connectionTimeout);
          this.isConnected = true;
          this.reconnectAttempts = 0;
          console.log('WebSocket connected:', data);
          resolve(data);
        });

        this.socket.on('connect_error', (error) => {
          clearTimeout(connectionTimeout);
          console.error('WebSocket connection error:', error);
          reject(error);
        });
      });

    } catch (error) {
      console.error('Error connecting to WebSocket:', error);
      throw error;
    }
  }

  /**
   * Setup internal socket event handlers
   */
  setupInternalHandlers() {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit('internal:connected');
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      console.log('WebSocket disconnected:', reason);
      this.emit('disconnect', { reason });
      
      // Attempt reconnection for certain reasons
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, don't reconnect automatically
        return;
      }
      
      this.attemptReconnection();
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this.emit('error', { message: error.message });
      this.attemptReconnection();
    });

    // Relay all other events to registered handlers
    const originalOn = this.socket.on.bind(this.socket);
    this.socket.on = (eventName, handler) => {
      if (['connect', 'disconnect', 'connect_error'].includes(eventName)) {
        return originalOn(eventName, handler);
      }
      
      // Wrap handler to emit to our event system
      return originalOn(eventName, (data) => {
        handler(data);
        this.emit(eventName, data);
      });
    };
  }

  /**
   * Attempt to reconnect
   */
  attemptReconnection() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      this.emit('error', { message: 'Connection lost. Please refresh the page.' });
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.isConnected) {
        this.connect().catch(error => {
          console.error('Reconnection failed:', error);
        });
      }
    }, delay);
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnected = false;
    this.currentDebateId = null;
    this.eventHandlers.clear();
  }

  /**
   * Register event handler
   */
  on(eventName, handler) {
    if (!this.eventHandlers.has(eventName)) {
      this.eventHandlers.set(eventName, []);
    }
    this.eventHandlers.get(eventName).push(handler);
    
    // Also register with socket if connected
    if (this.socket) {
      this.socket.on(eventName, handler);
    }
  }

  /**
   * Remove event handler
   */
  off(eventName, handler) {
    const handlers = this.eventHandlers.get(eventName);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
    
    // Also remove from socket
    if (this.socket) {
      this.socket.off(eventName, handler);
    }
  }

  /**
   * Emit event to handlers
   */
  emit(eventName, data) {
    const handlers = this.eventHandlers.get(eventName);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`Error in event handler for ${eventName}:`, error);
        }
      });
    }
  }

  /**
   * Send event to server
   */
  send(eventName, data) {
    if (!this.socket || !this.isConnected) {
      console.warn('Cannot send event, socket not connected');
      return false;
    }
    
    try {
      this.socket.emit(eventName, data);
      return true;
    } catch (error) {
      console.error('Error sending event:', error);
      return false;
    }
  }

  /**
   * Join a debate room
   */
  joinDebate(debateId) {
    if (!debateId) {
      console.error('Debate ID required to join debate');
      return false;
    }

    this.currentDebateId = debateId;
    return this.send('join_debate', { debateId });
  }

  /**
   * Leave current debate room
   */
  leaveDebate(debateId = null) {
    const targetId = debateId || this.currentDebateId;
    
    if (!targetId) {
      console.warn('No debate to leave');
      return false;
    }

    const result = this.send('leave_debate', { debateId: targetId });
    
    if (result) {
      this.currentDebateId = null;
    }
    
    return result;
  }

  /**
   * Send audience prompt
   */
  sendAudiencePrompt(text) {
    if (!text || text.trim().length === 0) {
      console.error('Prompt text required');
      return false;
    }

    return this.send('audience.prompt', { text: text.trim() });
  }

  /**
   * Cast a vote
   */
  castVote(choice) {
    if (!['A', 'B'].includes(choice)) {
      console.error('Invalid vote choice');
      return false;
    }

    return this.send('vote.cast', { choice });
  }

  /**
   * Send heartbeat ping
   */
  ping() {
    return this.send('ping');
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      socketId: this.socket ? this.socket.id : null,
      currentDebateId: this.currentDebateId,
      reconnectAttempts: this.reconnectAttempts
    };
  }

  /**
   * Check if currently in a debate
   */
  isInDebate() {
    return !!this.currentDebateId;
  }

  /**
   * Start heartbeat to keep connection alive
   */
  startHeartbeat(interval = 30000) {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        this.ping();
      }
    }, interval);
  }

  /**
   * Stop heartbeat
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Setup error recovery
   */
  setupErrorRecovery() {
    // Handle socket errors with automatic recovery
    this.on('error', (data) => {
      console.error('Socket error:', data);
      
      // If we're in a debate and connection is lost, try to rejoin
      if (this.currentDebateId && !this.isConnected) {
        setTimeout(() => {
          if (this.isConnected && this.currentDebateId) {
            console.log('Attempting to rejoin debate after error');
            this.joinDebate(this.currentDebateId);
          }
        }, 2000);
      }
    });

    // Handle reconnection
    this.on('internal:connected', () => {
      // Rejoin debate if we were in one
      if (this.currentDebateId) {
        console.log('Rejoining debate after reconnection');
        this.joinDebate(this.currentDebateId);
      }
    });
  }

  /**
   * Get debug information
   */
  getDebugInfo() {
    return {
      isConnected: this.isConnected,
      socketId: this.socket ? this.socket.id : null,
      currentDebateId: this.currentDebateId,
      reconnectAttempts: this.reconnectAttempts,
      maxReconnectAttempts: this.maxReconnectAttempts,
      eventHandlers: Array.from(this.eventHandlers.keys()),
      socketConnected: this.socket ? this.socket.connected : false,
      socketTransport: this.socket ? this.socket.io.engine.transport.name : null
    };
  }
}
