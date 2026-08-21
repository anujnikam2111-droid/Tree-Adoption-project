import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Filter, MapPin, Search, Trees, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatCard } from '@/components/ui/StatCard';
import { mockProjects, mockTrees } from '@/mock';

const PROJECT_IMAGES = {
  greenMaharashtra: 'https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=1200&q=85',
  urbanPune: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85',
  westernGhats: 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1200&q=85',
  communityForest: 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?auto=format&fit=crop&w=1200&q=85',
};

const DISCOVERY_PROJECTS = [
  {
    id: 'green-maharashtra-restoration',
    name: 'Green Maharashtra Restoration',
    location: 'Maharashtra, India',
    region: 'Maharashtra',
    treesPlanted: 18200,
    survivalRate: 91,
    estimatedCarbon: 1240.5,
    status: 'Verified',
    imageUrl: PROJECT_IMAGES.greenMaharashtra,
  },
  {
    id: 'urban-pune-tree-initiative',
    name: 'Urban Pune Tree Initiative',
    location: 'Pune, Maharashtra, India',
    region: 'Maharashtra',
    treesPlanted: 6450,
    survivalRate: 88,
    estimatedCarbon: 318.7,
    status: 'Monitoring',
    imageUrl: PROJECT_IMAGES.urbanPune,
  },
  {
    id: 'western-ghats-restoration',
    name: 'Western Ghats Restoration',
    location: 'Karnataka & Kerala, India',
    region: 'Western Ghats',
    treesPlanted: 28900,
    survivalRate: 94,
    estimatedCarbon: 3820,
    status: 'Verified',
    imageUrl: PROJECT_IMAGES.westernGhats,
  },
  {
    id: 'community-forest-project',
    name: 'Community Forest Project',
    location: 'Rajasthan, India',
    region: 'Rajasthan',
    treesPlanted: 8400,
    survivalRate: 86,
    estimatedCarbon: 340.2,
    status: 'In review',
    imageUrl: PROJECT_IMAGES.communityForest,
  },
];

const PROJECT_STATS = [
  { label: 'Discovery projects', value: DISCOVERY_PROJECTS.length, icon: Building2, variant: 'forest', subtext: 'Restoration sites to explore' },
  { label: 'Trees planted', value: DISCOVERY_PROJECTS.reduce((total, project) => total + project.treesPlanted, 0).toLocaleString(), icon: Trees, variant: 'leaf', subtext: 'Across discovery projects' },
  { label: 'Impact trend', value: '+14.2%', icon: TrendingUp, variant: 'forest', subtext: 'Year-over-year growth' },
];

export const ProjectsPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [region, setRegion] = useState('all');
  const [status, setStatus] = useState('all');

  const regions = [...new Set(DISCOVERY_PROJECTS.map((project) => project.region))];
  const filteredProjects = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return DISCOVERY_PROJECTS.filter((project) => {
      const matchesSearch = !normalizedSearch || `${project.name} ${project.location}`.toLowerCase().includes(normalizedSearch);
      const matchesRegion = region === 'all' || project.region === region;
      const matchesStatus = status === 'all' || project.status === status;
      return matchesSearch && matchesRegion && matchesStatus;
    });
  }, [region, searchTerm, status]);

  return (
    <div className="space-y-10 py-6">
      <SectionHeading
        category="Project Explorer"
        title="Discover restoration projects"
        subtitle="Explore projects, compare restoration progress and follow the environmental impact of each site."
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

      <section className="rounded-2xl border border-warm-200 bg-white p-4 shadow-subtle md:p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-charcoal-900"><Filter className="h-4 w-4 text-forest-700" /> Find a project</div>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px_180px]">
          <Input
            aria-label="Search projects"
            placeholder="Search by project or location"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Select aria-label="Filter by region" value={region} onChange={(event) => setRegion(event.target.value)}>
            <option value="all">All regions</option>
            {regions.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select aria-label="Filter by verification status" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="Verified">Verified</option>
            <option value="Monitoring">Monitoring</option>
            <option value="In review">In review</option>
          </Select>
        </div>
        <p className="mt-3 text-xs text-charcoal-500">Showing {filteredProjects.length} of {DISCOVERY_PROJECTS.length} projects</p>
      </section>

      {filteredProjects.length > 0 ? (
        <div className="grid gap-5 lg:grid-cols-2">
        {filteredProjects.map((project) => {
          const linkedProject = mockProjects.find((item) => item.name.includes(project.name.replace(' Restoration', '')) || project.name.includes(item.name.split(' ')[0]));
          const trackedTrees = linkedProject ? mockTrees.filter((tree) => tree.projectId === linkedProject.id) : [];
          const survivingTrees = trackedTrees.filter((tree) => tree.health === 'healthy').length;

          return (
            <Card key={project.id} variant="elevated" padding="none" className="overflow-hidden">
              <div className="relative aspect-[16/9] overflow-hidden">
                <img src={project.imageUrl} alt={`${project.name} restoration site`} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full border border-white/40 bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-forest-800">{project.status}</span>
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-xs uppercase tracking-[0.22em] text-emerald-100/90">Project site</p>
                  <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">{project.name}</h2>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm text-charcoal-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-forest-700" />
                    {project.region}, {project.country}
                  </span>
                  <span className="rounded-full border border-warm-200 bg-warm-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-charcoal-500">{project.region}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-warm-200 bg-warm-50 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-widest text-charcoal-400">Trees planted</p>
                    <p className="mt-1 font-bold text-charcoal-900">{project.treesPlanted.toLocaleString()}</p>
                  </div>
                  <div className="rounded-xl border border-leaf-200 bg-leaf-50 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-widest text-leaf-700">Survival rate</p>
                    <p className="mt-1 font-bold text-leaf-800">{project.survivalRate}%</p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-widest text-amber-700">Estimated CO₂e</p>
                    <p className="mt-1 font-bold text-amber-800">{project.estimatedCarbon.toLocaleString()} tCO₂e</p>
                  </div>
                  <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-widest text-sky-700">Tracked surviving</p>
                    <p className="mt-1 font-bold text-sky-800">{survivingTrees || Math.round(project.treesPlanted * project.survivalRate / 100).toLocaleString()} trees</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Link to={`/projects/${linkedProject?.id || project.id}`} className="flex-1 min-w-[150px]">
                    <Button variant="primary" size="sm" className="w-full justify-center" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      View Project
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      ) : (
        <Card variant="warm" className="p-8 text-center"><p className="text-lg font-bold text-charcoal-900">No projects match these filters.</p><p className="mt-2 text-sm text-charcoal-600">Try a different search term or reset the filters.</p></Card>
      )}
    </div>
  );
};

export default ProjectsPage;