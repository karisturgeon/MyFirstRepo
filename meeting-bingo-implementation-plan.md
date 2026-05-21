# Meeting Bingo — Implementation Plan

**Version**: 1.1
**Date**: May 21, 2026
**Build Target**: 90-minute MVP
**Based on**: Architecture Plan v1.0, PRD v1.0, UXR v1.0

---

## Review Summary

**Reviewed**: May 21, 2026 | **Reviewers**: VP Product, VP Engineering, VP Design

### Changes Applied

| # | Change |
|---|--------|
| 1 | Added infinite-restart guard to `useSpeechRecognition` — only restart on `onend` if not preceded by `onerror`; max 3 retries with backoff |
| 2 | Reframed speech recognition as enhancement, manual tap as primary experience; added mic placement callout to GameBoard |
| 3 | Added iOS Safari detection and "Tap to resume listening" button instead of auto-restart |
| 4 | Added ARIA roles, `aria-pressed`, `aria-label` per state, and `aria-live` region to BingoSquare and BingoCard specs |
| 5 | Added roving tabindex and arrow key navigation model to BingoCard; Enter/Space toggles squares |
| 6 | Added focus management spec for all screen transitions — focus moves to primary heading on each navigation |
| 7 | Added permission-denied UI state to Phase 3 — "Play manually instead" CTA shown on mic denial |
| 8 | Added explicit feature-detect + "Speech unavailable" fallback message for Firefox and unsupported browsers |
| 9 | Split Phase 4 into Polish (15 min) and Deploy (10 min); moved share utils to P2 post-MVP |
| 10 | Moved mobile responsive layout to P0; it is a prerequisite for the share-to-Slack done-when criterion |
| 11 | Moved localStorage persistence to P0; clarified it persists card state only (not transcript) with schema version key |
| 12 | Split `GameContext` into stable (card/category) and volatile (marked squares, transcript) slices to prevent full re-renders |
| 13 | Added unit test requirement for `wordDetector` before wiring into GameBoard; specified punctuation normalization |
| 14 | Added localStorage schema versioning — version key check on load, clear and reinitialize on mismatch |
| 15 | Scoped `useLocalStorage` to persist `categoryId` and `markedSquares` only — speech state excluded |
| 16 | Added loading/skeleton states for CategorySelect cards and BingoCard generation; "Starting mic..." transition state |
| 17 | Specified Toast behavior: 3s auto-dismiss, bottom-center mobile / top-right desktop, max 2 stacked, first auto-fill toast visually distinct |
| 18 | Added "one away" near-bingo indicator spec — assigned to `GameBoard`, pulsing border on near-complete line, threshold = 1 remaining |
| 19 | Specified auto-fill animation: scale 1→1.15→1, background fade to blue-500 over 300ms ease-out, 200ms settle |
| 20 | Specified BINGO→WinScreen transition: winning line pulses green 400ms, confetti fires, WinScreen fades in |
| 21 | Resolved TranscriptPanel conflict: chips limited to 3 most recent + "+N more", no slide-in animation, panel never reflows layout |
| 22 | Added BingoCard generation error state: inline error + "Regenerate card" CTA; never render partially populated grid |
| 23 | Added pre-permission interstitial to GameBoard — local-only processing reminder shown immediately before mic prompt fires |
| 24 | Moved buzzword content authoring to Pre-requisites; word lists must be pre-written before the 90-min session |
| 25 | Added post-win game state spec: winning card remains visible and non-interactive; "Play Again" resets to category select |
| 26 | Added deduplication guard to `fillSquare` — if square already filled, suppress toast and skip detection |
| 27 | Word detection runs on `isFinal === true` results only; interim results update visible transcript string only |
| 28 | `bingoChecker` called only inside `fillSquare` action handler, not in render path; result stored in state |
| 29 | Defined `useGame`/`GameContext` boundary: `useGame` owns all state mutations; `GameContext` is a thin provider of `useGame`'s return value |
| 30 | Added try/catch with user-visible fallback for `navigator.share()` and Clipboard API; added `isShareAvailable()` guard; share tested post-deploy |
| 31 | Added `canvas-confetti` cleanup: capture controller in `useEffect`, call `reset()` on unmount |
| 32 | Added mobile touch target calculation to Phase 2 — squares below 44px collapse TranscriptPanel to single-line strip |
| 33 | Added secondary visual differentiator for auto-filled vs manually-filled squares — mic icon pip on auto, checkmark on manual |
| 34 | Added selected state + 200ms delay before auto-advance on CategorySelect; alternatively require explicit "Start Game" CTA |
| 35 | Added long-press threshold (200ms) to un-fill auto-filled squares; manually-filled squares toggle on standard tap |
| 36 | Added `prefers-reduced-motion` handling: static banner replaces confetti; instant color fill replaces scale animation |
| 37 | Defined `Button` (primary/secondary/ghost) and `Card` (default/selected/disabled) variants before implementation |
| 38 | `TranscriptPanel` slices by word count (last 20 words), not character count |
| 39 | FREE center square `isFilled: true` made explicit in `generateNewCard`; unit test added asserting bingo through center |
| 40 | Added confirmation guard to "New Card" button when active game has ≥1 filled square |

