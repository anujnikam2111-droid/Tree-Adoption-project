import { cn } from '@/utils/cn';

export const SectionHeading = ({
  title,
  subtitle,
  category,
  badge,
  actions,
  className,
  align = 'left',
}) => {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 pb-4 border-b border-warm-200/80',
        align === 'left' ? 'sm:flex-row sm:items-end sm:justify-between' : 'items-center text-center',
        className
      )}
    >
      <div className={cn('space-y-1', align === 'center' && 'max-w-2xl mx-auto')}>
        {(category || badge) && (
          <div className={cn('flex items-center gap-2 mb-1.5', align === 'center' && 'justify-center')}>
            {category && (
              <span className="text-xs font-bold uppercase font-mono tracking-wider text-forest-700">
                {category}
              </span>
            )}
            {badge}
          </div>
        )}

        <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-charcoal-900 tracking-tight">
          {title}
        </h2>

        {subtitle && (
          <p className="text-sm text-charcoal-600 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className={cn('flex items-center gap-2.5 shrink-0', align === 'center' && 'mt-2')}>
          {actions}
        </div>
      )}
    </div>
  );
};
