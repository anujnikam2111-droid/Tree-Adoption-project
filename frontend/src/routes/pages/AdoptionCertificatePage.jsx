import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarDays, Leaf, MapPin, Sprout, Trees } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Loading } from '@/components/feedback/Loading';
import { adoptionService } from '@/services';
import { mockSpecies } from '@/mock';

const formatDate = (dateValue) => {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatLocation = (location) => {
  if (!location) return null;
  if (typeof location === 'string') return location;
  if (location.address) return location.address;
  if (Array.isArray(location.coordinates)) return location.coordinates.join(', ');
  return null;
};

export const AdoptionCertificatePage = () => {
  const { certId } = useParams();
  const [certificate, setCertificate] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    adoptionService.getCertificate(certId)
      .then((record) => {
        if (isMounted) setCertificate(record);
      })
      .catch(() => {
        if (isMounted) setCertificate(null);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [certId]);

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Verifying adoption certificate..." className="py-24" />;
  }

  if (!certificate) {
    return (
      <div className="py-10">
        <Card variant="warm" className="mx-auto max-w-xl p-8 text-center">
          <Trees className="mx-auto h-12 w-12 text-forest-700" />
          <h1 className="mt-4 text-2xl font-extrabold text-charcoal-900">Certificate not found</h1>
          <p className="mt-2 text-sm text-charcoal-600">
            No adoption certificate matches this identifier. Check the link or contact the adopter account that received it.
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

  const tree = certificate.tree;
  const species = tree?.speciesId
    ? mockSpecies.find((entry) => entry.id === tree.speciesId)
    : null;
  const speciesName = tree?.speciesName || species?.commonName || 'Tree record';
  const location = formatLocation(tree?.location);
  const issuedOn = formatDate(certificate.adoptedAt || certificate.createdAt);
  const plantedOn = formatDate(tree?.plantationDate);
  const isActive = certificate.status === 'ACTIVE';

  return (
    <div className="py-10">
      <Card variant="elevated" className="mx-auto max-w-4xl overflow-hidden border-amber-200 bg-gradient-to-br from-white via-amber-50/50 to-forest-50/60">
        <div className="border-b border-amber-200 bg-gradient-to-r from-forest-700 via-forest-700 to-emerald-600 px-6 py-5 text-white">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-100">
                Digital adoption certificate
              </p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">GreenRoots Adoption Certificate</h1>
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
                  <p className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">{speciesName}</p>
                  {species?.scientificName && (
                    <p className="text-sm italic text-charcoal-500">{species.scientificName}</p>
                  )}
                  {tree?.treeCode && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-forest-800">
                      <Sprout className="h-3 w-3" />
                      {tree.treeCode}
                    </p>
                  )}
                </div>

                <div className="space-y-3 rounded-2xl border border-forest-200 bg-white/80 p-4">
                  <div className="flex items-center gap-2 text-sm text-charcoal-700">
                    <MapPin className="h-4 w-4 text-forest-700" />
                    <span>{location || 'Location recorded in the project registry'}</span>
                  </div>
                  {tree?.projectName && (
                    <div className="flex items-center gap-2 text-sm text-charcoal-700">
                      <Leaf className="h-4 w-4 text-forest-700" />
                      <span>Project: {tree.projectName}</span>
                    </div>
                  )}
                  {plantedOn && (
                    <div className="flex items-center gap-2 text-sm text-charcoal-700">
                      <CalendarDays className="h-4 w-4 text-forest-700" />
                      <span>Planted {plantedOn}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-[24px] border border-forest-200 bg-forest-50/80 p-4 shadow-sm">
                <p className="text-[10px] uppercase tracking-[0.2em] text-forest-700">Certificate ID</p>
                <p className="mt-2 break-all text-xl font-extrabold text-charcoal-900">{certificate.certificateId}</p>
                {issuedOn && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-sm text-charcoal-700">
                    Issued {issuedOn}
                  </div>
                )}
                <div className="mt-3">
                  <StatusBadge
                    status={isActive ? 'active' : 'pending'}
                    label={isActive ? 'Active adoption' : String(certificate.status || 'Inactive').toLowerCase()}
                  />
                </div>
              </div>
            </div>
          </div>

          {certificate.dedication && (
            <div className="rounded-2xl border border-forest-200 bg-forest-50/80 p-4 text-sm leading-6 text-forest-900 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest-700">Dedication</p>
              <p className="mt-2 text-base italic">“{certificate.dedication}”</p>
            </div>
          )}

          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm leading-6 text-amber-900 shadow-sm">
            This certificate is linked to the GreenRoots adoption ledger and confirms the adoption record identified by the certificate ID above.
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-warm-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Record status</p>
              <p className="mt-2 text-lg font-extrabold text-charcoal-900">
                {isActive ? 'Adoption confirmed' : 'Not active'}
              </p>
            </div>
            <div className="rounded-2xl border border-warm-200 bg-white p-4 shadow-sm">
              <p className="text-[10px] uppercase tracking-[0.18em] text-charcoal-500">Verification</p>
              <p className="mt-2 text-lg font-extrabold text-charcoal-900">
                {isActive ? 'Certificate valid' : 'Superseded record'}
              </p>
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
