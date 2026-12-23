import { cn } from '@/utils/cn';

const statusConfig = {
  // Green Success States
  healthy: {
    label: 'Healthy',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dotColor: 'bg-emerald-600',
  },
  active: {
    label: 'Active',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dotColor: 'bg-emerald-600',
  },
  verified: {
    label: 'Verified',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    dotColor: 'bg-emerald-600',
  },
  passed: {
    label: 'MRV Passed',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    dotColor: 'bg-emerald-600',
  },
  success: {
    label: 'Success',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    dotColor: 'bg-emerald-600',
  },

  // Amber Warning States
  moderate_stress: {
    label: 'Moderate Stress',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dotColor: 'bg-amber-500',
  },
  pending_audit: {
    label: 'Pending Audit',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dotColor: 'bg-amber-500 animate-pulse',
  },
  pending: {
    label: 'Pending',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dotColor: 'bg-amber-500',
  },
  retired: {
    label: 'Retired / Offset',
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-300',
    dotColor: 'bg-amber-600',
  },
  warning: {
    label: 'Warning',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    dotColor: 'bg-amber-500',
  },

  // Red Error States
  diseased: {
    label: 'Diseased / Attention',
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-200',
    dotColor: 'bg-red-600',
  },
  rejected: {
    label: 'Rejected',
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-200',
    dotColor: 'bg-red-600',
  },
  error: {
    label: 'Failed / Error',
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-200',
    dotColor: 'bg-red-600',
  },

  // Blue / Info / Teal Monitoring States
  replanted: {
    label: 'Replanted',
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
    dotColor: 'bg-sky-500',
  },
  funded: {
    label: 'Funded',
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
    dotColor: 'bg-teal-600',
  },
  monitoring: {
    label: 'In Monitoring',
    bg: 'bg-cyan-50',
    text: 'text-cyan-800',
    border: 'border-cyan-200',
    dotColor: 'bg-cyan-600',
  },
  online: {
    label: 'ONLINE',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-300',
    dotColor: 'bg-emerald-600',
  },
  stale: {
    label: 'STALE',
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-300',
    dotColor: 'bg-amber-600',
  },
  offline: {
    label: 'OFFLINE',
    bg: 'bg-red-50',
    text: 'text-red-800',
    border: 'border-red-300',
    dotColor: 'bg-red-600',
  },
  no_data: {
    label: 'NO DATA',
    bg: 'bg-warm-100',
    text: 'text-charcoal-800',
    border: 'border-warm-300',
    dotColor: 'bg-charcoal-500',
  },
  info: {
    label: 'Info',
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
    dotColor: 'bg-sky-600',
  },
};

export const StatusBadge = ({
  status,
  label,
  size = 'md',
  dot = true,
  className,
  ...props
}) => {
  const config = statusConfig[status] || {
    label: status,
    bg: 'bg-warm-100',
    text: 'text-charcoal-700',
    border: 'border-warm-300',
    dotColor: 'bg-charcoal-500',
  };

  const displayText = label || config.label;

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 gap-1.5 font-medium',
    md: 'text-xs px-2.5 py-1 gap-2 font-semibold',
  };

  return (
    <span
      role="status"
      aria-label={`Status: ${displayText}`}
      className={cn(
        'inline-flex items-center rounded-full border tracking-wide font-sans shadow-2xs',
        config.bg,
        config.text,
        config.border,
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn('w-1.5 h-1.5 rounded-full inline-block shrink-0', config.dotColor)}
        />
      )}
      <span>{displayText}</span>
    </span>
  );
};
