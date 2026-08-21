import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronRight,
  Globe2,
  Leaf,
  MapPin,
  Sprout,
  ShieldCheck,
  Satellite,
  TrendingUp,
  Trees,
  Users,
  FileText,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  Cell,
  Legend,
  PieChart,
  Pie,
} from 'recharts';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockProjects, mockSpecies, mockTrees } from '@/mock';
import { ROUTES } from '../routes.config';

const ENV_STATS = [
  {
    label: 'Trees Planted',
    value: '51,820',
    unit: '',
    icon: Trees,
    variant: 'forest',
    trend: { direction: 'up', value: '+14.2%' },
    subtext: 'Across verified restoration sites',
  },
  {
    label: 'Trees Adopted',
    value: '24,680',
    unit: '',
    icon: Users,
    variant: 'leaf',
    trend: { direction: 'up', value: '+18.6%' },
    subtext: 'Active stewardship by adopters and sponsors',
  },
  {
    label: 'Trees Surviving',
    value: '22,910',
    unit: '',
    icon: ShieldCheck,
    variant: 'forest',
    trend: { direction: 'up', value: '88.2% survival' },
    subtext: 'Measured through field checks and telemetry',
  },
  {
    label: 'Estimated CO2e',
    value: '4,880',
    unit: 'tCO2e',
    icon: Activity,
    variant: 'leaf',
    trend: { direction: 'up', value: '+8.6% YoY' },
    subtext: 'Modeled estimate, not an issued credit',
  },
];

const IMPACT_TREND = [
  { period: 'Q1', planted: 11800, adopted: 5200, surviving: 4940, estimated: 980 },
  { period: 'Q2', planted: 18000, adopted: 9300, surviving: 8780, estimated: 1760 },
  { period: 'Q3', planted: 32200, adopted: 16200, surviving: 15120, estimated: 3200 },
  { period: 'Q4', planted: 45100, adopted: 21400, surviving: 19980, estimated: 4240 },
  { period: 'Q1+1', planted: 51820, adopted: 24680, surviving: 22910, estimated: 4880 },
];

const PROJECT_IMPACT = mockProjects.map((project) => ({
  name: project.name.split(' ').slice(0, 2).join(' '),
  planted: project.totalTreesPlanted,
  target: project.targetTrees,
  progress: Math.round((project.totalTreesPlanted / project.targetTrees) * 100),
}));

const CARBON_STATES = [
  {
    title: 'Estimated CO2e',
    value: '4,880 tCO2e',
    description: 'A modeled environmental estimate based on biomass, growth, and survival assumptions.',
    tone: 'forest',
  },
  {
    title: 'Potential Credit Eligibility',
    value: '1,820 tCO2e',
    description: 'Only considered when the relevant methodology, monitoring and eligibility checks are satisfied.',
    tone: 'leaf',
  },
  {
    title: 'Verified / Issued Credits',
    value: '640 tCO2e',
    description: 'Carbon credits that have progressed through the verification and issuance workflow.',
    tone: 'forest',
  },
  {
    title: 'Retired Credits',
    value: '410 tCO2e',
    description: 'Credits permanently removed from circulation after claim or offset retirement.',
    tone: 'leaf',
  },
];

const WORKFLOW_STEPS = [
  {
    title: 'Measurement',
    description: 'Field teams capture height, DBH, canopy cover and photo evidence from each tree.',
    icon: BarChart3,
  },
  {
    title: 'Reporting',
    description: 'Measurements are compiled into project reports and mapped to the applicable methodology.',
    icon: FileText,
  },
  {
    title: 'Verification',
    description: 'Independent reviewers inspect the evidence trail, exceptions and monitoring records.',
    icon: ShieldCheck,
  },
  {
    title: 'Potential Credit Eligibility',
    description: 'Only eligible records may progress toward credit issuance. Estimated CO2e is not a credit.',
    icon: BadgeCheck,
  },
];

