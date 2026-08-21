import { forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { AlertCircle } from 'lucide-react';

export const Textarea = forwardRef(
  (
    {
      className,
      label,
      helperText,
      error,
      disabled,
      id,
      rows = 4,
      wrapperClassName,
      ...props
    },
    ref
  ) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className={cn('w-full space-y-1.5', wrapperClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold text-charcoal-700 tracking-wide"
          >
            {label}
          </label>
        )}

        <textarea
          id={inputId}
          ref={ref}
          rows={rows}
          disabled={disabled}
          className={cn(
            'w-full bg-white text-charcoal-900 text-sm rounded-xl border border-warm-300 py-2.5 px-3.5 transition-all duration-150',
            'placeholder:text-charcoal-400 placeholder:text-sm',
            'focus:outline-none focus:border-forest-600 focus:ring-2 focus:ring-forest-600/20',
            'disabled:bg-warm-100 disabled:text-charcoal-400 disabled:cursor-not-allowed resize-y',
            error &&
              'border-red-400 text-red-900 focus:border-red-600 focus:ring-red-500/20 bg-red-50/30',
            className
          )}
          {...props}
        />

        {error ? (
          <p className="flex items-center gap-1 text-xs text-red-600 font-medium mt-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p className="text-xs text-charcoal-500 mt-1">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
