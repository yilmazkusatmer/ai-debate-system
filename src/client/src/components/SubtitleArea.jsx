import React, { useState, useEffect, useRef } from 'react';

const SubtitleArea = ({ subtitle }) => {
  const [displayText, setDisplayText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [history, setHistory] = useState([]);
  const timeoutRef = useRef(null);
  const typingIntervalRef = useRef(null);

  // Handle subtitle changes with typing animation
  useEffect(() => {
    if (subtitle.text && subtitle.text !== displayText) {
      // Clear any existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (typingIntervalRef.current) {
        clearInterval(typingIntervalRef.current);
      }

      // Add to history
      if (displayText && subtitle.speaker) {
        setHistory(prev => [
          ...prev.slice(-4), // Keep last 4 entries
          {
            speaker: subtitle.speaker,
            text: displayText,
            timestamp: Date.now()
          }
        ]);
      }

      // Start typing animation
      setIsTyping(true);
      typeText(subtitle.text);
    }
  }, [subtitle.text, subtitle.speaker]);

  const typeText = (text) => {
    let currentIndex = 0;
    setDisplayText('');

    typingIntervalRef.current = setInterval(() => {
      if (currentIndex <= text.length) {
        setDisplayText(text.slice(0, currentIndex));
        currentIndex++;
      } else {
        clearInterval(typingIntervalRef.current);
        setIsTyping(false);
      }
    }, 30); // Adjust speed as needed
  };

  const getSpeakerName = (speaker) => {
    switch (speaker) {
      case 'A': return 'Alexandra';
      case 'B': return 'Benjamin';
      default: return 'System';
    }
  };

  const getSpeakerColor = (speaker) => {
    switch (speaker) {
      case 'A': return '#ff6b9d'; // Female avatar color
      case 'B': return '#4ecdc4'; // Male avatar color
      default: return 'var(--primary-color)';
    }
  };

  const formatTimestamp = (timestamp) => {
    const now = Date.now();
    const diff = Math.floor((now - timestamp) / 1000);
    
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  return (
    <div className="subtitle-area">
      {/* Current Subtitle */}
      <div className="current-subtitle">
        {subtitle.speaker ? (
          <>
            <span 
              className="subtitle-speaker"
              style={{ color: getSpeakerColor(subtitle.speaker) }}
            >
              {getSpeakerName(subtitle.speaker)}:
            </span>
            <span className="subtitle-text">
              {displayText}
              {isTyping && <span className="typing-cursor">|</span>}
            </span>
          </>
        ) : (
          <span className="subtitle-placeholder">
            {displayText || 'Waiting for debate to start...'}
          </span>
        )}
      </div>

      {/* Subtitle History */}
      {history.length > 0 && (
        <div className="subtitle-history">
          <details>
            <summary style={{ 
              cursor: 'pointer', 
              color: 'var(--text-secondary)', 
              fontSize: '0.8rem',
              marginBottom: '0.5rem'
            }}>
              📜 Previous statements ({history.length})
            </summary>
            <div className="history-list">
              {history.map((entry, index) => (
                <div 
                  key={index} 
                  className="history-entry"
                  style={{
                    padding: '0.5rem',
                    margin: '0.25rem 0',
                    background: 'rgba(45, 45, 45, 0.6)',
                    borderRadius: '4px',
                    borderLeft: `3px solid ${getSpeakerColor(entry.speaker)}`,
                    fontSize: '0.85rem'
                  }}
                >
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'flex-start',
                    marginBottom: '0.25rem'
                  }}>
                    <span 
                      style={{ 
                        color: getSpeakerColor(entry.speaker),
                        fontWeight: 'bold',
                        fontSize: '0.8rem'
                      }}
                    >
                      {getSpeakerName(entry.speaker)}
                    </span>
                    <span style={{ 
                      color: 'var(--text-secondary)', 
                      fontSize: '0.7rem' 
                    }}>
                      {formatTimestamp(entry.timestamp)}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-primary)' }}>
                    {entry.text}
                  </div>
                </div>
              ))}
            </div>
          </details>
        </div>
      )}

      {/* Audio Controls */}
      <div className="audio-controls">
        <button 
          className="btn btn-secondary"
          style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
          onClick={() => {
            // Toggle audio (this would be connected to AudioManager)
            console.log('Toggle audio');
          }}
        >
          🔊 Audio
        </button>
        
        <button 
          className="btn btn-secondary"
          style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem' }}
          onClick={() => {
            // Copy current subtitle to clipboard
            if (displayText) {
              navigator.clipboard.writeText(displayText);
              // Could show a toast notification here
            }
          }}
        >
          📋 Copy
        </button>
      </div>
    </div>
  );
};

export default SubtitleArea;

// Additional CSS that should be added to index.css
export const additionalSubtitleCSS = `
.subtitle-area {
  min-height: 120px;
  background: rgba(30, 30, 30, 0.95);
  backdrop-filter: blur(15px);
  padding: 1.5rem 2rem;
  border-top: 1px solid rgba(100, 255, 218, 0.2);
  display: flex;
  flex-direction: column;
  position: relative;
}

.current-subtitle {
  font-size: 1.1rem;
  line-height: 1.6;
  text-align: center;
  min-height: 3rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.subtitle-speaker {
  font-weight: 600;
  margin-right: 0.5rem;
  text-shadow: 0 0 5px currentColor;
}

.subtitle-text {
  color: var(--text-primary);
  flex: 1;
  min-width: 0;
}

.subtitle-placeholder {
  color: var(--text-secondary);
  font-style: italic;
}

.typing-cursor {
  animation: blink-cursor 1s infinite;
  color: var(--primary-color);
  font-weight: bold;
}

@keyframes blink-cursor {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

.subtitle-history {
  margin-top: auto;
  max-height: 200px;
  overflow-y: auto;
}

.history-list {
  max-height: 150px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--primary-color) transparent;
}

.history-list::-webkit-scrollbar {
  width: 4px;
}

.history-list::-webkit-scrollbar-track {
  background: transparent;
}

.history-list::-webkit-scrollbar-thumb {
  background: var(--primary-color);
  border-radius: 2px;
}

.history-entry {
  transition: all 0.2s ease;
}

.history-entry:hover {
  background: rgba(45, 45, 45, 0.8) !important;
  transform: translateX(2px);
}

.audio-controls {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(100, 255, 218, 0.1);
}

/* Mobile responsive */
@media (max-width: 768px) {
  .subtitle-area {
    padding: 1rem;
    min-height: 100px;
  }
  
  .current-subtitle {
    font-size: 1rem;
    min-height: 2.5rem;
    margin-bottom: 0.5rem;
  }
  
  .audio-controls {
    margin-top: 0.5rem;
    padding-top: 0.5rem;
  }
  
  .history-list {
    max-height: 120px;
  }
}

/* Accessibility */
@media (prefers-reduced-motion: reduce) {
  .typing-cursor {
    animation: none;
  }
  
  .history-entry {
    transition: none;
  }
  
  .history-entry:hover {
    transform: none;
  }
}
`;
