import { forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { ChevronDown, AlertCircle } from 'lucide-react';

export const Select = forwardRef(
  (
    {
      className,
      label,
      helperText,
      error,
      options = [],
      leftIcon,
      children,
      disabled,
      id,
      wrapperClassName,
      ...props
    },
    ref
  ) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    const errorId = selectId ? `${selectId}-error` : undefined;
    const helperId = selectId ? `${selectId}-help` : undefined;

    return (
      <div className={cn('w-full space-y-1.5', wrapperClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="block text-xs font-semibold text-charcoal-700 tracking-wide"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 flex items-center pointer-events-none text-charcoal-400">
              {leftIcon}
            </div>
          )}

          <select
            id={selectId}
            ref={ref}
            disabled={disabled}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            className={cn(
              'w-full bg-white text-charcoal-900 text-sm rounded-xl border border-warm-300 py-2.5 px-3.5 pr-10 appearance-none transition-all duration-150 cursor-pointer',
              'focus:outline-none focus:border-forest-600 focus:ring-2 focus:ring-forest-600/20',
              'disabled:bg-warm-100 disabled:text-charcoal-400 disabled:cursor-not-allowed',
              leftIcon && 'pl-10',
              error &&
                'border-red-400 text-red-900 focus:border-red-600 focus:ring-red-500/20 bg-red-50/30',
              className
            )}
            {...props}
          >
            {options.length > 0
              ? options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                ))
              : children}
          </select>

          <div className="absolute right-3.5 flex items-center pointer-events-none text-charcoal-500">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>

        {error ? (
          <p id={errorId} role="alert" className="flex items-center gap-1 text-xs text-red-600 font-medium mt-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p id={helperId} className="text-xs text-charcoal-500 mt-1">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
