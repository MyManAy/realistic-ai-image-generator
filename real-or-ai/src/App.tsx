import { useGame } from './hooks/useGame';
import { useTheme } from './hooks/useTheme';
import { HomeScreen } from './components/HomeScreen';
import { GameScreen } from './components/GameScreen';
import { ResultScreen } from './components/ResultScreen';
import { ThemeToggle } from './components/ThemeToggle';

import imagesData from './data/images.json';
import { ImageBatch } from './types';

const imageBatches = imagesData as unknown as ImageBatch;

function App() {
  const { theme, toggleTheme } = useTheme();
  const {
    gameState,
    currentRound,
    currentRoundIndex,
    totalRounds,
    score,
    timeLimit,
    loading,
    startGame,
    submitGuess,
    nextRound,
    resetGame
  } = useGame();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-zinc-900 dark:border-zinc-100"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen selection:bg-zinc-900/30 dark:selection:bg-zinc-100/30">
      <ThemeToggle theme={theme} onToggle={toggleTheme} />
      {gameState === 'menu' && (
        <HomeScreen 
          batches={imageBatches}
          onStart={startGame} 
        />
      )}

      {gameState === 'playing' && currentRound && (
        <GameScreen
          round={currentRound}
          currentRoundNumber={currentRoundIndex + 1}
          totalRounds={totalRounds}
          timeLimit={timeLimit}
          onGuess={submitGuess}
          onNext={nextRound}
          onEscape={resetGame}
        />
      )}

      {gameState === 'results' && (
        <ResultScreen
          score={score}
          totalRounds={totalRounds}
          onPlayAgain={resetGame}
        />
      )}
    </div>
  );
}

export default App;
