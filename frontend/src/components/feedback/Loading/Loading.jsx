import { Loader2, Trees } from 'lucide-react';
import { cn } from '@/utils/cn';

export const Loading = ({
  size = 'md',
  text,
  className,
  variant = 'spinner',
}) => {
  const sizeMap = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  if (variant === 'pulse-tree') {
    return (
      <div className={cn('flex flex-col items-center justify-center p-8 gap-3', className)}>
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-forest-100 animate-ping" />
          <div className="relative p-4 rounded-2xl bg-forest-50 border border-forest-200 text-forest-700 shadow-subtle">
            <Trees className={cn('animate-pulse', sizeMap[size])} />
          </div>
        </div>
        {text && <p className="text-sm font-semibold text-forest-800 animate-pulse">{text}</p>}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col items-center justify-center p-6 gap-3', className)}>
      <Loader2 className={cn('animate-spin text-forest-700', sizeMap[size])} />
      {text && <p className="text-sm text-charcoal-600 font-medium animate-pulse">{text}</p>}
    </div>
  );
};

export const Skeleton = ({ className }) => {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-warm-200/80',
        className
      )}
    />
  );
};
