import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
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
      'inline-flex items-center justify-center font-semibold rounded-xl  transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-black';

    const variantStyles = {
      primary: 'bg-[#16A696] hover:bg-[#0E7A6F] text-white shadow-sm active:scale-95',
      secondary: 'bg-[#FDB913] hover:bg-[#E5A611] text-gray-900 shadow-sm active:scale-95',
      outline: 'bg-white hover:bg-gray-50 text-[#16A696] border-2 border-[#16A696] active:scale-95',
      ghost: 'bg-transparent hover:bg-gray-100 text-gray-700',
      danger: 'bg-[#FF6B6B] hover:bg-red-600 text-white shadow-sm active:scale-95',
    };

    const sizeStyles = {
      sm: 'h-10 px-4 text-sm',
      md: 'h-12 px-6 text-base',
      lg: 'h-12 px-6 text-lg',
    };

    const widthStyle = fullWidth ? 'w-full' : '';

    return (
      <motion.button
        ref={ref}
        whileTap={{ scale: disabled ? 1 : 0.98 }}
        className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${widthStyle} ${className}`}
        disabled={disabled || loading}
        style={{ color: 'black' }}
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
