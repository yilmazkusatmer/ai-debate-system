import React, { useState, useEffect } from 'react';

const ErrorDisplay = ({ message, onDismiss, type = 'error', autoHideAfter = null }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);

  // Auto-hide functionality
  useEffect(() => {
    if (autoHideAfter && autoHideAfter > 0) {
      const timer = setTimeout(() => {
        handleDismiss();
      }, autoHideAfter);

      return () => clearTimeout(timer);
    }
  }, [autoHideAfter]);

  const handleDismiss = () => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      if (onDismiss) {
        onDismiss();
      }
    }, 300); // Animation duration
  };

  const getErrorIcon = () => {
    switch (type) {
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      case 'success': return '✅';
      default: return '❌';
    }
  };

  const getErrorColor = () => {
    switch (type) {
      case 'error': return 'var(--error-color)';
      case 'warning': return 'var(--warning-color)';
      case 'info': return 'var(--primary-color)';
      case 'success': return 'var(--success-color)';
      default: return 'var(--error-color)';
    }
  };

  const getErrorBackground = () => {
    switch (type) {
      case 'error': return 'rgba(244, 67, 54, 0.1)';
      case 'warning': return 'rgba(255, 152, 0, 0.1)';
      case 'info': return 'rgba(100, 255, 218, 0.1)';
      case 'success': return 'rgba(76, 175, 80, 0.1)';
      default: return 'rgba(244, 67, 54, 0.1)';
    }
  };

  if (!isVisible) return null;

  return (
    <div 
      className={`error-display ${type} ${isExiting ? 'exiting' : ''}`}
      style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        zIndex: 1000,
        background: getErrorBackground(),
        border: `1px solid ${getErrorColor()}`,
        borderRadius: '8px',
        padding: '1rem 1.5rem',
        maxWidth: '400px',
        minWidth: '300px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
        backdropFilter: 'blur(10px)',
        animation: isExiting ? 'slideOut 0.3s ease-in' : 'slideIn 0.3s ease-out',
        transform: isExiting ? 'translateX(100%)' : 'translateX(0)',
        opacity: isExiting ? 0 : 1,
        transition: 'all 0.3s ease'
      }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.8rem'
      }}>
        <div style={{
          fontSize: '1.2rem',
          flexShrink: 0,
          marginTop: '0.1rem'
        }}>
          {getErrorIcon()}
        </div>
        
        <div style={{ flex: 1 }}>
          <div style={{
            color: getErrorColor(),
            fontWeight: 'bold',
            fontSize: '0.9rem',
            marginBottom: '0.3rem',
            textTransform: 'capitalize'
          }}>
            {type}
          </div>
          
          <div style={{
            color: 'var(--text-primary)',
            fontSize: '0.85rem',
            lineHeight: '1.4'
          }}>
            {message}
          </div>
        </div>

        <button
          onClick={handleDismiss}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '1.2rem',
            padding: '0.2rem',
            borderRadius: '4px',
            transition: 'all 0.2s ease',
            flexShrink: 0
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'rgba(255, 255, 255, 0.1)';
            e.target.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'none';
            e.target.style.color = 'var(--text-secondary)';
          }}
          title="Dismiss"
        >
          ×
        </button>
      </div>

      {/* Progress bar for auto-hide */}
      {autoHideAfter && (
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '2px',
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '0 0 8px 8px',
          overflow: 'hidden'
        }}>
          <div 
            style={{
              height: '100%',
              background: getErrorColor(),
              animation: `progressBar ${autoHideAfter}ms linear`
            }}
          />
        </div>
      )}
    </div>
  );
};

// Component for handling multiple errors/notifications
export const ErrorManager = ({ errors, onDismiss }) => {
  return (
    <div className="error-manager">
      {errors.map((error, index) => (
        <ErrorDisplay
          key={error.id || index}
          message={error.message}
          type={error.type || 'error'}
          autoHideAfter={error.autoHide ? error.duration : null}
          onDismiss={() => onDismiss(error.id || index)}
        />
      ))}
    </div>
  );
};

export default ErrorDisplay;

// Additional CSS that should be added to index.css
export const errorDisplayCSS = `
@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes slideOut {
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(100%);
    opacity: 0;
  }
}

@keyframes progressBar {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}

.error-display {
  user-select: text;
}

.error-display.error {
  border-left: 4px solid var(--error-color);
}

.error-display.warning {
  border-left: 4px solid var(--warning-color);
}

.error-display.info {
  border-left: 4px solid var(--primary-color);
}

.error-display.success {
  border-left: 4px solid var(--success-color);
}

/* Stack multiple notifications */
.error-manager {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 1000;
  pointer-events: none;
}

.error-manager .error-display {
  pointer-events: auto;
  margin-bottom: 10px;
}

/* Mobile responsive */
@media (max-width: 768px) {
  .error-display {
    top: 10px !important;
    right: 10px !important;
    left: 10px !important;
    maxWidth: none !important;
    minWidth: none !important;
    width: auto !important;
  }
  
  .error-manager {
    top: 10px;
    right: 10px;
    left: 10px;
  }
}

/* High contrast mode */
@media (prefers-contrast: high) {
  .error-display {
    border-width: 2px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .error-display {
    animation: none !important;
    transition: none !important;
  }
  
  @keyframes slideIn {
    from, to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from, to {
      transform: translateX(0);
      opacity: 0;
    }
  }
  
  @keyframes progressBar {
    from, to {
      width: 0%;
    }
  }
}
`;
