import { useState } from 'react';
import {
  Award,
  Bell,
  CheckCheck,
  ChevronRight,
  CircleCheck,
  Leaf,
  TreePine,
  Trees,
  Wrench,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const initialNotifications = [
  { id: 1, type: 'growth', title: 'Tree growth update', detail: 'Your Red Mangrove has reached 2.85 m and is growing ahead of its seasonal target.', time: '2 hours ago', icon: TreePine, tone: 'bg-emerald-100 text-emerald-700', unread: true },
  { id: 2, type: 'maintenance', title: 'Maintenance reminder', detail: 'A watering and mulch check is due for your Aravalli grove this week.', time: 'Yesterday', icon: Wrench, tone: 'bg-amber-100 text-amber-700', unread: true },
  { id: 3, type: 'verification', title: 'Carbon project verification', detail: 'The Western Ghats project passed its latest MRV review.', time: '2 days ago', icon: CircleCheck, tone: 'bg-sky-100 text-sky-700', unread: false },
  { id: 4, type: 'achievement', title: 'Achievement unlocked', detail: 'You earned the Tree Guardian badge for keeping a tree thriving.', time: '4 days ago', icon: Award, tone: 'bg-violet-100 text-violet-700', unread: false },
  { id: 5, type: 'adoption', title: 'New adoption', detail: 'Your latest tree adoption is now connected to the Sundarbans restoration site.', time: '1 week ago', icon: Trees, tone: 'bg-leaf-100 text-leaf-700', unread: false },
];

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState(initialNotifications);
  const unreadCount = notifications.filter((item) => item.unread).length;
  const markAllRead = () => setNotifications((current) => current.map((item) => ({ ...item, unread: false })));
  const markRead = (id) => setNotifications((current) => current.map((item) => item.id === id ? { ...item, unread: false } : item));

  return (
    <div className="mx-auto max-w-4xl space-y-8 py-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Your activity</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">Notifications</h1><p className="mt-2 text-base text-charcoal-600">Stay close to the trees, projects, and milestones that matter to you.</p></div><Button variant="ghost" size="sm" disabled={!unreadCount} leftIcon={<CheckCheck className="h-4 w-4" />} onClick={markAllRead}>Mark all read</Button></header>
      <Card padding="none" className="overflow-hidden"><div className="flex items-center justify-between border-b border-warm-200 bg-warm-50 px-5 py-4"><div className="flex items-center gap-2"><Bell className="h-4 w-4 text-forest-700" /><span className="text-sm font-bold text-charcoal-900">Recent notifications</span></div><span className="rounded-full bg-forest-100 px-2.5 py-1 text-xs font-bold text-forest-800">{unreadCount} unread</span></div><div className="divide-y divide-warm-200">{notifications.map(({ id, title, detail, time, icon: Icon, tone, unread }) => <button key={id} type="button" onClick={() => markRead(id)} className={`flex w-full items-start gap-4 p-5 text-left transition-colors hover:bg-warm-50 ${unread ? 'bg-forest-50/40' : 'bg-white'}`}><div className={`mt-0.5 rounded-2xl p-3 ${tone}`}><Icon className="h-5 w-5" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-charcoal-900">{title}</h2>{unread && <span className="h-2 w-2 rounded-full bg-forest-600" />}</div><p className="mt-1 text-sm leading-relaxed text-charcoal-600">{detail}</p><p className="mt-2 text-xs font-medium text-charcoal-500">{time}</p></div><ChevronRight className="mt-2 h-4 w-4 shrink-0 text-charcoal-400" /></button>)}</div></Card>
      <div className="flex items-center gap-3 rounded-2xl border border-forest-200 bg-forest-50 p-4 text-sm text-forest-900"><Leaf className="h-5 w-5 shrink-0 text-forest-700" /><p>Notifications are prototype data and are updated locally in this browser.</p></div>
    </div>
  );
};

export default NotificationsPage;
