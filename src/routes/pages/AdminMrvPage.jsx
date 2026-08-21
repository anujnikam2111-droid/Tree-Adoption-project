import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  FileCheck2,
  FolderOpen,
  Gauge,
  Image,
  MapPin,
  Ruler,
  ShieldAlert,
  TreePine,
  X,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';

const statuses = ['Pending Verification', 'Under Review', 'Verified', 'Rejected'];

const initialRecords = [
  {
    id: 'MRV-2024-001', project: 'Sundarbans Blue Carbon Initiative', treeCount: 320, measurementDate: '2024-08-18', estimatedCarbon: 42.8, submittedBy: 'Arjun Das', status: 'Pending Verification', evidence: 'Field packet · 12 files',
    measurements: [{ label: 'Average height', value: '2.85 m' }, { label: 'Average DBH', value: '5.9 cm' }, { label: 'Canopy cover', value: '4.1 m²' }, { label: 'NDVI vigor', value: '0.92' }],
    photos: ['https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=500&q=80', 'https://images.unsplash.com/photo-1596701062351-8c2c14d1fdd0?auto=format&fit=crop&w=500&q=80'], gps: '21.9497° N, 89.1833° E', growth: 'Height +18.4% since previous survey', calculation: '320 trees × 0.134 tCO₂e modeled average = 42.8 tCO₂e', audit: [{ date: '2024-08-18', event: 'Submitted for verification', actor: 'Arjun Das' }],
  },
  {
    id: 'MRV-2024-002', project: 'Western Ghats Biodiversity Corridors', treeCount: 540, measurementDate: '2024-08-16', estimatedCarbon: 76.4, submittedBy: 'Sahyadri Field Team', status: 'Under Review', evidence: 'Field packet · 18 files',
    measurements: [{ label: 'Average height', value: '4.2 m' }, { label: 'Average DBH', value: '9.2 cm' }, { label: 'Canopy cover', value: '6.8 m²' }, { label: 'NDVI vigor', value: '0.89' }],
    photos: ['https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=500&q=80', 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=500&q=80'], gps: '14.1524° N, 75.3489° E', growth: 'Height +12.1% since previous survey', calculation: '540 trees × 0.141 tCO₂e modeled average = 76.4 tCO₂e', audit: [{ date: '2024-08-16', event: 'Submitted for verification', actor: 'Sahyadri Field Team' }, { date: '2024-08-17', event: 'Review started', actor: 'Dr. Evelyn Vance' }],
  },
  {
    id: 'MRV-2024-003', project: 'Aravalli Green Wall Agroforestry', treeCount: 410, measurementDate: '2024-08-10', estimatedCarbon: 51.2, submittedBy: 'Desert Bloom Cooperative', status: 'Verified', evidence: 'Field packet · 15 files',
    measurements: [{ label: 'Average height', value: '2.5 m' }, { label: 'Average DBH', value: '4.6 cm' }, { label: 'Canopy cover', value: '2.9 m²' }, { label: 'NDVI vigor', value: '0.78' }],
    photos: ['https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=500&q=80', 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?auto=format&fit=crop&w=500&q=80'], gps: '27.5529° N, 76.6346° E', growth: 'Height +9.8% since previous survey', calculation: '410 trees × 0.125 tCO₂e modeled average = 51.2 tCO₂e', audit: [{ date: '2024-08-10', event: 'Submitted for verification', actor: 'Desert Bloom Cooperative' }, { date: '2024-08-12', event: 'Verified and signed', actor: 'Dr. Evelyn Vance' }],
  },
  {
    id: 'MRV-2024-004', project: 'Community Forest Project', treeCount: 185, measurementDate: '2024-08-04', estimatedCarbon: 21.8, submittedBy: 'Community Forest Team', status: 'Rejected', evidence: 'Field packet · 7 files',
    measurements: [{ label: 'Average height', value: '1.8 m' }, { label: 'Average DBH', value: '3.1 cm' }, { label: 'Canopy cover', value: '1.7 m²' }, { label: 'NDVI vigor', value: '0.52' }],
    photos: ['https://images.unsplash.com/photo-1511497584788-87676104235f?auto=format&fit=crop&w=500&q=80'], gps: '26.9124° N, 75.7873° E', growth: 'Height -2.4% since previous survey', calculation: '185 trees × 0.118 tCO₂e modeled average = 21.8 tCO₂e', audit: [{ date: '2024-08-04', event: 'Submitted for verification', actor: 'Community Forest Team' }, { date: '2024-08-06', event: 'Rejected: insufficient GPS precision', actor: 'Dr. Evelyn Vance' }],
  },
];

const statusStyle = {
  'Pending Verification': 'border-amber-200 bg-amber-50 text-amber-800',
  'Under Review': 'border-sky-200 bg-sky-50 text-sky-800',
  Verified: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Rejected: 'border-red-200 bg-red-50 text-red-800',
};

const StatusPill = ({ status }) => <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle[status]}`}>{status}</span>;

const ReviewModal = ({ record, onClose, onApprove, onReject }) => {
  if (!record) return null;
  return (
    <Modal isOpen={Boolean(record)} onClose={onClose} title={`Review ${record.id}`} description="MRV evidence packet · Frontend prototype" maxWidth="4xl">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-warm-200 bg-warm-50 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold text-charcoal-900">{record.project}</p><p className="mt-1 text-sm text-charcoal-600">Submitted by {record.submittedBy} · {record.measurementDate}</p></div><StatusPill status={record.status} /></div>

        <section><div className="mb-3 flex items-center gap-2"><Ruler className="h-4 w-4 text-red-700" /><h3 className="font-bold text-charcoal-900">Tree measurements</h3></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{record.measurements.map((item) => <div key={item.label} className="rounded-xl border border-warm-200 bg-white p-3"><p className="text-xs text-charcoal-500">{item.label}</p><p className="mt-1 font-bold text-charcoal-900">{item.value}</p></div>)}</div></section>

        <div className="grid gap-6 lg:grid-cols-2"><section><div className="mb-3 flex items-center gap-2"><Image className="h-4 w-4 text-red-700" /><h3 className="font-bold text-charcoal-900">Photos</h3></div><div className="grid grid-cols-2 gap-3">{record.photos.map((photo) => <img key={photo} src={photo} alt={`${record.project} field evidence`} className="h-28 w-full rounded-xl object-cover" />)}</div></section><section><div className="mb-3 flex items-center gap-2"><MapPin className="h-4 w-4 text-red-700" /><h3 className="font-bold text-charcoal-900">GPS</h3></div><div className="rounded-xl border border-warm-200 bg-warm-50 p-4"><p className="font-mono text-sm font-bold text-charcoal-900">{record.gps}</p><p className="mt-2 text-xs text-charcoal-600">Coordinates captured during field measurement.</p></div></section></div>

        <section><div className="mb-3 flex items-center gap-2"><TreePine className="h-4 w-4 text-red-700" /><h3 className="font-bold text-charcoal-900">Growth data</h3></div><div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">{record.growth}</div></section>

        <section><div className="mb-3 flex items-center gap-2"><Gauge className="h-4 w-4 text-red-700" /><h3 className="font-bold text-charcoal-900">Carbon calculation</h3></div><div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-mono text-sm text-charcoal-800">{record.calculation}</p><p className="mt-2 text-xs text-amber-900">Estimated CO₂e for review; this estimate alone does not create an issued credit.</p></div></section>

        <div className="grid gap-6 lg:grid-cols-2"><section><div className="mb-3 flex items-center gap-2"><FolderOpen className="h-4 w-4 text-red-700" /><h3 className="font-bold text-charcoal-900">Evidence</h3></div><div className="rounded-xl border border-warm-200 bg-white p-4"><p className="text-sm font-bold text-charcoal-900">{record.evidence}</p><p className="mt-1 text-xs text-charcoal-600">Measurement forms, field notes, and supporting media.</p></div></section><section><div className="mb-3 flex items-center gap-2"><FileCheck2 className="h-4 w-4 text-red-700" /><h3 className="font-bold text-charcoal-900">Audit history</h3></div><div className="space-y-2">{record.audit.map((event) => <div key={`${event.date}-${event.event}`} className="rounded-xl border border-warm-200 bg-warm-50 p-3"><p className="text-sm font-bold text-charcoal-900">{event.event}</p><p className="mt-1 text-xs text-charcoal-500">{event.date} · {event.actor}</p></div>)}</div></section></div>

        {(record.status === 'Pending Verification' || record.status === 'Under Review') && <div className="flex flex-col-reverse gap-2 border-t border-warm-200 pt-5 sm:flex-row sm:justify-end"><Button variant="danger" leftIcon={<X className="h-4 w-4" />} onClick={() => onReject(record.id)}>Reject</Button><Button variant="primary" leftIcon={<Check className="h-4 w-4" />} onClick={() => onApprove(record.id)}>Approve</Button></div>}
      </div>
    </Modal>
  );
};

export const AdminMrvPage = () => {
  const [records, setRecords] = useState(initialRecords);
  const [activeStatus, setActiveStatus] = useState('Pending Verification');
  const [selectedRecord, setSelectedRecord] = useState(null);

  const visibleRecords = useMemo(() => records.filter((record) => record.status === activeStatus), [activeStatus, records]);
  const updateStatus = (id, status) => { setRecords((current) => current.map((record) => record.id === id ? { ...record, status, audit: [...record.audit, { date: '2024-08-22', event: status === 'Verified' ? 'Approved and verified' : 'Rejected during review', actor: 'GreenRoots Admin' }] } : record)); setSelectedRecord(null); };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-red-700">Measurement and verification</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">MRV Management</h1><p className="mt-2 max-w-2xl text-base text-charcoal-600">Review field evidence and move carbon measurement records through the verification workflow.</p></div><span className="inline-flex items-center gap-2 self-start rounded-full border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-red-800 md:self-auto"><ShieldAlert className="h-4 w-4" />Admin prototype</span></header>
      <div className="grid gap-4 sm:grid-cols-4">{statuses.map((status) => <Card key={status} variant="warm" className="p-4"><p className="text-xs font-semibold text-charcoal-600">{status}</p><p className="mt-2 text-2xl font-extrabold text-charcoal-900">{records.filter((record) => record.status === status).length}</p></Card>)}</div>
      <section className="space-y-4"><div className="flex gap-2 overflow-x-auto border-b border-warm-200 pb-px" role="tablist" aria-label="MRV status filters">{statuses.map((status) => <button key={status} type="button" role="tab" aria-selected={activeStatus === status} onClick={() => setActiveStatus(status)} className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-bold transition-colors ${activeStatus === status ? 'border-red-700 text-red-800' : 'border-transparent text-charcoal-500 hover:border-warm-300 hover:text-charcoal-800'}`}><span className={`h-2 w-2 rounded-full ${status === 'Verified' ? 'bg-emerald-500' : status === 'Rejected' ? 'bg-red-500' : status === 'Under Review' ? 'bg-sky-500' : 'bg-amber-500'}`} />{status}</button>)}</div>
        <Card padding="none" className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left"><thead className="border-b border-warm-200 bg-warm-50"><tr>{['Project', 'Tree count', 'Measurement date', 'Estimated CO₂e', 'Submitted by', 'Evidence', 'Status', 'Actions'].map((heading) => <th key={heading} className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">{heading}</th>)}</tr></thead><tbody className="divide-y divide-warm-200">{visibleRecords.map((record) => <tr key={record.id} className="hover:bg-warm-50/70"><td className="px-5 py-4"><p className="font-bold text-charcoal-900">{record.project}</p><p className="mt-1 font-mono text-xs text-charcoal-500">{record.id}</p></td><td className="px-5 py-4 text-sm font-semibold text-charcoal-800">{record.treeCount.toLocaleString()}</td><td className="px-5 py-4 text-sm text-charcoal-700">{record.measurementDate}</td><td className="px-5 py-4 text-sm font-bold text-amber-800">{record.estimatedCarbon.toFixed(1)} tCO₂e</td><td className="px-5 py-4 text-sm text-charcoal-700">{record.submittedBy}</td><td className="px-5 py-4 text-sm text-charcoal-700">{record.evidence}</td><td className="px-5 py-4"><StatusPill status={record.status} /></td><td className="px-5 py-4"><div className="flex gap-2"><Button size="xs" variant="ghost" onClick={() => setSelectedRecord(record)}>Review</Button>{(record.status === 'Pending Verification' || record.status === 'Under Review') && <><Button size="xs" variant="subtle" onClick={() => updateStatus(record.id, 'Verified')} aria-label={`Approve ${record.id}`}>Approve</Button><Button size="xs" variant="danger" onClick={() => updateStatus(record.id, 'Rejected')} aria-label={`Reject ${record.id}`}>Reject</Button></>}</div></td></tr>)}</tbody></table>{visibleRecords.length === 0 && <div className="p-10 text-center"><BadgeCheck className="mx-auto h-8 w-8 text-charcoal-300" /><p className="mt-3 font-bold text-charcoal-900">No records in this status</p><p className="mt-1 text-sm text-charcoal-600">Review another MRV queue tab.</p></div>}</div></Card>
      </section>
      <p className="flex items-center gap-2 text-xs text-charcoal-500"><CalendarDays className="h-4 w-4" /> All status changes are frontend-only mock state and do not update a backend registry.</p>
      <ReviewModal record={selectedRecord} onClose={() => setSelectedRecord(null)} onApprove={(id) => updateStatus(id, 'Verified')} onReject={(id) => updateStatus(id, 'Rejected')} />
    </div>
  );
};

export default AdminMrvPage;
