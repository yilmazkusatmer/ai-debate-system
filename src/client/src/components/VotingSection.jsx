import React, { useState, useEffect } from 'react';

const VotingSection = ({ votes, userVote, onVote }) => {
  const [showResults, setShowResults] = useState(false);
  const [animateResults, setAnimateResults] = useState(false);

  // Show results after user votes or after some time
  useEffect(() => {
    if (userVote || votes.total > 0) {
      const timer = setTimeout(() => {
        setShowResults(true);
        setTimeout(() => setAnimateResults(true), 100);
      }, userVote ? 500 : 2000);

      return () => clearTimeout(timer);
    }
  }, [userVote, votes.total]);

  const getPercentage = (count, total) => {
    if (total === 0) return 0;
    return Math.round((count / total) * 100);
  };

  const getWinner = () => {
    if (votes.A > votes.B) return 'A';
    if (votes.B > votes.A) return 'B';
    return 'tie';
  };

  const getWinnerText = () => {
    const winner = getWinner();
    switch (winner) {
      case 'A': return 'Alexandra (Pro) wins!';
      case 'B': return 'Benjamin (Contra) wins!';
      case 'tie': return "It's a tie!";
      default: return '';
    }
  };

  const handleVote = (choice) => {
    if (!userVote) {
      onVote(choice);
    }
  };

  return (
    <div className="voting-section">
      <h3>🗳️ Who won the debate?</h3>
      
      {!userVote && (
        <p style={{ 
          textAlign: 'center', 
          marginBottom: '1.5rem',
          color: 'var(--text-secondary)',
          fontSize: '0.9rem'
        }}>
          Cast your vote to see the results
        </p>
      )}

      <div className="vote-buttons">
        <button
          className={`vote-btn ${userVote === 'A' ? 'voted' : ''}`}
          onClick={() => handleVote('A')}
          disabled={!!userVote}
          style={{
            background: userVote === 'A' 
              ? 'linear-gradient(45deg, #ff6b9d, var(--secondary-color))'
              : undefined,
            borderColor: userVote === 'A' ? '#ff6b9d' : undefined
          }}
        >
          <div className="vote-option">
            <div className="avatar-mini female">👩‍💼</div>
            <div className="vote-info">
              <div className="vote-name">Alexandra</div>
              <div className="vote-position">Pro Position</div>
            </div>
          </div>
          {userVote === 'A' && (
            <div className="vote-checkmark">✓</div>
          )}
        </button>

        <button
          className={`vote-btn ${userVote === 'B' ? 'voted' : ''}`}
          onClick={() => handleVote('B')}
          disabled={!!userVote}
          style={{
            background: userVote === 'B' 
              ? 'linear-gradient(45deg, #4ecdc4, var(--primary-color))'
              : undefined,
            borderColor: userVote === 'B' ? '#4ecdc4' : undefined
          }}
        >
          <div className="vote-option">
            <div className="avatar-mini male">👨‍💼</div>
            <div className="vote-info">
              <div className="vote-name">Benjamin</div>
              <div className="vote-position">Contra Position</div>
            </div>
          </div>
          {userVote === 'B' && (
            <div className="vote-checkmark">✓</div>
          )}
        </button>
      </div>

      {showResults && (
        <div className={`vote-results ${animateResults ? 'animate' : ''}`}>
          <h4>📊 Live Results</h4>
          
          {votes.total > 0 ? (
            <>
              <div className="result-bars">
                <div className="result-bar">
                  <div className="result-label">
                    <span className="result-name">Alexandra (Pro)</span>
                    <span className="result-percentage">{getPercentage(votes.A, votes.total)}%</span>
                  </div>
                  <div className="result-progress">
                    <div 
                      className="result-fill female"
                      style={{
                        width: `${getPercentage(votes.A, votes.total)}%`,
                        background: 'linear-gradient(90deg, #ff6b9d, var(--secondary-color))'
                      }}
                    />
                  </div>
                  <div className="result-count">{votes.A} votes</div>
                </div>

                <div className="result-bar">
                  <div className="result-label">
                    <span className="result-name">Benjamin (Contra)</span>
                    <span className="result-percentage">{getPercentage(votes.B, votes.total)}%</span>
                  </div>
                  <div className="result-progress">
                    <div 
                      className="result-fill male"
                      style={{
                        width: `${getPercentage(votes.B, votes.total)}%`,
                        background: 'linear-gradient(90deg, #4ecdc4, var(--primary-color))'
                      }}
                    />
                  </div>
                  <div className="result-count">{votes.B} votes</div>
                </div>
              </div>

              <div className="winner-announcement">
                <div className="winner-text">
                  {getWinnerText()}
                </div>
                <div className="total-votes">
                  Total votes: {votes.total}
                </div>
              </div>
            </>
          ) : (
            <div className="no-votes">
              <p>No votes yet. Be the first to vote!</p>
            </div>
          )}
        </div>
      )}

      {userVote && (
        <div className="vote-confirmation">
          <p style={{ 
            textAlign: 'center', 
            color: 'var(--success-color)',
            fontSize: '0.9rem',
            marginTop: '1rem'
          }}>
            ✅ Your vote has been recorded
          </p>
        </div>
      )}
    </div>
  );
};

