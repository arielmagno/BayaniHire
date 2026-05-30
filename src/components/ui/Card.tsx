import { motion } from 'framer-motion';
import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      variant = 'default',
      padding = 'md',
      interactive = false,
      children,
      className = '',
      ...props
    },
    ref,
  ) => {
    const baseStyles = 'bg-white rounded-[28px]';

    const variantStyles = {
      default: 'shadow-sm border border-line',
      elevated: 'premium-shadow',
      outlined: 'border-2 border-line',
    };

    const paddingStyles = {
      none: '',
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    };

    const Component = interactive ? motion.div : 'div';
    const motionProps = interactive
      ? {
          whileHover: { scale: 1.01 },
          whileTap: { scale: 0.98 },
          transition: { type: 'spring', stiffness: 400, damping: 25 },
        }
      : {};

    return (
      <Component
        ref={ref}
        className={`${baseStyles} ${variantStyles[variant]} ${paddingStyles[padding]} ${interactive ? 'cursor-pointer select-none' : ''} ${className}`}
        {...motionProps}
        {...props}
      >
        {children}
      </Component>
    );
  },
);

Card.displayName = 'Card';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'secondary';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'md',
  children,
  className = '',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center font-bold font-body uppercase tracking-wide rounded-full';

  const variantStyles = {
    default: 'bg-d60 text-white',
    success: 'bg-pos-bg text-pos border border-pos',
    warning: 'bg-g10 text-g50 border border-g50',
    error: 'bg-neg-bg text-neg border border-neg',
    secondary: 'bg-d5 text-d60',
  };

  const sizeStyles = {
    sm: 'px-2 py-1 text-[10px]',
    md: 'px-3 py-1.5 text-xs',
  };

  return (
    <span
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

Badge.displayName = 'Badge';
