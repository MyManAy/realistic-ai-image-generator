# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Real or AI is a React-based game that challenges users to distinguish between real images and AI-generated images. The app uses Vite for building and TypeScript for type safety.

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (runs on http://localhost:5173)
npm run dev

# Build for production
npm run build

# Build and preview production build
npm run build && npm run preview

# Run linter
npm run lint
```

## Architecture

### State Management

The app uses custom React hooks for state management instead of external libraries:

- `useGame` (src/hooks/useGame.ts): Core game logic including round management, scoring, and game state transitions
- `useTheme` (src/hooks/useTheme.ts): Dark/light mode theme management

### Game Flow

The application follows a three-screen state machine:

1. **Menu** (`HomeScreen`): Users select batch, number of rounds, and time limit
2. **Playing** (`GameScreen`): Users view an image and guess if it's real or AI-generated
3. **Results** (`ResultScreen`): Final score display

Game states are managed in `useGame` hook with the `GameState` type: `'menu' | 'playing' | 'results'`

### Data Structure

Images are stored in `src/data/images.json` as a three-dimensional structure:
- Array of batches (ImageBatch)
- Each batch contains multiple image pairs (ImagePair[])
- Each pair has `id`, `real` URL, and `ai` URL

The game randomly selects from a batch, shuffles pairs, and randomly determines whether to show the real or AI version per round.

### Component Structure

- `App.tsx`: Root component, orchestrates game state and renders appropriate screens
- `HomeScreen.tsx`: Game configuration UI with batch selection, round count slider, and time limit options
- `GameScreen.tsx`: Main gameplay with image display, timer bar, guess buttons, and feedback overlay
- `ResultScreen.tsx`: Score display and play again functionality
- `ThemeToggle.tsx`: Dark/light mode toggle button

### Styling

The project uses Tailwind CSS with dark mode support. Theme is managed via `useTheme` hook which toggles the `dark` class on the document element.

### Type Definitions

Key types in `src/types.ts`:
- `ImagePair`: Contains id, real URL, and ai URL
- `ImageBatch`: 2D array of image pairs (batches)
- `Round`: Game round state including the pair, which image is shown, and user's guess
- `GameState`: Union type for app state machine

## Important Implementation Details

### Round Logic

Each round randomly determines `isShownReal` (boolean) to decide whether to display the real or AI image. Scoring compares `userGuess` with `isShownReal` to determine correctness.

### Timer Implementation

When a time limit is set (> 0), GameScreen uses a 100ms interval to countdown. If time expires, the game treats it as an incorrect guess and shows feedback.

### Image Loading

Images are loaded from AWS S3 bucket URLs defined in images.json. The img element uses `key={imageSrc}` to force React to reload when the image changes between rounds.
