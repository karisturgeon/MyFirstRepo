import { useEffect, useRef, useState } from 'react';
import type { CategoryId } from '../types';
import { CATEGORIES } from '../data/categories';
import { Card } from './ui/Card';
import { Button } from './ui/Button';

interface Props {
  onSelect: (categoryId: CategoryId) => void;
  onBack: () => void;
}

export function CategorySelect({ onSelect, onBack }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [selected, setSelected] = useState<CategoryId | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleSelect = (id: CategoryId) => {
    setSelected(id);
    setLoading(true);
    // 200ms delay before auto-advancing
    setTimeout(() => {
      onSelect(id);
    }, 200);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-bold text-gray-900 dark:text-white outline-none"
          >
            Choose Your Buzzword Pack
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">Pick the one that matches your meeting</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="text-center space-y-3">
              <div className="text-4xl animate-spin">⚙️</div>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Generating your card...</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {CATEGORIES.map(cat => (
              <Card
                key={cat.id}
                variant={selected === cat.id ? 'selected' : 'default'}
                onClick={() => handleSelect(cat.id)}
                role="button"
                tabIndex={0}
                aria-pressed={selected === cat.id}
                aria-label={`${cat.name} — ${cat.description}`}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelect(cat.id);
                  }
                }}
                className="space-y-3 select-none"
              >
                <div className="text-4xl">{cat.icon}</div>
                <h2 className="font-semibold text-gray-900 dark:text-gray-100">{cat.name}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">{cat.description}</p>
                <div className="flex flex-wrap gap-1">
                  {cat.words.slice(0, 4).map(w => (
                    <span key={w} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                      {w}
                    </span>
                  ))}
                  <span className="text-xs text-gray-400 dark:text-gray-500">+{cat.words.length - 4} more</span>
                </div>
                {selected === cat.id && (
                  <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400 text-sm font-medium">
                    <span>✓</span> Selected
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        <div className="text-center">
          <Button variant="ghost" onClick={onBack}>
            ← Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
