import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Leaf, MapPin, Trees } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getPrototypeAdoptionByCertificateId } from '@/utils/adoptionStorage';

const formatDate = (dateValue) =>
  new Date(dateValue).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

export const AdoptionCertificatePage = () => {
  const { certId } = useParams();
  const adoption = getPrototypeAdoptionByCertificateId(certId);

  if (!adoption) {
    return (
      <div className="py-10">
        <Card variant="warm" className="mx-auto max-w-xl p-8 text-center">
          <Trees className="mx-auto h-12 w-12 text-forest-700" />
          <h1 className="mt-4 text-2xl font-extrabold text-charcoal-900">Certificate not found</h1>
          <p className="mt-2 text-sm text-charcoal-600">
            This prototype adoption certificate could not be located in local storage.
          </p>
          <Link to="/my-trees" className="mt-5 inline-block">
            <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to My Trees
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="py-10">
      <Card variant="elevated" className="mx-auto max-w-4xl overflow-hidden border-amber-200 bg-gradient-to-br from-white via-amber-50/50 to-forest-50/60">
        <div className="border-b border-amber-200 bg-gradient-to-r from-forest-700 via-forest-700 to-emerald-600 px-6 py-5 text-white">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-100">
                Prototype digital adoption certificate
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">GreenRoots Demo Certificate</h1>
            </div>
            <div className="rounded-full bg-white/10 p-3 text-emerald-50 ring-1 ring-white/20 backdrop-blur-sm">
              <BadgeCheck className="h-8 w-8" />
            </div>
          </div>
        </div>

        <div className="space-y-6 p-6 md:p-8">
          <div className="rounded-[28px] border-2 border-amber-200 bg-gradient-to-br from-white via-amber-50 to-forest-50 p-5 shadow-inner md:p-7">
            <div className="grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-charcoal-500">Tree</p>
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">{adoption.speciesName}</p>
                  <p className="text-sm italic text-charcoal-500">{adoption.scientificName}</p>
                </div>

                <div className="space-y-3 rounded-2xl border border-forest-200 bg-white/80 p-4">
                  <div className="flex items-center gap-2 text-sm text-charcoal-700">
                    <MapPin className="h-4 w-4 text-forest-700" />
                    <span>{adoption.location}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-charcoal-700">
                    <Leaf className="h-4 w-4 text-forest-700" />
                    <span>Project: {adoption.projectName}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-forest-200 bg-forest-50/80 p-4 shadow-sm">
                <p className="text-[10px] uppercase tracking-[0.2em] text-forest-700">Certificate ID</p>
                <p className="mt-2 break-all text-xl font-extrabold text-charcoal-900">{adoption.certificateId}</p>
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-sm text-charcoal-700">
                  Issued {formatDate(adoption.createdAt)}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm leading-6 text-amber-900 shadow-sm">
            This is a prototype/demo certificate generated for front-end demonstration purposes only. It does not represent a paid transaction, real carbon credit issuance, or final registry certification.
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-warm-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Status</p>
              <p className="mt-2 text-lg font-extrabold text-charcoal-900">Prototype adoption confirmed</p>
            </div>
            <div className="rounded-2xl border border-warm-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Demo note</p>
              <p className="mt-2 text-lg font-extrabold text-charcoal-900">No payment processed</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/my-trees">
              <Button variant="primary">Back to My Trees</Button>
            </Link>
            <Link to="/trees">
              <Button variant="outline">Explore more trees</Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AdoptionCertificatePage;
