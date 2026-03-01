import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ImageBatch } from '../types';
import clsx from 'clsx';

interface HomeScreenProps {
  batches: ImageBatch;
  onStart: (count: number, timeLimit: number, batchIndex: number) => void;
}

export function HomeScreen({ batches, onStart }: HomeScreenProps) {
  const [selectedBatchIndex, setSelectedBatchIndex] = useState(-1);
  const [timeLimit, setTimeLimit] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const maxImages = selectedBatchIndex === -1 
    ? batches.reduce((acc, batch) => acc + batch.length, 0)
    : batches[selectedBatchIndex]?.length || 0;

  const maxRounds = Math.min(100, maxImages);

  const [count, setCount] = useState(Math.min(10, maxRounds));

  useEffect(() => {
    if (count > maxRounds) {
      setCount(maxRounds);
    }
  }, [maxRounds, count]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Enter/Space to start
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart(count, timeLimit, selectedBatchIndex);
        return;
      }

      // Number keys for batch selection
      const num = parseInt(e.key);
      if (num >= 1 && num <= batches.length) {
        setSelectedBatchIndex(num - 1);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [count, timeLimit, selectedBatchIndex, batches.length, onStart]);

  const timeOptions = [
    { label: 'None', value: 0 },
    { label: '3s', value: 3 },
    { label: '5s', value: 5 },
    { label: '10s', value: 10 },
    { label: '15s', value: 15 },
  ];

  return (
    <div className="relative flex items-start md:items-center justify-center min-h-screen px-4 pt-20 pb-4 md:py-16 overflow-hidden">
      <div className="relative z-10 w-full max-w-5xl">
        <div className="grid lg:grid-cols-2 gap-4 lg:gap-12 items-center">
          {/* Left: Title Section */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="space-y-6"
          >
            <h1 className="text-4xl md:text-7xl lg:text-9xl font-bold leading-none text-black dark:text-white">
              <motion.span
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                className="block"
              >
                REAL
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6 }}
                className="block"
              >
                OR AI<span className="text-cyan-600 dark:text-cyan-400">?</span>
              </motion.span>
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="text-xl font-medium text-black/60 dark:text-white/60"
            >
              Test your ability to spot Google Gemini's Nano Banana Pro 🍌
            </motion.p>
          </motion.div>

          {/* Right: Controls Section */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="space-y-4 md:space-y-8"
          >
            <div className="glass rounded-3xl p-8 border border-white/10 backdrop-blur-xl scanlines">

              {/* Round Count */}
              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-mono uppercase tracking-widest text-black/60 dark:text-white/60">
                    Rounds
                  </label>
                  <span className="text-2xl md:text-3xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                    {String(count).padStart(2, '0')}
                  </span>
                </div>
                <div className="relative h-6 flex items-center select-none">
                  <div className="absolute w-full h-2 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-black dark:bg-white transition-all duration-75 ease-out"
                      style={{ width: `${maxRounds > 0 ? (count / maxRounds) * 100 : 0}%` }}
                    />
                  </div>
                  <div
                    className="absolute h-5 w-5 bg-white dark:bg-black border-2 border-black dark:border-white rounded-full shadow-sm pointer-events-none transition-all duration-75 ease-out"
                    style={{ 
                      left: `calc(${maxRounds > 0 ? (count / maxRounds) * 100 : 0}% - 10px)` 
                    }}
                  />
                  <input
                    type="range"
                    min="1"
                    max={maxRounds}
                    value={count}
                    onChange={(e) => setCount(parseInt(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                </div>
                <div className="flex justify-between text-xs font-mono text-black/40 dark:text-white/40">
                  <span>01</span>
                  <span>{maxRounds}</span>
                </div>
              </div>

              {/* Time Limit */}
              <div className="space-y-4 mb-8">
                <label className="block text-sm font-mono uppercase tracking-widest text-black/60 dark:text-white/60">
                  Time Limit
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {timeOptions.map((option) => (
                    <motion.button
                      key={option.value}
                      onClick={() => setTimeLimit(option.value)}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={clsx(
                        "py-3 rounded-lg font-mono font-bold transition-all duration-300",
                        timeLimit === option.value
                          ? "bg-black text-white dark:bg-white dark:text-black"
                          : "bg-black/5 text-black/60 hover:bg-black/10 hover:text-black/80 border border-black/10 dark:bg-white/5 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white/80 dark:border-white/10"
                      )}
                    >
                      {option.label}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Start Button */}
              <motion.button
                onClick={() => onStart(count, timeLimit, selectedBatchIndex)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="relative w-full py-3 md:py-5 rounded-xl font-bold text-base md:text-lg uppercase tracking-widest bg-black text-white dark:bg-white dark:text-black hover:bg-black/90 dark:hover:bg-white/90 transition-colors group"
              >
                Start
                <span className="hidden md:block absolute top-1/2 -translate-y-1/2 right-6 opacity-50 group-hover:opacity-100 transition-opacity">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 10 4 15 9 20"></polyline>
                    <path d="M20 4v7a4 4 0 0 1-4 4H4"></path>
                  </svg>
                </span>
              </motion.button>

              {/* Advanced Settings Toggle */}
              <div className="flex justify-center mt-8">
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-xs font-mono uppercase tracking-widest text-black/40 dark:text-white/40 hover:text-black/60 dark:hover:text-white/60 transition-colors"
                >
                  {showAdvanced ? '- Hide Advanced Settings' : '+ Show Advanced Settings'}
                </button>
              </div>

              {/* Batch Selection (Advanced) */}
              <AnimatePresence>
                {showAdvanced && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-4 mb-8 pt-4">
                      <label className="block text-sm font-mono uppercase tracking-widest text-black/60 dark:text-white/60">
                        Image Batch
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        <motion.button
                          onClick={() => setSelectedBatchIndex(-1)}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className={clsx(
                            "relative py-3 rounded-xl font-bold font-mono text-sm transition-all duration-300",
                            selectedBatchIndex === -1
                              ? "bg-black text-white dark:bg-white dark:text-black"
                              : "bg-black/5 text-black/60 hover:bg-black/10 hover:text-black/80 border border-black/10 dark:bg-white/5 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white/80 dark:border-white/10"
                          )}
                        >
                          {selectedBatchIndex === -1 && (
                            <motion.div
                              layoutId="batch-indicator"
                              className="absolute inset-0 rounded-xl bg-black dark:bg-white"
                              style={{ zIndex: -1 }}
                            />
                          )}
                          <span className="relative z-10">ALL</span>
                        </motion.button>
                        {batches.map((_, index) => (
                          <motion.button
                            key={index}
                            onClick={() => setSelectedBatchIndex(index)}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className={clsx(
                              "relative py-3 rounded-xl font-bold font-mono text-sm transition-all duration-300",
                              selectedBatchIndex === index
                                ? "bg-black text-white dark:bg-white dark:text-black"
                                : "bg-black/5 text-black/60 hover:bg-black/10 hover:text-black/80 border border-black/10 dark:bg-white/5 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white/80 dark:border-white/10"
                            )}
                          >
                            {selectedBatchIndex === index && (
                              <motion.div
                                layoutId="batch-indicator"
                                className="absolute inset-0 rounded-xl bg-black dark:bg-white"
                                style={{ zIndex: -1 }}
                              />
                            )}
                            <span className="relative z-10">{String(index + 1).padStart(2, '0')}</span>
                          </motion.button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Time Limit (Advanced) */}
                    <div className="space-y-4 mb-8">
                      <label className="block text-sm font-mono uppercase tracking-widest text-black/60 dark:text-white/60">
                        Custom Time Limit (Seconds)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={timeLimit}
                        onChange={(e) => setTimeLimit(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl px-4 py-3 font-mono font-bold text-lg text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
