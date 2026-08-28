import React from 'react';

const Controls = ({ onPass, onUndo, onResign, onToggleNav, isNavOn }) => {
  return (
    <div style={{
      width: '100%',
      display: 'flex',
      gap: '12px',
      marginTop: 'auto'
    }}>
      <button className="glass-panel" onClick={onPass} style={{
        flex: 1,
        padding: '16px',
        fontSize: '16px',
        fontWeight: 'bold',
        color: 'var(--text-main)',
        backgroundColor: 'var(--glass-bg)'
      }}>
        パス
      </button>
      <button className="glass-panel" onClick={onUndo} style={{
        flex: 1,
        padding: '16px',
        fontSize: '16px',
        fontWeight: 'bold',
        color: 'var(--text-main)',
        backgroundColor: 'var(--glass-bg)'
      }}>
        待った
      </button>
      <button onClick={onToggleNav} style={{
        flex: 1,
        padding: '16px',
        fontSize: '16px',
        fontWeight: 'bold',
        color: 'white',
        backgroundColor: isNavOn ? 'var(--accent-red)' : 'var(--accent-indigo)',
        border: 'none',
        borderRadius: '16px',
        boxShadow: 'var(--shadow-md)',
        transition: 'background-color 0.3s ease'
      }}>
        {isNavOn ? 'ナビOFF' : 'ナビON'}
      </button>
    </div>
  );
};

export default Controls;
