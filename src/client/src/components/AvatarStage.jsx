import React, { useEffect, useRef } from 'react';

const AvatarStage = ({ currentSpeaker, debateStatus, currentRound, totalRounds }) => {
  const femaleAvatarRef = useRef(null);
  const maleAvatarRef = useRef(null);

  // Update avatar states based on current speaker
  useEffect(() => {
    const femaleAvatar = femaleAvatarRef.current;
    const maleAvatar = maleAvatarRef.current;

    if (!femaleAvatar || !maleAvatar) return;

    // Reset both avatars
    femaleAvatar.classList.remove('speaking', 'listening');
    maleAvatar.classList.remove('speaking', 'listening');

    if (currentSpeaker === 'A') {
      femaleAvatar.classList.add('speaking');
      maleAvatar.classList.add('listening');
    } else if (currentSpeaker === 'B') {
      maleAvatar.classList.add('speaking');
      femaleAvatar.classList.add('listening');
    }
  }, [currentSpeaker]);

  const getProgressPercentage = () => {
    if (totalRounds === 0) return 0;
    return Math.min((currentRound / totalRounds) * 100, 100);
  };

  return (
    <div className="avatar-stage">
      {/* Progress Indicator */}
      <div className="progress-indicator">
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${getProgressPercentage()}%` }}
          />
        </div>
        <div className="progress-text">
          {debateStatus === 'running' && (
            <>Round {currentRound} of {totalRounds}</>
          )}
          {debateStatus === 'finished' && (
            <>Debate Complete</>
          )}
          {debateStatus === 'idle' && (
            <>Ready to start</>
          )}
        </div>
      </div>

      {/* Avatar Container */}
      <div className="avatar-container">
        {/* Female Avatar (Speaker A - Pro) */}
        <div className="avatar-wrapper">
          <div 
            ref={femaleAvatarRef}
            className="avatar female"
            data-speaker="A"
          >
            <div className="avatar-face">
              👩‍💼
            </div>
            <div className="avatar-mouth" />
            <div className="avatar-glow" />
          </div>
          <div className="avatar-label">
            <div className="avatar-name">Alexandra</div>
            <div className="avatar-role">Pro-Position</div>
            <div className="avatar-status">
              {currentSpeaker === 'A' && debateStatus === 'running' && (
                <span className="status-speaking">🎙️ Speaking</span>
              )}
              {currentSpeaker === 'B' && debateStatus === 'running' && (
                <span className="status-listening">👂 Listening</span>
              )}
              {debateStatus !== 'running' && (
                <span className="status-idle">⏸️ Standby</span>
              )}
            </div>
          </div>
        </div>

        {/* VS Indicator */}
        <div className="vs-indicator">
          <div className="vs-text">VS</div>
          <div className="debate-topic">
            {debateStatus !== 'idle' && currentRound > 0 && (
              <div className="current-action">
                {currentSpeaker === 'A' && '→ Arguing FOR'}
                {currentSpeaker === 'B' && '→ Arguing AGAINST'}
                {!currentSpeaker && '⏸️ Thinking...'}
              </div>
            )}
          </div>
        </div>

        {/* Male Avatar (Speaker B - Contra) */}
        <div className="avatar-wrapper">
          <div 
            ref={maleAvatarRef}
            className="avatar male"
            data-speaker="B"
          >
            <div className="avatar-face">
              👨‍💼
            </div>
            <div className="avatar-mouth" />
            <div className="avatar-glow" />
          </div>
          <div className="avatar-label">
            <div className="avatar-name">Benjamin</div>
            <div className="avatar-role">Contra-Position</div>
            <div className="avatar-status">
              {currentSpeaker === 'B' && debateStatus === 'running' && (
                <span className="status-speaking">🎙️ Speaking</span>
              )}
              {currentSpeaker === 'A' && debateStatus === 'running' && (
                <span className="status-listening">👂 Listening</span>
              )}
              {debateStatus !== 'running' && (
                <span className="status-idle">⏸️ Standby</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AvatarStage;

// Additional CSS that needs to be added to index.css
export const additionalCSS = `
.avatar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.avatar-face {
  font-size: 4rem;
  position: relative;
  z-index: 2;
}

.avatar-mouth {
  position: absolute;
  bottom: 30%;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 4px;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 10px;
  transition: height 0.1s ease;
  z-index: 3;
}

.avatar-glow {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 50%;
  background: radial-gradient(circle, transparent 60%, var(--avatar-glow) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 1;
}

.avatar.speaking .avatar-glow {
  opacity: 1;
  animation: pulse-glow 1s ease-in-out infinite alternate;
}

.avatar.listening {
  transform: scale(0.95);
  opacity: 0.8;
}

@keyframes pulse-glow {
  from { 
    box-shadow: 0 0 20px var(--avatar-glow);
    transform: scale(1);
  }
  to { 
    box-shadow: 0 0 40px var(--avatar-glow);
    transform: scale(1.05);
  }
}

.avatar-label {
  margin-top: 1rem;
  text-align: center;
}

.avatar-name {
  font-size: 1.1rem;
  font-weight: bold;
  color: var(--primary-color);
  margin-bottom: 0.2rem;
}

.avatar-role {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.avatar-status {
  font-size: 0.8rem;
  padding: 0.3rem 0.6rem;
  border-radius: 12px;
  border: 1px solid rgba(100, 255, 218, 0.3);
  background: rgba(100, 255, 218, 0.1);
}

.status-speaking {
  color: var(--success-color);
  animation: blink 1s ease-in-out infinite;
}

.status-listening {
  color: var(--warning-color);
}

.status-idle {
  color: var(--text-secondary);
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0.5; }
}

.vs-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 0 2rem;
}

.vs-text {
  font-size: 2rem;
  font-weight: bold;
  color: var(--primary-color);
  text-shadow: 0 0 10px var(--avatar-glow);
  margin-bottom: 1rem;
}

.debate-topic {
  text-align: center;
  min-height: 2rem;
}

.current-action {
  font-size: 0.9rem;
  color: var(--text-secondary);
  background: rgba(45, 45, 45, 0.8);
  padding: 0.5rem 1rem;
  border-radius: 20px;
  border: 1px solid rgba(100, 255, 218, 0.2);
  white-space: nowrap;
}

/* Mobile responsive */
@media (max-width: 768px) {
  .avatar-container {
    flex-direction: column;
    gap: 3rem;
  }
  
  .vs-indicator {
    order: 2;
    margin: 1rem 0;
  }
  
  .avatar-wrapper:first-child {
    order: 1;
  }
  
  .avatar-wrapper:last-child {
    order: 3;
  }
  
  .vs-text {
    font-size: 1.5rem;
  }
  
  .current-action {
    font-size: 0.8rem;
    padding: 0.4rem 0.8rem;
  }
}
`;