const TESTIMONIALS = [
  {
    quote: 'GreenRoots makes the adoption experience feel concrete. I can see the tree, the measurements and the environmental impact without needing a technical background.',
    name: 'Priya Sharma',
    role: 'Individual Adopter',
    org: 'Bengaluru, India',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
  },
  {
    quote: 'The split between estimated CO2e and verified credits is exactly what our sustainability team needed. It keeps reporting transparent and defensible.',
    name: 'Meera Krishnan',
    role: 'Head of Sustainability',
    org: 'TechLeaf Solutions',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80',
  },
  {
    quote: 'For MRV review, the workflow is clear and auditable. The frontend presents the evidence chain in a way that helps us focus on verification rather than guesswork.',
    name: 'Dr. Arjun Prasad',
    role: 'Carbon Auditor',
    org: 'ClimateVerify Ltd.',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
  },
];

const PARTNERS = [
  { name: 'Delta Wildlife & Marine Trust', type: 'NGO Partner' },
  { name: 'Sahyadri Rainforest Foundation', type: 'Restoration Partner' },
  { name: 'Desert Bloom Cooperative', type: 'Agroforestry Partner' },
  { name: 'ClimateVerify Ltd.', type: 'Audit Partner' },
  { name: 'EcoCredit Exchange', type: 'Registry Partner' },
  { name: 'GreenFin Capital', type: 'Market Partner' },
];

const COLOR_PALETTE = ['#1b4332', '#34b771', '#7dbb8f', '#d7e8d7'];

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));
const projectById = Object.fromEntries(mockProjects.map((project) => [project.id, project]));

const Section = ({ children, className = '', id }) => (
  <section id={id} className={`py-16 sm:py-20 lg:py-24 ${className}`}>
    {children}
  </section>
);

const Container = ({ children, className = '' }) => (
  <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>
);

