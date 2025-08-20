# 🤖 AI Debate System

An AI-powered web system where two characters with different voices debate a freely entered topic, take turns speaking, respond to each other, and try to convince the other.

## ✨ Features

- **AI-powered Debates**: Two characters (female/male) with different personalities
- **Text-to-Speech**: Realistic voices with OpenAI TTS
- **Live Subtitles**: Synchronous display with typing animation
- **Visual Indicators**: Emoji-based characters with glow effects and status indicators
- **WebSocket Events**: Real-time communication between frontend and backend
- **Voting System**: Optional audience voting at the end
- **Responsive Design**: Works on desktop and mobile

## 🛠️ Tech Stack

### Backend
- **Node.js 20** with Express
- **OpenAI API** (GPT-4o-mini + TTS)
- **Socket.IO** for WebSocket communication
- **Moderation Service** for content security

### Frontend
- **Vite** + **React**
- **WebAudio API** for audio playback
- **Socket.IO Client** for real-time events
- **Modern CSS** with futuristic design and animations

## 🚀 Quick Start

### 1. Installation

```bash
# Clone repository
git clone [repository-url]
cd ai-debate-system

# Install backend dependencies
npm install

# Install frontend dependencies
npm run install:client
```

### 2. Configuration

Create a `config.js` file based on `config.example.js`:

```bash
cp config.example.js config.js
```

Add your OpenAI API keys:

```javascript
export const config = {
  openai: {
    apiKey: 'your-openai-api-key-here' // Replace with your API key
  },
  // ... rest of configuration
};
```

### 3. Start Development Server

```bash
# Start both servers simultaneously (Backend + Frontend)
npm run dev

# Or separately:
npm run dev:server  # Backend on port 3001
npm run dev:client  # Frontend on port 5173
```

### 4. Alternative: Docker Compose

**Prerequisites**: Docker and Docker Compose installed

```bash
# Start with Docker Compose (identical to npm run dev)
docker-compose up

# Or in background
docker-compose up -d

# Stop
docker-compose down
```

**Access:**
- Frontend: `http://localhost:5173` (Vite Dev Server)
- Backend: `http://localhost:3001`

**Note**: OpenAI API key is already configured in `docker-compose.yml`

### 5. Open the System

Go to `http://localhost:5173` in your browser.

## 📋 Usage

1. **Enter Topic**: Enter a debate topic (e.g., "4-day work week")
2. **Adjust Settings**: Number of rounds, voices, etc.
3. **Start Debate**: Click "Start Debate"
4. **Watch**: The characters debate automatically
5. **Vote**: After the end, you can vote

## 🎭 Character Personalities

### Alexandra (Female - Pro Position) 👩‍💼
- **Voice**: Nova (optimistic, humorous)
- **Style**: Vivid, light teasing, practical examples
- **Role**: Argues FOR the chosen topic

### Benjamin (Male - Contra Position) 👨‍💼
- **Voice**: Onyx (calm, structured)
- **Style**: Analytical, slightly sarcastic, clarifying questions
- **Role**: Argues AGAINST the chosen topic

## 🔧 Configuration

### Available Voices
- **nova**: Female, warm
- **shimmer**: Female, friendly  
- **onyx**: Male, deep
- **echo**: Male, clear
- **alloy**: Neutral
- **fable**: British accent

### Debate Settings
- **Rounds**: 1-7 rounds
- **Max Seconds per Turn**: 12-22 seconds
- **Style Hints**: Backchannels, humor level
- **Language**: German (de-DE), English (en-US), French (fr-FR), Italian (it-IT), Turkish (tr-TR)

## 🏗️ Architecture

### Backend Services

#### TurnManager
- Coordinates turn switching
- Calls LLM and TTS
- Manages debate state

#### VoiceService  
- OpenAI TTS integration
- Audio file management
- SSML processing

#### LLMService
- OpenAI GPT integration
- Prompt management
- Retry logic

#### ModerationService
- Content security
- Automatic replacement texts

#### WebSocketHandler
- Real-time events
- Room management
- Voting system

### Frontend Components

#### ControlPanel
- Debate configuration
- Start/stop controls
- Status display

#### AvatarStage
- Character representation with emojis
- Glow effects and animations
- Speaking/listening status indicators
- Progress tracking

#### SubtitleArea
- Live subtitles
- History display
- Typing animation

#### VotingSection
- Voting
- Result visualization
- Live updates

## 🌐 API Endpoints

### REST API
- `POST /api/debate/start` - Start new debate
- `POST /api/debate/stop` - Stop debate
- `GET /api/debate/:id/status` - Query status
- `GET /api/health` - Health check

### WebSocket Events

#### Server → Client
- `debate.started` - Debate was started
- `turn.begin` - Speaker begins
- `subtitle` - Subtitle text
- `audio.ready` - Audio is ready
- `turn.end` - Turn ended
- `debate.finished` - Debate finished
- `vote.update` - Voting update

#### Client → Server
- `join_debate` - Join debate room
- `leave_debate` - Leave room
- `vote.cast` - Cast vote
- `audience.prompt` - Audience input (optional)

## 🔒 Security

- **Content Moderation**: Automatic filtering of problematic content
- **Rate Limiting**: Protection against API abuse
- **Input Validation**: Validation of all user inputs
- **Error Handling**: Graceful degradation on errors

## 🐛 Troubleshooting

### OpenAI API Issues
```javascript
// Check config.js
export const config = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY || 'sk-...'
  }
};
```

### Audio Issues
- Browser requires user interaction for audio autoplay
- WebAudio API must be initialized
- Check CORS settings for audio files

### WebSocket Problems  
- Check proxy configuration in vite.config.js
- Control firewall/port settings
- Check browser console for errors

## 📈 Performance

### Audio Caching
- Generated audio files are cached for 1h
- Automatic cleanup of old files

### Memory Management
- Debate states are removed after 1h
- WebSocket connections automatically cleaned up

### Optimization
- Lazy loading for components
- Optimized audio compression
- Efficient state updates

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Variables
```bash
OPENAI_API_KEY=sk-...
PORT=3001
CLIENT_URL=https://yourdomain.com
NODE_ENV=production
```

### Docker Development (Alternative Start Method)

The system includes Docker Compose configuration for easy development:

```bash
# Start development environment
docker-compose up

# Includes:
# - Hot reload for both frontend and backend
# - Volume mounting for live code changes
# - Same ports as local development (3001, 5173)
```

### Docker Production
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)  
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🙏 Credits

- **OpenAI** for GPT and TTS APIs
- **Socket.IO** for WebSocket framework
- **Vite** for build tooling
- **React** for UI framework

---

**AI Debate System** - Where artificial intelligence meets intelligent debate. 🤖✨