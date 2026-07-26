import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, helperText, className = '', ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-body font-semibold text-i1 mb-2">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-i3">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={`
              w-full h-14 px-4 ${icon ? 'pl-12' : ''} 
              bg-wh border-2 border-line rounded-xl
              text-i0 placeholder:text-i3 text-[16px] font-body
              focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:border-d60
              disabled:bg-bg disabled:text-i3 disabled:cursor-not-allowed
              transition-all duration-150
              ${error ? 'border-neg focus:ring-neg focus:border-neg' : ''}
              ${className}
            `}
            {...props}
          />
        </div>
        {error && (
          <p className="mt-1.5 font-body text-sm font-medium text-neg">{error}</p>
        )}
        {helperText && !error && (
          <p className="mt-1.5 font-body text-sm text-i2">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
