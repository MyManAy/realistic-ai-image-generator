import { useState, useCallback } from 'react';
import { Round, GameState, ImageBatch } from '../types';
import imagesData from '../data/images.json';

const imageBatches = imagesData as unknown as ImageBatch;

export function useGame() {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [rounds, setRounds] = useState<Round[]>([]);
  const [currentRoundIndex, setCurrentRoundIndex] = useState(0);
  const [timeLimit, setTimeLimit] = useState(0);

  const startGame = useCallback((count: number, limit: number, batchIndex: number) => {
    setTimeLimit(limit);
    
    let pairs;
    if (batchIndex === -1) {
      // Flatten all batches
      pairs = imageBatches.flat();
    } else {
      pairs = imageBatches[batchIndex] || [];
    }

    // Shuffle pairs
    const shuffledPairs = [...pairs].sort(() => Math.random() - 0.5);
    
    // Select subset
    const selectedPairs = shuffledPairs.slice(0, Math.min(count, pairs.length));

    // Create rounds
    const newRounds: Round[] = selectedPairs.map(pair => ({
      pair,
      isShownReal: Math.random() > 0.5,
      userGuess: null
    }));

    setRounds(newRounds);
    setCurrentRoundIndex(0);
    setGameState('playing');
  }, []);

  const submitGuess = useCallback((guess: 'real' | 'ai') => {
    setRounds(prev => {
      const newRounds = [...prev];
      newRounds[currentRoundIndex].userGuess = guess;
      return newRounds;
    });
  }, [currentRoundIndex]);

  const nextRound = useCallback(() => {
    if (currentRoundIndex < rounds.length - 1) {
      setCurrentRoundIndex(prev => prev + 1);
    } else {
      setGameState('results');
    }
  }, [currentRoundIndex, rounds.length]);

  const resetGame = useCallback(() => {
    setGameState('menu');
    setRounds([]);
    setCurrentRoundIndex(0);
  }, []);

  const score = rounds.reduce((acc, round) => {
    if (!round.userGuess) return acc;
    const isCorrect = (round.isShownReal && round.userGuess === 'real') ||
                      (!round.isShownReal && round.userGuess === 'ai');
    return acc + (isCorrect ? 1 : 0);
  }, 0);

  return {
    gameState,
    rounds,
    currentRoundIndex,
    currentRound: rounds[currentRoundIndex],
    loading: false,
    score,
    totalRounds: rounds.length,
    timeLimit,
    startGame,
    submitGuess,
    nextRound,
    resetGame
  };
}
