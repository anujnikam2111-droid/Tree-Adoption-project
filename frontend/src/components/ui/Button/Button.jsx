import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export const Button = forwardRef(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-50 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98] cursor-pointer touch-target';

    const variants = {
      primary:
        'bg-forest-700 hover:bg-forest-800 text-white shadow-sm hover:shadow-md focus:ring-forest-600 border border-forest-800/40',
      secondary:
        'bg-leaf-500 hover:bg-leaf-600 text-white shadow-sm hover:shadow-md focus:ring-leaf-500 border border-leaf-600/30 font-semibold',
      subtle:
        'bg-forest-50 hover:bg-forest-100/80 text-forest-800 border border-forest-200/80 focus:ring-forest-500',
      outline:
        'bg-white hover:bg-warm-100 text-charcoal-800 border border-warm-300 hover:border-charcoal-400 focus:ring-forest-500 shadow-subtle',
      ghost:
        'bg-transparent hover:bg-warm-100 text-charcoal-700 hover:text-charcoal-900 focus:ring-forest-500',
      danger:
        'bg-red-600 hover:bg-red-700 text-white shadow-sm hover:shadow-md focus:ring-red-500 border border-red-700',
    };

    const sizes = {
      xs: 'text-xs px-2.5 py-1 gap-1.5 rounded-lg',
      sm: 'text-xs px-3 py-1.5 gap-1.5 font-medium',
      md: 'text-sm px-4 py-2.5 gap-2 font-medium',
      lg: 'text-base px-5 py-3 gap-2.5 font-semibold',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
