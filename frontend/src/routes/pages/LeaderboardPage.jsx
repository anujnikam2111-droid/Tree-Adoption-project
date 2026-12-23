import { useMemo, useState } from 'react';
import {
  Building2,
  GraduationCap,
  Medal,
  School,
  Sprout,
  Trophy,
  Trees,
  Users,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';

const tabs = [
  { key: 'Individuals', icon: Users },
  { key: 'Schools', icon: School },
  { key: 'Colleges', icon: GraduationCap },
  { key: 'Companies', icon: Building2 },
];

const avatarFallback = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80';

const buildLeaderboardData = (users) => {
  const getAvatar = (id) => users.find((u) => u.id === id)?.avatarUrl;
  return {
    Individuals: [
      { name: 'Priya Sharma', avatar: getAvatar('usr-adopter-01'), adopted: 48, surviving: 45, carbon: 284.5, points: 8420 },
      { name: 'Arjun Das', avatar: getAvatar('usr-forester-01'), adopted: 41, surviving: 39, carbon: 241.8, points: 7560 },
      { name: 'Ananya Nair', avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=100&q=80', adopted: 36, surviving: 34, carbon: 218.2, points: 6890 },
      { name: 'Kavya Menon', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&q=80', adopted: 29, surviving: 27, carbon: 176.4, points: 5740 },
      { name: 'Rohan Mehta', avatar: avatarFallback, adopted: 24, surviving: 22, carbon: 141.6, points: 4920 },
    ],
    Schools: [
      { name: 'Green Valley Public School', avatar: null, adopted: 620, surviving: 571, carbon: 84.2, points: 12840 },
      { name: 'Maharashtra Nature Academy', avatar: null, adopted: 548, surviving: 510, carbon: 76.8, points: 11420 },
      { name: 'Riverstone High School', avatar: null, adopted: 426, surviving: 389, carbon: 58.4, points: 9820 },
      { name: 'Sahyadri Vidya Mandir', avatar: null, adopted: 318, surviving: 292, carbon: 44.7, points: 8140 },
      { name: 'Sunrise Community School', avatar: null, adopted: 274, surviving: 246, carbon: 38.9, points: 7020 },
    ],
    Colleges: [
      { name: 'Pune Institute of Environmental Studies', avatar: null, adopted: 1240, surviving: 1168, carbon: 182.6, points: 19460 },
      { name: 'Western Ghats University', avatar: null, adopted: 1082, surviving: 1007, carbon: 164.3, points: 18120 },
      { name: 'Maharashtra State College', avatar: null, adopted: 874, surviving: 802, carbon: 128.7, points: 15040 },
      { name: 'Deccan Technical University', avatar: null, adopted: 690, surviving: 629, carbon: 97.5, points: 12380 },
      { name: 'Greenfield Arts College', avatar: null, adopted: 512, surviving: 474, carbon: 72.1, points: 10660 },
    ],
    Companies: [
      { name: 'EcoTech Sustainability Group', avatar: getAvatar('usr-corp-01'), adopted: 2500, surviving: 2310, carbon: 750.0, points: 42800 },
      { name: 'TerraNova Foods', avatar: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=100&q=80', adopted: 1860, surviving: 1724, carbon: 562.8, points: 34640 },
      { name: 'Blue Horizon Logistics', avatar: avatarFallback, adopted: 1420, surviving: 1306, carbon: 418.5, points: 28720 },
      { name: 'Sahyadri Digital Works', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80', adopted: 980, surviving: 911, carbon: 294.2, points: 22480 },
      { name: 'Root & River Collective', avatar: null, adopted: 740, surviving: 681, carbon: 218.9, points: 18620 },
    ],
  };
};

const leaderboardData = buildLeaderboardData([]);

const rankBadge = {
  1: { label: '1st', className: 'bg-amber-100 text-amber-800 border-amber-300', icon: Trophy },
  2: { label: '2nd', className: 'bg-slate-100 text-slate-700 border-slate-300', icon: Medal },
  3: { label: '3rd', className: 'bg-orange-100 text-orange-800 border-orange-300', icon: Medal },
};

const RankBadge = ({ rank }) => {
  const badge = rankBadge[rank];
  if (!badge) return <span className="inline-flex h-8 w-8 items-center justify-center text-sm font-bold text-charcoal-500">{rank}</span>;
  const Icon = badge.icon;
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-extrabold ${badge.className}`}><Icon className="h-3.5 w-3.5" />{badge.label}</span>;
};

const LeaderboardRow = ({ entry, rank, mobile = false }) => (
  <div className={mobile ? 'space-y-4 p-4' : 'grid grid-cols-[72px_minmax(220px,1.6fr)_repeat(4,minmax(100px,1fr))] items-center gap-4 px-5 py-4'}>
    <div><RankBadge rank={rank} /></div>
    <div className="flex min-w-0 items-center gap-3">
      <img src={entry.avatar || avatarFallback} alt="" className="h-10 w-10 shrink-0 rounded-full border border-forest-200 object-cover" />
      <p className="truncate text-sm font-bold text-charcoal-900">{entry.name}</p>
    </div>
    {mobile ? (
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-warm-50 p-3 text-sm">
        <div><p className="text-xs text-charcoal-500">Trees Adopted</p><p className="mt-1 font-bold text-charcoal-900">{entry.adopted.toLocaleString()}</p></div>
        <div><p className="text-xs text-charcoal-500">Trees Surviving</p><p className="mt-1 font-bold text-emerald-700">{entry.surviving.toLocaleString()}</p></div>
        <div><p className="text-xs text-charcoal-500">CO₂e Impact</p><p className="mt-1 font-bold text-forest-700">{entry.carbon.toFixed(1)} t</p></div>
        <div><p className="text-xs text-charcoal-500">Points</p><p className="mt-1 font-bold text-amber-700">{entry.points.toLocaleString()}</p></div>
      </div>
    ) : (
      <><p className="text-sm font-semibold text-charcoal-800">{entry.adopted.toLocaleString()}</p><p className="text-sm font-semibold text-emerald-700">{entry.surviving.toLocaleString()}</p><p className="text-sm font-semibold text-forest-700">{entry.carbon.toFixed(1)} tCO₂e</p><p className="text-sm font-extrabold text-amber-700">{entry.points.toLocaleString()}</p></>
    )}
  </div>
);

export const LeaderboardPage = () => {
  const [activeTab, setActiveTab] = useState('Individuals');
  const entries = useMemo(() => leaderboardData[activeTab], [activeTab]);

  return (
    <div className="space-y-8 py-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Community impact</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Environmental Champions</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">Recognizing the people and organizations growing healthier landscapes together.</p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-4 py-2 shadow-subtle"><Sprout className="h-4 w-4 text-forest-700" /><span className="text-sm font-semibold text-charcoal-700">All-time impact</span></div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card variant="warm" className="p-5"><Trees className="h-5 w-5 text-forest-700" /><p className="mt-4 text-2xl font-extrabold text-charcoal-900">{entries.reduce((total, entry) => total + entry.adopted, 0).toLocaleString()}</p><p className="mt-1 text-sm text-charcoal-600">Trees represented</p></Card>
        <Card variant="warm" className="p-5"><Sprout className="h-5 w-5 text-emerald-700" /><p className="mt-4 text-2xl font-extrabold text-charcoal-900">{entries.reduce((total, entry) => total + entry.surviving, 0).toLocaleString()}</p><p className="mt-1 text-sm text-charcoal-600">Trees surviving</p></Card>
        <Card variant="warm" className="p-5"><Trophy className="h-5 w-5 text-amber-700" /><p className="mt-4 text-2xl font-extrabold text-charcoal-900">{entries.reduce((total, entry) => total + entry.points, 0).toLocaleString()}</p><p className="mt-1 text-sm text-charcoal-600">Community points</p></Card>
      </div>

      <section className="space-y-4">
        <div className="flex gap-2 overflow-x-auto border-b border-warm-200 pb-px" role="tablist" aria-label="Leaderboard categories">
          {tabs.map(({ key, icon: Icon }) => <button key={key} type="button" role="tab" aria-selected={activeTab === key} onClick={() => setActiveTab(key)} className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${activeTab === key ? 'border-forest-700 text-forest-800' : 'border-transparent text-charcoal-500 hover:border-warm-300 hover:text-charcoal-800'}`}><Icon className="h-4 w-4" />{key}</button>)}
        </div>

        <Card padding="none" className="overflow-x-auto">
          <div className="hidden border-b border-warm-200 bg-warm-50 md:grid md:grid-cols-[72px_minmax(220px,1.6fr)_repeat(4,minmax(100px,1fr))] md:items-center md:gap-4 md:px-5 md:py-4">{['Rank', 'Avatar / Name', 'Trees Adopted', 'Trees Surviving', 'CO₂e Impact', 'Points'].map((label) => <p key={label} className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">{label}</p>)}</div>
          <div className="hidden divide-y divide-warm-200 md:block">{entries.map((entry, index) => <LeaderboardRow key={entry.name} entry={entry} rank={index + 1} />)}</div>
          <div className="divide-y divide-warm-200 md:hidden">{entries.map((entry, index) => <LeaderboardRow key={entry.name} entry={entry} rank={index + 1} mobile />)}</div>
        </Card>
      </section>

      <p className="text-xs leading-relaxed text-charcoal-500">Rankings are based on demo adoption, survival, modeled CO₂e impact, and environmental points. CO₂e values are estimates and do not represent issued carbon credits.</p>
    </div>
  );
};

export default LeaderboardPage;
