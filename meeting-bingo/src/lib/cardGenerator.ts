import type { BingoCard, BingoSquare, CategoryId } from '../types';
import { CATEGORIES } from '../data/categories';

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Generates a new randomised 5×5 {@link BingoCard} for the given category.
 * The centre square (row 2, col 2) is always the free space.
 * Throws if `categoryId` is unknown or the category has fewer than 24 words.
 */
export function generateCard(categoryId: CategoryId): BingoCard {
  const category = CATEGORIES.find(c => c.id === categoryId);
  if (!category) throw new Error(`Unknown category: ${categoryId}`);
  if (category.words.length < 24) {
    throw new Error(`Category "${categoryId}" has only ${category.words.length} words — need at least 24`);
  }

  const shuffledWords = shuffle(category.words);
  const selectedWords = shuffledWords.slice(0, 24);
  const squares: BingoSquare[][] = [];
  let wordIndex = 0;

  for (let row = 0; row < 5; row++) {
    const rowSquares: BingoSquare[] = [];
    for (let col = 0; col < 5; col++) {
      const isFreeSpace = row === 2 && col === 2;
      rowSquares.push({
        id: `${row}-${col}`,
        word: isFreeSpace ? 'FREE' : selectedWords[wordIndex++],
        isFilled: isFreeSpace, // explicitly true for center
        isAutoFilled: false,
        isFreeSpace,
        filledAt: isFreeSpace ? Date.now() : null,
        row,
        col,
      });
    }
    squares.push(rowSquares);
  }

  return { squares, words: selectedWords };
}

/** Returns the flat list of words used on `card` (excludes the free space). */
export function getCardWords(card: BingoCard): string[] {
  return card.words;
}
