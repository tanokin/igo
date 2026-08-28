import { useState, useCallback, useEffect, useRef } from 'react';
import { GoEngine, EMPTY, BLACK, WHITE } from '../game/GoEngine';
import { GoAI } from '../game/AI';

export function useGame(boardSize = 9) {
  // Main game state history
  const [history, setHistory] = useState([new GoEngine(boardSize)]);
  const [currentStep, setCurrentStep] = useState(0);

  // Simulation state
  const [isSimulation, setIsSimulation] = useState(false);
  const [simulationHistory, setSimulationHistory] = useState([]);
  const [simulationStep, setSimulationStep] = useState(0);

  // Settings & Modes
  const [isNavOn, setIsNavOn] = useState(false);
  const [cpuLevel, setCpuLevel] = useState(3); // 0 = PvP, 1-3 = CPU level
  const [playerColor, setPlayerColor] = useState(BLACK);
  const [tutorMessage, setTutorMessage] = useState('いざ、尋常に勝負！まずは好きなところに打ってみるのじゃ。');
  const [optimalMoveIndex, setOptimalMoveIndex] = useState(null);

  const aiRef = useRef(new GoAI(cpuLevel));
  const tutorAiRef = useRef(new GoAI(3)); // Always use level 3 (MCTS) for tutor

  useEffect(() => {
    aiRef.current = new GoAI(cpuLevel);
  }, [cpuLevel]);

  // Determine which state to use
  const activeHistory = isSimulation ? simulationHistory : history;
  const activeStep = isSimulation ? simulationStep : currentStep;
  const game = activeHistory[activeStep];

  // Engine for optimal move calculation
  useEffect(() => {
    let isCancelled = false;
    
    // CPU Turn logic (only in actual game, not simulation)
    if (!isSimulation && cpuLevel > 0 && game.currentPlayer !== playerColor && !game.isGameOver) {
      setTutorMessage('CPUが考え中じゃ...');
      const timeout = setTimeout(() => {
        if (isCancelled) return;
        const move = aiRef.current.getBestMove(game);
        if (move === -1) {
          pass();
        } else {
          playMove(move);
        }
      }, 500);
      return () => {
        isCancelled = true;
        clearTimeout(timeout);
      };
    }

    // Tutor logic (if Nav is ON and it's player's turn or simulation)
    if (isNavOn && !game.isGameOver && (isSimulation || game.currentPlayer === playerColor)) {
      setTutorMessage('最善手を計算中じゃ...');
      tutorAiRef.current.getOptimalMoveAsync(game, 1000).then(move => {
        if (isCancelled) return;
        setOptimalMoveIndex(move);
        if (move !== -1) {
          const [x, y] = game.getPos(move);
          const posName = `${10 - (x + 1)}の${y + 1}`; // Simple coordinate format
          if (isSimulation) {
            setTutorMessage(`ここからなら、数学的には ${posName} に打つのが最善手になりそうじゃ。`);
          } else {
            setTutorMessage(`ナビ発動！数学的な最適手は ${posName} じゃ。ここに打つと勝率が最も高くなるぞ。`);
          }
        } else {
          setTutorMessage('これ以上打つべき良い場所はなさそうじゃ。パスをお勧めするぞ。');
        }
      });
    } else {
      setOptimalMoveIndex(null);
      if (!isSimulation && game.currentPlayer === playerColor && game.passes > 0) {
        setTutorMessage('相手がパスをしたぞ。もう終局でよければパスを返しなさい。');
      } else if (game.isGameOver) {
        const score = game.calculateScore();
        setTutorMessage(`終局じゃ！ 黒: ${score.black}目, 白: ${score.white}目じゃな。`);
      }
    }

    return () => {
      isCancelled = true;
    };
  }, [game, isSimulation, isNavOn, cpuLevel, playerColor]);

  const playMove = useCallback((index) => {
    const nextGame = game.clone();
    const isValid = nextGame.playMove(index);
    
    if (isValid) {
      if (isSimulation) {
        const nextHistory = simulationHistory.slice(0, simulationStep + 1);
        setSimulationHistory([...nextHistory, nextGame]);
        setSimulationStep(s => s + 1);
        setTutorMessage('ふむ、なるほど。その手で来ましたか。');
      } else {
        const nextHistory = history.slice(0, currentStep + 1);
        setHistory([...nextHistory, nextGame]);
        setCurrentStep(s => s + 1);
        
        // Don't overwrite CPU thinking message if it's CPU's turn next
        if (cpuLevel === 0 || nextGame.currentPlayer === playerColor) {
           setTutorMessage('良い手ですな！次はこちらの番じゃ。');
        }
      }
      return true;
    }
    return false;
  }, [game, history, currentStep, isSimulation, simulationHistory, simulationStep, cpuLevel, playerColor]);

  const pass = useCallback(() => {
    const nextGame = game.clone();
    nextGame.pass();
    
    if (isSimulation) {
      const nextHistory = simulationHistory.slice(0, simulationStep + 1);
      setSimulationHistory([...nextHistory, nextGame]);
      setSimulationStep(s => s + 1);
      setTutorMessage('パスじゃな。');
    } else {
      const nextHistory = history.slice(0, currentStep + 1);
      setHistory([...nextHistory, nextGame]);
      setCurrentStep(s => s + 1);
    }
  }, [game, history, currentStep, isSimulation, simulationHistory, simulationStep]);

  const undo = useCallback(() => {
    if (isSimulation) {
      if (simulationStep > 0) {
        setSimulationStep(s => s - 1);
        setTutorMessage('少し戻して考え直すのじゃな。');
      }
    } else {
      if (currentStep > 0) {
        // If playing against CPU, we might want to undo 2 steps to get back to player's turn
        const stepBack = (cpuLevel > 0 && currentStep > 1) ? 2 : 1;
        setCurrentStep(s => s - stepBack);
        setTutorMessage('待った！ですね。よろしいでしょう。');
      }
    }
  }, [isSimulation, simulationStep, currentStep, cpuLevel]);

  const startSimulation = useCallback(() => {
    if (isSimulation) return;
    setIsSimulation(true);
    setSimulationHistory([game.clone()]);
    setSimulationStep(0);
    setTutorMessage('シミュレーション（検討）モードじゃ。「あなたはどこに打ちたい？」色々と試してみなさい。');
  }, [isSimulation, game]);

  const endSimulation = useCallback(() => {
    setIsSimulation(false);
    setSimulationHistory([]);
    setSimulationStep(0);
    setTutorMessage('対局に戻りましたぞ。さあ、続きを始めよう。');
  }, []);

  const toggleNav = useCallback(() => {
    setIsNavOn(prev => !prev);
    if (isNavOn) {
      setTutorMessage('ナビゲーションOFFじゃ。自分の頭で考えるのも大事じゃぞ。');
    }
  }, [isNavOn]);

  return {
    game,
    board: game.board,
    currentPlayer: game.currentPlayer,
    isGameOver: game.isGameOver,
    capturedStones: game.capturedStones,
    
    isSimulation,
    isNavOn,
    tutorMessage,
    optimalMoveIndex,
    cpuLevel,
    setCpuLevel,
    playerColor,
    setPlayerColor,
    
    playMove,
    pass,
    undo,
    startSimulation,
    endSimulation,
    toggleNav,
    setTutorMessage
  };
}
