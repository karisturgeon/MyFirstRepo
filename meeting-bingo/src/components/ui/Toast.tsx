import { useEffect, useState } from 'react';
import type { Toast as ToastType } from '../../types';

interface ToastContainerProps {
  toasts: ToastType[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  const visible = toasts.slice(-2); // max 2 stacked

  return (
    <>
      {/* Mobile: bottom-center */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex flex-col gap-2 z-50 sm:hidden">
        {visible.map(t => <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />)}
      </div>
      {/* Desktop: top-right */}
      <div className="fixed top-4 right-4 flex flex-col gap-2 z-50 hidden sm:flex">
        {visible.map(t => <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />)}
      </div>
    </>
  );
}

function ToastItem({ toast, onDismiss }: { toast: ToastType; onDismiss: (id: string) => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Animate in
    const showTimer = requestAnimationFrame(() => setVisible(true));
    // Auto-dismiss after duration
    const hideTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(toast.id), 300);
    }, toast.duration ?? 3000);

    return () => {
      cancelAnimationFrame(showTimer);
      clearTimeout(hideTimer);
    };
  }, [toast.id, toast.duration, onDismiss]);

  const bgClass =
    toast.type === 'success' ? 'bg-green-600' :
    toast.type === 'warning' ? 'bg-amber-500' :
    'bg-gray-800';

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'text-white rounded-lg shadow-lg transition-all duration-300',
        toast.isFirstAutoFill ? 'px-5 py-3 text-base' : 'px-4 py-2 text-sm',
        bgClass,
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2',
      ].join(' ')}
    >
      {toast.isFirstAutoFill ? (
        <>Detected: <strong>{toast.message}</strong></>
      ) : (
        toast.message
      )}
    </div>
  );
}
