import { useEffect, useRef, useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import type { GameState, Toast } from '../types';
import type { UseGameReturn } from '../hooks/useGame';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { detectWordsWithAliases } from '../lib/wordDetector';
import { getClosestToWin } from '../lib/bingoChecker';
import { BingoCard } from './BingoCard';
import { TranscriptPanel } from './TranscriptPanel';
import { ToastContainer } from './ui/Toast';
import { Button } from './ui/Button';

interface Props {
  game: GameState;
  gameApi: UseGameReturn;
  onWin: () => void;
  onHome: () => void;
}

let toastIdCounter = 0;
let firstAutoFillShown = false;

export function GameBoard({ game, gameApi, onWin, onHome }: Props) {
  const headingRef = useRef<HTMLButtonElement>(null);
  const confettiRef = useRef<confetti.CreateTypes | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const cardContainerRef = useRef<HTMLDivElement>(null);

  const [toasts, setToasts] = useState<Toast[]>([]);
  const [detectedWords, setDetectedWords] = useState<string[]>([]);
  const [showMicInterstitial, setShowMicInterstitial] = useState(false);
  const [showNewCardConfirm, setShowNewCardConfirm] = useState(false);
  const [showMicCallout, setShowMicCallout] = useState(false);
  const [collapseTranscript, setCollapseTranscript] = useState(false);

  const speech = useSpeechRecognition();

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  // Set up confetti canvas
  useEffect(() => {
    if (confettiCanvasRef.current) {
      confettiRef.current = confetti.create(confettiCanvasRef.current, { resize: true });
    }
    return () => {
      confettiRef.current?.reset();
    };
  }, []);

  // Measure card height to decide whether to collapse TranscriptPanel
  useEffect(() => {
    const check = () => {
      if (cardContainerRef.current) {
        const squareSize = cardContainerRef.current.offsetWidth / 5;
        setCollapseTranscript(squareSize < 44);
      }
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const addToast = useCallback((message: string, type: Toast['type'] = 'success', isFirstAutoFill = false) => {
    const id = String(++toastIdCounter);
    setToasts(prev => [...prev.slice(-1), { id, message, type, isFirstAutoFill }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const triggerWin = useCallback(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onWin();
      return;
    }
    // Step 1: winning line pulses (handled by BingoCard via CSS)
    // Step 2: fire confetti at 400ms
    setTimeout(() => {
      confettiRef.current?.({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.4 },
      });
    }, 400);
    // Step 3: navigate to WinScreen at 600ms
    setTimeout(() => {
      onWin();
    }, 600);
  }, [onWin]);

  const handleSquareClick = useCallback((row: number, col: number) => {
    const { justWon } = gameApi.fillSquare(row, col);
    if (justWon) {
      triggerWin();
    }
  }, [gameApi, triggerWin]);

  const handleSpeechResult = useCallback((finalText: string) => {
    if (!game.card) return;
    const filledSet = new Set(
      game.card.squares.flat().filter(s => s.isFilled).map(s => s.word.toLowerCase())
    );
    const found = detectWordsWithAliases(finalText, game.card.words, filledSet);

    for (const word of found) {
      const sq = game.card.squares.flat().find(s => s.word.toLowerCase() === word.toLowerCase());
      if (!sq) continue;
      const { justWon } = gameApi.fillSquare(sq.row, sq.col, word);

      const isFirst = !firstAutoFillShown;
      if (isFirst) firstAutoFillShown = true;
      addToast(word, 'success', isFirst);
      setDetectedWords(prev => [...prev, word]);

      if (justWon) {
        triggerWin();
        return;
      }
    }
  }, [game.card, gameApi, addToast, triggerWin]);

  const handleToggleListen = () => {
    if (speech.isListening) {
      speech.stopListening();
      gameApi.setListening(false);
      setShowMicCallout(false);
      return;
    }
    if (!speech.isSupported) return;
    setShowMicInterstitial(true);
  };

  const confirmStartListening = () => {
    setShowMicInterstitial(false);
    speech.startListening(handleSpeechResult);
    gameApi.setListening(true);
    setShowMicCallout(true);
    setTimeout(() => setShowMicCallout(false), 5000);
  };

  const handleNewCard = () => {
    if (game.filledCount > 1) {
      setShowNewCardConfirm(true);
    } else {
      gameApi.newCard();
    }
  };

  // Nearest incomplete line for near-bingo indicator
  const closest = game.card ? getClosestToWin(game.card) : null;
  const nearBingoSquares: string[] = [];
  if (closest?.needed === 1 && game.card) {
    const { squares } = game.card;
    // Find the specific line squares that have 4 filled
    const lines = [
      ...squares.map((row, i) => ({ sq: row, name: `row ${i}` })),
      ...[0, 1, 2, 3, 4].map(col => ({ sq: squares.map(r => r[col]), name: `col ${col}` })),
      { sq: [0, 1, 2, 3, 4].map(i => squares[i][i]), name: 'd0' },
      { sq: [0, 1, 2, 3, 4].map(i => squares[i][4 - i]), name: 'd1' },
    ];
    for (const line of lines) {
      const filled = line.sq.filter(s => s.isFilled).length;
      if (filled === 4) {
        line.sq.forEach(s => nearBingoSquares.push(s.id));
        break;
      }
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Confetti canvas */}
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 pointer-events-none z-40"
        style={{ width: '100%', height: '100%' }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between">
        <button
          ref={headingRef}
          onClick={onHome}
          className="text-lg font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          aria-label="Meeting Bingo — go to home screen"
        >
          🎯 Meeting Bingo
        </button>
        <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300 pr-9">
          {speech.isListening && (
            <span className="flex items-center gap-1 text-red-600">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse-slow motion-reduce:animate-none" />
              Listening
            </span>
          )}
          <span>
            {closest?.needed === 1 ? (
              <span className="text-amber-600 font-semibold">One away!</span>
            ) : (
              <span>{game.filledCount}/24 filled</span>
            )}
          </span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center px-2 py-4 gap-3 max-w-md mx-auto w-full">
        {/* Near-bingo ARIA announcement */}
        {closest?.needed === 1 && (
          <div aria-live="polite" className="sr-only">
            One away from bingo!
          </div>
        )}

        {/* BINGO win ARIA live region */}
        <div aria-live="polite" className="sr-only">
          {game.status === 'won' ? 'BINGO! You won!' : ''}
        </div>

        {/* Mic callout */}
        {showMicCallout && (
          <div className="w-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg px-4 py-2 text-xs text-blue-700 dark:text-blue-300">
            Point your mic toward your speakers for best results
          </div>
        )}

        {/* Speech unavailable message */}
        {!speech.isSupported && (
          <div className="w-full bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg px-4 py-2 text-xs text-amber-700 dark:text-amber-300">
            Speech unavailable in this browser — tap squares manually.
          </div>
        )}

        {/* Permission denied */}
        {speech.error === 'not-allowed' && (
          <div className="w-full bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg px-4 py-2 text-xs text-red-700 dark:text-red-300 space-y-1">
            <p className="font-medium">Microphone access denied</p>
            <p>You can still play by tapping squares manually.</p>
          </div>
        )}

        {/* Max retries / iOS manual restart */}
        {(speech.error === 'max-retries' || (speech.isIOS && !speech.isListening && game.isListening)) && (
          <div className="w-full bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg px-4 py-2 text-xs text-amber-700 dark:text-amber-300 flex items-center justify-between">
            <span>Listening stopped</span>
            <button
              onClick={confirmStartListening}
              className="text-blue-600 font-medium underline"
            >
              Tap to resume
            </button>
          </div>
        )}

        {/* Bingo card */}
        <div ref={cardContainerRef} className="w-full">
          {game.card ? (
            <BingoCard
              card={game.card}
              winningLine={game.winningLine}
              isGameWon={game.status === 'won'}
              nearBingoSquares={nearBingoSquares}
              onSquareClick={handleSquareClick}
            />
          ) : (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-xl p-6 text-center">
              <p className="text-red-700 dark:text-red-300 font-medium">Card generation failed</p>
              <Button variant="secondary" onClick={() => gameApi.newCard()} className="mt-3 text-sm">
                Regenerate Card
              </Button>
            </div>
          )}
        </div>

        {/* Transcript panel */}
        {speech.isSupported && (
          <TranscriptPanel
            transcript={speech.transcript}
            interimTranscript={speech.interimTranscript}
            detectedWords={detectedWords}
            isListening={speech.isListening}
            isCollapsed={collapseTranscript}
          />
        )}

        {/* Controls */}
        <div className="flex gap-2 w-full">
          <Button variant="secondary" onClick={handleNewCard} className="flex-1 text-sm py-2">
            🔄 New Card
          </Button>
          {speech.isSupported && (
            <Button
              variant={speech.isListening ? 'primary' : 'secondary'}
              onClick={handleToggleListen}
              className="flex-1 text-sm py-2"
              disabled={speech.error === 'not-allowed'}
            >
              {speech.isListening ? '⏹ Stop' : '🎤 Start'}
            </Button>
          )}
        </div>
      </main>

      {/* Mic permission interstitial modal */}
      {showMicInterstitial && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Before we listen</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              🔒 Audio is processed locally on your device and <strong>never recorded or sent to any server</strong>.
              We only detect buzzword matches — no transcript is stored.
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowMicInterstitial(false)} className="flex-1">
                Cancel
              </Button>
              <Button variant="primary" onClick={confirmStartListening} className="flex-1">
                Enable Mic
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* New card confirmation */}
      {showNewCardConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Start a new card?</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              You have {game.filledCount - 1} square{game.filledCount - 1 !== 1 ? 's' : ''} filled.
              Starting a new card will reset your progress.
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowNewCardConfirm(false)} className="flex-1">
                Keep Playing
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setShowNewCardConfirm(false);
                  gameApi.newCard();
                }}
                className="flex-1"
              >
                New Card
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
