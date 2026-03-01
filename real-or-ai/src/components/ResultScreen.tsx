import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';

interface ResultScreenProps {
  score: number;
  totalRounds: number;
  onPlayAgain: () => void;
}

export function ResultScreen({ score, totalRounds, onPlayAgain }: ResultScreenProps) {
  const [displayScore, setDisplayScore] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const percentage = Math.round((score / totalRounds) * 100);

  // Animate score counting
  useEffect(() => {
    let current = 0;
    const increment = score / 30;
    const timer = setInterval(() => {
      current += increment;
      if (current >= score) {
        setDisplayScore(score);
        clearInterval(timer);
      } else {
        setDisplayScore(Math.floor(current));
      }
    }, 30);
    return () => clearInterval(timer);
  }, [score]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Enter/Space/Escape to play again or return to menu
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onPlayAgain();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [onPlayAgain]);

  const getRating = () => {
    if (percentage >= 95) return "PERFECT";
    if (percentage >= 80) return "EXCELLENT";
    if (percentage >= 60) return "GOOD";
    return "KEEP TRYING";
  };

  const rating = getRating();

  const handleShare = async () => {
    const text = `I scored ${score}/${totalRounds} (${percentage}%) on Real or AI! 📷 vs 🤖\nPlay here: ${window.location.href}`;
    try {
      await navigator.clipboard.writeText(text);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2000);
    } catch (err) {
      console.error('Failed to copy results:', err);
    }
  };

  return (
    <div className="relative flex items-start md:items-center justify-center min-h-screen px-4 pt-20 pb-4 md:py-16 overflow-hidden">

      <div className="relative z-10 w-full max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center mb-6 md:mb-12"
        >
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-5xl md:text-7xl font-bold mb-4 text-black dark:text-white"
          >
            {rating}
          </motion.h1>
        </motion.div>

        {/* Main Stats Grid */}
        <div className="grid md:grid-cols-2 gap-4 md:gap-8 mb-6 md:mb-12">
          {/* Left: Circular Progress */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="flex items-center justify-center"
          >
            <div className="relative w-40 h-40 md:w-80 md:h-80">
              {/* SVG Progress Ring */}
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="50%"
                  cy="50%"
                  r="45%"
                  stroke="rgba(0, 0, 0, 0.1)"
                  className="dark:stroke-white/10"
                  strokeWidth="16"
                  fill="transparent"
                />
                <motion.circle
                  cx="50%"
                  cy="50%"
                  r="45%"
                  className="stroke-black dark:stroke-white"
                  strokeWidth="16"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 128} // Approx for mobile, will need dynamic calc if strict
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: percentage / 100 }}
                  transition={{ delay: 0.6, duration: 2, ease: "easeOut" }}
                  strokeLinecap="round"
                />
              </svg>

              {/* Center Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.div
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.8, type: "spring", stiffness: 200 }}
                  className="text-center"
                >
                  <div className="text-4xl md:text-8xl font-bold font-mono tabular-nums text-black dark:text-white">
                    {percentage}
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>

          {/* Right: Stats Breakdown */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col justify-center space-y-6"
          >
            {/* Score Display */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-white dark:bg-black rounded-2xl p-4 md:p-8 border border-black/10 dark:border-white/10"
            >
              <div className="text-center">
                <div className="text-3xl md:text-7xl font-bold font-mono tabular-nums mb-2 text-black dark:text-white">
                  {displayScore}<span className="text-black/40 dark:text-white/40">/{totalRounds}</span>
                </div>
                <div className="text-sm font-mono uppercase tracking-widest text-black/40 dark:text-white/40">
                  Score
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Action Button */}
        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex flex-col md:flex-row gap-4 justify-center items-center"
        >
          <motion.button
            onClick={handleShare}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-6 py-3 md:px-12 md:py-6 rounded-2xl bg-white text-black border-2 border-black dark:bg-black dark:text-white dark:border-white text-sm md:text-xl font-bold uppercase tracking-widest hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            Share Results
          </motion.button>

          <motion.button
            onClick={onPlayAgain}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="relative px-8 py-3 md:px-16 md:py-6 rounded-2xl bg-black text-white dark:bg-white dark:text-black text-base md:text-2xl font-bold uppercase tracking-widest hover:bg-black/90 dark:hover:bg-white/90 transition-colors group"
          >
            Play Again
            <span className="hidden md:block absolute top-1/2 -translate-y-1/2 right-6 opacity-50 group-hover:opacity-100 transition-opacity">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 10 4 15 9 20"></polyline>
                <path d="M20 4v7a4 4 0 0 1-4 4H4"></path>
              </svg>
            </span>
          </motion.button>
        </motion.div>

        {/* Toast Notification */}
        <AnimatePresence>
          {showToast && (
            <motion.div
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed top-8 left-0 right-0 mx-auto w-fit bg-black text-white dark:bg-white dark:text-black px-6 py-3 rounded-full font-bold shadow-lg z-50"
            >
              Results copied to clipboard!
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
