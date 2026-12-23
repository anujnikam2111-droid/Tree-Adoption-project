import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export const RoutePlaceholder = ({
  title,
  category,
  description,
  icon: Icon,
  features = [],
  ctaLink,
  ctaText = 'Explore Section',
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-warm-200">
        <div className="flex items-center gap-3.5">
          <div className="p-3.5 rounded-2xl bg-forest-50 border border-forest-200 text-forest-700 shadow-2xs">
            {Icon && <Icon className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-mono tracking-widest text-forest-700 font-bold">
                {category}
              </span>
              <StatusBadge status="active" label="Design System Ready" size="sm" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-charcoal-900 mt-1">
              {title}
            </h1>
          </div>
        </div>

        {ctaLink && (
          <Link to={ctaLink}>
            <Button variant="primary" size="sm" leftIcon={<Sparkles className="w-4 h-4" />}>
              {ctaText}
            </Button>
          </Link>
        )}
      </div>

      {/* Overview Card */}
      <Card variant="elevated" padding="lg">
        <CardHeader>
          <CardTitle className="text-xl text-forest-800">Module Blueprint & Requirements</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <p className="text-xs uppercase font-mono text-charcoal-500 tracking-wider font-bold">
              Planned Capabilities (Phases 3–6):
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-warm-100/90 border border-warm-200 text-xs font-medium text-charcoal-800"
                >
                  <span className="w-2 h-2 rounded-full bg-forest-600 shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
