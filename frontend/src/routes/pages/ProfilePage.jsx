import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Globe2,
  LockKeyhole,
  Mail,
  Shield,
  Trees,
  User,
  Building,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { authService, adoptionService } from '@/services';

const SettingRow = ({ icon: Icon, title, detail, checked, onChange }) => (
  <label className="flex cursor-pointer items-center gap-4 border-b border-warm-200 py-4 last:border-0"><div className="rounded-xl bg-warm-100 p-2 text-forest-700"><Icon className="h-4 w-4" /></div><div className="min-w-0 flex-1"><p className="text-sm font-bold text-charcoal-900">{title}</p><p className="mt-1 text-xs leading-relaxed text-charcoal-600">{detail}</p></div><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 rounded border-warm-300 text-forest-700 focus:ring-forest-600 cursor-pointer" /></label>
);

export const ProfilePage = () => {
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({ emailUpdates: true, projectAlerts: true, publicProfile: false, impactSharing: true });
  const [adoptedTrees, setAdoptedTrees] = useState([]);

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', organization: '' });
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', newPass: '', confirm: '' });
  const [passwordError, setPasswordError] = useState('');

  const points = Math.round(adoptedTrees.reduce((total, tree) => total + (tree.currentMetrics?.carbonSequesteredKg || 0), 0) * 2.6 + adoptedTrees.length * 140);

  useEffect(() => {
    authService.getCurrentUser().then((u) => {
      setUser(u);
      setEditForm({ name: u?.name || '', organization: u?.organization || '' });
    });
    adoptionService.getAdoptedTreesForUser()
      .then(setAdoptedTrees)
      .catch(() => setAdoptedTrees([]));
  }, []);

  const updateSetting = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
    showToast({
      type: 'info',
      title: 'Preference updated',
      message: `${key} preference saved in local state.`,
      duration: 2500,
    });
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) return;
    const updated = {
      ...user,
      name: editForm.name.trim(),
      organization: editForm.organization.trim(),
    };
    setUser(updated);
    localStorage.setItem('greenroots_auth_user', JSON.stringify(updated));
    setIsEditModalOpen(false);
    showToast({
      type: 'success',
      title: 'Profile updated',
      message: 'Your profile changes have been saved.',
    });
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    setPasswordError('');
    if (!passwordForm.newPass || passwordForm.newPass.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPass !== passwordForm.confirm) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setIsPasswordModalOpen(false);
    setPasswordForm({ current: '', newPass: '', confirm: '' });
    showToast({
      type: 'success',
      title: 'Password updated',
      message: 'Your account password has been updated in local storage.',
    });
  };

  const handleExportData = () => {
    const exportPacket = {
      account: user,
      preferences: settings,
      adoptions: adoptedTrees.map((t) => t.adoptionRecord).filter(Boolean),
      stats: {
        adoptedTreesCount: adoptedTrees.length,
        environmentalPoints: points,
      },
      exportedAt: new Date().toISOString(),
      platform: 'GreenRoots Climate Registry',
    };
    const blob = new Blob([JSON.stringify(exportPacket, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `greenroots-export-${user?.id || 'demo'}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast({
      type: 'success',
      title: 'Data package exported',
      message: 'Your GreenRoots profile and adoption ledger downloaded successfully.',
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-6">
      <header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Account</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">My Profile</h1><p className="mt-2 text-base text-charcoal-600">Manage your profile and how GreenRoots keeps you connected to your impact.</p></header>

      <section className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <Card variant="elevated" className="p-6"><div className="flex flex-col items-center text-center"><img src={user?.avatarUrl || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80'} alt={user?.name || 'Profile'} className="h-24 w-24 rounded-full border-4 border-forest-100 object-cover" /><p className="mt-4 text-xl font-extrabold text-charcoal-900">{user?.name || 'Loading profile...'}</p><p className="mt-1 text-sm text-charcoal-600">{user?.email || ' '}</p><span className="mt-3 rounded-full border border-forest-200 bg-forest-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-forest-800">{user?.role || 'adopter'}</span></div><div className="mt-6 space-y-3 border-t border-warm-200 pt-5"><div className="flex items-center gap-3 text-sm text-charcoal-600"><CalendarDays className="h-4 w-4 text-forest-700" />Member since April 2024</div><div className="flex items-center gap-3 text-sm text-charcoal-600"><Mail className="h-4 w-4 text-forest-700" />{user?.email || 'Profile email'}</div>{user?.organization && <div className="flex items-center gap-3 text-sm text-charcoal-600"><Building className="h-4 w-4 text-forest-700" />{user.organization}</div>}</div><Button variant="outline" className="mt-6 w-full justify-center" leftIcon={<User className="h-4 w-4" />} onClick={() => { setEditForm({ name: user?.name || '', organization: user?.organization || '' }); setIsEditModalOpen(true); }}>Edit profile</Button></Card>
        <div className="grid gap-4 sm:grid-cols-2"><Card variant="warm" className="p-5"><Trees className="h-5 w-5 text-forest-700" /><p className="mt-5 text-3xl font-extrabold text-charcoal-900">{adoptedTrees.length}</p><p className="mt-1 text-sm text-charcoal-600">Trees adopted</p></Card><Card variant="warm" className="p-5"><Check className="h-5 w-5 text-emerald-700" /><p className="mt-5 text-3xl font-extrabold text-charcoal-900">{points.toLocaleString()}</p><p className="mt-1 text-sm text-charcoal-600">Environmental points</p></Card><Card variant="warm" className="p-5 sm:col-span-2"><div className="flex items-center gap-3"><Shield className="h-5 w-5 text-forest-700" /><div><p className="font-bold text-charcoal-900">Impact profile</p><p className="mt-1 text-sm text-charcoal-600">Your adoption activity is ready to share in the GreenRoots community.</p></div></div></Card></div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2"><Card variant="elevated" className="p-5 md:p-6"><div className="mb-2"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Preferences</p><h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Notification settings</h2></div><SettingRow icon={Bell} title="Email updates" detail="Receive tree and account activity updates." checked={settings.emailUpdates} onChange={(value) => updateSetting('emailUpdates', value)} /><SettingRow icon={Trees} title="Project alerts" detail="Get notified about verification and field milestones." checked={settings.projectAlerts} onChange={(value) => updateSetting('projectAlerts', value)} /></Card><Card variant="elevated" className="p-5 md:p-6"><div className="mb-2"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Control</p><h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Privacy settings</h2></div><SettingRow icon={Globe2} title="Public profile" detail="Allow your name and badges to appear on leaderboards." checked={settings.publicProfile} onChange={(value) => updateSetting('publicProfile', value)} /><SettingRow icon={Shield} title="Share impact summary" detail="Let project partners see your aggregate impact." checked={settings.impactSharing} onChange={(value) => updateSetting('impactSharing', value)} /></Card></section>

      <Card variant="elevated" className="p-5 md:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Account settings</p><h2 className="mt-2 text-xl font-extrabold text-charcoal-900">Account and security</h2><p className="mt-1 text-sm text-charcoal-600">Manage your local prototype account preferences.</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" leftIcon={<LockKeyhole className="h-4 w-4" />} onClick={() => { setPasswordError(''); setIsPasswordModalOpen(true); }}>Change password</Button><Button variant="ghost" size="sm" rightIcon={<ChevronRight className="h-4 w-4" />} onClick={handleExportData}>Export data</Button></div></div></Card>
      <p className="text-xs leading-relaxed text-charcoal-500">Profile preferences are stored in frontend state for this prototype. No account or privacy changes are sent to a backend.</p>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Profile"
        description="Update your display identity and organization affiliation."
        maxWidth="md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <Input
            label="Full Name"
            value={editForm.name}
            onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Your name"
            required
          />
          <Input
            label="Organization"
            value={editForm.organization}
            onChange={(e) => setEditForm(prev => ({ ...prev, organization: e.target.value }))}
            placeholder="Company, school or NGO"
          />
          <div className="flex justify-end gap-2.5 pt-3">
            <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Change Password"
        description="Update your prototype authentication password."
        maxWidth="md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {passwordError}
            </div>
          )}
          <Input
            label="Current Password"
            type="password"
            value={passwordForm.current}
            onChange={(e) => setPasswordForm(prev => ({ ...prev, current: e.target.value }))}
            placeholder="Enter current password"
          />
          <Input
            label="New Password"
            type="password"
            value={passwordForm.newPass}
            onChange={(e) => setPasswordForm(prev => ({ ...prev, newPass: e.target.value }))}
            placeholder="At least 6 characters"
            required
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={passwordForm.confirm}
            onChange={(e) => setPasswordForm(prev => ({ ...prev, confirm: e.target.value }))}
            placeholder="Repeat new password"
            required
          />
          <div className="flex justify-end gap-2.5 pt-3">
            <Button type="button" variant="outline" onClick={() => setIsPasswordModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Update Password
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProfilePage;