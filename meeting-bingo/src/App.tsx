import { useState } from 'react';
import type { CategoryId, Toast } from './types';
import { useGame } from './hooks/useGame';
import { useDarkMode } from './hooks/useDarkMode';
import { LandingPage } from './components/LandingPage';
import { CategorySelect } from './components/CategorySelect';
import { GameBoard } from './components/GameBoard';
import { WinScreen } from './components/WinScreen';
import { shareResult } from './lib/shareUtils';
import { ToastContainer } from './components/ui/Toast';

type Screen = 'landing' | 'category' | 'game' | 'win';

let toastIdCounter = 100;

export default function App() {
  const [screen, setScreen] = useState<Screen>('landing');
  const [shareState, setShareState] = useState<string>('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const gameApi = useGame();
  const { game } = gameApi;
  const { isDark, toggle: toggleDark } = useDarkMode();

  const addToast = (message: string, type: Toast['type'] = 'success') => {
    const id = String(++toastIdCounter);
    setToasts(prev => [...prev.slice(-1), { id, message, type }]);
  };

  const dismissToast = (id: string) => setToasts(prev => prev.filter(t => t.id !== id));

  const handleStart = () => setScreen('category');

  const handleCategorySelect = (categoryId: CategoryId) => {
    gameApi.startGame(categoryId);
    setScreen('game');
  };

  const handleWin = () => {
    setScreen('win');
  };

  const handlePlayAgain = () => {
    setScreen('category');
  };

  const handleBackToHome = () => {
    gameApi.resetGame();
    setScreen('landing');
    setShareState('');
  };

  const handleShare = async () => {
    const result = await shareResult(game);
    setShareState(result);
    if (result === 'copied') addToast('Link copied!', 'success');
    else if (result === 'shared') addToast('Shared!', 'success');
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Dark mode toggle — fixed, visible on all screens */}
      <button
        onClick={toggleDark}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed top-3 right-3 z-50 w-8 h-8 flex items-center justify-center rounded-full bg-white/90 dark:bg-gray-800/90 backdrop-blur border border-gray-200 dark:border-gray-600 shadow-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm"
      >
        {isDark ? '☀️' : '🌙'}
      </button>

      {screen === 'landing' && (
        <LandingPage onStart={handleStart} />
      )}

      {screen === 'category' && (
        <CategorySelect
          onSelect={handleCategorySelect}
          onBack={handleBackToHome}
        />
      )}

      {screen === 'game' && game.card && (
        <GameBoard
          game={game}
          gameApi={gameApi}
          onWin={handleWin}
          onHome={handleBackToHome}
        />
      )}

      {screen === 'win' && (
        <WinScreen
          game={game}
          onPlayAgain={handlePlayAgain}
          onHome={handleBackToHome}
          shareText={shareState}
          onShare={handleShare}
        />
      )}
    </div>
  );
}
