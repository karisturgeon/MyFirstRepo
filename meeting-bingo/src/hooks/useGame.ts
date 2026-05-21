import { useState, useCallback, useRef } from 'react';
import type { GameState, CategoryId } from '../types';
import { generateCard } from '../lib/cardGenerator';
import { checkForBingo, countFilled, getClosestToWin } from '../lib/bingoChecker';
import { useLocalStorage } from './useLocalStorage';

const INITIAL_STATE: GameState = {
  status: 'idle',
  category: null,
  card: null,
  isListening: false,
  startedAt: null,
  completedAt: null,
  winningLine: null,
  winningWord: null,
  filledCount: 0,
};

/** Return type of the {@link useGame} hook — exposes current state and all mutation actions. */
export interface UseGameReturn {
  game: GameState;
  closestToWin: { needed: number; lineDescription: string } | null;
  startGame: (categoryId: CategoryId) => void;
  fillSquare: (row: number, col: number, word?: string) => { justWon: boolean; winningWord: string | null };
  newCard: () => void;
  resetGame: () => void;
  setListening: (val: boolean) => void;
}

/**
 * Core game hook. Owns all game state mutations and persists `categoryId` and
 * `markedSquares` to localStorage via {@link useLocalStorage}. State is exposed
 * both as a reactive `game` value and through a synchronous `gameRef` for use
 * inside `useCallback` closures without stale-closure issues.
 */
export function useGame(): UseGameReturn {
  const [game, setGame] = useState<GameState>(INITIAL_STATE);
  const [closestToWin, setClosestToWin] = useState<{ needed: number; lineDescription: string } | null>(null);

  // Ref gives synchronous access to latest state without stale closure issues.
  const gameRef = useRef<GameState>(INITIAL_STATE);

  const [persistedSquares, setPersistedSquares] = useLocalStorage<string[]>('bingo-squares', []);
  const [persistedCategory, setPersistedCategory] = useLocalStorage<CategoryId | null>('bingo-category', null);

  const applyGame = useCallback((newState: GameState) => {
    gameRef.current = newState;
    setGame(newState);
  }, []);

  const startGame = useCallback((categoryId: CategoryId) => {
    const card = generateCard(categoryId);

    // Restore persisted squares if same category
    if (categoryId === persistedCategory && persistedSquares.length > 0) {
      const squareSet = new Set(persistedSquares);
      for (const row of card.squares) {
        for (const sq of row) {
          if (squareSet.has(sq.id)) sq.isFilled = true;
        }
      }
    } else {
      setPersistedSquares([]);
      setPersistedCategory(categoryId);
    }

    const newState: GameState = {
      status: 'playing',
      category: categoryId,
      card,
      isListening: false,
      startedAt: Date.now(),
      completedAt: null,
      winningLine: null,
      winningWord: null,
      filledCount: countFilled(card),
    };

    applyGame(newState);
    setClosestToWin(getClosestToWin(card));
  }, [persistedCategory, persistedSquares, setPersistedCategory, setPersistedSquares, applyGame]);

  const fillSquare = useCallback((row: number, col: number, word?: string): { justWon: boolean; winningWord: string | null } => {
    const prev = gameRef.current;
    if (!prev.card) return { justWon: false, winningWord: null };

    const sq = prev.card.squares[row][col];
    if (sq.isFilled) return { justWon: false, winningWord: null }; // deduplication guard

    const updatedSquares = prev.card.squares.map((r, ri) =>
      r.map((s, ci) =>
        ri === row && ci === col
          ? { ...s, isFilled: true, isAutoFilled: !!word, filledAt: Date.now() }
          : s
      )
    );

    const updatedCard = { ...prev.card, squares: updatedSquares };
    const newFilled = countFilled(updatedCard);
    const winningLine = checkForBingo(updatedCard);
    const closest = getClosestToWin(updatedCard);

    const justWon = !!winningLine;
    const winWord = justWon ? (word ?? sq.word) : null;

    const newState: GameState = justWon
      ? { ...prev, card: updatedCard, filledCount: newFilled, status: 'won', completedAt: Date.now(), winningLine, winningWord: winWord }
      : { ...prev, card: updatedCard, filledCount: newFilled };

    applyGame(newState);
    setClosestToWin(closest);
    setPersistedSquares(updatedSquares.flat().filter(s => s.isFilled).map(s => s.id));

    return { justWon, winningWord: winWord };
  }, [applyGame, setPersistedSquares]);

  const newCard = useCallback(() => {
    const current = gameRef.current;
    if (!current.category) return;
    setPersistedSquares([]);
    startGame(current.category);
  }, [setPersistedSquares, startGame]);

  const resetGame = useCallback(() => {
    applyGame(INITIAL_STATE);
    setPersistedSquares([]);
    setPersistedCategory(null);
    setClosestToWin(null);
  }, [applyGame, setPersistedCategory, setPersistedSquares]);

  const setListening = useCallback((val: boolean) => {
    const newState = { ...gameRef.current, isListening: val };
    applyGame(newState);
  }, [applyGame]);

  return { game, closestToWin, startGame, fillSquare, newCard, resetGame, setListening };
}
