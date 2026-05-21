import { useRef, type KeyboardEvent } from 'react';
import type { BingoCard as BingoCardType, WinningLine } from '../types';
import { BingoSquare } from './BingoSquare';

interface Props {
  card: BingoCardType;
  winningLine: WinningLine | null;
  isGameWon: boolean;
  nearBingoSquares?: string[]; // IDs of squares on the near-complete line
  onSquareClick: (row: number, col: number) => void;
}

export function BingoCard({ card, winningLine, isGameWon, nearBingoSquares = [], onSquareClick }: Props) {
  const winningSet = new Set(winningLine?.squares ?? []);
  const nearSet = new Set(nearBingoSquares);

  const gridRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: KeyboardEvent, row: number, col: number) => {
    let nextRow = row;
    let nextCol = col;

    if (e.key === 'ArrowRight') { nextCol = Math.min(4, col + 1); }
    else if (e.key === 'ArrowLeft') { nextCol = Math.max(0, col - 1); }
    else if (e.key === 'ArrowDown') { nextRow = Math.min(4, row + 1); }
    else if (e.key === 'ArrowUp') { nextRow = Math.max(0, row - 1); }
    else return;

    e.preventDefault();
    const index = nextRow * 5 + nextCol;
    const buttons = gridRef.current?.querySelectorAll<HTMLButtonElement>('button');
    buttons?.[index]?.focus();
  };

  if (card.squares.length !== 5 || card.squares.some(r => r.length !== 5)) {
    return (
      <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-xl p-6 text-center">
        <p className="text-red-700 dark:text-red-300 font-medium">Card generation error</p>
        <p className="text-red-500 dark:text-red-400 text-sm mt-1">The card grid is incomplete.</p>
      </div>
    );
  }

  return (
    <div
      ref={gridRef}
      role="grid"
      aria-label="Bingo card"
      className="grid grid-cols-5 gap-0.5 sm:gap-1 w-full"
    >
      {card.squares.map((row, ri) =>
        row.map((square, ci) => {
          const isNear = nearSet.has(square.id) && !square.isFilled;

          return (
            <div
              key={square.id}
              className={[
                'aspect-square rounded-lg overflow-hidden',
                isNear ? 'ring-2 ring-amber-400 animate-pulse-slow motion-reduce:ring-amber-400 motion-reduce:animate-none' : '',
              ].join(' ')}
              onKeyDown={e => handleKeyDown(e, ri, ci)}
            >
              <BingoSquare
                square={square}
                isWinningSquare={winningSet.has(square.id)}
                isGameWon={isGameWon}
                onClick={() => onSquareClick(ri, ci)}
              />
            </div>
          );
        })
      )}
    </div>
  );
}
