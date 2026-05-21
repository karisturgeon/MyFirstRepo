import { type ReactNode } from 'react';
import { useGame } from '../hooks/useGame';
import { GameStateContext, GameDispatchContext } from './gameContexts';

// Thin provider — delegates all state and mutations to useGame.
// Context objects live in ./gameContexts.ts and hooks in ./useGameContext.ts
// so this file only exports a component (satisfies react-refresh).

/** Provides game state and dispatch contexts to the component tree. */
export function GameProvider({ children }: { children: ReactNode }) {
  const gameApi = useGame();
  return (
    <GameStateContext.Provider value={gameApi}>
      <GameDispatchContext.Provider value={gameApi}>
        {children}
      </GameDispatchContext.Provider>
    </GameStateContext.Provider>
  );
}
