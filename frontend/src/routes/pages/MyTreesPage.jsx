import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Filter, MapPin, Sprout } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Loading } from '@/components/feedback/Loading';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { treeService, adoptionService, monitoringService } from '@/services';
import { useQueries } from '@tanstack/react-query';

const formatDate = (dateValue) => {
  if (!dateValue) return 'Not recorded';
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime())
    ? 'Not recorded'
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85';

const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'healthy', label: 'Healthy' },
  { value: 'attention', label: 'Needs Attention' },
  { value: 'recent', label: 'Recently Updated' },
];

const resolvedTreeId = (entry) => entry.tree?.id || entry.tree?._id || entry.tree?.treeCode || entry.treeId;

export const MyTreesPage = () => {
  const [allTrees, setAllTrees] = useState([]);
  const [allSpecies, setAllSpecies] = useState([]);
  const [adoptions, setAdoptions] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      treeService.getTrees(),
      treeService.getSpecies(),
      adoptionService.getAdoptions(),
    ])
      .then(([trees, species, storedAdoptions]) => {
        if (!isMounted) return;
        setAllTrees(trees);
        setAllSpecies(species);
        setAdoptions(storedAdoptions);
      })
      .catch(() => {
        if (isMounted) setLoadError('We could not load your adopted trees. Please try again.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const speciesByIdMap = useMemo(
    () => Object.fromEntries(allSpecies.map((s) => [s.id, s])),
    [allSpecies]
  );

  const baseAdoptedTrees = useMemo(() => {
    const adoptedIds = new Set(adoptions.map(resolvedTreeId));

    return allTrees
      .filter((tree) => adoptedIds.has(tree.id))
      .map((tree) => {
        const adoptionRecord = adoptions.find((entry) => resolvedTreeId(entry) === tree.id);

        return {
          ...tree,
          species: speciesByIdMap[tree.speciesId] || null,
          speciesLabel: speciesByIdMap[tree.speciesId]?.commonName || tree.speciesName || 'Unknown species',
          adoptionRecord,
        };
      });
  }, [allTrees, adoptions, speciesByIdMap]);

  const growthQueries = useQueries({
    queries: baseAdoptedTrees.map((tree) => ({
      queryKey: ['tree-growth-updates', tree.id],
      queryFn: () => monitoringService.getTreeGrowthUpdates(tree.id),
      enabled: Boolean(tree.id),
      retry: false,
    })),
  });

  const adoptedTrees = baseAdoptedTrees.map((tree, index) => {
    const latestUpdate = growthQueries[index]?.data?.[0];

    return {
      ...tree,
      health: latestUpdate?.healthStatus || tree.health,
      currentMetrics: {
        ...tree.currentMetrics,
        heightMeters: latestUpdate?.height || tree.currentMetrics?.heightMeters,
        dbhCm: latestUpdate?.dbh || tree.currentMetrics?.dbhCm,
      },
      latestUpdate,
    };
  });

  const monitoringQueries = useQueries({
    queries: adoptedTrees.map((tree) => ({
      queryKey: ['adopter-tree-monitoring', tree.id],
      queryFn: () => monitoringService.getTreeLatest(tree.id),
      enabled: Boolean(tree.id),
    })),
  });

  const filteredTrees = useMemo(() => {
    return adoptedTrees.filter((tree) => {
      if (selectedFilter === 'healthy') return tree.health === 'healthy';
      if (selectedFilter === 'attention') return ['moderate_stress', 'diseased', 'monitoring'].includes(tree.health);
      if (selectedFilter === 'recent') {
        const latestActivityDate = tree.latestUpdate?.date || tree.adoptionRecord?.adoptedAt || tree.adoptionRecord?.createdAt;
        if (!latestActivityDate) return false;
        const daysSinceUpdate = Math.max(
          1,
          Math.floor((Date.now() - new Date(latestActivityDate).getTime()) / (1000 * 60 * 60 * 24))
        );
        return daysSinceUpdate <= 30;
      }
      return true;
    });
  }, [adoptedTrees, selectedFilter]);

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading your trees..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <EmptyState
          icon={AlertTriangle}
          title="My Trees unavailable"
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
        category="My Trees"
        title="Your adopted forest"
        subtitle="Your active GreenRoots adoptions and monitoring portfolio."
      />

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-warm-200 bg-white p-3 shadow-subtle">
        <div className="mr-1 flex items-center gap-2 text-sm font-semibold text-charcoal-700">
          <Filter className="h-4 w-4 text-forest-700" />
          Filters
        </div>
        {filterOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setSelectedFilter(option.value)}
            className={[
              'rounded-xl px-3 py-2 text-sm font-medium transition-colors',
              selectedFilter === option.value
                ? 'bg-forest-700 text-white shadow-sm'
                : 'bg-warm-100 text-charcoal-700 hover:bg-warm-200',
            ].join(' ')}
          >
            {option.label}
          </button>
        ))}
        <Link to="/trees" className="ml-auto">
          <Button variant="outline" size="sm">Browse more trees</Button>
        </Link>
      </div>

      {filteredTrees.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title={adoptedTrees.length === 0 ? 'No adopted trees yet' : 'No matching trees'}
          description={adoptedTrees.length === 0 ? 'Choose a tree from the explorer to start your adopted forest.' : 'Try a different filter or adopt more trees from the explorer.'}
          actionLabel="Browse trees"
          onAction={() => window.location.href = '/trees'}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredTrees.map((tree) => {
            const monitoring = monitoringQueries[adoptedTrees.findIndex((item) => item.id === tree.id)]?.data;
            return (
            <Card key={tree.id} variant="elevated" padding="none" className="overflow-hidden">
              <img src={tree.species?.imageUrl || FALLBACK_IMAGE} alt={tree.speciesLabel} className="h-52 w-full object-cover" />
              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest-700">{tree.id}</p>
                    <h3 className="mt-1 text-xl font-extrabold text-charcoal-900">{tree.speciesLabel}</h3>
                  </div>
                  <StatusBadge
                    status={!tree.latestUpdate ? 'no_data' : tree.health === 'healthy' ? 'healthy' : 'monitoring'}
                    label={!tree.latestUpdate ? 'No field update' : tree.health === 'healthy' ? 'Healthy' : 'Needs attention'}
                    size="sm"
                  />
                </div>

                <div className="space-y-2 text-sm text-charcoal-600">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-forest-700" />
                    <span>{tree.location || 'Location not recorded'}</span>
                  </div>
                  <p>Adopted: {formatDate(tree.adoptionRecord?.createdAt || tree.adoptionDate)}</p>
                  <p>Planted: {formatDate(tree.plantedDate)}</p>
                  <p>Monitoring zone: {monitoring?.monitoringZone?.name || monitoring?.monitoringZoneId || 'Not assigned'}</p>
                  <p>Monitoring status: <span className="font-semibold">{monitoring?.status || 'NO_DATA'}</span></p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-forest-50 p-3.5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-800">Adoption certificate</p>
                  <p className="mt-2 break-all text-sm font-bold text-charcoal-900">{tree.adoptionRecord?.certificateId || 'Pending issue'}</p>
                </div>

                <div className="flex gap-2">
                  <Link to={`/adopter/trees/${tree.id}/monitoring`} className="flex-1">
                    <Button variant="primary" size="sm" className="w-full justify-center">
                      View Monitoring
                    </Button>
                  </Link>
                  <Link to={`/certificates/${tree.adoptionRecord?.certificateId || tree.adoptionRecord?.id}`} className="flex-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-center border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
                    >
                      Certificate
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyTreesPage;
