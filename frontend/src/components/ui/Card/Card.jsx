import { forwardRef } from 'react';
import { cn } from '@/utils/cn';

export const Card = forwardRef(
  (
    {
      className,
      variant = 'default',
      padding = 'md',
      children,
      ...props
    },
    ref
  ) => {
    const variants = {
      default:
        'bg-white border border-warm-200 shadow-subtle text-charcoal-900',
      hover:
        'bg-white border border-warm-200 shadow-subtle hover:border-forest-300 hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer transition-all duration-200 text-charcoal-900',
      elevated:
        'bg-white border border-warm-200/80 shadow-card hover:shadow-card-hover text-charcoal-900',
      warm:
        'bg-warm-100/90 border border-warm-200 text-charcoal-900',
      bordered:
        'bg-white border-2 border-forest-100 text-charcoal-900 shadow-subtle',
    };

    const paddings = {
      none: '',
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    };

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-2xl relative min-w-0 overflow-hidden transition-all duration-200',
          variants[variant],
          paddings[padding],
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export const CardHeader = ({ className, ...props }) => (
  <div
    className={cn('flex flex-col space-y-1.5 pb-4 border-b border-warm-200/70 mb-4', className)}
    {...props}
  />
);

export const CardTitle = ({ className, ...props }) => (
  <h3
    className={cn('font-bold text-lg text-charcoal-900 font-display tracking-tight', className)}
    {...props}
  />
);

export const CardDescription = ({ className, ...props }) => (
  <p className={cn('text-sm text-charcoal-600 leading-relaxed', className)} {...props} />
);

export const CardContent = ({ className, ...props }) => (
  <div className={cn('', className)} {...props} />
);

export const CardFooter = ({ className, ...props }) => (
  <div
    className={cn('flex items-center pt-4 border-t border-warm-200/70 mt-4', className)}
    {...props}
  />
);
