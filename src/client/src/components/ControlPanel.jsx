import React, { useState, useEffect } from 'react';
import { DebateService } from '../services/debateService';

const ControlPanel = ({ debateState, onStartDebate, onStopDebate }) => {
  const [config, setConfig] = useState(new DebateService().getDefaultConfig());
  const [errors, setErrors] = useState([]);
  const [showPresets, setShowPresets] = useState(false);

  const debateService = new DebateService();

  // Validate form on config changes
  useEffect(() => {
    const validation = debateService.validateConfig(config);
    setErrors(validation.errors);
  }, [config]);

  const handleConfigChange = (field, value) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleVoiceChange = (speaker, voice) => {
    setConfig(prev => ({
      ...prev,
      voices: {
        ...prev.voices,
        [speaker]: voice
      }
    }));
  };

  const handleStyleChange = (field, value) => {
    setConfig(prev => ({
      ...prev,
      styleHints: {
        ...prev.styleHints,
        [field]: value
      }
    }));
  };

  const handlePresetSelect = (topic) => {
    handleConfigChange('topic', topic);
    setShowPresets(false);
  };

  const handleStart = () => {
    const validation = debateService.validateConfig(config);
    if (validation.valid) {
      onStartDebate(config);
    }
  };

  const isDisabled = debateState.status !== 'idle';
  const duration = debateService.estimateDuration(config);

  return (
    <div className="control-panel">
      <h2>🎯 Debate Configuration</h2>

      {/* Topic Section */}
      <div className="form-group">
        <label htmlFor="topic">
          Debate Topic *
        </label>
        <div style={{ position: 'relative' }}>
          <textarea
            id="topic"
            value={config.topic}
            onChange={(e) => handleConfigChange('topic', e.target.value)}
            placeholder="z.B. 4-Tage-Woche oder Künstliche Intelligenz in der Bildung"
            disabled={isDisabled}
            rows="3"
          />
          <button
            type="button"
            className="btn btn-secondary mt-1"
            onClick={() => setShowPresets(!showPresets)}
            disabled={isDisabled}
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
          >
            📋 Vorlagen
          </button>
        </div>

        {showPresets && (
          <div className="preset-topics" style={{
            marginTop: '0.5rem',
            padding: '1rem',
            background: 'var(--surface-color)',
            borderRadius: '6px',
            border: '1px solid rgba(100, 255, 218, 0.2)'
          }}>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '0.5rem' 
            }}>
              {debateService.getPresetTopics().map((topic, index) => (
                <button
                  key={index}
                  className="btn btn-secondary"
                  onClick={() => handlePresetSelect(topic)}
                  style={{ 
                    fontSize: '0.8rem', 
                    padding: '0.4rem 0.8rem',
                    textAlign: 'left'
                  }}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Debate Settings */}
      <div className="form-group">
        <label htmlFor="rounds">
          Rounds: {config.rounds}
        </label>
        <input
          type="range"
          id="rounds"
          min="3"
          max="7"
          value={config.rounds}
          onChange={(e) => handleConfigChange('rounds', parseInt(e.target.value))}
          disabled={isDisabled}
        />
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          3-7 Runden (aktuell: {config.rounds})
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="maxSeconds">
          Max. Sekunden pro Turn: {config.maxSecondsPerTurn}s
        </label>
        <input
          type="range"
          id="maxSeconds"
          min="12"
          max="22"
          value={config.maxSecondsPerTurn}
          onChange={(e) => handleConfigChange('maxSecondsPerTurn', parseInt(e.target.value))}
          disabled={isDisabled}
        />
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          12-22 Sekunden (aktuell: {config.maxSecondsPerTurn}s)
        </div>
      </div>

      {/* Voice Settings */}
      <div className="form-group">
        <label>Voice Settings</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={{ fontSize: '0.9rem' }}>Female Avatar (Pro)</label>
            <select
              value={config.voices.a}
              onChange={(e) => handleVoiceChange('a', e.target.value)}
              disabled={isDisabled}
            >
              {debateService.getAvailableVoices()
                .filter(voice => voice.gender === 'female' || voice.gender === 'neutral')
                .map(voice => (
                  <option key={voice.id} value={voice.id}>
                    {voice.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.9rem' }}>Male Avatar (Contra)</label>
            <select
              value={config.voices.b}
              onChange={(e) => handleVoiceChange('b', e.target.value)}
              disabled={isDisabled}
            >
              {debateService.getAvailableVoices()
                .filter(voice => voice.gender === 'male' || voice.gender === 'neutral')
                .map(voice => (
                  <option key={voice.id} value={voice.id}>
                    {voice.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Style Hints */}
      <div className="form-group">
        <label>Style Settings</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={config.styleHints.backchannels}
              onChange={(e) => handleStyleChange('backchannels', e.target.checked)}
              disabled={isDisabled}
            />
            Backchannels verwenden ("mhm", "verstehe")
          </label>
          
          <div>
            <label style={{ fontSize: '0.9rem' }}>Humor Level</label>
            <select
              value={config.styleHints.humor}
              onChange={(e) => handleStyleChange('humor', e.target.value)}
              disabled={isDisabled}
            >
              <option value="low">Niedrig</option>
              <option value="medium">Mittel</option>
              <option value="high">Hoch</option>
            </select>
          </div>
        </div>
      </div>

      {/* Duration Estimate */}
      <div className="form-group">
        <div style={{
          padding: '1rem',
          background: 'rgba(100, 255, 218, 0.1)',
          borderRadius: '6px',
          border: '1px solid rgba(100, 255, 218, 0.3)'
        }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Geschätzte Dauer
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
            ~{duration.formatted}
          </div>
        </div>
      </div>

      {/* Error Display */}
      {errors.length > 0 && (
        <div className="error-message">
          <div style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>
            ⚠️ Configuration Errors:
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Control Buttons */}
      <div className="debate-controls">
        {debateState.status === 'idle' && (
          <button
            className="btn btn-primary"
            onClick={handleStart}
            disabled={errors.length > 0 || !config.topic.trim()}
            style={{ width: '100%' }}
          >
            🚀 Start Debate
          </button>
        )}

        {debateState.status === 'starting' && (
          <button className="btn btn-secondary" disabled style={{ width: '100%' }}>
            <span className="loading-spinner"></span>
            Initializing...
          </button>
        )}

        {['running', 'finished'].includes(debateState.status) && (
          <button
            className="btn btn-danger"
            onClick={onStopDebate}
            style={{ width: '100%' }}
          >
            🛑 Stop Debate
          </button>
        )}
      </div>

      {/* Status Display */}
      {debateState.status !== 'idle' && (
        <div className="form-group">
          <div style={{
            padding: '1rem',
            background: 'var(--surface-color)',
            borderRadius: '6px',
            border: '1px solid rgba(100, 255, 218, 0.2)'
          }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Status
            </div>
            <div style={{ 
              fontSize: '1rem', 
              fontWeight: 'bold',
              color: debateState.status === 'running' ? 'var(--success-color)' : 'var(--primary-color)'
            }}>
              {debateState.status === 'starting' && '🔄 Starting...'}
              {debateState.status === 'running' && '🎙️ Running'}
              {debateState.status === 'finished' && '✅ Finished'}
              {debateState.status === 'error' && '❌ Error'}
            </div>
            
            {debateState.status === 'running' && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                Round {debateState.currentRound} of {debateState.totalRounds}
                {debateState.currentSpeaker && (
                  <div>Speaker: {debateState.currentSpeaker === 'A' ? 'Female (Pro)' : 'Male (Contra)'}</div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Debug Info (only in development) */}
      {process.env.NODE_ENV === 'development' && (
        <details style={{ marginTop: '1rem', fontSize: '0.8rem' }}>
          <summary style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>
            Debug Info
          </summary>
          <pre style={{ 
            background: 'var(--background-dark)', 
            padding: '0.5rem', 
            borderRadius: '4px',
            fontSize: '0.7rem',
            overflow: 'auto',
            marginTop: '0.5rem'
          }}>
            {JSON.stringify({ debateState, config }, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
};

export default ControlPanel;
