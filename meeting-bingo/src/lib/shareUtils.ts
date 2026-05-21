import type { GameState } from '../types';

/** Returns `true` if the browser supports the Web Share API. */
export function isShareAvailable(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.share;
}

function buildShareText(game: GameState): string {
  const category = game.category ?? 'unknown';
  const elapsed = game.startedAt && game.completedAt
    ? Math.round((game.completedAt - game.startedAt) / 1000)
    : null;
  const timeStr = elapsed !== null
    ? elapsed < 60
      ? `${elapsed}s`
      : `${Math.round(elapsed / 60)} min`
    : '?';

  return [
    '🎯 BINGO! I just won Meeting Bingo!',
    `Category: ${category}`,
    game.winningWord ? `Winning word: "${game.winningWord}"` : '',
    `Time: ${timeStr}`,
    `Squares filled: ${game.filledCount}/24`,
    '',
    'Play at: https://meetingbingo.vercel.app',
  ].filter(Boolean).join('\n');
}

/**
 * Attempts to share the game result. Tries the Web Share API first, then falls
 * back to the Clipboard API, and finally returns `'manual'` if both fail.
 */
export async function shareResult(game: GameState): Promise<'shared' | 'copied' | 'manual'> {
  const text = buildShareText(game);

  if (isShareAvailable()) {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch {
      // fall through to clipboard
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'manual';
  }
}
