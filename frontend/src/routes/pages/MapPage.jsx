import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  AlertTriangle,
  Layers,
  LockKeyhole,
  MapPin,
  Maximize2,
  Radio,
  Trees,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Loading } from '@/components/feedback/Loading';
import { DataErrorState } from '@/components/feedback/DataState';
import { authService, monitoringZoneService, treeService } from '@/services';

const DEFAULT_CENTER = [22.5, 79];
const DEFAULT_ZOOM = 4;

const adoptionLabels = {
  available: 'Available',
  adopted: 'Adopted',
  reserved: 'Reserved',
};

// GeoJSON coordinates are [lng, lat]. Seeded zone records used [lat, lng],
// so Indian coordinates are reconciled before plotting.
const legacyLatLng = ([first, second]) => {
  if (!Number.isFinite(first) || !Number.isFinite(second)) return null;
  if (first >= 5 && first <= 40 && second >= 65 && second <= 100) return [first, second];
  return [second, first];
};

const zoneLatLng = (zone) => {
  const geometry = zone.geometry?.coordinates;
  if (Array.isArray(geometry) && geometry.length === 2 && geometry.every(Number.isFinite)) {
    return [geometry[1], geometry[0]];
  }
  return Array.isArray(zone.coordinates) && zone.coordinates.length === 2
    ? legacyLatLng(zone.coordinates)
    : null;
};

const treeLatLng = (tree) => {
  const coordinates = tree.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length !== 2 || !coordinates.every(Number.isFinite)) {
    return null;
  }
  return [coordinates[1], coordinates[0]];
};

const formatLatLng = (point) => (
  point ? `${point[0].toFixed(4)}, ${point[1].toFixed(4)}` : 'Not recorded'
);

const buildTreePopup = (tree) => {
  const container = document.createElement('div');
  container.style.minWidth = '170px';
  container.style.fontSize = '12px';
  container.style.lineHeight = '1.5';

  const title = document.createElement('strong');
  title.textContent = tree.treeCode || tree.id;
  container.appendChild(title);

  const species = document.createElement('div');
  species.textContent = tree.speciesName || 'Unknown species';
  container.appendChild(species);

  const adoption = document.createElement('div');
  adoption.textContent = `Adoption: ${adoptionLabels[tree.adoptionStatus] || 'Unrecorded'}`;
  container.appendChild(adoption);

  const zone = document.createElement('div');
  zone.textContent = tree.monitoringZoneId ? `Zone: ${tree.monitoringZoneId}` : 'No monitoring zone';
  container.appendChild(zone);

  return container;
};

