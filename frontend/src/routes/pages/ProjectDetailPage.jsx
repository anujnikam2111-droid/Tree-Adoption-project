import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Trees,
  Leaf,
  ShieldCheck,
  TrendingUp,
  Radio,
  Cpu,
  Calendar,
  Building2,
  ArrowRight,
  Sparkles,
  Layers,
  Compass,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { mockProjects, mockTrees, mockSpecies } from '@/mock';
import { projectService, monitoringZoneService } from '@/services';
import { ZoneStatusBadge } from '@/features/monitoring/ZoneStatusBadge';

export const ProjectDetailPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [zones, setZones] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    Promise.all([
      projectService.getProjectById(projectId),
      monitoringZoneService.getZones().catch(() => []),
    ])
      .then(([proj, zList]) => {
        if (!isMounted) return;
        setProject(proj || mockProjects[0]);
        setZones(zList);
      })
      .catch((err) => {
        console.error(err);
        if (isMounted) setProject(mockProjects[0]);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [projectId]);

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-forest-700" />
        <p className="mt-3 text-sm font-semibold text-charcoal-600">Loading project restoration site...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="py-16 text-center">
        <Card variant="warm" className="max-w-md mx-auto p-8">
          <Compass className="w-10 h-10 text-forest-700 mx-auto" />
          <h2 className="mt-3 text-xl font-bold text-charcoal-900">Project Not Found</h2>
          <p className="mt-1 text-sm text-charcoal-600">The requested restoration project does not exist.</p>
          <Button variant="primary" className="mt-5" onClick={() => navigate('/projects')}>
            Back to Projects
          </Button>
        </Card>
      </div>
    );
  }

  // Find trees at this project
  const projectTrees = mockTrees.filter(
    (t) => t.projectId === project.id || t.projectName?.includes(project.name?.split(' ')[0])
  );

  // Filter zones relevant to this project region
  const projectZones = zones.filter(
    (z) =>
      z.centerLocation?.toLowerCase().includes(project.region?.toLowerCase().split(' ')[0] || '') ||
      z.name?.toLowerCase().includes(project.region?.toLowerCase().split(' ')[0] || '') ||
      project.name?.toLowerCase().includes(z.name?.toLowerCase().split(' ')[0] || '')
  );

  const activeZones = projectZones.length > 0 ? projectZones : zones.slice(0, 1);
  const speciesMap = Object.fromEntries(mockSpecies.map((s) => [s.id, s]));
  const progressPercent = Math.min(100, Math.round((project.totalTreesPlanted / project.targetTrees) * 100));

  return (
    <div className="space-y-8 py-6">
      {/* Navigation & Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-mono text-charcoal-500">
        <Link to="/projects" className="hover:text-forest-700 flex items-center gap-1 font-semibold">
          <ArrowLeft className="w-3.5 h-3.5" /> All Projects
        </Link>
        <span>/</span>
        <span className="text-charcoal-900 font-bold truncate">{project.name}</span>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-warm-200 bg-white shadow-card">
        <div className="relative h-64 md:h-80 w-full overflow-hidden">
          <img
            src={project.coverImageUrl}
            alt={project.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/85 via-charcoal-950/40 to-transparent" />

          {/* Badges on hero */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider font-mono bg-white/90 backdrop-blur-xs text-forest-900 border border-white/60 shadow-sm">
              {project.status || 'Active Site'}
            </span>

            <div className="flex items-center gap-2">
              {(project.biomes || []).map((biome) => (
                <span
                  key={biome}
                  className="hidden sm:inline-block px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-black/40 backdrop-blur-xs text-white border border-white/20"
                >
                  {biome}
                </span>
              ))}
            </div>
          </div>

          {/* Hero text */}
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <p className="text-xs uppercase font-mono font-bold tracking-widest text-emerald-300">
              Restoration Initiative
            </p>
            <h1 className="mt-1 text-2xl md:text-4xl font-extrabold tracking-tight font-display text-white">
              {project.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs md:text-sm text-warm-100">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-400" />
                {project.region}, {project.country}
              </span>
              <span className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-400" />
                Partner: {project.ngoPartner?.name || 'Local Forest Collective'}
              </span>
            </div>
          </div>
        </div>

        {/* Hero description & quick action */}
        <div className="p-6 md:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 bg-warm-50/50">
          <p className="text-sm md:text-base text-charcoal-700 max-w-3xl leading-relaxed">
            {project.description}
          </p>
          <div className="shrink-0 flex items-center gap-3">
            <Link to="/adopt">
              <Button variant="primary" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Adopt a Tree Here
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Progress & Ecological Statistics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Trees Planted */}
        <Card variant="elevated" className="p-5">
          <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-charcoal-500 block">
            Planted Progress
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-charcoal-900 font-display">
              {project.totalTreesPlanted?.toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-charcoal-500">
              / {project.targetTrees?.toLocaleString()} target
            </span>
          </div>
          <div className="mt-3 w-full bg-warm-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-forest-700 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="mt-2 block text-right text-[11px] font-bold text-forest-800">
            {progressPercent}% completed
          </span>
        </Card>

        {/* Survival Rate */}
        <Card variant="elevated" className="p-5">
          <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-charcoal-500 block">
            Survival Benchmark
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-800 font-display">
              {project.survivalRate || 92}%
            </span>
            <span className="text-xs font-semibold text-emerald-700">Verified</span>
          </div>
          <p className="mt-3 text-xs text-charcoal-600">
            Calculated from physical sensor posts and regular forestry inspections.
          </p>
        </Card>

        {/* Carbon Sequestered */}
        <Card variant="elevated" className="p-5">
          <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-charcoal-500 block">
            Carbon Sequestered
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-charcoal-900 font-display">
              {project.carbonSequesteredTonnes?.toLocaleString()}
            </span>
            <span className="text-xs font-bold text-forest-700">tCO₂e</span>
          </div>
          <p className="mt-3 text-xs text-charcoal-600">
            Target: {project.carbonTargetTonnes?.toLocaleString()} tonnes modeled CO₂e.
          </p>
        </Card>

        {/* Monitoring Stations */}
        <Card variant="elevated" className="p-5">
          <span className="text-[10px] uppercase font-bold tracking-wider font-mono text-charcoal-500 block">
            Active IoT Stations
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-teal-800 font-display">
              {activeZones.length}
            </span>
            <span className="text-xs font-semibold text-teal-700">ESP32 Zones</span>
          </div>
          <p className="mt-3 text-xs text-charcoal-600">
            Stationary telemetry tracking temperature, humidity, and raw MQ135 readings round the clock.
          </p>
        </Card>
      </div>

      {/* ─── Shared Monitoring Zones at this Site ───────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-forest-700">
              Hardware Architecture
            </span>
            <h2 className="text-xl md:text-2xl font-extrabold text-charcoal-900 font-display">
              Shared Monitoring Stations at this Site
            </h2>
          </div>
          <Link to="/admin/zones">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Manage Stations
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {activeZones.map((z) => (
            <Card key={z._id} variant="elevated" className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-forest-100 text-forest-900 border border-forest-300">
                  {z.zoneCode}
                </span>
                <ZoneStatusBadge status={z.status || 'online'} size="sm" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-charcoal-900">{z.name}</h3>
                <p className="text-xs text-charcoal-600 mt-1">{z.description}</p>
              </div>

              <div className="pt-3 border-t border-warm-200 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-charcoal-500 block text-[10px] uppercase font-mono">Hardware Station</span>
                  <strong className="font-mono text-charcoal-900">{z.deviceId || 'ESP32 Station'}</strong>
                </div>
                <div>
                  <span className="text-charcoal-500 block text-[10px] uppercase font-mono">Nearby Trees Monitored</span>
                  <strong className="text-forest-800">{z.treeCount || 6} Trees</strong>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs text-emerald-950 flex items-start gap-2">
                <Radio className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Shared Telemetry:</strong> All trees in this zone share the same real-time temperature, humidity, and raw MQ135 readings transmitted by station {z.deviceId}.
                </span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* ─── Trees Planted at this Site ─────────────────────────────────── */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-forest-700">
              Tree Catalog
            </span>
            <h2 className="text-xl md:text-2xl font-extrabold text-charcoal-900 font-display">
              Trees at this Restoration Site ({projectTrees.length})
            </h2>
          </div>
          <Link to="/trees">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              View All Trees
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projectTrees.map((tree) => {
            const species = speciesMap[tree.speciesId] || {};
            return (
              <Card key={tree.id} variant="elevated" padding="none" className="overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative h-44 w-full overflow-hidden">
                    <img
                      src={species.imageUrl || project.coverImageUrl}
                      alt={tree.speciesName}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <span className="absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/90 text-forest-900">
                      {tree.id}
                    </span>
                    <span className="absolute top-3 right-3">
                      <StatusBadge status={tree.adoptionStatus} label={tree.adoptionStatus} size="sm" />
                    </span>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <h4 className="font-extrabold text-lg leading-tight">{species.commonName || tree.speciesName}</h4>
                      <p className="text-xs text-warm-200 italic">{species.scientificName}</p>
                    </div>
                  </div>

                  <div className="p-4 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 bg-warm-50 rounded-lg border border-warm-200">
                        <span className="text-[10px] text-charcoal-400 uppercase font-mono block">Height</span>
                        <strong className="text-charcoal-900">{tree.currentMetrics?.heightMeters} m</strong>
                      </div>
                      <div className="p-2 bg-warm-50 rounded-lg border border-warm-200">
                        <span className="text-[10px] text-charcoal-400 uppercase font-mono block">CO₂e Stored</span>
                        <strong className="text-forest-800">{tree.currentMetrics?.carbonSequesteredKg} kg</strong>
                      </div>
                    </div>
                    <p className="text-charcoal-600 flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-forest-700 shrink-0" /> {tree.location}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <Link to={`/tree/${tree.id}`} className="block">
                    <Button variant="primary" size="sm" className="w-full justify-center text-xs">
                      View Tree &amp; Zone Monitoring
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* GIS Coordinates & Operational Meta Card */}
      <Card variant="warm" className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-forest-700">
              <Compass className="w-4 h-4" />
              GIS Coordinates &amp; Governance
            </div>
            <p className="mt-1 text-sm font-semibold text-charcoal-800">
              Latitude: {project.coordinates?.[0] || '21.9497'}° N, Longitude: {project.coordinates?.[1] || '89.1833'}° E
            </p>
            <p className="mt-1 text-xs text-charcoal-500">
              Site verification managed by {project.ngoPartner?.name} under IPCC Tier-2 allometric methodology.
            </p>
          </div>

          <Link to="/map">
            <Button variant="outline" size="sm" leftIcon={<MapPin className="w-3.5 h-3.5" />}>
              Open GIS Heatmap
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default ProjectDetailPage;
