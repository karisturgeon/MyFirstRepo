import { useContext } from 'react';
import { GameStateContext, GameDispatchContext } from './gameContexts';
import type { UseGameReturn } from '../hooks/useGame';

/**
 * Returns the current game state slice from {@link GameStateContext}.
 * Must be used inside a {@link GameProvider}.
 */
export function useGameState(): UseGameReturn {
  const ctx = useContext(GameStateContext);
  if (!ctx) throw new Error('useGameState must be used within GameProvider');
  return ctx;
}

/**
 * Returns the game dispatch/mutation slice from {@link GameDispatchContext}.
 * Must be used inside a {@link GameProvider}.
 */
export function useGameDispatch(): UseGameReturn {
  const ctx = useContext(GameDispatchContext);
  if (!ctx) throw new Error('useGameDispatch must be used within GameProvider');
  return ctx;
}
