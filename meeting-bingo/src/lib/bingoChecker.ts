import type { BingoCard, WinningLine } from '../types';

/**
 * Checks all 5 rows, 5 columns, and 2 diagonals of `card` for a complete line.
 * Returns the first {@link WinningLine} found, or `null` if no bingo yet.
 */
export function checkForBingo(card: BingoCard): WinningLine | null {
  const { squares } = card;

  for (let row = 0; row < 5; row++) {
    if (squares[row].every(sq => sq.isFilled)) {
      return { type: 'row', index: row, squares: squares[row].map(sq => sq.id) };
    }
  }

  for (let col = 0; col < 5; col++) {
    if (squares.every(row => row[col].isFilled)) {
      return { type: 'column', index: col, squares: squares.map(row => row[col].id) };
    }
  }

  if ([0, 1, 2, 3, 4].every(i => squares[i][i].isFilled)) {
    return { type: 'diagonal', index: 0, squares: [0, 1, 2, 3, 4].map(i => `${i}-${i}`) };
  }

  if ([0, 1, 2, 3, 4].every(i => squares[i][4 - i].isFilled)) {
    return { type: 'diagonal', index: 1, squares: [0, 1, 2, 3, 4].map(i => `${i}-${4 - i}`) };
  }

  return null;
}

/** Returns the total number of filled squares on `card` (including the free space). */
export function countFilled(card: BingoCard): number {
  return card.squares.flat().filter(sq => sq.isFilled).length;
}

/** Returns the number of squares still needed to complete any single line, or null if no line has progress. */
export function getClosestToWin(card: BingoCard): { needed: number; lineDescription: string } | null {
  const { squares } = card;

  const lines: { squares: typeof squares[0]; name: string }[] = [
    ...squares.map((row, i) => ({ squares: row, name: `row ${i + 1}` })),
    ...[0, 1, 2, 3, 4].map(col => ({
      squares: squares.map(row => row[col]),
      name: `column ${col + 1}`,
    })),
    { squares: [0, 1, 2, 3, 4].map(i => squares[i][i]), name: 'diagonal' },
    { squares: [0, 1, 2, 3, 4].map(i => squares[i][4 - i]), name: 'diagonal' },
  ];

  let closest = { needed: 5, lineDescription: '' };

  for (const line of lines) {
    const filled = line.squares.filter(sq => sq.isFilled).length;
    const needed = 5 - filled;
    if (needed < closest.needed && needed > 0) {
      closest = { needed, lineDescription: line.name };
    }
  }

  return closest.needed < 5 ? closest : null;
}
