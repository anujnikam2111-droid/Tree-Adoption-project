import { Sprout } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';

export const EmptyState = ({
  icon: Icon = Sprout,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center p-10 sm:p-12 rounded-2xl bg-white border border-warm-200 shadow-subtle',
        className
      )}
    >
      <div className="p-4 rounded-2xl bg-forest-50 border border-forest-100 text-forest-700 mb-4 shadow-subtle">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-bold text-charcoal-900 font-display tracking-tight mb-1.5">
        {title}
      </h3>
      <p className="text-sm text-charcoal-600 max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      
      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {secondaryActionLabel && onSecondaryAction && (
            <Button onClick={onSecondaryAction} variant="outline" size="sm">
              {secondaryActionLabel}
            </Button>
          )}
          {actionLabel && onAction && (
            <Button onClick={onAction} variant="primary" size="sm">
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