const MapCanvas = ({ zones, trees, selectedZoneId, onSelectZone, showZones, showTrees, fitRequest }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const fittedRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: true,
      worldCopyJump: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const dataLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = dataLayer;
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      fittedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds = [];

    if (showZones) {
      zones.forEach((zone) => {
        const point = zoneLatLng(zone);
        if (!point) return;
        bounds.push(point);

        const selected = zone.id === selectedZoneId;
        const radius = Number(zone.radiusMeters);

        if (Number.isFinite(radius) && radius > 0) {
          L.circle(point, {
            radius,
            color: selected ? '#b26a1f' : '#1b5e4b',
            weight: 1.5,
            fillColor: selected ? '#d99032' : '#2f8f62',
            fillOpacity: selected ? 0.18 : 0.1,
            interactive: false,
          }).addTo(layer);
        }

        const tooltip = document.createElement('span');
        tooltip.textContent = zone.name || zone.zoneCode || zone.id;

        L.circleMarker(point, {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: selected ? '#b26a1f' : '#1b5e4b',
          fillOpacity: 1,
        })
          .bindTooltip(tooltip, { direction: 'top', offset: [0, -6] })
          .on('click', () => onSelectZone(zone.id))
          .addTo(layer);
      });
    }

    if (showTrees) {
      trees.forEach((tree) => {
        const point = treeLatLng(tree);
        if (!point) return;
        bounds.push(point);

        L.circleMarker(point, {
          radius: 4.5,
          color: '#ffffff',
          weight: 1.5,
          fillColor: '#4f91a4',
          fillOpacity: 0.95,
        })
          .bindPopup(buildTreePopup(tree))
          .addTo(layer);
      });
    }

    if (!fittedRef.current && bounds.length > 0) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 9 });
      fittedRef.current = true;
    }
  }, [zones, trees, selectedZoneId, showZones, showTrees, onSelectZone]);

  useEffect(() => {
    const map = mapRef.current;
    const zone = zones.find((item) => item.id === selectedZoneId);
    const point = zone ? zoneLatLng(zone) : null;
    if (map && point) {
      map.flyTo(point, Math.max(map.getZoom(), 10), { duration: 0.5 });
    }
  }, [selectedZoneId, zones]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitRequest === 0) return;
    const points = [
      ...(showZones ? zones.map(zoneLatLng) : []),
      ...(showTrees ? trees.map(treeLatLng) : []),
    ].filter(Boolean);
    if (points.length > 0) {
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 10 });
    }
  }, [fitRequest, showZones, showTrees, zones, trees]);

  return (
    <div
      ref={containerRef}
      className="h-[520px] w-full bg-warm-100"
      aria-label="Map of monitoring zones and tree coordinates"
    />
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

export const MapPage = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [trees, setTrees] = useState([]);
  const [treeTotal, setTreeTotal] = useState(0);
  const [zones, setZones] = useState([]);
  const [zoneTotal, setZoneTotal] = useState(0);
  const [zoneError, setZoneError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [showZones, setShowZones] = useState(true);
  const [showTrees, setShowTrees] = useState(true);
  const [fitRequest, setFitRequest] = useState(0);

  const canViewZones = Boolean(currentUser) && ['ngo', 'government'].includes(currentUser.role);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setZoneError('');

    (async () => {
      let user = null;
      try {
        user = await authService.getCurrentUser();
      } catch {
        user = null;
      }
      if (!active) return;
      setCurrentUser(user);

      const zonesAllowed = Boolean(user) && ['ngo', 'government'].includes(user.role);
      let zonesFailure = '';

      const [treeResult, zoneResult] = await Promise.all([
        treeService.listTrees({ limit: 100 }),
        zonesAllowed
          ? monitoringZoneService
            .getZones({ limit: 100 })
            .catch((error) => {
              zonesFailure = error.message || 'Monitoring zones could not be loaded.';
              return { zones: [], meta: null };
            })
          : Promise.resolve({ zones: [], meta: null }),
      ]);

      if (!active) return;
      setTrees(treeResult.trees);
      setTreeTotal(treeResult.meta?.total ?? treeResult.trees.length);
      setZones(zoneResult.zones || []);
      setZoneTotal(zoneResult.meta?.total ?? (zoneResult.zones || []).length);
      setZoneError(zonesFailure);
    })()
      .catch((error) => { if (active) setLoadError(error); })
      .finally(() => { if (active) setIsLoading(false); });

    return () => { active = false; };
  }, [reloadKey]);

  const mappedZones = useMemo(() => zones.filter((zone) => zoneLatLng(zone)), [zones]);
  const mappedTrees = useMemo(() => trees.filter((tree) => treeLatLng(tree)), [trees]);
  const zoneLinkedTrees = trees.filter((tree) => tree.monitoringZoneId).length;
  const selectedZone = zones.find((zone) => zone.id === selectedZoneId) || null;
  const selectedZonePoint = selectedZone ? zoneLatLng(selectedZone) : null;
  const selectedZoneTrees = selectedZone
    ? trees.filter((tree) => tree.monitoringZoneId === selectedZone.id)
    : [];

  const visiblePoints = useMemo(() => [
    ...(showZones ? mappedZones.map(zoneLatLng) : []),
    ...(showTrees ? mappedTrees.map(treeLatLng) : []),
  ].filter(Boolean), [mappedTrees, mappedZones, showTrees, showZones]);

  const hasAnyPoint = visiblePoints.length > 0;

  if (isLoading) {
    return <Loading variant="pulse-tree" size="lg" text="Loading map data..." className="py-24" />;
  }

  if (loadError) {
    return (
      <div className="py-10">
        <DataErrorState error={loadError} resource="map data" onRetry={() => setReloadKey((key) => key + 1)} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest-700">Geospatial intelligence</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900 md:text-4xl">GIS Map</h1>
          <p className="mt-2 max-w-2xl text-base text-charcoal-600">
            Monitoring zones and tree points plotted from coordinates stored in the registry.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-forest-200 bg-white px-4 py-2 shadow-subtle">
          <Layers className="h-4 w-4 text-forest-700" />
          <span className="text-sm font-medium text-charcoal-700">OpenStreetMap base layer</span>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Zones mapped"
          value={canViewZones ? mappedZones.length : '—'}
          detail={
            canViewZones
              ? `${zoneTotal} zone${zoneTotal === 1 ? '' : 's'} in scope`
              : 'Zone locations require an NGO or Government account'
          }
          icon={MapPin}
          tone="bg-emerald-100 text-emerald-700"
        />
        <StatCard
          label="Tree points"
          value={mappedTrees.length}
          detail={`${treeTotal} tree${treeTotal === 1 ? '' : 's'} in the registry`}
          icon={Trees}
          tone="bg-sky-100 text-sky-700"
        />
        <StatCard
          label="Trees without coordinates"
          value={Math.max(trees.length - mappedTrees.length, 0)}
          detail="Cannot be plotted until coordinates are recorded"
          icon={AlertTriangle}
          tone="bg-amber-100 text-amber-700"
        />
        <StatCard
          label="Trees linked to zones"
          value={zoneLinkedTrees}
          detail="Assigned to a monitoring zone"
          icon={Radio}
          tone="bg-charcoal-100 text-charcoal-700"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.5fr_0.5fr]">
        <Card variant="elevated" padding="none" className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm-200 p-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Recorded positions</p>
              <p className="mt-1 text-sm font-semibold text-charcoal-800">
                {mappedZones.length} zone{mappedZones.length === 1 ? '' : 's'} · {mappedTrees.length} tree point{mappedTrees.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowZones((current) => !current)}
                aria-pressed={showZones}
                disabled={!canViewZones || mappedZones.length === 0}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${showZones ? 'border-forest-300 bg-forest-50 text-forest-800' : 'border-warm-300 bg-white text-charcoal-600'}`}
              >
                Zones
              </button>
              <button
                type="button"
                onClick={() => setShowTrees((current) => !current)}
                aria-pressed={showTrees}
                disabled={mappedTrees.length === 0}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${showTrees ? 'border-forest-300 bg-forest-50 text-forest-800' : 'border-warm-300 bg-white text-charcoal-600'}`}
              >
                Trees
              </button>
              <Button
                variant="outline"
                size="xs"
                leftIcon={<Maximize2 className="h-3.5 w-3.5" />}
                onClick={() => setFitRequest((current) => current + 1)}
                disabled={!hasAnyPoint}
              >
                Fit
              </Button>
            </div>
          </div>

          <div className="relative">
            <MapCanvas
              zones={zones}
              trees={trees}
              selectedZoneId={selectedZoneId}
              onSelectZone={setSelectedZoneId}
              showZones={showZones && canViewZones}
              showTrees={showTrees}
              fitRequest={fitRequest}
            />
            <div className="pointer-events-none absolute bottom-4 left-4 z-[1000] rounded-xl border border-warm-200 bg-white/95 px-3 py-2 text-[11px] font-medium text-charcoal-700 shadow-subtle">
              <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-forest-700" />Zone center and radius</span>
              <span className="mt-1 flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-sky-600" />Tree point</span>
            </div>
            {!hasAnyPoint && (
              <div className="pointer-events-none absolute inset-x-4 top-4 z-[1000] rounded-xl border border-amber-200 bg-amber-50/95 p-3 text-xs font-medium text-amber-900 shadow-subtle">
                No recorded coordinates are available for the current view.
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card variant="elevated" className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Zone directory</p>
                <h2 className="mt-1 text-lg font-extrabold text-charcoal-900">Monitoring zones</h2>
              </div>
              <MapPin className="h-5 w-5 shrink-0 text-forest-700" />
            </div>

            {!canViewZones ? (
              <div className="mt-4 rounded-xl border border-warm-200 bg-warm-50 p-4 text-sm text-charcoal-600">
                <p className="flex items-center gap-2 font-semibold text-charcoal-800">
                  <LockKeyhole className="h-4 w-4 text-charcoal-500" />
                  Zone locations are restricted
                </p>
                <p className="mt-2 text-xs leading-relaxed">
                  Monitoring zone coordinates are available to NGO and Government accounts. Tree points still appear when a tree has recorded coordinates.
                </p>
              </div>
            ) : zoneError ? (
              <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {zoneError}
              </p>
            ) : zones.length === 0 ? (
              <p className="mt-4 rounded-xl border border-warm-200 bg-warm-50 p-4 text-sm text-charcoal-600">
                No monitoring zones are recorded for this account yet.
              </p>
            ) : (
              <div className="mt-4 max-h-[320px] space-y-2 overflow-y-auto pr-1">
                {zones.map((zone) => {
                  const point = zoneLatLng(zone);
                  const zoneTreeCount = trees.filter((tree) => tree.monitoringZoneId === zone.id).length;
                  const isSelected = zone.id === selectedZoneId;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setSelectedZoneId(zone.id)}
                      className={`w-full rounded-xl border px-3.5 py-3 text-left transition-colors ${isSelected ? 'border-forest-300 bg-forest-50' : 'border-warm-200 bg-white hover:bg-warm-50'}`}
                    >
                      <p className="text-sm font-bold text-charcoal-900">{zone.name || zone.zoneCode || zone.id}</p>
                      <p className="mt-1 text-xs text-charcoal-600">{zone.centerLocation || 'Location not recorded'}</p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-charcoal-500">
                        <span>{zone.zoneCode || zone.id}</span>
                        <span>·</span>
                        <span>{zoneTreeCount} tree{zoneTreeCount === 1 ? '' : 's'}</span>
                        <span>·</span>
                        <span className={point ? 'text-emerald-700' : 'text-amber-700'}>
                          {point ? formatLatLng(point) : 'No coordinates'}
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {selectedZone && (
            <Card variant="elevated" className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Selected zone</p>
                  <h2 className="mt-1 text-lg font-extrabold text-charcoal-900">{selectedZone.name}</h2>
                </div>
                <Button variant="ghost" size="xs" onClick={() => setSelectedZoneId(null)}>Clear</Button>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3 border-b border-warm-200 pb-2">
                  <span className="text-charcoal-500">Zone code</span>
                  <span className="font-semibold text-charcoal-900">{selectedZone.zoneCode || selectedZone.id}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-warm-200 pb-2">
                  <span className="text-charcoal-500">Center location</span>
                  <span className="text-right font-semibold text-charcoal-900">{selectedZone.centerLocation || 'Not recorded'}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-warm-200 pb-2">
                  <span className="text-charcoal-500">Coordinates</span>
                  <span className="font-semibold text-charcoal-900">{formatLatLng(selectedZonePoint)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-warm-200 pb-2">
                  <span className="text-charcoal-500">Radius</span>
                  <span className="font-semibold text-charcoal-900">{selectedZone.radiusMeters ? `${selectedZone.radiusMeters} m` : 'Not recorded'}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-b border-warm-200 pb-2">
                  <span className="text-charcoal-500">Trees in zone</span>
                  <span className="font-semibold text-charcoal-900">{selectedZoneTrees.length}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-charcoal-500">Device assigned</span>
                  <span className="font-semibold text-charcoal-900">{selectedZone.activeDeviceId ? 'Yes' : 'No'}</span>
                </div>
              </div>

              {selectedZoneTrees.length > 0 && (
                <div className="mt-4 border-t border-warm-200 pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal-500">Trees</p>
                  <ul className="mt-2 space-y-1 text-xs text-charcoal-700">
                    {selectedZoneTrees.slice(0, 8).map((tree) => (
                      <li key={tree.id} className="flex items-center justify-between gap-2">
                        <span className="font-medium">{tree.treeCode || tree.id}</span>
                        <span className="text-charcoal-500">{tree.speciesName || 'Unknown species'}</span>
                      </li>
                    ))}
                  </ul>
                  {selectedZoneTrees.length > 8 && (
                    <p className="mt-2 text-[11px] text-charcoal-500">+ {selectedZoneTrees.length - 8} more</p>
                  )}
                </div>
              )}
            </Card>
          )}
        </div>
      </section>

      <Card variant="elevated" className="p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">Map coverage</p>
            <h2 className="mt-1 text-lg font-extrabold text-charcoal-900">What is plotted</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-charcoal-600">
              Only coordinates stored in the registry are plotted. Trees without coordinates are counted above but cannot appear on the map, and zone positions are shown only to the organization or government accounts that manage them.
            </p>
          </div>
          {hasAnyPoint ? (
            <Button variant="outline" size="sm" leftIcon={<Maximize2 className="h-4 w-4" />} onClick={() => setFitRequest((current) => current + 1)}>
              Fit map to data
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => navigate('/trees')}>
              Browse tree registry
            </Button>
          )}
        </div>
        <p className="mt-4 border-t border-warm-200 pt-3 text-xs leading-relaxed text-charcoal-500">
          Base map &copy; OpenStreetMap contributors. Satellite imagery and vegetation-index overlays are not available in this platform, so this map shows recorded positions on a standard street map only.
        </p>
      </Card>
    </div>
  );
};

export default MapPage;
