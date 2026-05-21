import { useRef, useState } from 'react';
import type { BingoSquare as BingoSquareType } from '../types';

interface Props {
  square: BingoSquareType;
  isWinningSquare: boolean;
  isGameWon: boolean;
  onClick: () => void;
}

const LONG_PRESS_MS = 200;

export function BingoSquare({ square, isWinningSquare, isGameWon, onClick }: Props) {
  const { word, isFilled, isAutoFilled, isFreeSpace } = square;
  const [justFilled, setJustFilled] = useState(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPress = useRef(false);

  const handleClick = () => {
    if (isFreeSpace || isGameWon) return;
    // Auto-filled squares require long-press to un-fill (handled via pointer events)
    // Regular click fills or un-fills manual squares
    if (isAutoFilled && isFilled) return; // short tap on auto-filled does nothing
    if (!isFilled) setJustFilled(true);
    onClick();
  };

  const handlePointerDown = () => {
    if (!isAutoFilled || !isFilled) return;
    isLongPress.current = false;
    pressTimer.current = setTimeout(() => {
      isLongPress.current = true;
      onClick();
    }, LONG_PRESS_MS);
  };

  const handlePointerUp = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  const handleAnimationEnd = () => setJustFilled(false);

  const stateLabel =
    isFreeSpace
      ? 'free space'
      : isAutoFilled && isFilled
      ? ', filled automatically'
      : isFilled
      ? ', filled'
      : '';

  return (
    <button
      role="gridcell"
      aria-pressed={isFilled}
      aria-label={`${word}${stateLabel}`}
      aria-disabled={isFreeSpace || isGameWon}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onAnimationEnd={handleAnimationEnd}
      disabled={isFreeSpace || isGameWon}
      className={[
        'relative w-full h-full p-1 sm:p-2 border-2 rounded-lg transition-colors duration-300',
        'flex items-center justify-center text-center select-none',
        'text-[10px] sm:text-xs font-medium leading-tight',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1',
        // Winning state (takes priority)
        isWinningSquare
          ? 'bg-green-500 border-green-600 text-white'
          : isFreeSpace
          ? 'bg-amber-100 border-amber-300 text-amber-700 cursor-default dark:bg-amber-900/40 dark:border-amber-700 dark:text-amber-300'
          : isFilled
          ? 'bg-blue-500 border-blue-600 text-white'
          : 'bg-white border-gray-200 text-gray-700 hover:border-blue-300 hover:bg-blue-50 cursor-pointer dark:bg-gray-800 dark:border-gray-600 dark:text-gray-200 dark:hover:border-blue-500 dark:hover:bg-blue-900/20',
        // Auto-fill animation (respects prefers-reduced-motion via CSS)
        justFilled ? 'auto-fill-animation' : '',
        isGameWon && !isWinningSquare ? 'opacity-70' : '',
      ].join(' ')}
    >
      <span className="break-words hyphens-auto">
        {isFreeSpace ? '⭐ FREE' : word}
      </span>

      {/* Visual pip: mic for auto-filled, checkmark for manual */}
      {isFilled && !isFreeSpace && !isWinningSquare && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 text-[8px] opacity-70"
        >
          {isAutoFilled ? '🎤' : '✓'}
        </span>
      )}
    </button>
  );
}