### Unresolved Items

- [ ] Share URL does not encode card state — recipients get a fresh game, not the sender's board. URL hash encoding deferred to P2.
- [ ] `canvas-confetti` `prefers-reduced-motion` fallback (static banner) needs visual design before Phase 4.

---

## Overview

Meeting Bingo is a browser-based bingo game that auto-fills squares when buzzwords are spoken during a meeting, using the Web Speech API. The MVP is scoped to 90 minutes and must deliver a fully playable, shareable single-player experience with no backend or accounts required.

**Core user promise**: Open the app, pick a category, join a meeting — squares fill themselves.

**Design principle**: Manual tap is the primary experience. Speech recognition is a delightful enhancement, not a dependency.

---

## Pre-requisites (Before the 90-minute session)

These tasks must be completed before the clock starts. They are not in-session work.

- [ ] **Author all buzzword lists** — 3 categories × 40+ words = 120+ entries. Write and review quality before the session. Save as a draft `categories.ts` file.
- [ ] **Confirm Vercel account** is created and CLI is authenticated (`npx vercel login`).
- [ ] **Confirm Chrome/Edge** is available as the test browser.
- [ ] **Define Button and Card component variants** — `Button` (primary / secondary / ghost), `Card` (default / selected / disabled). Document as prop-type comments before implementation begins.

---

## Stack

| Layer | Choice |
|-------|--------|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS |
| Speech | Web Speech API (browser-native) |
| State | React useState + Context (split stable/volatile) |
| Persistence | localStorage (card state only, versioned) |
| Animation | CSS + canvas-confetti |
| Deploy | Vercel |
| Cost | $0 |

**Browser support note**: Web Speech API is unavailable in Firefox and some mobile browsers. The app must be fully playable without it. Speech is an enhancement, not a requirement.

---

## Project Setup

```bash
npm create vite@latest meeting-bingo -- --template react-ts
cd meeting-bingo
npm install
npm install canvas-confetti
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Directory Structure

```
src/
├── main.tsx
├── App.tsx
├── index.css
├── components/
│   ├── LandingPage.tsx
│   ├── CategorySelect.tsx
│   ├── GameBoard.tsx
│   ├── BingoCard.tsx
│   ├── BingoSquare.tsx
│   ├── TranscriptPanel.tsx
│   ├── WinScreen.tsx
│   ├── GameControls.tsx
│   └── ui/
│       ├── Button.tsx       # variants: primary | secondary | ghost
│       ├── Card.tsx         # variants: default | selected | disabled
│       └── Toast.tsx
├── hooks/
│   ├── useSpeechRecognition.ts
│   ├── useGame.ts
│   ├── useBingoDetection.ts
│   └── useLocalStorage.ts
├── lib/
│   ├── cardGenerator.ts
│   ├── wordDetector.ts
│   ├── bingoChecker.ts
│   └── shareUtils.ts
├── data/
│   └── categories.ts        # pre-authored before session
├── types/
│   └── index.ts
└── context/
    └── GameContext.tsx      # thin provider — delegates to useGame