export default VotingSection;

// Additional CSS for voting section
export const votingCSS = `
.voting-section {
  margin: 2rem auto;
  padding: 2rem;
  background: rgba(45, 45, 45, 0.9);
  border-radius: 12px;
  border: 1px solid rgba(100, 255, 218, 0.2);
  max-width: 600px;
  backdrop-filter: blur(10px);
}

.voting-section h3 {
  margin-bottom: 1.5rem;
  color: var(--primary-color);
  text-align: center;
  font-size: 1.3rem;
}

.vote-buttons {
  display: flex;
  gap: 1rem;
  margin-bottom: 2rem;
}

.vote-btn {
  flex: 1;
  padding: 1.5rem;
  border: 2px solid rgba(100, 255, 218, 0.3);
  background: var(--surface-color);
  color: var(--text-primary);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 600;
  position: relative;
  overflow: hidden;
}

.vote-btn:hover:not(:disabled) {
  border-color: var(--primary-color);
  background: rgba(100, 255, 218, 0.1);
  transform: translateY(-2px);
  box-shadow: 0 4px 20px rgba(100, 255, 218, 0.2);
}

.vote-btn:disabled {
  cursor: not-allowed;
}

.vote-btn.voted {
  color: var(--background-dark);
  border-color: transparent;
  box-shadow: 0 4px 20px rgba(100, 255, 218, 0.4);
}

.vote-option {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.avatar-mini {
  font-size: 2rem;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-mini.female {
  background: linear-gradient(45deg, #ff6b9d, var(--secondary-color));
}

.avatar-mini.male {
  background: linear-gradient(45deg, #4ecdc4, var(--primary-color));
}

.vote-info {
  flex: 1;
  text-align: left;
}

.vote-name {
  font-size: 1.1rem;
  font-weight: bold;
  margin-bottom: 0.2rem;
}

.vote-position {
  font-size: 0.9rem;
  opacity: 0.8;
}

.vote-checkmark {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  background: rgba(255, 255, 255, 0.9);
  color: var(--background-dark);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  animation: checkmark-appear 0.3s ease;
}

@keyframes checkmark-appear {
  from {
    transform: scale(0);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.vote-results {
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.5s ease;
}

.vote-results.animate {
  opacity: 1;
  transform: translateY(0);
}

.vote-results h4 {
  color: var(--primary-color);
  text-align: center;
  margin-bottom: 1.5rem;
  font-size: 1.2rem;
}

.result-bars {
  margin-bottom: 1.5rem;
}

.result-bar {
  margin-bottom: 1rem;
}

.result-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.result-name {
  font-weight: bold;
}

.result-percentage {
  color: var(--primary-color);
  font-weight: bold;
}

.result-progress {
  width: 100%;
  height: 12px;
  background: var(--background-dark);
  border-radius: 6px;
  overflow: hidden;
  margin-bottom: 0.3rem;
}

.result-fill {
  height: 100%;
  border-radius: 6px;
  transition: width 1s ease;
  position: relative;
}

.result-fill::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

.result-count {
  font-size: 0.8rem;
  color: var(--text-secondary);
  text-align: right;
}

.winner-announcement {
  text-align: center;
  padding: 1rem;
  background: rgba(100, 255, 218, 0.1);
  border-radius: 8px;
  border: 1px solid rgba(100, 255, 218, 0.3);
}

.winner-text {
  font-size: 1.1rem;
  font-weight: bold;
  color: var(--primary-color);
  margin-bottom: 0.5rem;
}

.total-votes {
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.no-votes {
  text-align: center;
  color: var(--text-secondary);
  font-style: italic;
}

.vote-confirmation {
  text-align: center;
  animation: fade-in 0.5s ease;
}

@keyframes fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* Mobile responsive */
@media (max-width: 768px) {
  .voting-section {
    margin: 1rem;
    padding: 1.5rem;
  }
  
  .vote-buttons {
    flex-direction: column;
    gap: 1rem;
  }
  
  .vote-option {
    gap: 0.8rem;
  }
  
  .avatar-mini {
    width: 40px;
    height: 40px;
    font-size: 1.5rem;
  }
  
  .vote-name {
    font-size: 1rem;
  }
  
  .vote-position {
    font-size: 0.8rem;
  }
}
`;
