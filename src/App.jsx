import React from 'react';
import './index.css';
import { Settings, HelpCircle, Activity } from 'lucide-react';
import Board from './components/Board/Board';
import Controls from './components/Controls/Controls';
import { useGame } from './hooks/useGame';
import { BLACK, WHITE } from './game/GoEngine';

function App() {
  const {
    board,
    currentPlayer,
    isGameOver,
    capturedStones,
    isSimulation,
    isNavOn,
    tutorMessage,
    playMove,
    pass,
    undo,
    startSimulation,
    endSimulation,
    toggleNav
  } = useGame(9);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100dvh',
      width: '100%',
      maxWidth: '600px',
      margin: '0 auto',
      position: 'relative',
      padding: 'env(safe-area-inset-top, 20px) env(safe-area-inset-right, 16px) env(safe-area-inset-bottom, 20px) env(safe-area-inset-left, 16px)',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px'
      }}>
        <h1 style={{
          fontSize: '24px',
          fontWeight: '700',
          color: 'var(--accent-indigo)',
          margin: 0
        }}>
          囲碁入門 - 九路 -
        </h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button style={{
            background: 'none',
            color: 'var(--text-muted)',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <HelpCircle size={24} />
          </button>
          <button style={{
            background: 'none',
            color: 'var(--text-muted)',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Settings size={24} />
          </button>
        </div>
      </header>

      {/* Info Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '16px',
        padding: '0 8px',
        fontWeight: 'bold',
        color: 'var(--text-main)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '16px', height: '16px', borderRadius: '50%',
            backgroundColor: currentPlayer === BLACK ? '#1A1A1A' : '#F8F8F8',
            border: '1px solid #CCC'
          }} />
          <span>手番</span>
        </div>
        <div>
          <span>アゲハマ: 黒 {capturedStones[BLACK]} / 白 {capturedStones[WHITE]}</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '20px'
      }}>
        {/* Tutor */}
        <div className="glass-panel animate-fade-in" style={{
          width: '100%',
          padding: '16px',
          display: 'flex',
          gap: '16px',
          alignItems: 'flex-start'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent-matcha)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 'bold',
            flexShrink: 0
          }}>
            師範
          </div>
          <div style={{
            fontSize: '15px',
            lineHeight: '1.5',
            color: 'var(--text-main)'
          }}>
            <p>{tutorMessage}</p>
          </div>
        </div>

        {/* Board */}
        <div style={{
          width: '100%',
          position: 'relative'
        }}>
          <Board 
            size={9} 
            board={board} 
            onPlay={playMove}
            simulationMoveIndex={optimalMoveIndex}
          />
          
          {/* Simulation Overlay Badge */}
          {isSimulation && (
            <div style={{
              position: 'absolute',
              top: '-12px',
              right: '-12px',
              backgroundColor: 'var(--accent-red)',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: 'var(--shadow-md)',
              zIndex: 20
            }}>
              <Activity size={14} /> シミュレーション中
            </div>
          )}
        </div>

        {/* Game Settings & Simulation Toggles */}
        <div style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '-8px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: 'bold',
            color: 'var(--text-muted)'
          }}>
             CPU: 
             <select 
               value={cpuLevel} 
               onChange={e => setCpuLevel(Number(e.target.value))}
               disabled={isSimulation}
               style={{
                 padding: '4px 8px',
                 borderRadius: '4px',
                 border: '1px solid var(--border)',
                 background: 'var(--bg)',
                 fontFamily: 'inherit'
               }}
             >
               <option value={0}>対人(CPUなし)</option>
               <option value={1}>レベル1(入門)</option>
               <option value={2}>レベル2(初級)</option>
               <option value={3}>レベル3(中級)</option>
             </select>
          </div>
          {!isSimulation ? (
            <button onClick={startSimulation} style={{
              background: 'none',
              color: 'var(--accent-indigo)',
              fontWeight: 'bold',
              fontSize: '14px',
              padding: '8px 16px'
            }}>
              💡 ここに打ったらどうなる？(検討)
            </button>
          ) : (
            <button onClick={endSimulation} style={{
              backgroundColor: 'var(--accent-red)',
              color: 'white',
              fontWeight: 'bold',
              fontSize: '14px',
              padding: '8px 16px',
              borderRadius: '8px'
            }}>
              元の対局に戻る
            </button>
          )}
        </div>

        {/* Controls */}
        <Controls 
          onPass={pass} 
          onUndo={undo} 
          onToggleNav={toggleNav} 
          isNavOn={isNavOn} 
        />
      </main>
    </div>
  );
}

export default App;
