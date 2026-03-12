import React from 'react';

const VARIANTS = {
  primary: 'bg-blue-600 hover:bg-blue-500 text-white disabled:bg-slate-700 disabled:text-slate-500',
  secondary: 'bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600 hover:border-slate-500',
  accent: 'bg-orange-600 hover:bg-orange-500 text-white disabled:bg-slate-700 disabled:text-slate-500',
} as const;

type ButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  variant?: keyof typeof VARIANTS;
  children: React.ReactNode;
  className?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'disabled'>;

export function Button({ onClick, disabled, variant = 'primary', children, className = '', ...rest }: ButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
