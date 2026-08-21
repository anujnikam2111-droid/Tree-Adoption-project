import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Trees, TrendingUp, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockProjects } from '@/mock';

const PROJECT_STATS = [
  { label: 'Active projects', value: mockProjects.length, icon: Building2, variant: 'forest', subtext: 'Verified restoration sites' },
  { label: 'Trees planted', value: '51,820', icon: Trees, variant: 'leaf', subtext: 'Across all projects' },
  { label: 'Impact trend', value: '+14.2%', icon: TrendingUp, variant: 'forest', subtext: 'Year-over-year growth' },
];

export const ProjectsPage = () => {
  return (
    <div className="space-y-10 py-6">
      <SectionHeading
        category="Project Explorer"
        title="Review conservation projects"
        subtitle="Use this page to understand where trees are planted, which partners are involved and how far each site has progressed."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {PROJECT_STATS.map((stat) => (
          <StatCard
            key={stat.label}
            label={stat.label}
            value={stat.value}
            icon={<stat.icon className="h-5 w-5" />}
            variant={stat.variant}
            subtext={stat.subtext}
          />
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {mockProjects.map((project) => {
          const progress = Math.round((project.totalTreesPlanted / project.targetTrees) * 100);

          return (
            <Card key={project.id} variant="elevated" padding="none" className="overflow-hidden">
              <div className="relative aspect-[16/9] bg-[url('https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1200&q=85')] bg-cover bg-center">
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute left-4 top-4">
                  <StatusBadge status={project.status} label={project.name} />
                </div>
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-xs uppercase tracking-[0.22em] text-emerald-100/90">Project site</p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight">{project.name}</h2>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm text-charcoal-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-forest-700" />
                    {project.region}, {project.country}
                  </span>
                  <span className="rounded-full border border-warm-200 bg-warm-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-charcoal-500">
                    {project.biomes.join(' / ')}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-charcoal-600">
                  Partner: {project.ngoPartner.name}. Project pages present planting progress and carbon context for the site without implying automatic credit issuance.
                </p>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-charcoal-500">Planting progress</span>
                    <span className="font-semibold text-forest-700">{progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-warm-200">
                    <div className="h-2 rounded-full bg-gradient-to-r from-forest-700 to-leaf-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-warm-200 bg-warm-50 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-widest text-charcoal-400">Planted</p>
                    <p className="mt-1 font-bold text-charcoal-900">{project.totalTreesPlanted.toLocaleString()}</p>
                  </div>
                  <div className="rounded-xl border border-forest-200 bg-forest-50 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-widest text-forest-500">Estimated CO2e</p>
                    <p className="mt-1 font-bold text-forest-800">{project.carbonSequesteredTonnes.toLocaleString()} tCO2e</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Link to={`/projects/${project.id}`} className="flex-1 min-w-[150px]">
                    <Button variant="primary" size="sm" className="w-full justify-center" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      View project
                    </Button>
                  </Link>
                  <Link to="/trees" className="flex-1 min-w-[150px]">
                    <Button variant="outline" size="sm" className="w-full justify-center">
                      Browse trees
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ProjectsPage;