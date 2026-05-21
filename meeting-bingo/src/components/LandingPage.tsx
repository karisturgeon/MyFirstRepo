import { useEffect, useRef } from 'react';
import { Button } from './ui/Button';

interface Props {
  onStart: () => void;
}

export function LandingPage({ onStart }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-3">
          <div className="text-6xl">🎯</div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-4xl font-bold text-gray-900 dark:text-white outline-none"
          >
            Meeting Bingo
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            Turn any meeting into a game.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Auto-detects buzzwords using speech recognition!
          </p>
        </div>

        <Button variant="primary" onClick={onStart} className="w-full py-4 text-lg">
          🎮 New Game
        </Button>

        <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center justify-center gap-1">
          🔒 Audio processed locally. Never recorded.
        </p>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 text-left space-y-3 shadow-sm border border-gray-100 dark:border-gray-700">
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">How It Works</h2>
          <ol className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li>1️⃣ Pick a buzzword category</li>
            <li>2️⃣ Enable microphone for auto-detection</li>
            <li>3️⃣ Join your meeting and listen</li>
            <li>4️⃣ Watch squares fill automatically!</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
