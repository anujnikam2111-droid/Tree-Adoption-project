import { cn } from '@/utils/cn';
import { Card } from '../Card';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export const StatCard = ({
  label,
  value,
  unit,
  icon,
  trend,
  subtext,
  variant = 'default',
  className,
}) => {
  const iconVariants = {
    default: 'bg-forest-50 text-forest-700 border-forest-200/60',
    forest: 'bg-forest-100 text-forest-800 border-forest-300',
    leaf: 'bg-leaf-100 text-leaf-700 border-leaf-200',
    warm: 'bg-warm-200/60 text-charcoal-700 border-warm-300',
  };

  return (
    <Card
      variant="default"
      padding="md"
      className={cn('flex flex-col justify-between h-full', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-charcoal-500 uppercase tracking-wider font-mono">
            {label}
          </p>
          <div className="flex items-baseline gap-1.5 pt-1">
            <span className="text-2xl sm:text-3xl font-extrabold font-display text-charcoal-900 tracking-tight">
              {value}
            </span>
            {unit && (
              <span className="text-sm font-semibold text-charcoal-500 font-sans">
                {unit}
              </span>
            )}
          </div>
        </div>

        {icon && (
          <div
            className={cn(
              'p-3 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs',
              iconVariants[variant]
            )}
          >
            {icon}
          </div>
        )}
      </div>

      {(trend || subtext) && (
        <div className="flex items-center gap-2 pt-4 mt-3 border-t border-warm-200/60 text-xs">
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 font-semibold px-2 py-0.5 rounded-md text-[11px]',
                trend.direction === 'up' && 'bg-emerald-50 text-emerald-800 border border-emerald-200',
                trend.direction === 'down' && 'bg-red-50 text-red-800 border border-red-200',
                trend.direction === 'neutral' && 'bg-warm-100 text-charcoal-700 border border-warm-300'
              )}
            >
              {trend.direction === 'up' && <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />}
              {trend.direction === 'down' && <ArrowDownRight className="w-3.5 h-3.5 text-red-600" />}
              {trend.direction === 'neutral' && <Minus className="w-3.5 h-3.5 text-charcoal-500" />}
              <span>{trend.value}</span>
            </span>
          )}

          {trend?.label && (
            <span className="text-charcoal-500 truncate">{trend.label}</span>
          )}

          {!trend && subtext && (
            <span className="text-charcoal-500 truncate">{subtext}</span>
          )}
        </div>
      )}
    </Card>
  );
};
