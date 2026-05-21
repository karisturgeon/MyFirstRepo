# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Status

The Meeting Bingo app is **not yet scaffolded**. Only planning documents exist. The `meeting-bingo/` subdirectory must be created via:

```bash
npm create vite@latest meeting-bingo -- --template react-ts
cd meeting-bingo
npm install canvas-confetti
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

## Commands (once scaffolded, run from `meeting-bingo/`)

```bash
npm run dev        # Start dev server on port 3000
npm run build      # tsc && vite build → dist/
npm run preview    # Preview production build
npm run lint       # ESLint on ts/tsx
npm run typecheck  # tsc --noEmit
```

There are no automated tests yet. The implementation plan requires unit tests for `src/lib/wordDetector.ts` before wiring it into `GameBoard`.

## Architecture

Single-page React app with no backend. All state is client-side; audio never leaves the browser.

**Screen flow**: `Landing → CategorySelect → GameBoard → WinScreen`  
Managed via a `screen` string in `App.tsx` — no router dependency.

**State ownership**:
- `useGame` (custom hook) owns all state mutations
- `GameContext` is a thin provider of `useGame`'s return value
- Context is split into two slices: **stable** (`card`, `category`) and **volatile** (`markedSquares`, `transcript`) to avoid full re-renders
- `useLocalStorage` persists `categoryId` and `markedSquares` only (never speech state); includes a schema version key — mismatch clears and reinitializes

**Speech recognition** (`src/hooks/useSpeechRecognition.ts`):
- Wraps `window.SpeechRecognition || window.webkitSpeechRecognition`
- Runs in `continuous` + `interimResults` mode
- Word detection runs on `isFinal === true` results only; interim results update visible transcript only
- Auto-restart guard: only restart in `onend` if not preceded by `onerror`; max 3 retries with exponential backoff
- iOS Safari requires a "Tap to resume listening" button instead of auto-restart
- Manual tap is the primary experience; speech is an enhancement

**Bingo detection** (`src/lib/bingoChecker.ts`):
- Called only inside the `fillSquare` action handler, never in the render path
- Checks 5 rows + 5 columns + 2 diagonals
- Result stored in state; winning line highlights before WinScreen transition

**Word matching** (`src/lib/wordDetector.ts`):
- Case-insensitive; normalizes smart quotes/apostrophes
- Single words: regex word-boundary match (`\b`)
- Multi-word phrases: substring match
- Alias map for abbreviations (`CI/CD`, `ROI`, `MVP`, etc.)
- `fillSquare` deduplication guard: if square already filled, suppress toast and skip

## Key Design Decisions (from planning docs)

- **Zero cost**: Web Speech API (browser-native, no keys), Vercel free tier
- **No backend**: localStorage only; game history limited to current session
- **Auto-fill visual**: scale 1→1.15→1, bg fade to blue-500, 300ms ease-out; mic icon pip on auto-filled squares, checkmark on manual
- **Toast behavior**: 3s auto-dismiss, bottom-center mobile / top-right desktop, max 2 stacked
- **Near-bingo**: pulsing border on line with exactly 1 square remaining
- **Win transition**: winning line pulses green 400ms → confetti fires → WinScreen fades in
- **`canvas-confetti`**: capture controller in `useEffect`, call `reset()` on unmount
- **Mobile touch targets**: squares below 44px collapse TranscriptPanel to single-line strip
- **Accessibility**: ARIA roles, `aria-pressed`, `aria-live` region; roving tabindex + arrow keys on BingoCard; focus moves to primary heading on each screen transition

## Reference Documents

Full specs live in the repo root:
- `meeting-bingo-architecture.md` — complete type definitions and core logic implementations
- `meeting-bingo-prd.md` — acceptance criteria, data models, browser compatibility
- `meeting-bingo-implementation-plan.md` — phased build plan and all 33 post-review refinements
- `meeting-bingo-uxr.md` — UX research findings
