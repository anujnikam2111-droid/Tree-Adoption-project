import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  CircleHelp,
  FileCheck2,
  Leaf,
  LockKeyhole,
  MapPin,
  Ruler,
  Send,
  TreePine,
  WalletCards,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { mockCarbonCredits, mockProjects, mockTrees } from '@/mock';

const lifecycle = [
  { label: 'Tree Monitoring', icon: TreePine, state: 'active' },
  { label: 'Measurement', icon: Ruler, state: 'active' },
  { label: 'Carbon Estimation', icon: Leaf, state: 'estimate' },
  { label: 'Reporting', icon: FileCheck2, state: 'pending' },
  { label: 'Verification', icon: LockKeyhole, state: 'pending' },
  { label: 'Potential Credit Eligibility', icon: CircleHelp, state: 'potential' },
  { label: 'Issuance', icon: WalletCards, state: 'issued' },
];

const calculationFlow = [
  'Tree measurements',
  'Biomass estimation',
  'Carbon stored',
  'CO₂e conversion',
  'Project accounting',
  'Verification',
];

const statusStyles = {
  Verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'In review': 'bg-amber-50 text-amber-800 border-amber-200',
  Monitoring: 'bg-sky-50 text-sky-800 border-sky-200',
};

const formatTonnes = (value) => `${value.toFixed(1)} tCO₂e`;

const CarbonInfoTooltip = () => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Explain carbon accounting distinctions"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="rounded-full p-1 text-charcoal-500 transition-colors hover:bg-warm-100 hover:text-forest-700"
      >
        <CircleHelp className="h-5 w-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 w-80 rounded-2xl border border-warm-200 bg-white p-4 text-left shadow-modal">
          <p className="text-sm font-bold text-charcoal-900">Carbon accounting, clearly separated</p>
          <p className="mt-2 text-xs leading-relaxed text-charcoal-600">
            Estimated CO₂e is a modeled environmental impact figure. Potential Credits are only a possible future eligibility amount. Verified CO₂e has passed the verification workflow; Credits Issued and Credits Retired refer only to registry-backed units after issuance and retirement.
          </p>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value, detail, icon: Icon, tone }) => (
  <Card variant="hover" className="p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">{label}</p>
        <p className="mt-4 text-3xl font-extrabold text-charcoal-900">{value}</p>
      </div>
      <div className={`rounded-2xl p-2 ${tone}`}><Icon className="h-5 w-5" /></div>
    </div>
    <p className="mt-4 text-sm text-charcoal-600">{detail}</p>
  </Card>
);

