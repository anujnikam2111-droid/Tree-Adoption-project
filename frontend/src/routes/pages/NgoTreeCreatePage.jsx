import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, Save } from 'lucide-react';
import { treeService } from '@/services';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';

export const NgoTreeCreatePage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState({ treeCode: '', speciesId: '', speciesName: '', plantationDate: '', location: '' });
  const [error, setError] = useState('');
  const mutation = useMutation({
    mutationFn: () => treeService.createTree({
      treeCode: form.treeCode.trim(),
      speciesId: form.speciesId.trim(),
      speciesName: form.speciesName.trim(),
      plantationDate: form.plantationDate || undefined,
      location: form.location ? { coordinates: form.location.split(',').map((value) => Number(value.trim())) } : undefined,
    }),
    onSuccess: (tree) => { showToast({ type: 'success', title: 'Tree created', message: `${tree.treeCode || tree.id} is ready for zone assignment.` }); navigate('/ngo/trees'); },
    onError: (cause) => setError(cause.message),
  });
  const update = (key) => (event) => { setForm({ ...form, [key]: event.target.value }); setError(''); };
  const submit = (event) => { event.preventDefault(); if (!form.treeCode.trim() || !form.speciesId.trim() || !form.speciesName.trim()) { setError('Tree code, species ID, and species name are required.'); return; } mutation.mutate(); };
  return <div className="mx-auto max-w-3xl space-y-6 py-6"><button type="button" onClick={() => navigate('/ngo/trees')} className="inline-flex items-center gap-2 text-sm font-bold text-forest-700"><ArrowLeft className="h-4 w-4" />Back to trees</button><header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">NGO registry</p><h1 className="mt-2 text-3xl font-extrabold">Create tree</h1><p className="mt-2 text-charcoal-600">Register a tree before assigning it to a shared monitoring zone.</p></header><Card className="p-6"><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><Input label="Tree code" value={form.treeCode} onChange={update('treeCode')} placeholder="TREE-001" /><Input label="Species ID" value={form.speciesId} onChange={update('speciesId')} placeholder="mangrove-rhizophora" /><Input label="Species name" value={form.speciesName} onChange={update('speciesName')} placeholder="Red mangrove" /><Input label="Plantation date" type="date" value={form.plantationDate} onChange={update('plantationDate')} /></div><Input label="Coordinates" value={form.location} onChange={update('location')} placeholder="longitude, latitude" hint="Optional. Example: 72.8777, 19.0760" />{error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}<div className="flex justify-end"><Button type="submit" isLoading={mutation.isPending} leftIcon={<Save className="h-4 w-4" />}>Create tree</Button></div></form></Card></div>;
};

export default NgoTreeCreatePage;
