import type { HTMLAttributes } from 'react';

type Variant = 'default' | 'selected' | 'disabled';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: Variant;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  default: 'bg-white border border-gray-200 hover:border-blue-300 hover:shadow-md cursor-pointer dark:bg-gray-800 dark:border-gray-700 dark:hover:border-blue-500',
  selected: 'bg-blue-50 border-2 border-blue-500 shadow-md dark:bg-blue-900/40 dark:border-blue-400',
  disabled: 'bg-gray-50 border border-gray-100 opacity-60 cursor-not-allowed dark:bg-gray-800 dark:border-gray-700',
};

export function Card({ variant = 'default', className = '', ...props }: CardProps) {
  return (
    <div
      {...props}
      className={[
        'rounded-xl p-4 transition-all duration-150',
        VARIANT_CLASSES[variant],
        className,
      ].join(' ')}
    />
  );
}
