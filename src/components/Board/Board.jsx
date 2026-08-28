import React from 'react';
import './Board.css';
import { BLACK, WHITE } from '../../game/GoEngine';

const Board = ({ size = 9, board, onPlay, lastMoveIndex, simulationMoveIndex }) => {
  const cellSize = 100 / size; // percentage for grid

  const handleCellClick = (index) => {
    if (onPlay) {
      onPlay(index);
    }
  };

  // Helper to render the grid lines
  const renderGrid = () => {
    const lines = [];
    for (let i = 0; i < size; i++) {
      // Horizontal line
      lines.push(
        <div key={`h-${i}`} className="board-line horizontal" style={{
          top: `${(i + 0.5) * cellSize}%`,
          left: `${cellSize / 2}%`,
          width: `${100 - cellSize}%`
        }} />
      );
      // Vertical line
      lines.push(
        <div key={`v-${i}`} className="board-line vertical" style={{
          left: `${(i + 0.5) * cellSize}%`,
          top: `${cellSize / 2}%`,
          height: `${100 - cellSize}%`
        }} />
      );
    }

    // Hoshi (Star points) for 9x9
    if (size === 9) {
      const starPoints = [[2, 2], [6, 2], [4, 4], [2, 6], [6, 6]];
      starPoints.forEach(([x, y]) => {
        lines.push(
          <div key={`star-${x}-${y}`} className="star-point" style={{
            left: `${(x + 0.5) * cellSize}%`,
            top: `${(y + 0.5) * cellSize}%`,
          }} />
        );
      });
    }
    return lines;
  };

  return (
    <div className="board-container">
      <div className="board">
        {renderGrid()}
        
        {/* Interactive Cells / Stones */}
        <div className="intersections">
          {board.map((stone, index) => {
            const x = index % size;
            const y = Math.floor(index / size);
            const isLastMove = lastMoveIndex === index;
            const isSimulated = simulationMoveIndex === index;

            return (
              <div 
                key={index}
                className="intersection"
                style={{
                  width: `${cellSize}%`,
                  height: `${cellSize}%`,
                  left: `${x * cellSize}%`,
                  top: `${y * cellSize}%`
                }}
                onClick={() => handleCellClick(index)}
              >
                {stone !== 0 && (
                  <div className={`stone ${stone === BLACK ? 'black' : 'white'} ${isSimulated ? 'simulated' : ''}`}>
                    {/* Highlight last move */}
                    {isLastMove && <div className="last-move-marker" />}
                  </div>
                )}
                {/* Hover effect for empty cells can be added in CSS */}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Board;
