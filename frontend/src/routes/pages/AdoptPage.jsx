import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Loader2, MapPin, Sprout, Trees } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Input } from '@/components/ui/Input';
import { Loading } from '@/components/feedback/Loading';
import { adoptionService, authService, treeService } from '@/services';
import { useToast } from '@/components/ui/Toast';

const FALLBACK_TREE_IMAGE = 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=85';

export const AdoptPage = () => {
  const { speciesId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [allTrees, setAllTrees] = useState([]);
  const [adoptions, setAdoptions] = useState([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [selectedTreeId, setSelectedTreeId] = useState('');
  const [dedication, setDedication] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastAdoption, setLastAdoption] = useState(null);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      treeService.getTrees(),
    ])
      .then(([trees]) => {
        if (!isMounted) return;
        setAllTrees(trees);
      })
      .catch(() => {
        if (isMounted) setLoadError('We could not load the adoption inventory. Please try again.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = authService.subscribe((user) => {
      if (!isMounted) return;
      setIsAuthenticated(Boolean(user));
      setAuthReady(true);
      if (!user) {
        setAdoptions([]);
        return;
      }
      adoptionService.getAdoptions()
        .then((storedAdoptions) => { if (isMounted) setAdoptions(storedAdoptions); })
        .catch(() => { if (isMounted) setAdoptions([]); });
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const adoptedTreeIds = useMemo(() => new Set(adoptions.map((adoption) => adoption.treeId)), [adoptions]);
  const availableTrees = useMemo(
    () => allTrees.filter((tree) => tree.adoptionStatus === 'available' && !adoptedTreeIds.has(tree.id) && (!speciesId || tree.speciesId === speciesId)),
    [adoptedTreeIds, allTrees, speciesId]
  );
  const selectedTree = availableTrees.find((tree) => tree.id === selectedTreeId) || availableTrees[0];

  const submitAdoption = async (event) => {
    event.preventDefault();
    setError('');
    if (!isAuthenticated) {
      setError('Please sign in to complete your adoption.');
      navigate('/login');
      return;
    }
    if (!selectedTree) {
      setError('No available trees match this selection.');
      return;
    }

    setIsSubmitting(true);
    try {
      const adoption = await adoptionService.adopt(selectedTree, null, dedication);
      setAdoptions((current) => [...current, adoption]);
      setLastAdoption(adoption);
      setSelectedTreeId('');
      setDedication('');
      showToast({ type: 'success', title: 'Adoption confirmed', message: 'Your tree is now available in My Trees.' });
    } catch (submissionError) {
      setError(submissionError.message || 'We could not save this adoption. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading || !authReady) {
    return <Loading variant="pulse-tree" size="lg" text="Loading adoption options..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <EmptyState
          icon={AlertTriangle}
          title="Adoption options unavailable"
          description={loadError}
          actionLabel="Try again"
          onAction={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-6">
      <header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Adoption engine</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Adopt a tree</h1><p className="mt-2 max-w-2xl text-base text-charcoal-600">Choose an available tree and add it to your GreenRoots portfolio.</p></header>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card variant="elevated" padding="none" className="overflow-hidden">
          {selectedTree ? <><img src={FALLBACK_TREE_IMAGE} alt={selectedTree.speciesName || 'Tree'} className="h-64 w-full object-cover sm:h-80" /><div className="space-y-4 p-5 md:p-6"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-forest-700">{selectedTree.treeCode || selectedTree.id}</p><h2 className="mt-2 text-2xl font-extrabold text-charcoal-900">{selectedTree.speciesName || 'Tree'}</h2></div><div className="flex items-start gap-2 text-sm text-charcoal-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />{selectedTree.location || 'Location not recorded'}</div><div className="grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl border border-warm-200 bg-warm-50 p-3"><p className="text-xs text-charcoal-500">Current height</p><p className="mt-1 font-bold text-charcoal-900">{selectedTree.currentMetrics?.heightMeters != null ? `${selectedTree.currentMetrics.heightMeters} m` : 'Not recorded'}</p></div><div className="rounded-xl border border-warm-200 bg-warm-50 p-3"><p className="text-xs text-charcoal-500">Estimated CO₂e</p><p className="mt-1 font-bold text-forest-800">{selectedTree.currentMetrics?.carbonSequesteredKg != null ? `${selectedTree.currentMetrics.carbonSequesteredKg} kg` : 'Not recorded'}</p></div></div></div></> : <div className="p-8 text-center"><Sprout className="mx-auto h-10 w-10 text-forest-700" /><h2 className="mt-4 text-xl font-bold text-charcoal-900">No available trees found</h2><p className="mt-2 text-sm text-charcoal-600">Return to the tree explorer and choose another species or project.</p><Button className="mt-5" variant="outline" onClick={() => navigate('/trees')}>Browse trees</Button></div>}
        </Card>
        <Card variant="elevated" className="p-5 md:p-6"><div className="flex items-center gap-2"><Trees className="h-5 w-5 text-forest-700" /><h2 className="text-xl font-extrabold text-charcoal-900">Confirm adoption</h2></div><p className="mt-2 text-sm leading-relaxed text-charcoal-600">This creates an adoption record and adds the tree to your My Trees portfolio.</p>{isAuthenticated ? <form onSubmit={submitAdoption} className="mt-6 space-y-4">{lastAdoption ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"><span className="font-semibold">Adoption confirmed.</span> <Link to="/my-trees" className="font-bold underline">View My Trees</Link> or choose another available tree below.</div> : null}<label className="block text-sm font-semibold text-charcoal-700">Tree selection<span className="ml-2 text-xs font-medium text-charcoal-500">{availableTrees.length} available</span><select value={selectedTree?.id || ''} onChange={(event) => setSelectedTreeId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-warm-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20">{availableTrees.map((tree) => <option key={tree.id} value={tree.id}>{[tree.treeCode || tree.id, tree.speciesName, tree.location].filter(Boolean).join(' · ')}</option>)}</select></label><Input label="Dedication (optional)" placeholder="Add a note for your tree" value={dedication} onChange={(event) => setDedication(event.target.value)} />{error && <p className="text-sm font-semibold text-red-600">{error}</p>}<Button type="submit" className="w-full justify-center" disabled={!selectedTree || isSubmitting} rightIcon={isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}>{isSubmitting ? 'Saving adoption...' : 'Adopt this tree'}</Button></form> : <div className="mt-6 space-y-4"><p className="text-sm leading-relaxed text-charcoal-600">Sign in to choose a tree and complete your adoption. You can browse the available trees as a guest.</p><Link to="/login"><Button className="w-full justify-center" rightIcon={<ArrowRight className="h-4 w-4" />}>Sign in to adopt</Button></Link></div>}<div className="mt-5 flex items-center gap-2 text-xs text-charcoal-500"><CheckCircle2 className="h-4 w-4 text-emerald-600" />{isAuthenticated ? 'Stored securely in your account' : error || 'Authentication required to adopt'}</div></Card>
      </div>
    </div>
  );
};

export default AdoptPage;
