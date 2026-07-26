import type React from 'react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = ({ className, variant = 'primary', size = 'md', ...props }: ButtonProps) => {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        {
          // Variants
          'bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 focus-visible:ring-blue-600':
            variant === 'primary',
          'bg-slate-100 text-slate-950 hover:bg-slate-200 focus-visible:ring-slate-500':
            variant === 'secondary',
          'border border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-slate-500':
            variant === 'outline',
          'hover:bg-slate-100 hover:text-slate-900': variant === 'ghost',
          'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 focus-visible:ring-red-600':
            variant === 'danger',
          // Sizes
          'h-9 px-3 text-sm': size === 'sm',
          'h-10 px-4 text-base': size === 'md',
          'h-11 px-8 text-lg': size === 'lg',
        },
        className,
      )}
      {...props}
    />
  );
};
