import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import config from '../../config.js';
import { DebateRouter } from './routes/debate.js';
import { WebSocketHandler } from './services/websocketHandler.js';
import { WebSocketEmitter } from './services/websocketHandler.js';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: config.server.clientUrl,
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors({
  origin: config.server.clientUrl
}));
app.use(express.json());

// Serve static audio files
app.use('/audio', express.static('public/audio'));

// Serve static frontend files
app.use(express.static('public'));

// Routes
app.use('/api/debate', DebateRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'AI Debate System'
  });
});

// WebSocket handling
const wsHandler = new WebSocketHandler(io);
wsHandler.initialize();

// Set WebSocket emitter instance for other services
WebSocketEmitter.setInstance(wsHandler);

const PORT = process.env.PORT || config.server.port;

server.listen(PORT, () => {
console.log(`🤖 NOVA-9 AI Debate System running on port ${PORT}`);
  console.log(`🌐 Frontend: http://localhost:${PORT}`);
  console.log(`🔧 WebSocket endpoint: ws://localhost:${PORT}`);
  console.log(`🎯 Open your browser: http://localhost:${PORT}`);
});
