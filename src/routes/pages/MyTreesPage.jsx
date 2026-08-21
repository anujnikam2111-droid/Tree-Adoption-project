import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Filter, MapPin, Sprout, Trees } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockSpecies, mockTrees } from '@/mock';
import { loadPrototypeAdoptions } from '@/utils/adoptionStorage';

const speciesById = Object.fromEntries(mockSpecies.map((species) => [species.id, species]));

const formatDate = (dateValue) =>
  new Date(dateValue).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

const filterOptions = [
  { value: 'all', label: 'All' },
  { value: 'healthy', label: 'Healthy' },
  { value: 'attention', label: 'Needs Attention' },
  { value: 'recent', label: 'Recently Updated' },
];

export const MyTreesPage = () => {
  const [adoptions, setAdoptions] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('all');

  useEffect(() => {
    setAdoptions(loadPrototypeAdoptions());
  }, []);

  const adoptedTrees = useMemo(() => {
    const adoptedIds = new Set(adoptions.map((entry) => entry.treeId));

    return mockTrees
      .filter((tree) => adoptedIds.has(tree.id))
      .map((tree) => ({
        ...tree,
        species: speciesById[tree.speciesId],
        adoptionRecord: adoptions.find((entry) => entry.treeId === tree.id),
      }));
  }, [adoptions]);

  const filteredTrees = useMemo(() => {
    return adoptedTrees.filter((tree) => {
      if (selectedFilter === 'healthy') return tree.health === 'healthy';
      if (selectedFilter === 'attention') return ['moderate_stress', 'diseased', 'monitoring'].includes(tree.health);
      if (selectedFilter === 'recent') {
        const daysSinceUpdate = Math.max(
          1,
          Math.floor((Date.now() - new Date(tree.adoptionDate).getTime()) / (1000 * 60 * 60 * 24))
        );
        return daysSinceUpdate <= 30;
      }
      return true;
    });
  }, [adoptedTrees, selectedFilter]);

  return (
    <div className="space-y-8 py-6">
      <SectionHeading
        category="My Trees"
        title="Your prototype forest"
        subtitle="This demo portfolio reflects prototype adoption state saved in local storage. No payment or carbon credit issuance is being processed."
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
      </div>

      {filteredTrees.length === 0 ? (
        <Card variant="warm" className="p-8 text-center">
          <Sprout className="mx-auto h-11 w-11 text-forest-700" />
          <h3 className="mt-4 text-2xl font-extrabold text-charcoal-900">No matching trees</h3>
          <p className="mt-2 text-sm text-charcoal-600">
            Try a different filter or adopt more trees from the explorer.
          </p>
          <Link to="/trees" className="mt-5 inline-block">
            <Button variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Browse trees
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredTrees.map((tree) => (
            <Card key={tree.id} variant="elevated" padding="none" className="overflow-hidden">
              <img src={tree.species?.imageUrl} alt={tree.species?.commonName} className="h-52 w-full object-cover" />
              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest-700">{tree.id}</p>
                    <h3 className="mt-1 text-xl font-extrabold text-charcoal-900">{tree.species?.commonName}</h3>
                  </div>
                  <StatusBadge status={tree.health === 'healthy' ? 'healthy' : 'monitoring'} label={tree.health === 'healthy' ? 'Healthy' : 'Needs attention'} size="sm" />
                </div>

                <div className="space-y-2 text-sm text-charcoal-600">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-forest-700" />
                    <span>{tree.location}</span>
                  </div>
                  <p>Planted: {formatDate(tree.plantedDate)}</p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-forest-50 p-3.5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-800">Prototype certificate</p>
                  <p className="mt-2 break-all text-sm font-bold text-charcoal-900">{tree.adoptionRecord?.certificateId}</p>
                </div>

                <div className="flex gap-2">
                  <Link to={`/my-trees/${tree.id}`} className="flex-1">
                    <Button variant="primary" size="sm" className="w-full justify-center">
                      View tree
                    </Button>
                  </Link>
                  <Link to={`/certificates/${tree.adoptionRecord?.certificateId}`} className="flex-1">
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
          ))}
        </div>
      )}
    </div>
  );
};

export default MyTreesPage;
