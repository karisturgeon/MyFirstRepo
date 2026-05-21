import { describe, it, expect } from "vitest";
import { detectWords, detectWordsWithAliases } from "./wordDetector";
import { checkForBingo } from "./bingoChecker";
import { generateCard } from "./cardGenerator";

const CARD_WORDS = [
  "sprint", "backlog", "MVP", "CI/CD", "story points",
  "technical debt", "scrum master", "ROI", "A/B test",
];

describe("detectWords", () => {
  it("matches an exact word", () => {
    const result = detectWords("we need to fix the sprint", CARD_WORDS, new Set());
    expect(result).toContain("sprint");
  });

  it("is case-insensitive", () => {
    const result = detectWords("Let us discuss the BACKLOG today", CARD_WORDS, new Set());
    expect(result).toContain("backlog");
  });

  it("matches a word with a comma directly after it", () => {
    const result = detectWords("the goal is MVP, nothing else", CARD_WORDS, new Set());
    expect(result).toContain("MVP");
  });

  it("matches a word with a period directly after it", () => {
    const result = detectWords("the goal is MVP.", CARD_WORDS, new Set());
    expect(result).toContain("MVP");
  });

  it("matches a multi-word phrase", () => {
    const result = detectWords("we have a lot of story points left", CARD_WORDS, new Set());
    expect(result).toContain("story points");
  });

  it("matches another multi-word phrase", () => {
    const result = detectWords("the scrum master will handle that", CARD_WORDS, new Set());
    expect(result).toContain("scrum master");
  });

  it("does not match a word that is already filled", () => {
    const filled = new Set(["sprint"]);
    const result = detectWords("we discussed the sprint in detail", CARD_WORDS, filled);
    expect(result).not.toContain("sprint");
  });

  it("does not partially match substrings via word boundaries", () => {
    const result = detectWords("the team is sprinting this week", CARD_WORDS, new Set());
    expect(result).not.toContain("sprint");
  });

  it("returns empty array when nothing matches", () => {
    const result = detectWords("nothing relevant here", CARD_WORDS, new Set());
    expect(result).toHaveLength(0);
  });

  it("returns multiple matches from a single transcript", () => {
    const result = detectWords("review the sprint backlog please", CARD_WORDS, new Set());
    expect(result).toContain("sprint");
    expect(result).toContain("backlog");
  });
});

describe("detectWordsWithAliases", () => {
  it("matches CI/CD via the cicd alias", () => {
    const result = detectWordsWithAliases("we need to improve our cicd pipeline", CARD_WORDS, new Set());
    expect(result).toContain("CI/CD");
  });

  it("matches CI/CD via the ci cd alias", () => {
    const result = detectWordsWithAliases("our ci cd workflow is slow", CARD_WORDS, new Set());
    expect(result).toContain("CI/CD");
  });

  it("matches MVP via the minimum viable product alias", () => {
    const result = detectWordsWithAliases("ship the minimum viable product first", CARD_WORDS, new Set());
    expect(result).toContain("MVP");
  });

  it("matches ROI via the return on investment alias", () => {
    const result = detectWordsWithAliases("what is the return on investment here", CARD_WORDS, new Set());
    expect(result).toContain("ROI");
  });

  it("does not double-add a word already matched directly", () => {
    const result = detectWordsWithAliases("the MVP ships next week", CARD_WORDS, new Set());
    const count = result.filter(w => w === "MVP").length;
    expect(count).toBe(1);
  });

  it("respects alreadyFilled set for alias matches", () => {
    const filled = new Set(["ci/cd"]);
    const result = detectWordsWithAliases("our cicd pipeline needs work", CARD_WORDS, filled);
    expect(result).not.toContain("CI/CD");
  });

  it("combines direct matches and alias matches in one pass", () => {
    const result = detectWordsWithAliases("review the backlog and improve cicd", CARD_WORDS, new Set());
    expect(result).toContain("backlog");
    expect(result).toContain("CI/CD");
  });
});

describe("FREE center square", () => {
  it("center square is pre-filled on a fresh card", () => {
    const card = generateCard("agile");
    expect(card.squares[2][2].isFilled).toBe(true);
    expect(card.squares[2][2].isFreeSpace).toBe(true);
  });

  it("bingo is detectable through the pre-filled center square via middle column", () => {
    const card = generateCard("agile");
    card.squares[0][2].isFilled = true;
    card.squares[1][2].isFilled = true;
    // [2][2] is already filled (FREE space)
    card.squares[3][2].isFilled = true;
    card.squares[4][2].isFilled = true;

    const result = checkForBingo(card);
    expect(result).not.toBeNull();
    expect(result?.type).toBe("column");
    expect(result?.index).toBe(2);
  });

  it("bingo is detectable through the pre-filled center square via top-left diagonal", () => {
    const card = generateCard("corporate");
    card.squares[0][0].isFilled = true;
    card.squares[1][1].isFilled = true;
    // [2][2] is already filled (FREE space)
    card.squares[3][3].isFilled = true;
    card.squares[4][4].isFilled = true;

    const result = checkForBingo(card);
    expect(result).not.toBeNull();
    expect(result?.type).toBe("diagonal");
    expect(result?.index).toBe(0);
  });
});
