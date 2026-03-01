import { motion, AnimatePresence } from 'framer-motion';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  return (
    <motion.button
      onClick={onToggle}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="fixed top-3 right-3 md:top-6 md:right-6 z-50 group"
      aria-label="Toggle theme"
    >
      <div className="relative">
        {/* Glass Container */}
        <div className="glass px-3 py-2 md:px-4 md:py-2.5 rounded-full border border-black/10 dark:border-white/10 backdrop-blur-xl flex items-center gap-2 md:gap-2.5">
          {/* Icon Container */}
          <div className="relative w-5 h-5 md:w-6 md:h-6 flex items-center justify-center">
            <AnimatePresence mode="wait">
              {theme === 'dark' ? (
                <motion.div
                  key="moon"
                  initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="absolute inset-0"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-full h-full text-cyan-400"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                </motion.div>
              ) : (
                <motion.div
                  key="sun"
                  initial={{ rotate: 90, opacity: 0, scale: 0.5 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: -90, opacity: 0, scale: 0.5 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="absolute inset-0"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-full h-full text-amber-500"
                  >
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" />
                    <line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                  </svg>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Text Label */}
          <div className="overflow-hidden">
            <AnimatePresence mode="wait">
              {theme === 'dark' ? (
                <motion.span
                  key="dark-text"
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 20, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="block font-mono text-[10px] md:text-xs uppercase tracking-widest text-white/80"
                >
                  Dark
                </motion.span>
              ) : (
                <motion.span
                  key="light-text"
                  initial={{ y: -20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 20, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="block font-mono text-[10px] md:text-xs uppercase tracking-widest text-slate-700"
                >
                  Light
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          {/* Separator */}
          <div className="w-px h-3 md:h-4 bg-black/20 dark:bg-white/20" />

          {/* Toggle Indicator */}
          <div className={`relative w-8 h-4 md:w-10 md:h-5 bg-black/5 dark:bg-white/5 rounded-full flex items-center px-0.5 ${theme === 'dark' ? 'justify-end' : 'justify-start'}`}>
            <motion.div
              layout
              className={`w-3 h-3 md:w-4 md:h-4 rounded-full ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-cyan-400 to-blue-500 shadow-lg shadow-cyan-400/50'
                  : 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-amber-400/50'
              }`}
              transition={{
                type: 'spring',
                stiffness: 500,
                damping: 30,
              }}
            />
          </div>
        </div>
      </div>
    </motion.button>
  );
}
