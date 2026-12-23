export const AdminPageHeader = ({ eyebrow, title, description, badge, actions }) => (
  <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
    <div className="min-w-0">
      {eyebrow && (
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-red-700">{eyebrow}</p>
      )}
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-charcoal-900 md:text-3xl">{title}</h1>
      {description && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-charcoal-600">{description}</p>}
    </div>
    {(badge || actions) && (
      <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
        {badge}
        {actions}
      </div>
    )}
  </header>
);

export const AdminScopeBadge = ({ children }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-red-800">
    {children}
  </span>
);

export const AdminNotice = ({ tone = 'neutral', children }) => {
  const tones = {
    neutral: 'border-slate-200 bg-slate-50 text-charcoal-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    danger: 'border-red-200 bg-red-50 text-red-900',
    info: 'border-sky-200 bg-sky-50 text-sky-900',
  };
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${tones[tone] || tones.neutral}`}>
      {children}
    </div>
  );
};
