import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Filter,
  MapPin,
  RotateCcw,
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
import { EmptyState } from '@/components/feedback/EmptyState';
import { Loading } from '@/components/feedback/Loading';
import { treeService, projectService } from '@/services';

const healthLabels = {
  healthy: 'Healthy',
  moderate_stress: 'Moderate stress',
  monitoring: 'Monitoring',
  diseased: 'Attention needed',
  unknown: 'Not recorded',
};

const adoptionLabels = {
  available: 'Available',
  adopted: 'Adopted',
  reserved: 'Reserved',
};

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85';

const formatDate = (value) => {
  if (!value) return 'Date not recorded';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date not recorded'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const metricValue = (value, suffix) => (value === null || value === undefined ? '—' : `${value} ${suffix}`);

const PAGE_SIZE = 6;

export const TreesPage = () => {
  const [allTrees, setAllTrees] = useState([]);
  const [allSpecies, setAllSpecies] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [healthFilter, setHealthFilter] = useState('all');
  const [adoptionFilter, setAdoptionFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadExplorerData = async () => {
      setIsLoading(true);
      setLoadError('');

      try {
        const [trees, species, projects] = await Promise.all([
          treeService.getTrees(),
          treeService.getSpecies(),
          projectService.getProjects(),
        ]);

        if (isMounted) {
          setAllTrees(trees);
          setAllSpecies(species);
          setAllProjects(projects);
        }
      } catch (error) {
        if (isMounted) {
          setLoadError('We could not load the tree inventory. Please try again.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadExplorerData();

    return () => {
      isMounted = false;
    };
  }, []);

  const speciesByIdMap = useMemo(
    () => Object.fromEntries(allSpecies.map((s) => [s.id, s])),
    [allSpecies]
  );
  const projectByIdMap = useMemo(
    () => Object.fromEntries(allProjects.map((p) => [p.id, p])),
    [allProjects]
  );

  const treeStats = useMemo(() => [
    { label: 'Tree profiles', value: allTrees.length, icon: Trees, variant: 'forest', subtext: 'Registered restoration trees' },
    { label: 'Available to adopt', value: allTrees.filter((tree) => tree.adoptionStatus === 'available').length, icon: TrendingUp, variant: 'leaf', subtext: 'Open adoption inventory' },
    { label: 'Shared-zone monitored', value: allTrees.filter((tree) => tree.monitoringZoneId).length, icon: ShieldCheck, variant: 'forest', subtext: 'Trees linked to a monitoring zone' },
  ], [allTrees]);

  const treeCards = useMemo(
    () =>
      allTrees.map((tree) => {
        const species = speciesByIdMap[tree.speciesId];
        const projectName = tree.projectName || projectByIdMap[tree.projectId]?.name || null;
        return {
          ...tree,
          species: species || null,
          speciesLabel: species?.commonName || tree.speciesName || 'Unknown species',
          projectKey: projectName || (tree.monitoringZoneId ? 'shared-zone' : 'unassigned'),
          projectLabel: projectName || (tree.monitoringZoneId ? 'Shared monitoring zone' : 'Unassigned project'),
          locationLabel: tree.location || 'Location not recorded',
        };
      }),
    [allTrees, speciesByIdMap, projectByIdMap]
  );

  const speciesOptions = useMemo(
    () => [
      { value: 'all', label: 'All species' },
      ...Array.from(new Set(treeCards.map((tree) => tree.speciesId))).map((speciesId) => ({
        value: speciesId,
        label: speciesByIdMap[speciesId]?.commonName || treeCards.find((tree) => tree.speciesId === speciesId)?.speciesName || speciesId,
      })),
    ],
    [treeCards, speciesByIdMap]
  );

  const locationOptions = useMemo(
    () => [
      { value: 'all', label: 'All locations' },
      ...Array.from(new Set(treeCards.map((tree) => tree.locationLabel))).map((location) => ({
        value: location,
        label: location,
      })),
    ],
    [treeCards]
  );

  const projectOptions = useMemo(
    () => [
      { value: 'all', label: 'All projects' },
      ...Array.from(new Set(treeCards.map((tree) => tree.projectKey))).map((projectKey) => ({
        value: projectKey,
        label: treeCards.find((tree) => tree.projectKey === projectKey)?.projectLabel || projectKey,
      })),
    ],
    [treeCards]
  );

  const filteredTrees = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matches = treeCards.filter((tree) => {
      const searchableText = [
        tree.id,
        tree.speciesName,
        tree.species?.commonName,
        tree.species?.scientificName,
        tree.location,
        tree.projectName,
        tree.project?.name,
        tree.project?.region,
        tree.project?.country,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const queryMatch = !normalizedQuery || searchableText.includes(normalizedQuery);
      const speciesMatch = speciesFilter === 'all' || tree.speciesId === speciesFilter;
      const locationMatch = locationFilter === 'all' || tree.locationLabel === locationFilter;
      const healthMatch = healthFilter === 'all' || tree.health === healthFilter;
      const adoptionMatch = adoptionFilter === 'all' || tree.adoptionStatus === adoptionFilter;
      const projectMatch = projectFilter === 'all' || tree.projectKey === projectFilter;

      return queryMatch && speciesMatch && locationMatch && healthMatch && adoptionMatch && projectMatch;
    });

    const sorted = [...matches];

    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.plantedDate) - new Date(b.plantedDate);
        case 'most-impactful':
          return (b.currentMetrics?.carbonSequesteredKg || 0) - (a.currentMetrics?.carbonSequesteredKg || 0);
        case 'newest':
        default:
          return new Date(b.plantedDate) - new Date(a.plantedDate);
      }
    });

    return sorted;
  }, [adoptionFilter, healthFilter, locationFilter, projectFilter, searchQuery, sortBy, speciesFilter, treeCards]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [adoptionFilter, healthFilter, locationFilter, projectFilter, searchQuery, sortBy, speciesFilter]);

  const visibleTrees = filteredTrees.slice(0, visibleCount);
  const hasMoreTrees = visibleCount < filteredTrees.length;

  const resetFilters = () => {
    setSearchQuery('');
    setSpeciesFilter('all');
    setLocationFilter('all');
    setHealthFilter('all');
    setAdoptionFilter('all');
    setProjectFilter('all');
    setSortBy('newest');
  };

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading the tree inventory..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <EmptyState
          icon={AlertTriangle}
          title="Tree inventory unavailable"
          description={loadError}
          actionLabel="Try again"
          onAction={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 py-6">
      <SectionHeading
        category="Tree Explorer"
        title="Find a Tree to Adopt"
        subtitle="Browse available species, compare restoration sites, and choose a tree profile that matches your impact goals."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {treeStats.map((stat) => (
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
        <EmptyState
          icon={Sprout}
          title="No trees match your filters"
          description="Try broadening your search or resetting a filter to view more trees."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleTrees.map((tree) => (
            <Card key={tree.id} variant="elevated" padding="none" className="overflow-hidden">
              <div className="relative">
                <img
                  src={tree.species?.imageUrl || FALLBACK_IMAGE}
                  alt={tree.speciesLabel}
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
                  <h3 className="text-xl font-extrabold text-charcoal-900">{tree.speciesLabel}</h3>
                  {tree.species?.scientificName && (
                    <p className="text-sm italic text-charcoal-500">{tree.species.scientificName}</p>
                  )}
                </div>

                <div className="space-y-2 text-sm text-charcoal-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
                    <span>{tree.locationLabel}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-forest-700" />
                    <span>Planted {formatDate(tree.plantedDate)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-warm-200 bg-warm-50 p-2.5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Height</p>
                    <p className="mt-1 font-bold text-charcoal-900">{metricValue(tree.currentMetrics?.heightMeters, 'm')}</p>
                  </div>
                  <div className="rounded-xl border border-warm-200 bg-warm-50 p-2.5">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">CO₂e</p>
                    <p className="mt-1 font-bold text-forest-800">{metricValue(tree.currentMetrics?.carbonSequesteredKg, 'kg')}</p>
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
                    {tree.adoptionStatus === 'adopted'
                      ? (tree.adopterName || 'Adopted')
                      : (adoptionLabels[tree.adoptionStatus] || 'Available for adoption')}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-warm-200 bg-warm-50 px-2.5 py-1 text-[11px] font-semibold text-charcoal-700">
                    {tree.projectLabel}
                  </span>
                  {tree.monitoringZoneId && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-leaf-200 bg-leaf-50 px-2.5 py-1 text-[11px] font-semibold text-leaf-800">
                      Shared-zone monitored
                    </span>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <Link to={`/tree/${tree.id}`} className="flex-1">
                    <Button variant="primary" size="sm" className="w-full justify-center" rightIcon={<ArrowRight className="h-4 w-4" />}>
                      View Details
                    </Button>
                  </Link>
                  {tree.adoptionStatus === 'available' && (
                    <Link to={`/adopt/${tree.speciesId}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full justify-center">
                        Adopt
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          ))}
          </div>

          {hasMoreTrees && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Load more trees ({filteredTrees.length - visibleCount} remaining)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TreesPage;