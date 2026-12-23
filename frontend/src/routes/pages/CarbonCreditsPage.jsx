import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Coins,
  Eye,
  FileCheck2,
  History,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { carbonCreditService } from '@/services';

const buildMarketplaceCredits = (credits) => credits.map((credit, index) => ({
  ...credit,
  quantity: credit.tonnesCO2e,
  price: index === 0 ? 18.5 : 21,
  verification: credit.status === 'retired' ? 'Verified and retired' : 'Verified',
  transactionHistory: credit.status === 'retired'
    ? [
        { date: credit.mintedDate, label: 'Credit issued', detail: 'Registry demo record created' },
        { date: credit.retiredDate, label: 'Credit retired', detail: credit.retirementBeneficiary },
      ]
    : [
        { date: credit.mintedDate, label: 'Credit issued', detail: 'Registry demo record created' },
        { date: '2024-01-18', label: 'Listed for acquisition', detail: 'Marketplace demo listing' },
      ],
}));

const statusStyles = {
  active: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  retired: 'border-charcoal-200 bg-charcoal-100 text-charcoal-700',
};

const DetailRow = ({ label, children }) => (
  <div className="flex items-start justify-between gap-4 border-b border-warm-200 py-3 last:border-0">
    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-charcoal-500">{label}</span>
    <span className="text-right text-sm font-semibold text-charcoal-900">{children}</span>
  </div>
);

