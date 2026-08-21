import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export const LegalPage = ({ type }) => {
  const isPrivacy = type === 'privacy';
  const Icon = isPrivacy ? ShieldCheck : FileText;
  const title = isPrivacy ? 'Privacy overview' : 'Terms overview';
  const description = isPrivacy ? 'How this frontend prototype handles information in your browser.' : 'The boundaries and limitations of the GreenRoots frontend prototype.';

  return (
    <div className="mx-auto max-w-3xl space-y-8 py-8">
      <header><p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Prototype information</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">{title}</h1><p className="mt-2 text-base text-charcoal-600">{description}</p></header>
      <Card variant="elevated" className="space-y-6 p-6 md:p-8"><div className="flex items-center gap-3 rounded-2xl border border-forest-200 bg-forest-50 p-4"><Icon className="h-5 w-5 text-forest-700" /><p className="text-sm font-semibold text-forest-900">Frontend demo notice</p></div><section><h2 className="text-lg font-bold text-charcoal-900">No production service is connected</h2><p className="mt-2 text-sm leading-relaxed text-charcoal-600">GreenRoots is a frontend prototype. Account, adoption, growth update, and preference data may be stored locally in your browser for demonstration. No real payments, carbon-credit transactions, or backend account processing occur.</p></section><section><h2 className="text-lg font-bold text-charcoal-900">Impact data is illustrative</h2><p className="mt-2 text-sm leading-relaxed text-charcoal-600">Environmental measurements and CO₂e values are estimates unless explicitly marked as verified registry records. Estimates do not automatically become issued carbon credits.</p></section><Link to="/" className="inline-block"><Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>Back to home</Button></Link></Card>
    </div>
  );
};

export default LegalPage;