const TreeCard = ({ tree }) => {
  const species = speciesById[tree.speciesId];
  const project = projectById[tree.projectId];
  const imageUrl = species?.imageUrl || project?.coverImageUrl;

  return (
    <Card variant="elevated" padding="none" className="group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl">
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={imageUrl}
          alt={tree.speciesName}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <div className="absolute left-4 top-4 flex items-center gap-2">
          <StatusBadge status={tree.status} size="sm" />
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">
            Tree profile
          </span>
        </div>
        <div className="absolute bottom-4 left-4 right-4">
          <p className="text-xs uppercase tracking-[0.2em] text-emerald-100/90">{tree.projectName}</p>
          <h3 className="mt-1 text-xl font-extrabold text-white drop-shadow-sm">{tree.speciesName}</h3>
          <p className="text-sm text-emerald-100/90">{tree.id}</p>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3 text-sm text-charcoal-600">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-forest-700" />
            {project?.region}, {project?.country}
          </span>
          <span className="font-semibold text-forest-700">{new Date(tree.plantedDate).getFullYear()}</span>
        </div>

        <p className="text-sm leading-relaxed text-charcoal-600">
          Adopted by {tree.adopterName}. Monitoring data is updated from field measurements and verification logs.
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border border-warm-200 bg-warm-50 px-3 py-2">
            <p className="text-[10px] uppercase tracking-widest text-charcoal-400">Height</p>
            <p className="mt-1 font-bold text-charcoal-900">{tree.currentMetrics.heightMeters} m</p>
          </div>
          <div className="rounded-xl border border-warm-200 bg-warm-50 px-3 py-2">
            <p className="text-[10px] uppercase tracking-widest text-charcoal-400">DBH</p>
            <p className="mt-1 font-bold text-charcoal-900">{tree.currentMetrics.dbhCm} cm</p>
          </div>
          <div className="rounded-xl border border-warm-200 bg-warm-50 px-3 py-2">
            <p className="text-[10px] uppercase tracking-widest text-charcoal-400">NDVI</p>
            <p className="mt-1 font-bold text-charcoal-900">{tree.currentMetrics.ndviVigorIndex}</p>
          </div>
          <div className="rounded-xl border border-forest-200 bg-forest-50 px-3 py-2">
            <p className="text-[10px] uppercase tracking-widest text-forest-500">Estimated CO2e</p>
            <p className="mt-1 font-bold text-forest-800">{tree.currentMetrics.carbonSequesteredKg} kg</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-forest-200 bg-forest-50 px-2.5 py-1 text-[11px] font-semibold text-forest-700">
            {species?.commonName}
          </span>
          <span className="rounded-full border border-warm-200 bg-warm-50 px-2.5 py-1 text-[11px] font-semibold text-charcoal-600">
            {tree.projectName}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <Link to={`/tree/${tree.id}`} className="flex-1 min-w-[150px]">
            <Button variant="primary" size="sm" className="w-full justify-center" rightIcon={<ChevronRight className="h-4 w-4" />}>
              View tree details
            </Button>
          </Link>
          <Link to={`/adopt/${tree.speciesId}`} className="flex-1 min-w-[150px]">
            <Button variant="outline" size="sm" className="w-full justify-center">
              Adopt species
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
};

const TrendTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-2xl border border-warm-200 bg-white px-3 py-2 shadow-card">
      <p className="text-xs font-semibold text-charcoal-900">{label}</p>
      <div className="mt-1 space-y-1 text-xs text-charcoal-600">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span>{entry.name}</span>
            <span className="font-semibold text-charcoal-900">{entry.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const HomePage = () => {
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveTestimonial((current) => (current + 1) % TESTIMONIALS.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, []);

  const featuredTrees = useMemo(() => mockTrees, []);

  return (
    <div className="overflow-x-hidden">
      <Section id="hero" className="relative pb-12 pt-6 lg:pt-10">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute left-1/2 top-[-8rem] h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-forest-100/70 blur-3xl" />
          <div className="absolute right-[-5rem] top-16 h-64 w-64 rounded-full bg-leaf-100/60 blur-3xl" />
          <div className="absolute bottom-0 left-10 h-56 w-56 rounded-full bg-emerald-50/90 blur-3xl" />
        </div>

        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div className="space-y-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-forest-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-forest-800 shadow-sm backdrop-blur">
                <span className="h-2 w-2 animate-pulse rounded-full bg-leaf-500" />
                Tree adoption, monitoring and MRV transparency in one place
              </div>

              <div className="space-y-5">
                <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-charcoal-900 sm:text-5xl lg:text-6xl">
                  Grow a Greener Future, One Tree at a Time.
                </h1>
                <p className="max-w-2xl text-lg leading-relaxed text-charcoal-600 sm:text-xl">
                  Adopt trees, monitor their growth, track environmental impact, and contribute to transparent carbon projects.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to={ROUTES.TREES}>
                  <Button variant="primary" size="lg" leftIcon={<Sprout className="h-5 w-5" />} rightIcon={<ArrowRight className="h-5 w-5" />}>
                    Adopt a Tree
                  </Button>
                </Link>
                <Link to={ROUTES.PROJECTS}>
                  <Button variant="outline" size="lg" leftIcon={<Globe2 className="h-5 w-5" />}>
                    Explore Projects
                  </Button>
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  'Real trees, real partners, real monitoring',
                  'Estimated CO2e is not a carbon credit',
                  'Responsive on mobile, tablet and desktop',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2 rounded-2xl border border-warm-200 bg-white/90 p-3 text-sm text-charcoal-600 shadow-sm backdrop-blur">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute -left-4 -top-4 h-20 w-20 rounded-full bg-leaf-100/80 blur-2xl" />
              <Card variant="elevated" padding="none" className="overflow-hidden border-0 shadow-2xl">
                <div className="grid gap-0 md:grid-cols-[1.35fr_0.65fr]">
                  <div className="relative min-h-[320px] bg-[url('https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1200&q=85')] bg-cover bg-center">
                    <div className="absolute inset-0 bg-gradient-to-tr from-forest-950/55 via-forest-900/20 to-transparent" />
                    <div className="absolute left-5 top-5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-white backdrop-blur-md">
                      Live restoration network
                    </div>
                    <div className="absolute bottom-5 left-5 right-5 space-y-3">
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {[
                          { label: 'Trees Monitored', value: '51.8k' },
                          { label: 'Adopters', value: '2.4k+' },
                          { label: 'Verified Sites', value: '3' },
                        ].map((item) => (
                          <div key={item.label} className="rounded-2xl border border-white/10 bg-white/10 p-3 text-white backdrop-blur-md">
                            <p className="text-[10px] uppercase tracking-[0.22em] text-emerald-100/80">{item.label}</p>
                            <p className="mt-1 text-2xl font-extrabold">{item.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 bg-white p-5 sm:p-6">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest-700">Environmental signals</p>
                      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-charcoal-900">Transparent climate-tech at a glance</h2>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
                      {[
                        { icon: Satellite, label: 'Satellite Monitoring', text: 'Healthy canopy and NDVI tracking' },
                        { icon: ShieldCheck, label: 'Audit Trail', text: 'Documented monitoring and verification' },
                        { icon: TrendingUp, label: 'Impact Reporting', text: 'Project and tree-level progress views' },
                        { icon: Leaf, label: 'Nature-first UI', text: 'Forest palette with clean surfaces' },
                      ].map(({ icon: Icon, label, text }) => (
                        <div key={label} className="flex items-center gap-3 rounded-2xl border border-warm-200 bg-warm-50/80 p-3">
                          <div className="rounded-xl border border-forest-200 bg-forest-50 p-2 text-forest-700">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-charcoal-900">{label}</p>
                            <p className="text-xs text-charcoal-500">{text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </Container>
      </Section>

      <Section id="statistics" className="border-y border-warm-200 bg-white">
        <Container>
          <SectionHeading
            category="Environmental Statistics"
            title="Numbers that show stewardship, not slogans"
            subtitle="The landing page highlights planted, adopted and surviving trees, plus estimated CO2e so visitors can understand the scale of the program quickly."
            align="center"
          />

          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {ENV_STATS.map((stat) => (
              <StatCard
                key={stat.label}
                label={stat.label}
                value={stat.value}
                unit={stat.unit}
                icon={<stat.icon className="h-5 w-5" />}
                trend={stat.trend}
                subtext={stat.subtext}
                variant={stat.variant}
              />
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-sm">
            Estimated CO2e is a modeled environmental estimate. It does not mean a tree has generated a verified or issued carbon credit.
          </div>
        </Container>
      </Section>

      <Section id="how-it-works">
        <Container>
          <SectionHeading
            category="How GreenRoots Works"
            title="Discover -> Adopt -> Monitor -> Measure Impact"
            subtitle="A simple journey that keeps the experience understandable for visitors while preserving the MRV structure behind the scenes."
            align="center"
          />

          <div className="mt-10 grid gap-5 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Discover',
                text: 'Browse tree profiles and restoration projects to find the right species, region and ecological context.',
                icon: Leaf,
              },
              {
                step: '02',
                title: 'Adopt',
                text: 'Choose a tree, connect it to a project and make the adoption visible in a clear stewardship record.',
                icon: Sprout,
              },
              {
                step: '03',
                title: 'Monitor',
                text: 'Track height, DBH, health checks, photos and telemetry updates from the field.',
                icon: Activity,
              },
              {
                step: '04',
                title: 'Measure Impact',
                text: 'Show environmental impact and MRV status without implying that every tree is automatically a credit.',
                icon: BarChart3,
              },
            ].map((step) => (
              <Card key={step.step} variant="elevated" padding="lg" className="group h-full transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-forest-200 bg-forest-50 text-forest-700 shadow-sm">
                    <step.icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-warm-200 bg-warm-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-charcoal-500">
                    Step {step.step}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-extrabold tracking-tight text-charcoal-900">{step.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-charcoal-600">{step.text}</p>
              </Card>
            ))}
          </div>
        </Container>
      </Section>

      <Section id="featured-trees" className="border-y border-warm-200 bg-warm-50/70">
        <Container>
          <SectionHeading
            category="Featured Trees"
            title="Trees you can inspect before you adopt"
            subtitle="These cards use the existing tree mock data and link into the routed tree detail views."
          />

          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {featuredTrees.map((tree) => (
              <TreeCard key={tree.id} tree={tree} />
            ))}
          </div>
        </Container>
      </Section>

      <Section id="impact">
        <Container>
          <SectionHeading
            category="Environmental Impact"
            title="Charts that show progress, not just totals"
            subtitle="The impact section combines trend data, project progress and monitoring context so the landing page feels credible and decision-ready."
          />

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
            <Card variant="elevated" padding="lg" className="h-full">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest-700">Program trend</p>
                  <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-charcoal-900">Planted, adopted and surviving trees</h3>
                </div>
                <StatusBadge status="active" label="Live view" />
              </div>

              <div className="mt-6 h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={IMPACT_TREND} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="plantGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1b4332" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#1b4332" stopOpacity={0.03} />
                      </linearGradient>
                      <linearGradient id="adoptGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#34b771" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#34b771" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8ede5" vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} stroke="#6c7a70" fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} stroke="#6c7a70" fontSize={12} width={40} />
                    <Tooltip content={<TrendTooltip />} />
                    <Legend />
                    <Area type="monotone" dataKey="planted" name="Trees planted" stroke="#1b4332" fill="url(#plantGradient)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="adopted" name="Trees adopted" stroke="#34b771" fill="url(#adoptGradient)" strokeWidth={2.5} />
                    <Area type="monotone" dataKey="surviving" name="Trees surviving" stroke="#7ebf8f" fillOpacity={0.12} fill="#7ebf8f" strokeWidth={2.25} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <div className="space-y-6">
              <Card variant="elevated" padding="lg">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest-700">Project progress</p>
                    <h3 className="mt-1 text-xl font-extrabold tracking-tight text-charcoal-900">Site-level planting progress</h3>
                  </div>
                  <Building2 className="h-5 w-5 text-forest-700" />
                </div>
                <div className="mt-6 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={PROJECT_IMPACT} margin={{ top: 10, right: 0, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e8ede5" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} stroke="#6c7a70" fontSize={11} />
                      <YAxis tickLine={false} axisLine={false} stroke="#6c7a70" fontSize={12} width={32} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="planted" name="Trees planted" radius={[10, 10, 0, 0]} fill="#1b4332" />
                      <Bar dataKey="target" name="Target" radius={[10, 10, 0, 0]} fill="#dbe7dd" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card variant="elevated" padding="lg">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-forest-700">Impact mix</p>
                    <h3 className="mt-1 text-xl font-extrabold tracking-tight text-charcoal-900">Restoration profile</h3>
                  </div>
                  <Satellite className="h-5 w-5 text-forest-700" />
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr]">
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={[{ name: 'Blue carbon', value: 42 }, { name: 'Biodiversity corridors', value: 33 }, { name: 'Agroforestry', value: 25 }]} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3}>
                          {COLOR_PALETTE.map((color) => (
                            <Cell key={color} fill={color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="grid gap-3">
                    {[
                      { label: 'Survival rate', value: '88.2%' },
                      { label: 'Monthly monitoring', value: '30 days' },
                      { label: 'Verified sites', value: '3' },
                      { label: 'Field checks', value: 'Quarterly' },
                    ].map((item) => (
                      <StatCard key={item.label} label={item.label} value={item.value} variant="forest" />
                    ))}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </Container>
      </Section>

      <Section id="carbon-mrv" className="border-y border-warm-200 bg-forest-950">
        <Container>
          <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-forest-800 via-forest-900 to-charcoal-900 shadow-2xl">
            <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="relative p-6 sm:p-8 lg:p-10">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(52,183,113,0.18),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.08),transparent_30%)]" />
                <div className="relative space-y-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-white/90">
                    <ShieldCheck className="h-3.5 w-3.5 text-leaf-300" />
                    Carbon & MRV explanation
                  </div>

                  <div className="space-y-4">
                    <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                      Measurement -&gt; Reporting -&gt; Verification -&gt; Potential Credit Eligibility
                    </h2>
                    <p className="max-w-2xl text-base leading-relaxed text-forest-100 sm:text-lg">
                      GreenRoots shows the full MRV lifecycle without conflating environmental estimates with issued credits. Estimated CO2e is useful for impact storytelling, but credit issuance depends on methodology, eligibility, verification and registry controls.
                    </p>
                  </div>

                  <div className="grid gap-3">
                    {WORKFLOW_STEPS.map((step, index) => (
                      <div key={step.title} className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-leaf-400/30 bg-leaf-500/15 text-leaf-300">
                          <step.icon className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">Step {index + 1}: {step.title}</p>
                          <p className="mt-1 text-sm leading-relaxed text-forest-100">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-amber-300/20 bg-amber-400/10 p-4 text-sm text-amber-50">
                    Estimated CO2e is not a carbon credit. Verified or issued credits appear only after the full MRV workflow and applicable registry rules are satisfied.
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-white/10 bg-white/5 p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-leaf-200">Carbon states</p>
                  <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-white">Separate estimates, eligibility and issuance</h3>
                </div>

                <div className="space-y-3">
                  {CARBON_STATES.map((state) => (
                    <div key={state.title} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-bold text-white">{state.title}</p>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] ${state.tone === 'leaf' ? 'bg-leaf-500/15 text-leaf-200' : 'bg-forest-500/15 text-emerald-200'}`}>
                          {state.value}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-forest-100">{state.description}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-forest-100">
                  This frontend intentionally distinguishes environmental impact from tradable carbon credit status so the product remains trustworthy and non-misleading.
                </div>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section id="testimonials" className="border-y border-warm-200 bg-warm-50/60">
        <Container>
          <SectionHeading
            category="Testimonials / Partners"
            title="Trusted by adopters, auditors and restoration partners"
            subtitle="The page uses rotating testimonials plus a partner strip to give the prototype social proof without pretending to be a finished marketplace."
            align="center"
          />

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <Card variant="elevated" padding="lg" className="h-full">
              <div className="flex gap-1 text-amber-400">
                {Array.from({ length: 5 }).map((_, index) => (
                  <span key={index}>★</span>
                ))}
              </div>
              <blockquote className="mt-5 text-lg leading-relaxed text-charcoal-800 sm:text-xl">
                “{TESTIMONIALS[activeTestimonial].quote}”
              </blockquote>
              <div className="mt-8 flex items-center gap-4">
                <img
                  src={TESTIMONIALS[activeTestimonial].avatarUrl}
                  alt={TESTIMONIALS[activeTestimonial].name}
                  className="h-14 w-14 rounded-full border-2 border-forest-200 object-cover"
                />
                <div>
                  <p className="font-bold text-charcoal-900">{TESTIMONIALS[activeTestimonial].name}</p>
                  <p className="text-sm text-charcoal-500">
                    {TESTIMONIALS[activeTestimonial].role} · {TESTIMONIALS[activeTestimonial].org}
                  </p>
                </div>
              </div>

              <div className="mt-8 flex gap-2">
                {TESTIMONIALS.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setActiveTestimonial(index)}
                    aria-label={`Testimonial ${index + 1}`}
                    className={`h-2 rounded-full transition-all ${index === activeTestimonial ? 'w-8 bg-forest-700' : 'w-2 bg-warm-300 hover:bg-warm-400'}`}
                  />
                ))}
              </div>
            </Card>

            <Card variant="elevated" padding="lg" className="h-full">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-forest-700">Partners</p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-charcoal-900">Restoration and verification network</h3>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
                {PARTNERS.map((partner) => (
                  <div key={partner.name} className="rounded-2xl border border-warm-200 bg-white p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl border border-forest-200 bg-forest-50 text-forest-700">
                      <Building2 className="h-4.5 w-4.5" />
                    </div>
                    <p className="mt-3 text-xs font-bold leading-tight text-charcoal-800">{partner.name}</p>
                    <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-charcoal-400">{partner.type}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </Container>
      </Section>

      <Section id="cta">
        <Container>
          <Card
            variant="elevated"
            padding="lg"
            className="relative overflow-hidden border-0 bg-gradient-to-br from-forest-800 via-forest-900 to-charcoal-950 text-white shadow-2xl"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(52,183,113,0.22),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.08),transparent_25%)]" />
            <div className="relative mx-auto max-w-3xl py-8 text-center sm:py-10 lg:py-14">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-leaf-200">Final CTA</p>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[rgb(219_236_227)] sm:text-4xl lg:text-5xl">
                Start with a tree, then follow its story.
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-forest-100 sm:text-lg">
                Explore tree profiles, choose a project and see how GreenRoots turns adoption into long-term environmental stewardship.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link to={ROUTES.TREES}>
                  <Button variant="secondary" size="lg" leftIcon={<Sprout className="h-5 w-5" />} rightIcon={<ArrowRight className="h-5 w-5" />}>
                    Adopt a Tree
                  </Button>
                </Link>
                <Link to={ROUTES.PROJECTS}>
                  <Button size="lg" className="border border-white/20 bg-white/10 text-white hover:bg-white/20" leftIcon={<Globe2 className="h-5 w-5" />}>
                    Explore Projects
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </Container>
      </Section>
    </div>
  );
};

export default HomePage;