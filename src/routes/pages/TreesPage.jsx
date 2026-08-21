import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Filter,
  MapPin,
  Search,
  ShieldCheck,
  Sprout,
  Trees,
  TrendingUp,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockProjects, mockSpecies, mockTrees } from '@/mock';

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));
const projectById = Object.fromEntries(mockProjects.map((project) => [project.id, project]));

const healthLabels = {
  healthy: 'Healthy',
  moderate_stress: 'Moderate stress',
  monitoring: 'Monitoring',
  diseased: 'Attention needed',
};

const adoptionLabels = {
  available: 'Available',
  adopted: 'Adopted',
  reserved: 'Reserved',
};

const TREE_STATS = [
  { label: 'Tree profiles', value: mockTrees.length, icon: Trees, variant: 'forest', subtext: 'Across active projects' },
  { label: 'Avg. impact', value: '76 kg', icon: TrendingUp, variant: 'leaf', subtext: 'Estimated CO₂e per tree' },
  { label: 'Verified health', value: '92%', icon: ShieldCheck, variant: 'forest', subtext: 'Trees in monitored condition' },
];

export const TreesPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [healthFilter, setHealthFilter] = useState('all');
  const [adoptionFilter, setAdoptionFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const treeCards = useMemo(
    () =>
      mockTrees.map((tree) => ({
        ...tree,
        species: speciesById[tree.speciesId],
        project: projectById[tree.projectId],
        locationLabel: tree.location || `${tree.projectName}, ${tree.projectId}`,
      })),
    []
  );

  const speciesOptions = useMemo(
    () => [
      { value: 'all', label: 'All species' },
      ...Array.from(new Set(treeCards.map((tree) => tree.speciesId))).map((speciesId) => ({
        value: speciesId,
        label: speciesById[speciesId]?.commonName || speciesId,
      })),
    ],
    [treeCards]
  );

  const locationOptions = useMemo(
    () => [
      { value: 'all', label: 'All locations' },
      ...Array.from(new Set(treeCards.map((tree) => tree.location))).map((location) => ({
        value: location,
        label: location,
      })),
    ],
    [treeCards]
  );

  const projectOptions = useMemo(
    () => [
      { value: 'all', label: 'All projects' },
      ...Array.from(new Set(treeCards.map((tree) => tree.projectId))).map((projectId) => ({
        value: projectId,
        label: projectById[projectId]?.name || projectId,
      })),
    ],
    [treeCards]
  );

  const filteredTrees = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matches = treeCards.filter((tree) => {
      const searchableText = [
        tree.species?.commonName,
        tree.species?.scientificName,
        tree.location,
        tree.project?.name,
        tree.project?.region,
        tree.project?.country,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const queryMatch = !normalizedQuery || searchableText.includes(normalizedQuery);
      const speciesMatch = speciesFilter === 'all' || tree.speciesId === speciesFilter;
      const locationMatch = locationFilter === 'all' || tree.location === locationFilter;
      const healthMatch = healthFilter === 'all' || tree.health === healthFilter;
      const adoptionMatch = adoptionFilter === 'all' || tree.adoptionStatus === adoptionFilter;
      const projectMatch = projectFilter === 'all' || tree.projectId === projectFilter;

      return queryMatch && speciesMatch && locationMatch && healthMatch && adoptionMatch && projectMatch;
    });

    const sorted = [...matches];

    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.plantedDate) - new Date(b.plantedDate);
        case 'most-impactful':
          return b.currentMetrics.carbonSequesteredKg - a.currentMetrics.carbonSequesteredKg;
        case 'newest':
        default:
          return new Date(b.plantedDate) - new Date(a.plantedDate);
      }
    });

    return sorted;
  }, [adoptionFilter, healthFilter, locationFilter, projectFilter, searchQuery, sortBy, speciesFilter, treeCards]);

  return (
    <div className="space-y-8 py-6">
      <SectionHeading
        category="Tree Explorer"
        title="Find a Tree to Adopt"
        subtitle="Browse available species, compare restoration sites, and choose a tree profile that matches your impact goals."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {TREE_STATS.map((stat) => (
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

      <Card variant="elevated" className="p-4 md:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-charcoal-600">
            <Filter className="h-4 w-4 text-forest-700" />
            Search and filter trees
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
            <Input
              label="Search by species or location"
              placeholder="Search species, region, project..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />

            <Select
              label="Sort by"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              options={[
                { value: 'newest', label: 'Newest' },
                { value: 'oldest', label: 'Oldest' },
                { value: 'most-impactful', label: 'Most impactful' },
              ]}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <Select
              label="Species"
              value={speciesFilter}
              onChange={(event) => setSpeciesFilter(event.target.value)}
              options={speciesOptions}
            />
            <Select
              label="Location"
              value={locationFilter}
              onChange={(event) => setLocationFilter(event.target.value)}
              options={locationOptions}
            />
            <Select
              label="Health"
              value={healthFilter}
              onChange={(event) => setHealthFilter(event.target.value)}
              options={[
                { value: 'all', label: 'All health' },
                ...Object.entries(healthLabels).map(([value, label]) => ({ value, label })),
              ]}
            />
            <Select
              label="Adoption status"
              value={adoptionFilter}
              onChange={(event) => setAdoptionFilter(event.target.value)}
              options={[
                { value: 'all', label: 'All status' },
                ...Object.entries(adoptionLabels).map(([value, label]) => ({ value, label })),
              ]}
            />
            <Select
              label="Project"
              value={projectFilter}
              onChange={(event) => setProjectFilter(event.target.value)}
              options={projectOptions}
            />
          </div>
        </div>
      </Card>

      {filteredTrees.length === 0 ? (
        <Card variant="warm" className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest-100 text-forest-700">
            <Sprout className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-charcoal-900">No trees match your filters</h3>
          <p className="mt-2 text-sm text-charcoal-600">Try broadening your search or resetting a filter to view more trees.</p>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredTrees.map((tree) => (
            <Card key={tree.id} variant="elevated" padding="none" className="overflow-hidden">
              <div className="relative">
                <img
                  src={tree.species?.imageUrl}
                  alt={tree.species?.commonName}
                  className="h-56 w-full object-cover"
                />
                <div className="absolute left-4 top-4">
                  <StatusBadge status={tree.health} label={healthLabels[tree.health] || tree.health} size="sm" />
                </div>
                <div className="absolute right-4 top-4">
                  <StatusBadge status={tree.adoptionStatus === 'available' ? 'healthy' : 'monitoring'} label={adoptionLabels[tree.adoptionStatus] || tree.adoptionStatus} size="sm" />
                </div>
              </div>

              <div className="space-y-4 p-5">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-forest-700">{tree.id}</p>
                  <h3 className="text-xl font-extrabold text-charcoal-900">{tree.species?.commonName}</h3>
                  <p className="text-sm italic text-charcoal-500">{tree.species?.scientificName}</p>
                </div>

                <div className="space-y-2 text-sm text-charcoal-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    <span>{tree.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-forest-700" />
                    <span>Planted {new Date(tree.plantedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-warm-200 bg-warm-50 p-2.5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Height</p>
                    <p className="mt-1 font-bold text-charcoal-900">{tree.currentMetrics.heightMeters} m</p>
                  </div>
                  <div className="rounded-xl border border-warm-200 bg-warm-50 p-2.5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">CO₂e</p>
                    <p className="mt-1 font-bold text-forest-800">{tree.currentMetrics.carbonSequesteredKg} kg</p>
                  </div>
                  <div className="rounded-xl border border-warm-200 bg-warm-50 p-2.5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Health</p>
                    <p className="mt-1 font-bold text-charcoal-900">{healthLabels[tree.health] || tree.health}</p>
                  </div>
                  <div className="rounded-xl border border-warm-200 bg-warm-50 p-2.5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Status</p>
                    <p className="mt-1 font-bold text-charcoal-900">{adoptionLabels[tree.adoptionStatus] || tree.adoptionStatus}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-full border border-forest-200 bg-forest-50 px-2.5 py-1 text-[11px] font-semibold text-forest-700">
                    <User className="h-3 w-3" />
                    {tree.adopterName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-warm-200 bg-warm-50 px-2.5 py-1 text-[11px] font-semibold text-charcoal-700">
                    {tree.project?.name}
                  </span>
                </div>

                <div className="flex gap-2 pt-1">
                  <Link to={`/tree/${tree.id}`} className="flex-1">
                    <Button variant="primary" size="sm" className="w-full justify-center" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      View Details
                    </Button>
                  </Link>
                  <Link to={`/adopt/${tree.speciesId}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full justify-center">
                      Adopt
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default TreesPage;