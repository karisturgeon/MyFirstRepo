import { useEffect, useRef } from 'react';
import type { GameState } from '../types';
import { BingoCard } from './BingoCard';
import { Button } from './ui/Button';

interface Props {
  game: GameState;
  onPlayAgain: () => void;
  onHome: () => void;
  shareText: string;
  onShare: () => void;
}

export function WinScreen({ game, onPlayAgain, onHome, shareText, onShare }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const elapsed = game.startedAt && game.completedAt
    ? Math.round((game.completedAt - game.startedAt) / 1000)
    : null;

  const timeStr = elapsed !== null
    ? elapsed < 60
      ? `${elapsed}s`
      : `${Math.round(elapsed / 60)} min ${elapsed % 60}s`
    : '—';

  const autoFillCount = game.card
    ? game.card.squares.flat().filter(s => s.isAutoFilled).length
    : 0;

  const category = game.category ?? 'unknown';

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 dark:from-gray-900 dark:to-gray-800 flex flex-col items-center px-4 py-8 space-y-6">
      <div
        aria-live="polite"
        className="text-center space-y-2"
      >
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-5xl font-bold text-green-700 dark:text-green-400 outline-none"
        >
          🎉 BINGO! 🎊
        </h1>
        {game.winningWord && (
          <p className="text-gray-600 dark:text-gray-300 text-sm">
            Winning word: <strong>"{game.winningWord}"</strong>
          </p>
        )}
      </div>

      {/* Non-interactive winning card */}
      {game.card && (
        <div className="w-full max-w-xs pointer-events-none opacity-90">
          <BingoCard
            card={game.card}
            winningLine={game.winningLine}
            isGameWon
            onSquareClick={() => {}}
          />
        </div>
      )}

      {/* Stats */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 w-full max-w-xs space-y-2 shadow-sm border border-green-100 dark:border-gray-700">
        <h2 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">Game Summary</h2>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500 dark:text-gray-400">Category</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200 capitalize">{category}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500 dark:text-gray-400">Time to BINGO</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200">{timeStr}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500 dark:text-gray-400">Squares filled</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200">{game.filledCount}/24</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500 dark:text-gray-400">Auto-detected</dt>
            <dd className="font-medium text-gray-800 dark:text-gray-200">
              {autoFillCount === 0
                ? '0 — try with mic next time!'
                : `${autoFillCount}`}
            </dd>
          </div>
        </dl>
      </div>

      {shareText === 'manual' && (
        <div className="w-full max-w-xs">
          <p className="text-xs text-gray-500 mb-1">Copy this link:</p>
          <input
            readOnly
            value="https://meetingbingo.vercel.app"
            className="w-full text-xs border border-gray-300 dark:border-gray-600 rounded px-3 py-2 bg-gray-50 dark:bg-gray-700 dark:text-gray-200 select-all"
            onClick={e => (e.target as HTMLInputElement).select()}
          />
        </div>
      )}

      <div className="flex gap-3 w-full max-w-xs">
        <Button variant="secondary" onClick={onShare} className="flex-1">
          📤 Share
        </Button>
        <Button variant="primary" onClick={onPlayAgain} className="flex-1">
          🔄 Play Again
        </Button>
      </div>

      <Button variant="ghost" onClick={onHome} className="text-sm text-gray-500">
        ← Back to Home
      </Button>
    </div>
  );
}
