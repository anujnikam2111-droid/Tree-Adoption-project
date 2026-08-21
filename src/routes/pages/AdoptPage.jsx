import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, Sprout, Trees } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { mockSpecies, mockTrees } from '@/mock';
import { addPrototypeAdoption } from '@/utils/adoptionStorage';
import { useToast } from '@/components/ui/Toast';

export const AdoptPage = () => {
  const { speciesId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [selectedTreeId, setSelectedTreeId] = useState('');
  const [name, setName] = useState('');
  const [dedication, setDedication] = useState('');
  const [error, setError] = useState('');

  const availableTrees = useMemo(() => mockTrees.filter((tree) => tree.adoptionStatus === 'available' && (!speciesId || tree.speciesId === speciesId)), [speciesId]);
  const selectedTree = availableTrees.find((tree) => tree.id === selectedTreeId) || availableTrees[0];
  const selectedSpecies = mockSpecies.find((species) => species.id === selectedTree?.speciesId);

  const submitAdoption = (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Enter your name to create the prototype adoption record.');
      return;
    }
    if (!selectedTree) {
      setError('No available trees match this selection.');
      return;
    }
    addPrototypeAdoption(selectedTree, selectedSpecies, dedication);
    showToast({ type: 'success', title: 'Prototype adoption saved', message: 'Your tree is now available in My Trees. No payment or credit was processed.' });
    navigate('/my-trees');
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-6">
      <header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Adoption engine</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Adopt a tree</h1><p className="mt-2 max-w-2xl text-base text-charcoal-600">Choose an available tree and create a local prototype adoption record.</p></header>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card variant="elevated" padding="none" className="overflow-hidden">
          {selectedTree ? <><img src={selectedSpecies?.imageUrl} alt={selectedSpecies?.commonName || 'Tree'} className="h-64 w-full object-cover sm:h-80" /><div className="space-y-4 p-5 md:p-6"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-forest-700">{selectedTree.id}</p><h2 className="mt-2 text-2xl font-extrabold text-charcoal-900">{selectedSpecies?.commonName || selectedTree.speciesName}</h2><p className="mt-1 italic text-charcoal-500">{selectedSpecies?.scientificName}</p></div><div className="flex items-start gap-2 text-sm text-charcoal-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />{selectedTree.location}</div><div className="grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl border border-warm-200 bg-warm-50 p-3"><p className="text-xs text-charcoal-500">Current height</p><p className="mt-1 font-bold text-charcoal-900">{selectedTree.currentMetrics?.heightMeters} m</p></div><div className="rounded-xl border border-warm-200 bg-warm-50 p-3"><p className="text-xs text-charcoal-500">Estimated CO₂e</p><p className="mt-1 font-bold text-forest-800">{selectedTree.currentMetrics?.carbonSequesteredKg} kg</p></div></div></div></> : <div className="p-8 text-center"><Sprout className="mx-auto h-10 w-10 text-forest-700" /><h2 className="mt-4 text-xl font-bold text-charcoal-900">No available trees found</h2><p className="mt-2 text-sm text-charcoal-600">Return to the tree explorer and choose another species or project.</p><Button className="mt-5" variant="outline" onClick={() => navigate('/trees')}>Browse trees</Button></div>}
        </Card>
        <Card variant="elevated" className="p-5 md:p-6"><div className="flex items-center gap-2"><Trees className="h-5 w-5 text-forest-700" /><h2 className="text-xl font-extrabold text-charcoal-900">Confirm adoption</h2></div><p className="mt-2 text-sm leading-relaxed text-charcoal-600">This creates a local demo certificate and adds the tree to your My Trees portfolio.</p><form onSubmit={submitAdoption} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-charcoal-700">Tree selection<select value={selectedTree?.id || ''} onChange={(event) => setSelectedTreeId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-warm-300 bg-white px-3.5 py-2.5 text-sm text-charcoal-900 focus:border-forest-600 focus:outline-none focus:ring-2 focus:ring-forest-600/20">{availableTrees.map((tree) => <option key={tree.id} value={tree.id}>{tree.id} · {tree.location}</option>)}</select></label><Input label="Your name" placeholder="Enter your name" value={name} onChange={(event) => { setName(event.target.value); setError(''); }} error={error} /><Input label="Dedication (optional)" placeholder="Add a note for your tree" value={dedication} onChange={(event) => setDedication(event.target.value)} /><div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">Prototype only: no payment, real transaction, carbon credit, or registry certificate is created.</div><Button type="submit" className="w-full justify-center" disabled={!selectedTree} rightIcon={<ArrowRight className="h-4 w-4" />}>Create prototype adoption</Button></form><div className="mt-5 flex items-center gap-2 text-xs text-charcoal-500"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Saved locally in this browser</div></Card>
      </div>
    </div>
  );
};

export default AdoptPage;
