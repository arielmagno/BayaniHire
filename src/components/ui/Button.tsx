import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import React from 'react';

export interface ButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'onAnimationStart' | 'onDrag' | 'onDragStart' | 'onDragEnd'
  > {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'soft' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      fullWidth = false,
      children,
      className = '',
      disabled,
      ...props
    },
    ref,
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-body font-semibold rounded-xl transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed border-2';

    const variantStyles = {
      // Primary CTA — Apoy
      primary: 'bg-a50 border-a50 hover:bg-a60 hover:border-a60 text-wh shadow-sm',

      // Secondary — Dagat
      secondary: 'bg-d60 border-d60 hover:bg-d70 hover:border-d70 text-wh shadow-sm',

      // Outline with border emphasis
      outline: 'bg-wh border-d60 hover:bg-d5 text-d60',

      // Ghost (minimal, text only)
      ghost: 'bg-transparent border-transparent hover:bg-d5 text-d60 font-semibold',

      // Soft (tinted background + colored text)
      soft: 'bg-d5 border-d10 hover:bg-d10 hover:border-d30 text-d60 font-semibold',

      // Danger — destructive outcome
      danger: 'bg-neg border-neg hover:bg-neg-light hover:border-neg-light text-wh shadow-sm',
    };

    const sizeStyles = {
      sm: 'min-h-[44px] px-4 text-sm',
      md: 'min-h-[48px] px-6 text-base',
      lg: 'min-h-[56px] px-8 text-lg rounded-2xl',
    };

    const widthStyle = fullWidth ? 'w-full' : '';

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: disabled || loading ? 1 : 0.97 }}
        transition={{ duration: 0.15 }}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${widthStyle} ${className}`}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
        ) : icon ? (
          <span className="mr-2">{icon}</span>
        ) : null}
        {children}
      </motion.button>
    );
  },
);

Button.displayName = 'Button';
