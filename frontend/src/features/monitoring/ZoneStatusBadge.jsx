import React from 'react';

export const ZoneStatusBadge = ({ status = 'no_data', size = 'md' }) => {
  const configs = {
    online: {
      label: 'Online • Live Station',
      dotClass: 'bg-emerald-500 animate-pulse',
      badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    },
    stale: {
      label: 'Stale • Delayed Transmission',
      dotClass: 'bg-amber-500',
      badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    },
    offline: {
      label: 'Offline • Station Unreachable',
      dotClass: 'bg-rose-500',
      badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    },
    no_data: {
      label: 'No Data • Unassigned',
      dotClass: 'bg-charcoal-400',
      badgeClass: 'bg-warm-100 text-charcoal-700 border-warm-300',
    },
  };

  const config = configs[status] || configs.no_data;
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-bold tracking-wide uppercase ${config.badgeClass} ${sizeClasses}`}
    >
      <span className={`h-2 w-2 rounded-full ${config.dotClass}`} />
      {config.label}
    </span>
  );
};
