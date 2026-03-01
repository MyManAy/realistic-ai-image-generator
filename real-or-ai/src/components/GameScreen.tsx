import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { Round } from '../types';
import clsx from 'clsx';

interface GameScreenProps {
  round: Round;
  currentRoundNumber: number;
  totalRounds: number;
  timeLimit: number;
  onGuess: (guess: 'real' | 'ai') => void;
  onNext: () => void;
  onEscape?: () => void;
}

export function GameScreen({ round, currentRoundNumber, totalRounds, timeLimit, onGuess, onNext, onEscape }: GameScreenProps) {
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(timeLimit);
  const [hideOverlay, setHideOverlay] = useState(false);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 768);

  // Swipe animations
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-10, 10]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0]);
  const realOpacity = useTransform(x, [-150, -50], [1, 0]);
  const aiOpacity = useTransform(x, [50, 150], [0, 1]);

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    // Prevent scrolling on mobile to ensure swipe gestures work smoothly
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    setShowFeedback(false);
    setHideOverlay(false);
    setTimeLeft(timeLimit);
    x.set(0);
  }, [round, timeLimit, x]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Escape to return to menu
      if (e.key === 'Escape' && onEscape) {
        onEscape();
        return;
      }

      // Prevent if feedback is showing and it's not next button keys
      if (showFeedback) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onNext();
        }
        return;
      }

      // Guess keys (only when feedback is not showing)
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleGuess('real');
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleGuess('ai');
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showFeedback, onNext, onEscape]);

  useEffect(() => {
    if (timeLimit === 0 || showFeedback) return;

    if (timeLeft <= 0) {
      handleGuess('timeout');
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 0.1));
    }, 100);

    return () => clearInterval(timer);
  }, [timeLeft, timeLimit, showFeedback]);

  const handleGuess = useCallback((guess: 'real' | 'ai' | 'timeout') => {
    if (showFeedback) return;

    const correct = guess !== 'timeout' && (
      (round.isShownReal && guess === 'real') ||
      (!round.isShownReal && guess === 'ai')
    );

    setIsCorrect(correct);
    const effectiveGuess = guess === 'timeout'
      ? (round.isShownReal ? 'ai' : 'real')
      : guess;

    onGuess(effectiveGuess);
    setShowFeedback(true);
  }, [showFeedback, round, onGuess]);

  const handleDragEnd = (_: any, info: any) => {
    if (showFeedback) return;
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    if (offset < -100 || velocity < -500) {
      handleGuess('real');
    } else if (offset > 100 || velocity > 500) {
      handleGuess('ai');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showFeedback) {
        if (e.key === 'Enter') onNext();
        return;
      }
      if (e.key === 'ArrowLeft') handleGuess('real');
      if (e.key === 'ArrowRight') handleGuess('ai');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFeedback, handleGuess, onNext]);

  const imageSrc = round.isShownReal ? round.pair.real : round.pair.ai;
  const progress = (currentRoundNumber / totalRounds) * 100;
  const timeProgress = timeLimit > 0 ? (timeLeft / timeLimit) * 100 : 100;

  return (
    <div className="relative h-[100dvh] flex flex-col overflow-hidden bg-white dark:bg-black touch-none">
      {/* Top HUD */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-none relative z-20 p-3 md:p-6 flex items-center justify-between"
      >
        <div className="flex items-center gap-2 md:gap-4">
          {/* Mobile Exit Button */}
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onEscape}
            className="md:hidden w-10 h-10 flex items-center justify-center rounded-full bg-black/5 dark:bg-white/10 text-black/60 dark:text-white/60"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </motion.button>

          <div className="h-10 flex items-center md:glass md:px-4 md:py-2 md:rounded-full md:border md:border-black/10 md:dark:border-white/10">
            <span className="font-mono text-sm">
              <span className="text-cyan-600 dark:text-cyan-400 font-bold">{String(currentRoundNumber).padStart(2, '0')}</span>
              <span className="text-black/40 dark:text-white/40 mx-1 md:mx-2">/</span>
              <span className="text-black/60 dark:text-white/60">{String(totalRounds).padStart(2, '0')}</span>
            </span>
          </div>
          {/* Progress Bar - Hidden on mobile */}
          <div className="hidden md:block h-1.5 w-32 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-black dark:bg-white"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>

        {/* Desktop Esc Hint */}
        <div className="hidden md:block absolute top-16 left-6">
           <span className="text-xs font-mono uppercase tracking-widest text-black/40 dark:text-white/40">
             [Esc] to quit
           </span>
        </div>

        {/* Timer Display - Centered in Header on mobile, Bottom Right on desktop */}
        {timeLimit > 0 && !showFeedback && (
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 md:fixed md:top-auto md:left-auto md:translate-x-0 md:translate-y-0 md:bottom-6 md:right-6 z-40">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              // UPDATED CLASSNAME: Removed mobile padding, border, and glass background. 
              // Added 'md:' prefix to keep them only on desktop.
              className="md:glass md:px-6 md:py-6 md:rounded-2xl md:border md:border-black/10 md:dark:border-white/10"
            >
              <div className="relative w-12 h-12 md:w-20 md:h-20">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke="rgba(0, 0, 0, 0.1)"
                    className="dark:stroke-white/10"
                    strokeWidth="5"
                    fill="none"
                  />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="35"
                    stroke={timeLeft < 3 ? "rgba(239, 68, 68, 1)" : ""}
                    className={timeLeft < 3 ? "" : "stroke-black dark:stroke-white"}
                    strokeWidth="5"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 35}`}
                    initial={{ strokeDashoffset: 0 }}
                    animate={{ strokeDashoffset: `${2 * Math.PI * 35 * (1 - timeProgress / 100)}` }}
                    transition={{ duration: 0.1, ease: "linear" }}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={clsx(
                    "font-mono font-bold tabular-nums",
                    "text-lg md:text-3xl",
                    timeLeft < 3 ? "text-red-400" : "text-black dark:text-white"
                  )}>
                    {Math.ceil(timeLeft)}
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        )}

      </motion.div>

      {/* Main Image Container */}
      <motion.div
        key={currentRoundNumber}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="flex-1 relative min-h-0 flex items-center justify-center p-2 md:p-4"
      >
        <motion.div 
          className={clsx(
            "relative w-full h-full max-h-full aspect-[16/10] rounded-2xl overflow-hidden scanlines touch-none flex items-center justify-center",
            !isDesktop && "cursor-grab active:cursor-grabbing"
          )}
          style={{ x, rotate, opacity }}
          drag={isDesktop ? false : "x"}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.7}
          onDragEnd={handleDragEnd}
        >
          {/* Swipe Overlays */}
          <motion.div 
            style={{ opacity: realOpacity }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 pointer-events-none"
          >
            <div className="text-6xl font-bold text-white border-4 border-white px-8 py-4 rounded-xl -rotate-12 uppercase">
              Real
            </div>
          </motion.div>
          <motion.div 
            style={{ opacity: aiOpacity }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 pointer-events-none"
          >
            <div className="text-6xl font-bold text-white border-4 border-white px-8 py-4 rounded-xl rotate-12 uppercase">
              AI
            </div>
          </motion.div>

          <motion.img
            key={imageSrc}
            src={imageSrc}
            alt="Guess if this is Real or AI"
            className="w-full h-full object-contain pointer-events-none select-none"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          />

          {/* Feedback Overlay */}
          <AnimatePresence>
            {showFeedback && !hideOverlay && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center backdrop-blur-xl bg-black/60 z-40"
              >
                <motion.div
                  initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
                  animate={{
                    scale: 1,
                    opacity: 1,
                    rotate: 0,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 200,
                    damping: 20
                  }}
                  className="relative"
                >
                  <div
                    className={clsx(
                      "text-7xl md:text-8xl font-bold px-12 py-6 rounded-3xl border-4 uppercase tracking-wider",
                      isCorrect
                        ? "border-emerald-500 text-emerald-500 bg-emerald-500/10"
                        : "border-red-500 text-red-500 bg-red-500/10"
                    )}
                  >
                    {isCorrect ? "✓" : "✗"}
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-8 flex items-center gap-3 bg-white/90 dark:bg-black/40 backdrop-blur-xl px-8 py-4 rounded-2xl border border-black/10 dark:border-white/10 shadow-xl"
                >
                  <span className="text-black/60 dark:text-white/60 font-mono text-sm uppercase tracking-wider">
                    Classification:
                  </span>
                  <span className="text-2xl font-bold text-black dark:text-white">
                    {round.isShownReal ? "REAL" : "AI"}
                  </span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Bottom Controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-none relative z-20 p-3 md:p-6 flex justify-center"
      >
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            {!showFeedback ? (
              <motion.div
                key="guess-buttons"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex items-center gap-6 w-full"
              >
                {/* Left Key Hint */}
                <div className="hidden md:flex flex-col items-center gap-2 text-black/40 dark:text-white/40">
                  <div className="w-10 h-10 rounded-lg border border-current flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 12H5M12 19l-7-7 7-7"/>
                    </svg>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 flex-1">
                  <motion.button
                    onClick={() => handleGuess('real')}
                    whileHover={{ scale: 1.03, y: -4 }}
                    whileTap={{ scale: 0.97 }}
                    className="py-4 md:py-6 rounded-2xl bg-black text-white dark:bg-white dark:text-black text-xl md:text-2xl font-bold uppercase tracking-wider hover:bg-black/90 dark:hover:bg-white/90 transition-colors"
                  >
                    Real
                  </motion.button>

                  <motion.button
                    onClick={() => handleGuess('ai')}
                    whileHover={{ scale: 1.03, y: -4 }}
                    whileTap={{ scale: 0.97 }}
                    className="py-4 md:py-6 rounded-2xl bg-black/10 text-black border border-black/20 dark:bg-white/10 dark:text-white dark:border-white/20 text-xl md:text-2xl font-bold uppercase tracking-wider hover:bg-black/20 dark:hover:bg-white/20 transition-colors"
                  >
                    AI
                  </motion.button>
                </div>

                {/* Right Key Hint */}
                <div className="hidden md:flex flex-col items-center gap-2 text-black/40 dark:text-white/40">
                  <div className="w-10 h-10 rounded-lg border border-current flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M12 5l7 7-7 7"/>
                    </svg>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="result-buttons"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex items-center gap-4 w-full"
              >
                <motion.button
                  onClick={() => setHideOverlay(!hideOverlay)}
                  whileHover={{ scale: 1.02, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-4 md:py-6 rounded-2xl bg-black/10 text-black border border-black/20 dark:bg-white/10 dark:text-white dark:border-white/20 text-lg md:text-xl font-bold uppercase tracking-wider hover:bg-black/20 dark:hover:bg-white/20 transition-colors flex items-center justify-center gap-3"
                >
                  {hideOverlay ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                      Show Result
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>
                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>
                        <line x1="2" x2="22" y1="2" y2="22"/>
                      </svg>
                      Look Again
                    </>
                  )}
                </motion.button>

                <motion.button
                  onClick={onNext}
                  whileHover={{ scale: 1.02, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className="flex-1 py-4 md:py-6 rounded-2xl bg-black text-white dark:bg-white dark:text-black text-lg md:text-xl font-bold uppercase tracking-wider hover:bg-black/90 dark:hover:bg-white/90 transition-colors flex items-center justify-center gap-3"
                >
                  Next
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 10 4 15 9 20"></polyline>
                    <path d="M20 4v7a4 4 0 0 1-4 4H4"></path>
                  </svg>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

    </div>
  );
}
