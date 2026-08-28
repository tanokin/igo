export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export class GoEngine {
  constructor(boardSize = 9) {
    this.boardSize = boardSize;
    // 1D array representing the board. 0: empty, 1: black, 2: white
    this.board = new Array(boardSize * boardSize).fill(EMPTY);
    this.currentPlayer = BLACK;
    // Keep track of previous board state for Ko rule
    this.previousBoard = null;
    this.capturedStones = { [BLACK]: 0, [WHITE]: 0 };
    this.passes = 0;
    this.isGameOver = false;
  }

  // Helper to deep copy the engine state
  clone() {
    const clone = new GoEngine(this.boardSize);
    clone.board = [...this.board];
    clone.currentPlayer = this.currentPlayer;
    clone.previousBoard = this.previousBoard ? [...this.previousBoard] : null;
    clone.capturedStones = { ...this.capturedStones };
    clone.passes = this.passes;
    clone.isGameOver = this.isGameOver;
    return clone;
  }

  // Convert 1D index to x, y
  getPos(index) {
    return [index % this.boardSize, Math.floor(index / this.boardSize)];
  }

  // Convert x, y to 1D index
  getIndex(x, y) {
    if (x < 0 || x >= this.boardSize || y < 0 || y >= this.boardSize) return -1;
    return y * this.boardSize + x;
  }

  getNeighbors(index) {
    const [x, y] = this.getPos(index);
    return [
      this.getIndex(x + 1, y),
      this.getIndex(x - 1, y),
      this.getIndex(x, y + 1),
      this.getIndex(x, y - 1),
    ].filter(i => i !== -1);
  }

  // Find the group of stones and its liberties starting from `index`
  findGroup(index, board = this.board) {
    const color = board[index];
    if (color === EMPTY) return { stones: [], liberties: new Set() };

    const visited = new Set([index]);
    const stones = [index];
    const liberties = new Set();
    let head = 0;

    while (head < stones.length) {
      const current = stones[head++];
      const neighbors = this.getNeighbors(current);

      for (const n of neighbors) {
        if (board[n] === EMPTY) {
          liberties.add(n);
        } else if (board[n] === color && !visited.has(n)) {
          visited.add(n);
          stones.push(n);
        }
      }
    }

    return { stones, liberties };
  }

  // Check if a move is valid
  isValidMove(index) {
    if (this.isGameOver) return false;
    if (index < 0 || index >= this.board.length) return false;
    if (this.board[index] !== EMPTY) return false;

    // Simulate the move
    const simulatedBoard = [...this.board];
    simulatedBoard[index] = this.currentPlayer;
    const opponent = this.currentPlayer === BLACK ? WHITE : BLACK;

    // Find captures
    const neighbors = this.getNeighbors(index);
    let capturedAny = false;
    for (const n of neighbors) {
      if (simulatedBoard[n] === opponent) {
        const { stones, liberties } = this.findGroup(n, simulatedBoard);
        if (liberties.size === 0) {
          capturedAny = true;
          // Remove captured stones
          for (const stone of stones) {
            simulatedBoard[stone] = EMPTY;
          }
        }
      }
    }

    // Check suicide rule
    if (!capturedAny) {
      const { liberties } = this.findGroup(index, simulatedBoard);
      if (liberties.size === 0) return false; // Suicide is not allowed
    }

    // Check Ko rule
    if (this.previousBoard) {
      let isKo = true;
      for (let i = 0; i < simulatedBoard.length; i++) {
        if (simulatedBoard[i] !== this.previousBoard[i]) {
          isKo = false;
          break;
        }
      }
      if (isKo) return false;
    }

    return true;
  }

  // Execute a move
  playMove(index) {
    if (!this.isValidMove(index)) return false;

    const nextBoard = [...this.board];
    nextBoard[index] = this.currentPlayer;
    const opponent = this.currentPlayer === BLACK ? WHITE : BLACK;

    let capturedCount = 0;
    const neighbors = this.getNeighbors(index);

    // Perform captures
    for (const n of neighbors) {
      if (nextBoard[n] === opponent) {
        const { stones, liberties } = this.findGroup(n, nextBoard);
        if (liberties.size === 0) {
          capturedCount += stones.length;
          for (const stone of stones) {
            nextBoard[stone] = EMPTY;
          }
        }
      }
    }

    this.capturedStones[this.currentPlayer] += capturedCount;
    this.previousBoard = this.board; // Remember for Ko
    this.board = nextBoard;
    this.currentPlayer = opponent;
    this.passes = 0;

    return true;
  }

  // Pass turn
  pass() {
    if (this.isGameOver) return;
    this.passes += 1;
    this.previousBoard = this.board; // A pass changes board history
    this.currentPlayer = this.currentPlayer === BLACK ? WHITE : BLACK;

    if (this.passes >= 2) {
      this.isGameOver = true;
    }
  }

  // Simple scoring based on area (Chinese rules approximation for simplicity initially)
  // Accurate Japanese scoring (territory) requires marking dead stones which is complex.
  // We will return a basic count of stones on the board + empty intersections surrounded by a color
  calculateScore(komi = 6.5) {
    let blackScore = 0;
    let whiteScore = komi;

    const visitedEmpty = new Set();

    for (let i = 0; i < this.board.length; i++) {
      if (this.board[i] === BLACK) {
        blackScore += 1;
      } else if (this.board[i] === WHITE) {
        whiteScore += 1;
      } else if (this.board[i] === EMPTY && !visitedEmpty.has(i)) {
        // Evaluate empty territory
        const group = [i];
        let head = 0;
        visitedEmpty.add(i);

        let touchesBlack = false;
        let touchesWhite = false;

        while (head < group.length) {
          const current = group[head++];
          const neighbors = this.getNeighbors(current);
          
          for (const n of neighbors) {
            if (this.board[n] === BLACK) touchesBlack = true;
            if (this.board[n] === WHITE) touchesWhite = true;
            if (this.board[n] === EMPTY && !visitedEmpty.has(n)) {
              visitedEmpty.add(n);
              group.push(n);
            }
          }
        }

        if (touchesBlack && !touchesWhite) {
          blackScore += group.length;
        } else if (touchesWhite && !touchesBlack) {
          whiteScore += group.length;
        }
      }
    }

    return {
      black: blackScore,
      white: whiteScore,
      winner: blackScore > whiteScore ? BLACK : WHITE,
      margin: Math.abs(blackScore - whiteScore)
    };
  }
}