export const CarbonPage = () => {
  const verifiedByProject = Object.fromEntries(
    mockProjects.map((project) => [
      project.id,
      mockCarbonCredits
        .filter((credit) => credit.projectId === project.id)
        .reduce((total, credit) => total + credit.tonnesCO2e, 0),
    ])
  );
  const adoptedTreesByProject = Object.fromEntries(
    mockProjects.map((project) => [
      project.id,
      mockTrees.filter((tree) => tree.projectId === project.id),
    ])
  );
  const estimatedCarbon = mockProjects.reduce((total, project) => total + project.carbonSequesteredTonnes, 0);
  const verifiedCarbon = mockCarbonCredits.reduce((total, credit) => total + credit.tonnesCO2e, 0);
  const retiredCredits = mockCarbonCredits
    .filter((credit) => credit.status === 'retired')
    .reduce((total, credit) => total + credit.tonnesCO2e, 0);
  const potentialCredits = Math.max(estimatedCarbon - verifiedCarbon, 0);

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Carbon intelligence</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Carbon Impact Dashboard</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">Follow every project from field monitoring through the carbon accounting lifecycle.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800">
          <CircleHelp className="h-4 w-4" /> Estimates and credits are separate
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Estimated CO₂e" value={formatTonnes(estimatedCarbon)} detail="Modeled impact; not an issued credit" icon={Leaf} tone="bg-amber-100 text-amber-700" />
        <StatCard label="Verified CO₂e" value={formatTonnes(verifiedCarbon)} detail="Passed the verification workflow" icon={Check} tone="bg-emerald-100 text-emerald-700" />
        <StatCard label="Potential Credits" value={formatTonnes(potentialCredits)} detail="Eligibility potential; not yet issued" icon={CircleHelp} tone="bg-sky-100 text-sky-700" />
        <StatCard label="Retired Credits" value={formatTonnes(retiredCredits)} detail="Permanently removed from circulation" icon={Send} tone="bg-charcoal-100 text-charcoal-700" />
      </section>

      <section className="rounded-3xl border border-forest-200 bg-forest-950 p-5 text-white shadow-card md:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-leaf-200">MRV lifecycle</p>
            <h2 className="mt-2 text-xl font-extrabold text-[#91b9a5]">From living tree to eligible unit</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-forest-100">Each stage creates evidence for the next. An estimate can inform reporting, but only verified and registry-approved results can progress to issuance.</p>
          </div>
          <CarbonInfoTooltip />
        </div>
        <div className="mt-8 grid gap-3 md:grid-cols-4 xl:grid-cols-7">
          {lifecycle.map(({ label, icon: Icon, state }, index) => (
            <div key={label} className="relative flex items-center gap-3 md:block">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${state === 'active' ? 'border-leaf-300 bg-leaf-500 text-white' : state === 'estimate' ? 'border-amber-300 bg-amber-400 text-charcoal-950' : state === 'potential' ? 'border-sky-300 bg-sky-400 text-charcoal-950' : 'border-white/20 bg-white/10 text-white/70'}`}><Icon className="h-5 w-5" /></div>
              <p className="mt-2 max-w-[130px] text-xs font-semibold leading-snug text-white/90">{label}</p>
              {index < lifecycle.length - 1 && <ArrowRight className="absolute right-[-10px] top-4 hidden h-4 w-4 text-white/35 md:block" />}
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-3">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Project registry view</p><h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Carbon projects</h2></div>
          <div className="hidden items-center gap-3 text-xs text-charcoal-600 sm:flex"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-500" />Estimated</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-600" />Verified</span></div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          {mockProjects.map((project) => {
            const projectTrees = adoptedTreesByProject[project.id];
            const survivingTrees = projectTrees.filter((tree) => tree.health === 'healthy').length;
            const verified = verifiedByProject[project.id] || 0;
            const status = verified > 0 ? 'Verified' : project.status === 'monitoring' ? 'Monitoring' : 'In review';
            const potential = Math.max(project.carbonSequesteredTonnes - verified, 0);

            return (
              <Card key={project.id} variant="elevated" padding="none" className="flex flex-col">
                <div className="relative h-36 overflow-hidden"><img src={project.coverImageUrl} alt={`${project.name} rainforest`} className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/70 to-transparent" /><span className={`absolute bottom-3 left-4 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusStyles[status]}`}>{status}</span></div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-extrabold text-charcoal-900">{project.name}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-charcoal-600"><MapPin className="h-3.5 w-3.5 text-forest-700" />{project.region}, {project.country}</p>
                  <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-y border-warm-200 py-4">
                    <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Trees planted</p><p className="mt-1 font-bold text-charcoal-900">{project.totalTreesPlanted.toLocaleString()}</p></div>
                    <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Trees surviving</p><p className="mt-1 font-bold text-charcoal-900">{survivingTrees.toLocaleString()} <span className="text-xs font-medium text-charcoal-500">tracked</span></p></div>
                    <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-700">Estimated tCO₂e</p><p className="mt-1 font-bold text-charcoal-900">{formatTonnes(project.carbonSequesteredTonnes)}</p></div>
                    <div><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">Verified tCO₂e</p><p className="mt-1 font-bold text-charcoal-900">{formatTonnes(verified)}</p></div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 text-xs"><span className="text-charcoal-600">Potential eligibility: <strong className="text-sky-700">{formatTonnes(potential)}</strong></span><span className="font-semibold text-charcoal-500">Credits issued: {formatTonnes(verified)}</span></div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <Card variant="elevated" className="p-5 md:p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Educational model</p>
            <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Carbon Calculation</h2>
            <p className="mt-2 text-sm leading-relaxed text-charcoal-600">A simplified view of how measured tree data can inform project-level carbon accounting.</p>
          </div>
          <div className="mt-6 space-y-2">
            {calculationFlow.map((step, index) => (
              <div key={step}>
                <div className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${index === 2 ? 'border-amber-200 bg-amber-50' : index === 5 ? 'border-emerald-200 bg-emerald-50' : 'border-warm-200 bg-warm-50'}`}>
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-xs font-extrabold text-forest-700 shadow-sm">{index + 1}</span>
                  <span className="text-sm font-semibold text-charcoal-800">{step}</span>
                </div>
                {index < calculationFlow.length - 1 && <ArrowDown className="mx-auto my-1 h-4 w-4 text-charcoal-400" />}
              </div>
            ))}
          </div>
        </Card>

        <Card variant="elevated" className="p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Worked example</p>
              <h2 className="mt-2 text-xl font-extrabold text-charcoal-900">From biomass to estimated CO₂e</h2>
            </div>
            <Leaf className="h-5 w-5 text-forest-700" />
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-warm-200 bg-warm-50 p-4"><p className="text-xs font-semibold text-charcoal-500">Above-ground biomass</p><p className="mt-2 text-xl font-extrabold text-charcoal-900">50 kg</p></div>
            <div className="rounded-xl border border-warm-200 bg-warm-50 p-4"><p className="text-xs font-semibold text-charcoal-500">Carbon fraction</p><p className="mt-2 text-xl font-extrabold text-charcoal-900">47%</p></div>
          </div>
          <div className="mt-5 space-y-3 rounded-2xl border border-forest-200 bg-forest-50 p-4">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-700">Formula 1</p><p className="mt-1 font-mono text-sm text-charcoal-800">Carbon = Biomass × Carbon Fraction</p><p className="mt-1 text-sm font-semibold text-charcoal-900">50 kg × 47% = 23.5 kg C</p></div>
            <div className="border-t border-forest-200 pt-3"><p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-700">Formula 2</p><p className="mt-1 font-mono text-sm text-charcoal-800">CO₂e = Carbon × 44/12</p><p className="mt-1 text-sm font-semibold text-charcoal-900">23.5 kg C × 44/12 = 86.17 kg CO₂e</p></div>
          </div>
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-800">Potential contribution</p><p className="mt-1 text-2xl font-extrabold text-charcoal-900">0.086 tCO₂e</p></div>
            <p className="max-w-xs text-xs leading-relaxed text-amber-900">Estimated prototype output only. This calculation alone does not create an officially issued carbon credit.</p>
          </div>
        </Card>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-warm-200 bg-white p-5 text-sm text-charcoal-600 shadow-subtle md:flex-row md:items-center md:justify-between">
        <p><strong className="text-charcoal-900">Credits retired:</strong> {formatTonnes(retiredCredits)}. Retired units cannot be issued or traded again.</p>
        <p className="flex items-center gap-2 text-xs text-charcoal-500"><CircleHelp className="h-4 w-4" /> Estimates never become credits automatically.</p>
      </section>
    </div>
  );
};

export default CarbonPage;