```

---

## Implementation Phases

### Phase 1 — Foundation (20 minutes)

**Goal**: Project boots, types are defined, pre-authored category data is wired in.

#### Tasks

1. **Configure Tailwind**
   - Add Tailwind directives to `src/index.css`
   - Update `tailwind.config.js` content paths to include `./src/**/*.{ts,tsx}`

2. **Define all TypeScript types** — `src/types/index.ts`
   - `CategoryId`, `Category`
   - `BingoSquare`, `BingoCard`
   - `GameStatus`, `GameState`, `WinningLine`
   - `SpeechRecognitionState`
   - `Toast`

3. **Copy pre-authored category data** — `src/data/categories.ts`
   - Paste the pre-written word lists (authored in pre-requisites)
   - Verify each category has 40+ unique words and no duplicates

4. **Scaffold `App.tsx`** with screen state (`landing | category | game | win`)
   - Each screen transition must explicitly move focus to the primary heading of the incoming view

**Done when**: `npm run dev` loads without errors and types compile cleanly.

---

### Phase 2 — Core Game (30 minutes)

**Goal**: A fully playable bingo game with manual tapping, win detection, and keyboard accessibility. No speech yet.

#### Tasks

1. **`src/lib/cardGenerator.ts`**
   - Fisher-Yates shuffle
   - Pick 24 words from selected category
   - Build 5×5 `BingoSquare[][]` grid
   - Center square (row 2, col 2): **explicitly set `isFilled: true`** in the generated object
   - Throw with a clear error message if word list has fewer than 24 entries

2. **`src/lib/bingoChecker.ts`**
   - Check all 5 rows, 5 columns, 2 diagonals (12 total lines)
   - Return first `WinningLine` found or `null`
   - Helper: `countFilled(card)`
   - Unit test: assert BINGO is detectable through the pre-filled center square on a fresh card

3. **`src/components/ui/Button.tsx` and `Card.tsx`**
   - Implement pre-defined variants before any other components
   - `Button`: primary / secondary / ghost
   - `Card`: default / selected / disabled

4. **`src/components/LandingPage.tsx`**
   - "Meeting Bingo" hero heading (autofocus on mount)
   - "New Game" CTA button
   - Privacy note: *Audio processed locally. Never recorded.*
   - How-it-works steps (4 bullet points)

5. **`src/components/CategorySelect.tsx`**
   - Three category cards using `Card` component
   - Each shows icon, name, description, sample words
   - Selected state: border highlight + checkmark on click
   - 200ms delay before auto-advancing to game, or add explicit "Start Game" CTA
   - Focus moves to game board heading on navigation

6. **`src/components/BingoSquare.tsx`**
   - 5 states: default, filled-manual, filled-auto, free-space, winning
   - **ARIA**: `role="gridcell"`, `aria-pressed={isFilled}`, `aria-label` includes state (e.g. `"Synergy, filled automatically"`)
   - Standard tap toggles manually-filled squares
   - 200ms long-press threshold required to un-fill auto-filled squares (protects against accidental un-fill)
   - **Visual differentiation**: auto-filled shows a small mic pip (top-right corner); manually-filled shows a checkmark — do not rely on color alone (WCAG 1.4.1)
   - **Auto-fill animation**: scale 1 → 1.15 → 1, background fade to `blue-500` over 300ms ease-out, 200ms settle
   - Respect `prefers-reduced-motion`: skip scale animation, use instant color fill

7. **`src/components/BingoCard.tsx`**
   - 5×5 grid of `BingoSquare` with `role="grid"` and `aria-label="Bingo card"`
   - **Keyboard navigation**: roving tabindex with arrow key traversal; Enter/Space toggles the focused square
   - Passes `isWinningSquare` prop from active `WinningLine`
   - Winning line highlight: animate to `green-500` with 400ms pulse before WinScreen transition
   - Touch target check: calculate available height at 375px with GameBoard chrome. If squares fall below 44px, collapse TranscriptPanel to single-line strip on mobile
   - **Error state**: if card generation fails or returns <24 words, show inline error + "Regenerate card" button. Never render a partial grid.

8. **`src/hooks/useGame.ts`**
   - Manages `GameState`
   - `fillSquare(row, col)`: if square already filled, return early (no toast, no state change)
   - `generateNewCard(categoryId)`: if active game has ≥1 filled square, show confirmation dialog before resetting
   - Calls `checkForBingo` after every fill — runs inside the action handler, result stored in state (not derived in render)
   - Post-win state: card becomes non-interactive; `status: 'won'` persists until "Play Again" is clicked

9. **`src/context/GameContext.tsx`**
   - Thin provider only — exposes `useGame`'s return value
   - Does **not** hold its own `useState`
   - Split into two contexts: `GameStateContext` (stable: category, cardWords) and `GameDispatchContext` (volatile: markedSquares, status) to prevent unnecessary re-renders

10. **`src/hooks/useLocalStorage.ts`**
    - Generic hook: `useLocalStorage<T>(key, initialValue)`
    - On load: check schema version key. If mismatch, clear and reinitialize with `initialValue`
    - Persists only: `categoryId`, `markedSquares[]`, schema version string
    - **Excludes**: transcript, interimTranscript, isListening, error (all ephemeral)

11. **`src/components/GameBoard.tsx`** (shell, no speech yet)
    - Header with logo, progress counter (`X/24 filled`)
    - `BingoCard`
    - Placeholder transcript panel
    - "New Card" button — shows confirmation dialog if active game has ≥1 filled square
    - "Stop Listening" toggle (disabled in shell)

**Done when**: Can generate a card, navigate it by keyboard, tap/arrow+enter squares to fill, trigger BINGO win on all 12 line types, and refresh the page without losing progress.

---

### Phase 3 — Speech Recognition (25 minutes)

**Goal**: Squares fill automatically when buzzwords are spoken. Speech is an enhancement; manual tap must already work perfectly.

#### Tasks

1. **`src/hooks/useSpeechRecognition.ts`**
   - Wraps `window.SpeechRecognition` / `window.webkitSpeechRecognition`
   - Config: `continuous: true`, `interimResults: true`, `lang: 'en-US'`
   - **Error guard**: track `lastEventWasError` flag. Only auto-restart in `onend` if `lastEventWasError === false`
   - Max 3 restart attempts with exponential backoff; after max retries, set error state and surface "Tap to resume listening" button
   - **iOS Safari**: detect `window.webkitSpeechRecognition` without `window.SpeechRecognition` → show manual restart button rather than auto-restarting (Apple requires user gesture)
   - Exposes: `isSupported`, `isListening`, `transcript`, `interimTranscript`, `error`, `retryCount`
   - Exposes: `startListening(onResult)`, `stopListening()`, `resetTranscript()`

2. **`src/lib/wordDetector.ts`**
   - Normalize transcript: lowercase, strip punctuation (`/[.,!?;:'"]/g`) before matching
   - `detectWords(transcript, cardWords, alreadyFilled)`: word-boundary regex for single words, substring match for phrases
   - `detectWordsWithAliases()`: handles CI/CD → "ci cd", MVP → "minimum viable product", etc.
   - **Write unit tests before wiring into GameBoard** covering: exact match, punctuation-adjacent ("MVP,"), multi-word phrase, already-filled deduplication, alias match

3. **Wire speech into `GameBoard.tsx`**
   - Run `detectWordsWithAliases` only on `result.isFinal === true` events
   - Interim results: update visible transcript string only — no detection pass
   - Auto-fill matched squares via `fillSquare` (deduplication handled inside `fillSquare`)
   - Show Toast for each newly detected word
   - **Mic placement callout**: when listening starts, show inline note: *"Point your mic toward your speakers for best results"*

4. **Microphone permission and browser fallback flow**
   - Feature-detect `SpeechRecognition` on mount
   - **Firefox / unsupported**: show inline message "Speech unavailable in this browser — tap squares manually." Hide mic toggle entirely.
   - **Permission denied**: show permission-denied state in GameBoard — explanation + "Play manually instead" CTA. Game remains fully functional.
   - **Pre-permission interstitial**: immediately before calling `recognition.start()`, show a brief callout: *"Audio is processed locally on your device and never recorded or sent to any server."* This is adjacent to the browser prompt, not just on the landing page.

5. **`src/components/TranscriptPanel.tsx`**
   - Pulsing red dot when listening (slow pulse ~1.5s cycle, not fast blink), grey when paused
   - During silence between words: "listening but quiet" visual — pulse continues, no other animation
   - Last 20 words of final transcript + italic interim text
   - "Detected:" chip list — last 3 matched words + "+N more" count; no slide-in animation; panel never reflows layout
   - **Toast spec**: 3s auto-dismiss, bottom-center on mobile / top-right on desktop, max 2 stacked, no manual dismiss required. First auto-fill toast is visually distinct (slightly larger, detected word bolded).

6. **Near-bingo indicator** — owned by `GameBoard`
   - After every `fillSquare`, check all 12 lines for "exactly 1 remaining unfilled square"
   - Trigger: pulsing border on the near-complete row/col/diagonal in BingoCard
   - Show "One away!" text in the progress counter area
   - `prefers-reduced-motion`: show "One away!" text only, no pulsing border animation

7. **BINGO → WinScreen transition sequence**
   - BINGO detected in `fillSquare` handler
   - Step 1 (0ms): winning line highlight animates to `green-500` (400ms pulse)
   - Step 2 (400ms): `canvas-confetti` fires
   - Step 3 (600ms): WinScreen fades in
   - `prefers-reduced-motion`: skip pulse animation and confetti; show static "BINGO!" banner immediately

**Done when**: Speaking a buzzword from the selected category fills the matching square within ~500ms. Firefox shows a graceful manual-only message. Denying mic permission does not break the game.

---

### Phase 4 — Polish (15 minutes)

**Goal**: Win feels rewarding, the app is production-ready, result is shareable.

#### Tasks

1. **`src/components/WinScreen.tsx`**
   - "BINGO!" hero text (autofocus on mount)
   - Winning card with highlighted line (non-interactive)
   - Stats: time to BINGO, winning word, squares filled, category
   - Edge case stats: "0 detected automatically" shows "Try with mic next time!" prompt; sub-60s wins display seconds
   - No sound by default (user is in a meeting)
   - "Play Again" → navigate to CategorySelect, reset game state
   - "Home" → navigate to LandingPage, full reset

2. **`canvas-confetti` integration**
   - Mount confetti canvas before BINGO detection (in `GameBoard`), not in `WinScreen`
   - Store confetti controller reference; call `reset()` in `useEffect` cleanup on unmount
   - `prefers-reduced-motion`: skip confetti, show static winning banner

3. **`src/lib/shareUtils.ts`**
   - Build shareable text: result stats + plain app URL (note: recipients get a fresh game, not the sender's board — URL state encoding is P2)
   - `isShareAvailable()`: check `navigator.share` support
   - `navigator.share()` on mobile (native share sheet)
   - `navigator.clipboard.writeText()` fallback on desktop — wrap in try/catch
   - On clipboard failure: show URL in a selectable `<input readonly>` element
   - Toast: "Link copied!" on success (specific, not generic)

4. **Responsive layout finalization**
   - Verify card grid and TranscriptPanel at 375px
   - If BingoSquare touch targets fall below 44px: TranscriptPanel collapses to a single-line strip with an expand toggle
   - Verify GameBoard chrome does not obscure the card on scroll

**Done when**: Win screen is satisfying, confetti cleans up correctly, share copies to clipboard with a success toast.

---

### Phase 5 — Deploy (10 minutes)

**Goal**: Live on HTTPS. Share and mic permission both tested on the production URL.

#### Tasks

1. Run production build
   ```bash
   npm run build
   npx vercel --prod
   ```
2. Open the generated `*.vercel.app` URL in Chrome
3. Test microphone permission — HTTPS is required for the browser prompt to fire
4. Test share button — both `navigator.share()` on mobile and clipboard fallback on desktop
5. Verify the app loads and is playable in Firefox (manual-only fallback message visible)

**Done when**: Full end-to-end flow works on the deployed HTTPS URL and result can be shared to Slack.

---

## P0 Feature Checklist (Must Ship in MVP)

- [ ] 5×5 card generates with 24 unique words + FREE center space (explicitly `isFilled: true`)
- [ ] Three buzzword category packs (Agile, Corporate, Tech)
- [ ] Web Speech API transcription with continuous listening (Chrome/Edge/Safari)
- [ ] Auto-fill squares on buzzword detection (final results only)
- [ ] Manual tap fallback — fully playable without microphone
- [ ] BINGO detection across all 12 lines (5 rows, 5 cols, 2 diagonals)
- [ ] Win celebration animation (confetti with `prefers-reduced-motion` fallback)
- [ ] Winning line highlighted on card
- [ ] Mobile responsive layout at 375px (prerequisite for share-to-Slack)
- [ ] localStorage persistence of card state across page refresh (versioned schema)
- [ ] Keyboard navigation of 5×5 grid (roving tabindex, arrow keys, Enter/Space)
- [ ] ARIA roles and labels on BingoSquare and BingoCard
- [ ] Focus management on all screen transitions
- [ ] Permission-denied fallback UI

## P1 Feature Checklist (Ship if Time Allows)

- [ ] Shareable result card (clipboard + native share)
- [ ] "One away!" proximity indicator
- [ ] Pre-permission mic interstitial (can ship without if time is tight)

## P2 Features (Post-MVP Only)

- [ ] URL hash encoding of card state for reproducible share links
- [ ] Light/dark theme
- [ ] Custom buzzword lists
- [ ] Multiplayer (Firebase or WebRTC — see architecture Future section)
- [ ] Game history beyond current session
- [ ] Sound effects toggle

---

## Accessibility Requirements

These are not optional. They apply to every component.

| Requirement | Component | Implementation |
|------------|-----------|----------------|
| Grid role and label | `BingoCard` | `role="grid"`, `aria-label="Bingo card"` |
| Cell role | `BingoSquare` | `role="gridcell"` |
| Toggle state | `BingoSquare` | `aria-pressed={isFilled}` |
| State label | `BingoSquare` | `aria-label="[word], [state]"` e.g. "Synergy, filled automatically" |
| BINGO announcement | `GameBoard` | `aria-live="polite"` region updated on win |
| Keyboard grid nav | `BingoCard` | Roving tabindex; arrow keys traverse grid |
| Square toggle | `BingoSquare` | Enter/Space activates |
| Screen transitions | `App` | Focus moves to `<h1>` of incoming screen on each navigation |
| Reduced motion | All animated | `prefers-reduced-motion` media query; substitute static alternatives |
| Color-independent state | `BingoSquare` | Mic pip for auto-filled, checkmark for manual-filled (not color alone) |
| Minimum touch target | `BingoSquare` | 44×44pt minimum; collapse TranscriptPanel if needed on 375px |

---

## Animation Specifications

| Moment | Spec | Reduced Motion |
|--------|------|----------------|
| Auto-fill | scale 1→1.15→1, bg fade to blue-500, 300ms ease-out + 200ms settle | Instant color fill, no scale |
| Near-bingo border | Pulsing border on near-complete line, 1s cycle | Static "One away!" text only |
| Winning line | Pulse to green-500, 400ms | Instant green fill |
| Confetti | Fire at 400ms after BINGO detection | Static "BINGO!" banner |
| WinScreen fade-in | 600ms after BINGO detection | Immediate render |
| Mic dot pulse | Slow pulse 1.5s cycle | Static red dot |

---

## Error & Empty States

| State | Trigger | UI |
|-------|---------|-----|
| Card generation failure | Word list <24 entries | Inline error + "Regenerate card" button |
| Partial grid | Should never render | Guard in `BingoCard`; show error if squares array is incomplete |
| Mic permission denied | User denies browser prompt | Explanation + "Play manually instead" CTA in GameBoard |
| Speech unavailable | Firefox / unsupported browser | "Speech unavailable in this browser — tap squares manually" |
| iOS Safari restart limit | 3 failed auto-restarts | "Tap to resume listening" button |
| Share clipboard failure | Clipboard API unavailable | Selectable `<input readonly>` with the URL |
| Share success | Clipboard write succeeds | Toast: "Link copied!" (3s) |
| Post-win stats edge cases | 0 auto-detections or <60s game | Friendly contextual copy, not raw zero |

---

## Component API Reference

### `Button`
```tsx
<Button variant="primary | secondary | ghost" onClick={fn} disabled={bool}>
```

### `Card`
```tsx
<Card variant="default | selected | disabled">
```

### `Toast`
- Duration: 3s auto-dismiss
- Position: bottom-center (mobile), top-right (desktop)
- Max stacked: 2
- First auto-fill toast: visually distinct (larger, detected word bolded)
- No manual dismiss required

### `useGame`/`GameContext` boundary
- `useGame` owns all state mutations and business logic
- `GameContext` is a thin provider that exposes `useGame`'s return value
- `GameContext` holds no `useState` of its own
- Split into `GameStateContext` (stable) and `GameDispatchContext` (volatile) to prevent unnecessary re-renders

### `useLocalStorage` persistence scope
Persists **only**: `categoryId`, `markedSquares[]`, schema version key.
Does **not** persist: `transcript`, `interimTranscript`, `isListening`, `error` (all ephemeral).

---

## Key UX Moments to Validate

| Moment | What to check | Pass criteria |
|--------|--------------|---------------|
| First auto-fill | Speak a word clearly, watch the card | Square fills within 500ms, distinct toast appears |
| Near-bingo tension | Get 4-in-a-line | Pulsing border + "One away!" text appears |
| BINGO! | Complete a line | Line pulses green → confetti fires → WinScreen fades in. No sound. |
| Silent celebration | Win screen displays | Stats visible, edge cases handled gracefully, share button prominent |
| Share result | Click Share | "Link copied!" toast; selectable input shown if clipboard unavailable |
| Manual fallback | Deny microphone | App fully playable; clear permission-denied message visible |
| Firefox fallback | Open in Firefox | "Speech unavailable" message; all manual gameplay works |
| Privacy trust | Start listening | Pre-permission interstitial shown adjacent to browser prompt |
| Keyboard navigation | Tab to card, use arrow keys | Full grid traversal; Enter/Space toggles squares |
| Page refresh | Refresh mid-game | Card and filled squares restored from localStorage |

---

## Browser Support

| Browser | Speech API | Notes |
|---------|-----------|-------|
| Chrome 33+ | ✅ Full | Primary target |
| Edge 79+ | ✅ Full | Chromium-based |
| Safari 14.1+ | ✅ webkit prefix | Manual restart button required (no auto-restart) |
| Mobile Chrome (Android) | ✅ Full | Test on real device |
| Mobile Safari (iOS 14.5+) | ✅ webkit prefix | Manual restart button required; test on real device |
| Firefox | ❌ None | Manual-only mode with explanatory message |

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Web Speech API unavailable (Firefox) | High | Low | Manual-only fallback UI with clear messaging |
| iOS Safari auto-restart fails | Medium | Medium | Manual restart button; documented in `useSpeechRecognition` |
| Audio not captured from speakers | Medium | High | Mic placement callout in-app; manual tap as primary fallback |
| Poor transcription accuracy | Medium | Medium | Word aliases map; manual tap always available |
| Mic permission denied | Medium | Low | Graceful fallback UI; game remains fully functional |
| localStorage schema mismatch | Low | High | Version key check on load; clear and reinitialize on mismatch |
| Workshop time overrun | Medium | Medium | Phase 5 (deploy) is separable; P1 features droppable; core is Phases 1–3 |
| Share clipboard failure | Low | Low | Selectable URL input as fallback; not a blocking issue |

---

## Revision History

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | May 21, 2026 | Initial plan |
| 1.1 | May 21, 2026 | Applied 40 recommendations from VP Product, VP Engineering, VP Design plan review |

---

*Built from Architecture Plan v1.0, PRD v1.0, and UXR v1.0*
*Target: 90-minute MVP workshop build (plus pre-requisites)*
