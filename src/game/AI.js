import { EMPTY, BLACK, WHITE } from './GoEngine';

// Basic helper to get valid moves
export function getValidMoves(engine) {
  const moves = [];
  for (let i = 0; i < engine.boardSize * engine.boardSize; i++) {
    if (engine.isValidMove(i)) {
      // Basic eye-filling prevention heuristic for random moves
      // Don't play in a completely surrounded 1-space eye unless it captures
      if (isTrueEye(engine, i, engine.currentPlayer)) {
        // Only play if it's necessary (e.g. captures something), but for simplicity, we avoid eyes
        continue;
      }
      moves.push(i);
    }
  }
  return moves;
}

// A simple check if `index` is a true eye for `color`
function isTrueEye(engine, index, color) {
  const neighbors = engine.getNeighbors(index);
  // Must be surrounded by own stones
  for (const n of neighbors) {
    if (engine.board[n] !== color) return false;
  }
  // For corners/edges, checking diagonals is needed for a strict true eye, 
  // but a simple 4-neighbor check is good enough for basic heuristic.
  return true;
}

export class GoAI {
  constructor(level = 1) {
    this.level = level; // 1: Random, 2: Greedy, 3: MCTS
  }

  // Returns the chosen move index, or -1 for pass
  getBestMove(engine) {
    if (this.level === 1) {
      return this.getRandomMove(engine);
    } else if (this.level === 2) {
      return this.getGreedyMove(engine);
    } else {
      return this.getMCTSMove(engine, 500); // 500 iterations for responsiveness
    }
  }

  // Asynchronous version for Tutor mode (higher accuracy)
  async getOptimalMoveAsync(engine, iterations = 2000) {
    return new Promise(resolve => {
      // Offload to avoid freezing UI completely, though still blocking in chunks
      // In a real app, use Web Workers.
      setTimeout(() => {
        const move = this.getMCTSMove(engine, iterations);
        resolve(move);
      }, 10);
    });
  }

  getRandomMove(engine) {
    const validMoves = getValidMoves(engine);
    if (validMoves.length === 0) return -1;
    return validMoves[Math.floor(Math.random() * validMoves.length)];
  }

  getGreedyMove(engine) {
    const validMoves = getValidMoves(engine);
    if (validMoves.length === 0) return -1;

    let bestMove = -1;
    let maxCapture = -1;

    for (const move of validMoves) {
      const clone = engine.clone();
      const currentCaptures = clone.capturedStones[engine.currentPlayer];
      clone.playMove(move);
      const newCaptures = clone.capturedStones[engine.currentPlayer];
      const captured = newCaptures - currentCaptures;

      if (captured > maxCapture) {
        maxCapture = captured;
        bestMove = move;
      }
    }

    if (maxCapture === 0) {
      return this.getRandomMove(engine); // Fallback to random if no immediate capture
    }

    return bestMove;
  }

  getMCTSMove(engine, iterations) {
    const root = new MCTSNode(engine.clone(), null, null);

    for (let i = 0; i < iterations; i++) {
      let node = root;
      let state = engine.clone();

      // 1. Select
      while (node.untriedMoves.length === 0 && node.children.length > 0) {
        node = node.selectChild();
        state.playMove(node.move);
      }

      // 2. Expand
      if (node.untriedMoves.length > 0 && !state.isGameOver) {
        const move = node.untriedMoves.pop();
        state.playMove(move);
        node = node.addChild(move, state);
      }

      // 3. Simulate (Rollout)
      // Fast random rollout
      let depth = 0;
      while (!state.isGameOver && depth < 50) { // Max rollout depth to save time
        const moves = getValidMoves(state);
        if (moves.length === 0) {
          state.pass();
        } else {
          const m = moves[Math.floor(Math.random() * moves.length)];
          state.playMove(m);
        }
        depth++;
      }

      // 4. Backpropagate
      // We use simple territory scoring at the end of rollout
      const score = state.calculateScore();
      // 1 if current node's player (the one who just moved) wins, 0 if loses
      // node.state.currentPlayer is the one who is ABOUT to move.
      // So the player who made `node.move` is the previous player.
      
      while (node !== null) {
        // If the winner is the same as the player who made the move leading to this node
        // (which is the opponent of node.state.currentPlayer)
        const playerWhoMadeMove = node.state.currentPlayer === BLACK ? WHITE : BLACK;
        const result = score.winner === playerWhoMadeMove ? 1 : 0;
        node.update(result);
        node = node.parent;
      }
    }

    // Return the move with most visits
    if (root.children.length === 0) return -1;
    let bestChild = root.children[0];
    for (const child of root.children) {
      if (child.visits > bestChild.visits) {
        bestChild = child;
      }
    }

    return bestChild.move;
  }
}

class MCTSNode {
  constructor(state, move, parent) {
    this.state = state; // State AFTER the move
    this.move = move; // The move that led to this state
    this.parent = parent;
    this.children = [];
    this.wins = 0;
    this.visits = 0;
    
    // untriedMoves
    this.untriedMoves = getValidMoves(state);
  }

  selectChild() {
    let bestScore = -Infinity;
    let bestChild = null;
    const c = 1.41; // Exploration parameter

    for (const child of this.children) {
      // UCB1 formula
      const exploit = child.wins / child.visits;
      const explore = c * Math.sqrt(Math.log(this.visits) / child.visits);
      const score = exploit + explore;
      
      if (score > bestScore) {
        bestScore = score;
        bestChild = child;
      }
    }
    return bestChild;
  }

  addChild(move, state) {
    const child = new MCTSNode(state.clone(), move, this);
    this.children.push(child);
    return child;
  }

  update(result) {
    this.visits += 1;
    this.wins += result;
  }
}
