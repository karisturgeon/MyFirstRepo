import { createContext } from 'react';
import type { UseGameReturn } from '../hooks/useGame';

/** Context slice for reading game state. Provided by {@link GameProvider}. */
export const GameStateContext = createContext<UseGameReturn | null>(null);

/** Context slice for game dispatch/mutations. Provided by {@link GameProvider}. */
export const GameDispatchContext = createContext<UseGameReturn | null>(null);
