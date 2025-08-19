import React, { useState, useEffect, useRef } from 'react';
import { DebateService } from './services/debateService';
import { AudioManager } from './services/audioManager';
import { SocketManager } from './services/socketManager';
import ControlPanel from './components/ControlPanel';
import AvatarStage from './components/AvatarStage';
import SubtitleArea from './components/SubtitleArea';
import VotingSection from './components/VotingSection';
import ErrorDisplay from './components/ErrorDisplay';

function App() {
  // Core state
  const [debateState, setDebateState] = useState({
    status: 'idle', // idle, starting, running, finished, error
    debateId: null,
    config: null,
    currentRound: 0,
    totalRounds: 5,
    currentSpeaker: null,
    isConnected: false
  });

  // UI state
  const [subtitle, setSubtitle] = useState({
    speaker: null,
    text: ''
  });

  const [error, setError] = useState(null);
  const [votes, setVotes] = useState({ A: 0, B: 0, total: 0 });
  const [userVote, setUserVote] = useState(null);

  // Service refs
  const debateService = useRef(new DebateService());
  const audioManager = useRef(new AudioManager());
  const socketManager = useRef(new SocketManager());

  // Initialize services
  useEffect(() => {
    initializeServices();
    
    return () => {
      cleanup();
    };
  }, []);

  const initializeServices = async () => {
    try {
      // Initialize audio manager
      await audioManager.current.initialize();

      // Setup WebSocket event handlers
      socketManager.current.on('connected', handleSocketConnected);
      socketManager.current.on('debate.started', handleDebateStarted);
      socketManager.current.on('turn.begin', handleTurnBegin);
      socketManager.current.on('subtitle', handleSubtitle);
      socketManager.current.on('audio.ready', handleAudioReady);
      socketManager.current.on('turn.end', handleTurnEnd);
      socketManager.current.on('debate.finished', handleDebateFinished);
      socketManager.current.on('vote.update', handleVoteUpdate);
      socketManager.current.on('error', handleSocketError);
      socketManager.current.on('disconnect', handleSocketDisconnected);

      // Connect to WebSocket
      await socketManager.current.connect();

    } catch (error) {
      console.error('Failed to initialize services:', error);
      setError('Failed to initialize system. Please refresh the page.');
    }
  };

  const cleanup = () => {
    socketManager.current.disconnect();
    audioManager.current.cleanup();
  };

  // WebSocket event handlers
  const handleSocketConnected = (data) => {
    console.log('Connected to server:', data);
    setDebateState(prev => ({ ...prev, isConnected: true }));
    setError(null);
  };

  const handleSocketDisconnected = () => {
    console.log('Disconnected from server');
    setDebateState(prev => ({ ...prev, isConnected: false }));
    setError('Connection lost. Trying to reconnect...');
  };

  const handleDebateStarted = (data) => {
    console.log('Debate started:', data);
    setDebateState(prev => ({
      ...prev,
      status: 'running',
      config: data,
      totalRounds: data.rounds,
      currentRound: 0
    }));
    setSubtitle({ speaker: null, text: 'Debate has started!' });
  };

  const handleTurnBegin = (data) => {
    console.log('Turn begin:', data);
    setDebateState(prev => ({
      ...prev,
      currentSpeaker: data.speaker,
      currentRound: prev.currentRound + (data.speaker === 'A' ? 1 : 0)
    }));
  };

  const handleSubtitle = (data) => {
    console.log('Subtitle:', data);
    setSubtitle({
      speaker: data.speaker,
      text: data.text
    });
  };

  const handleAudioReady = async (data) => {
    console.log('Audio ready:', data);
    try {
      await audioManager.current.playAudio(data.url, data.speaker);
      
      // Start lip sync animation
      if (audioManager.current.audioContext) {
        audioManager.current.startLipSync(data.speaker);
      }
    } catch (error) {
      console.error('Error playing audio:', error);
    }
  };

  const handleTurnEnd = (data) => {
    console.log('Turn end:', data);
    setDebateState(prev => ({
      ...prev,
      currentSpeaker: null
    }));
    
    // Stop lip sync animation
    audioManager.current.stopLipSync(data.speaker);
  };

  const handleDebateFinished = (data) => {
    console.log('Debate finished:', data);
    setDebateState(prev => ({
      ...prev,
      status: 'finished',
      currentSpeaker: null
    }));
    setSubtitle({
      speaker: null,
      text: data.summary || 'Debate has ended. Thank you for watching!'
    });
  };

  const handleVoteUpdate = (data) => {
    console.log('Vote update:', data);
    setVotes(data);
  };

  const handleSocketError = (data) => {
    console.error('Socket error:', data);
    setError(data.message || 'An error occurred');
  };

  // Debate control functions
  const startDebate = async (config) => {
    try {
      setError(null);
      setDebateState(prev => ({ ...prev, status: 'starting' }));

      const response = await debateService.current.startDebate(config);
      
      if (response.debateId) {
        setDebateState(prev => ({
          ...prev,
          debateId: response.debateId,
          config: config
        }));

        // Join the debate room via WebSocket
        socketManager.current.joinDebate(response.debateId);
      }

    } catch (error) {
      console.error('Error starting debate:', error);
      setError(error.message || 'Failed to start debate');
      setDebateState(prev => ({ ...prev, status: 'error' }));
    }
  };

  const stopDebate = async () => {
    try {
      if (debateState.debateId) {
        await debateService.current.stopDebate(debateState.debateId);
        socketManager.current.leaveDebate(debateState.debateId);
      }
      
      setDebateState({
        status: 'idle',
        debateId: null,
        config: null,
        currentRound: 0,
        totalRounds: 5,
        currentSpeaker: null,
        isConnected: debateState.isConnected
      });
      
      setSubtitle({ speaker: null, text: '' });
      setVotes({ A: 0, B: 0, total: 0 });
      setUserVote(null);
      
    } catch (error) {
      console.error('Error stopping debate:', error);
      setError(error.message || 'Failed to stop debate');
    }
  };

  const castVote = (choice) => {
    if (!userVote && debateState.status === 'finished') {
      setUserVote(choice);
      socketManager.current.castVote(choice);
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🤖 AI Debate System</h1>
        <div className="status-indicator">
          <div 
            className={`status-dot ${debateState.isConnected ? '' : 'disconnected'}`}
            style={{
              background: debateState.isConnected ? '#4caf50' : '#f44336'
            }}
          />
          <span>
            {debateState.isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </header>

      <main className="main-content">
        <ControlPanel
          debateState={debateState}
          onStartDebate={startDebate}
          onStopDebate={stopDebate}
        />

        <div className="avatar-stage">
          <AvatarStage
            currentSpeaker={debateState.currentSpeaker}
            debateStatus={debateState.status}
            currentRound={debateState.currentRound}
            totalRounds={debateState.totalRounds}
          />

          <SubtitleArea subtitle={subtitle} />

          {debateState.status === 'finished' && (
            <VotingSection
              votes={votes}
              userVote={userVote}
              onVote={castVote}
            />
          )}
        </div>
      </main>

      {error && (
        <ErrorDisplay
          message={error}
          onDismiss={() => setError(null)}
        />
      )}
    </div>
  );
}

export default App;