const CreditDetailModal = ({ credit, action, onClose }) => {
  if (!credit) return null;

  return (
    <Modal
      isOpen={Boolean(credit)}
      onClose={onClose}
      title={action === 'acquire' ? 'Acquire Credits · Demo' : 'Credit Details'}
      description="Prototype registry record for frontend demonstration only."
      maxWidth="2xl"
    >
      {action === 'acquire' && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <p className="text-sm leading-relaxed text-amber-900">This is a demo action. No payment, order, transfer, or financial transaction will be processed.</p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-2xl bg-forest-50 p-3 text-forest-700"><Coins className="h-6 w-6" /></div>
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal-500">Credit ID</p><p className="mt-1 font-mono text-sm font-bold text-charcoal-900">{credit.serialNumber}</p></div>
          </div>
          <div className="rounded-2xl border border-warm-200 bg-warm-50 px-4">
            <DetailRow label="Project">{credit.projectName}</DetailRow>
            <DetailRow label="Quantity">{credit.quantity.toFixed(1)} tCO₂e</DetailRow>
            <DetailRow label="Issuance date">{credit.mintedDate}</DetailRow>
            <DetailRow label="Verification">{credit.verification}</DetailRow>
            <DetailRow label="Owner">{credit.ownerName}</DetailRow>
            <DetailRow label="Retirement status">{credit.status === 'retired' ? `Retired ${credit.retiredDate}` : 'Not retired'}</DetailRow>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center gap-2"><History className="h-4 w-4 text-forest-700" /><h3 className="font-bold text-charcoal-900">Transaction history</h3></div>
          <div className="space-y-3">
            {credit.transactionHistory.map((event) => (
              <div key={`${event.date}-${event.label}`} className="flex gap-3 rounded-xl border border-warm-200 bg-white p-3">
                <div className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full bg-forest-600" />
                <div><p className="text-sm font-bold text-charcoal-900">{event.label}</p><p className="mt-1 text-xs text-charcoal-500">{event.date}</p><p className="mt-1 text-xs leading-relaxed text-charcoal-600">{event.detail}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export const CarbonCreditsPage = () => {
  const [rawCredits, setRawCredits] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCredit, setSelectedCredit] = useState(null);
  const [modalAction, setModalAction] = useState('details');

  useEffect(() => {
    carbonCreditService.getCredits().then(setRawCredits);
  }, []);

  const marketplaceCredits = useMemo(() => buildMarketplaceCredits(rawCredits), [rawCredits]);

  const filteredCredits = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return marketplaceCredits;
    return marketplaceCredits.filter((credit) => `${credit.projectName} ${credit.serialNumber} ${credit.status}`.toLowerCase().includes(query));
  }, [searchTerm, marketplaceCredits]);

  const openCreditModal = (credit, action = 'details') => {
    setSelectedCredit(credit);
    setModalAction(action);
  };

  return (
    <div className="space-y-8 py-6">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Carbon registry</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Carbon Credit Marketplace</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">Explore verified prototype credit records and their registry history.</p>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.14em] text-amber-800 md:self-auto"><CircleHelp className="h-4 w-4" />Prototype / Demo</span>
      </header>

      <div className="flex flex-col gap-4 rounded-2xl border border-forest-200 bg-forest-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-forest-700" /><p className="text-sm leading-relaxed text-forest-900"><strong>Demo registry only.</strong> These records do not process payments, transfers, or real financial transactions.</p></div>
        <div className="flex items-center gap-2 text-xs font-semibold text-forest-800"><BadgeCheck className="h-4 w-4" /> Verification metadata shown for illustration</div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card variant="hover" className="p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Listed records</p><p className="mt-3 text-3xl font-extrabold text-charcoal-900">{marketplaceCredits.length}</p><p className="mt-2 text-sm text-charcoal-600">Prototype credit records</p></Card>
        <Card variant="hover" className="p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Available quantity</p><p className="mt-3 text-3xl font-extrabold text-charcoal-900">{marketplaceCredits.filter((credit) => credit.status === 'active').reduce((total, credit) => total + credit.quantity, 0).toFixed(1)} t</p><p className="mt-2 text-sm text-charcoal-600">Verified demo units</p></Card>
        <Card variant="hover" className="p-5"><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal-500">Retired quantity</p><p className="mt-3 text-3xl font-extrabold text-charcoal-900">{marketplaceCredits.filter((credit) => credit.status === 'retired').reduce((total, credit) => total + credit.quantity, 0).toFixed(1)} t</p><p className="mt-2 text-sm text-charcoal-600">No longer available</p></Card>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Registry listings</p><h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Explore credit records</h2></div><div className="w-full sm:max-w-sm"><Input aria-label="Search carbon credits" placeholder="Search project, credit ID, or status" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} leftIcon={<ShoppingBag className="h-4 w-4" />} /></div></div>

        <Card padding="none" className="overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-left"><thead className="border-b border-warm-200 bg-warm-50"><tr>{['Project', 'Credit ID', 'Quantity', 'Status', 'Verification', 'Price', 'Action'].map((heading) => <th key={heading} className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal-500">{heading}</th>)}</tr></thead><tbody className="divide-y divide-warm-200">{filteredCredits.map((credit) => <tr key={credit.id} className="hover:bg-warm-50/70"><td className="px-5 py-4"><p className="font-bold text-charcoal-900">{credit.projectName}</p><p className="mt-1 text-xs text-charcoal-500">Vintage {credit.vintageYear}</p></td><td className="px-5 py-4 font-mono text-xs font-semibold text-charcoal-700">{credit.serialNumber}</td><td className="px-5 py-4 text-sm font-bold text-charcoal-900">{credit.quantity.toFixed(1)} tCO₂e</td><td className="px-5 py-4"><span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyles[credit.status]}`}>{credit.status === 'active' ? 'Available' : 'Retired'}</span></td><td className="px-5 py-4"><span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><FileCheck2 className="h-4 w-4" />{credit.verification}</span></td><td className="px-5 py-4 text-sm font-bold text-charcoal-900">${credit.price.toFixed(2)} / t</td><td className="px-5 py-4"><div className="flex gap-2"><Button variant="ghost" size="xs" leftIcon={<Eye className="h-3.5 w-3.5" />} onClick={() => openCreditModal(credit)}>View Details</Button><Button variant="subtle" size="xs" disabled={credit.status !== 'active'} leftIcon={<ArrowRight className="h-3.5 w-3.5" />} onClick={() => openCreditModal(credit, 'acquire')}>Acquire Credits</Button></div></td></tr>)}</tbody></table>
          </div>
          <div className="divide-y divide-warm-200 md:hidden">{filteredCredits.map((credit) => <div key={credit.id} className="space-y-4 p-5"><div className="flex items-start justify-between gap-3"><div><p className="font-bold text-charcoal-900">{credit.projectName}</p><p className="mt-1 font-mono text-xs text-charcoal-500">{credit.serialNumber}</p></div><span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyles[credit.status]}`}>{credit.status === 'active' ? 'Available' : 'Retired'}</span></div><div className="grid grid-cols-2 gap-3 text-sm"><div><p className="text-xs text-charcoal-500">Quantity</p><p className="mt-1 font-bold">{credit.quantity.toFixed(1)} tCO₂e</p></div><div><p className="text-xs text-charcoal-500">Verification</p><p className="mt-1 font-bold text-emerald-700">{credit.verification}</p></div><div><p className="text-xs text-charcoal-500">Price</p><p className="mt-1 font-bold">${credit.price.toFixed(2)} / t</p></div></div><div className="flex gap-2"><Button variant="ghost" size="sm" className="flex-1" leftIcon={<Eye className="h-4 w-4" />} onClick={() => openCreditModal(credit)}>View Details</Button><Button variant="subtle" size="sm" className="flex-1" disabled={credit.status !== 'active'} onClick={() => openCreditModal(credit, 'acquire')}>Acquire Credits</Button></div></div>)}</div>
          {filteredCredits.length === 0 && <div className="p-10 text-center"><XCircle className="mx-auto h-8 w-8 text-charcoal-400" /><p className="mt-3 font-bold text-charcoal-900">No credit records found</p><p className="mt-1 text-sm text-charcoal-600">Try a different search.</p></div>}
        </Card>
      </section>

      <p className="flex items-center gap-2 text-xs leading-relaxed text-charcoal-500"><CalendarDays className="h-4 w-4 shrink-0" /> Prices and registry records are illustrative demo data. No purchase, acquisition, settlement, or credit transfer is performed.</p>

      <CreditDetailModal credit={selectedCredit} action={modalAction} onClose={() => setSelectedCredit(null)} />
    </div>
  );
};

export default CarbonCreditsPage;
