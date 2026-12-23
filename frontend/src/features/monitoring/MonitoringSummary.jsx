import React from 'react';
import { Wind, Activity, Thermometer, Droplets, Clock, ShieldCheck, Cpu, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ZoneStatusBadge } from './ZoneStatusBadge';
import { displayAirQuality } from '@/utils/airQuality';

export const MonitoringSummary = ({
  latestReading,
  zoneStatus = 'online',
  deviceId = 'ESP32-001',
  zoneName = 'Monitoring Zone',
  lastSeenAt,
  onRefresh,
  isRefreshing = false,
}) => {
  if (!latestReading) {
    return (
      <Card variant="warm" className="p-6 text-center">
        <ZoneStatusBadge status={zoneStatus} />
        <h4 className="mt-3 text-lg font-bold text-charcoal-900">No telemetry recorded yet</h4>
        <p className="mt-1 text-sm text-charcoal-600">
          This monitoring zone is awaiting its first transmission from station {deviceId}.
        </p>
      </Card>
    );
  }

  const { oxygen, temperature, humidity, sensorTimestamp, receivedAt, payloadHash } = latestReading;
  const airQuality = displayAirQuality(latestReading.airQuality);
  const hasOxygen = oxygen?.value !== undefined;
  // Only interpret the air-quality reading as an AQI when the payload says so.
  // A raw MQ135 ADC value must never be presented as AQI.
  const isAqiReading = /aqi/i.test(`${airQuality?.metric || ''} ${airQuality?.unit || ''}`);

  // Format timestamps
  const formatTime = (ts) => {
    if (!ts) return '—';
    const date = new Date(ts);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
      ' (' + date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ')';
  };

  // AQI color & description
  const getAqiDetails = (val) => {
    if (val <= 50) return { label: 'Good (Healthy air)', textClass: 'text-emerald-700', bgClass: 'bg-emerald-50 border-emerald-200' };
    if (val <= 100) return { label: 'Moderate (Acceptable)', textClass: 'text-amber-700', bgClass: 'bg-amber-50 border-amber-200' };
    if (val <= 150) return { label: 'Sensitive (Sub-optimal)', textClass: 'text-orange-700', bgClass: 'bg-orange-50 border-orange-200' };
    return { label: 'Unhealthy (Action needed)', textClass: 'text-rose-700', bgClass: 'bg-rose-50 border-rose-200' };
  };

  const aqiInfo = isAqiReading ? getAqiDetails(airQuality?.value || 0) : null;

  return (
    <div className="space-y-4">
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white/70 backdrop-blur-xs p-3 rounded-2xl border border-warm-200 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <ZoneStatusBadge status={zoneStatus} />
          <span className="text-xs text-charcoal-500 hidden sm:inline">
            Zone: <strong className="text-charcoal-800">{zoneName}</strong>
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-charcoal-600">
          <span className="flex items-center gap-1 font-mono text-[11px]">
            <Clock className="w-3.5 h-3.5 text-forest-700" />
            Last reading: <strong>{formatTime(sensorTimestamp)}</strong>
          </span>
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-1.5 rounded-lg border border-warm-300 hover:bg-warm-100 text-charcoal-700 transition-colors cursor-pointer"
              title="Refresh telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className={`grid gap-4 sm:grid-cols-2 ${hasOxygen ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        {/* Oxygen Measurement Card (only when the station actually reports oxygen) */}
        {hasOxygen && (
          <div className="relative overflow-hidden rounded-2xl border border-forest-200 bg-gradient-to-br from-forest-50/80 via-white to-warm-50 p-5 shadow-card hover:shadow-card-hover transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-forest-800 font-mono flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-forest-700" />
                Oxygen Concentration
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-forest-100 text-forest-900 border border-forest-200">
                Sensor Unit: {oxygen?.unit || '%'}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-charcoal-900 font-display">
                {oxygen.value.toFixed(1)}
              </span>
              <span className="text-xl font-bold text-forest-700">{oxygen?.unit || '%'}</span>
            </div>

            <div className="mt-3 pt-3 border-t border-forest-100 flex items-center justify-between text-xs text-charcoal-600">
              <span>Ambient Atmospheric Range:</span>
              <span className="font-mono font-bold text-forest-900">20.8% – 21.1%</span>
            </div>
          </div>
        )}

        {/* Air Quality / raw sensor Card */}
        <div className="relative overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-warm-50 p-5 shadow-card hover:shadow-card-hover transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 font-mono flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-teal-700" />
              {isAqiReading ? 'Air Quality Index' : 'Air Quality'}
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-200">
              {airQuality?.metric || airQuality?.unit || 'Sensor reading'}
            </span>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold text-charcoal-900 font-display">
              {airQuality?.value !== undefined ? airQuality.value : '—'}
            </span>
            <span className="text-xs font-mono font-bold text-charcoal-500 uppercase">{airQuality?.unit || ''}</span>
          </div>

          <div className="mt-3 pt-3 border-t border-teal-100 flex items-center justify-between text-xs">
            <span className="text-charcoal-600">{isAqiReading ? 'Zone condition:' : 'Measurement type:'}</span>
            {isAqiReading ? (
              <span className={`font-semibold px-2 py-0.5 rounded-md border text-[11px] ${aqiInfo.bgClass} ${aqiInfo.textClass}`}>
                {aqiInfo.label}
              </span>
            ) : (
              <span className="font-mono font-semibold px-2 py-0.5 rounded-md border border-warm-300 bg-warm-50 text-[11px] text-charcoal-700">
                {airQuality?.metric || 'Raw sensor value'}
              </span>
            )}
          </div>
        </div>

        {/* Ambient Climate Card */}
        <div className="relative overflow-hidden rounded-2xl border border-warm-200 bg-white p-5 shadow-card hover:shadow-card-hover transition-all sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-600 font-mono">
              Ambient Microclimate
            </span>
            <span className="text-[10px] font-mono text-charcoal-500">Co-located sensors</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-warm-200 bg-warm-50/80 p-3">
              <div className="flex items-center gap-1 text-[11px] text-charcoal-500 font-medium">
                <Thermometer className="w-3.5 h-3.5 text-amber-600" />
                Temperature
              </div>
              <div className="mt-1 font-bold text-lg text-charcoal-900">
                {temperature?.value !== undefined ? `${temperature.value} ${temperature.unit || '°C'}` : '—'}
              </div>
            </div>

            <div className="rounded-xl border border-warm-200 bg-warm-50/80 p-3">
              <div className="flex items-center gap-1 text-[11px] text-charcoal-500 font-medium">
                <Droplets className="w-3.5 h-3.5 text-sky-600" />
                Relative Humidity
              </div>
              <div className="mt-1 font-bold text-lg text-charcoal-900">
                {humidity?.value !== undefined ? `${humidity.value} ${humidity.unit || '%'}` : '—'}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-warm-100 flex items-center justify-between text-[11px] font-mono text-charcoal-500">
            <span>Hardware Station:</span>
            <span className="font-bold text-charcoal-900">{deviceId}</span>
          </div>
        </div>
      </div>

      {/* Telemetry Authenticity & Audit Strip */}
      <div className="rounded-xl border border-warm-200 bg-warm-50/80 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-3 font-mono text-charcoal-600">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-forest-700" />
          <span>Server Verified: <strong>{formatTime(receivedAt)}</strong></span>
        </div>
        {payloadHash && (
          <div className="truncate max-w-xs md:max-w-md text-[11px] text-charcoal-500" title={payloadHash}>
            SHA-256 Hash: <span className="font-mono text-charcoal-700">{payloadHash.slice(0, 16)}...</span>
          </div>
        )}
      </div>
    </div>
  );
};
