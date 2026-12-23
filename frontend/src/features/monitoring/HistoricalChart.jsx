import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Calendar, AlertCircle, BarChart3, Wind, Activity } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { displayAirQuality } from '@/utils/airQuality';

export const HistoricalChart = ({
  historyData,
  historyError = null,
  timeframe = '24h',
  onTimeframeChange,
  customRange = { from: '', to: '' },
  onCustomRangeChange,
  isLoading = false,
  onRetry,
}) => {
  const [selectedMetric, setSelectedMetric] = useState('oxygen'); // 'oxygen' | 'airQuality' | 'both'

  const readings = historyData?.readings || [];
  const stats = historyData?.stats || {};
  const hasGaps = (historyData?.series || []).some((item) => item.isGapMarker);

  // Format chart data
  const chartPoints = readings.map((r) => {
    const stamp = r.timestamp || r.sensorTimestamp;
    const d = new Date(stamp);
    let label;
    if (timeframe === '24h') {
      label = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else {
      label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    }

    return {
      time: label,
      rawTimestamp: stamp,
      oxygen: r.oxygen?.value,
      airQuality: displayAirQuality(r.airQuality)?.value,
      temperature: r.temperature?.value,
      deviceId: r.deviceId,
    };
  });

  const hasOxygen = chartPoints.some((point) => point.oxygen != null);
  const displayReading = readings.find((reading) => reading.airQuality?.metric);
  const displayAir = displayAirQuality(displayReading?.airQuality);
  const airQualityMetric = displayAir?.metric || '';
  const airQualityUnit = displayAir?.unit || '';
  const oxygenUnit = readings.find((reading) => reading.oxygen?.unit)?.oxygen.unit || '%';
  const airQualityLabel = airQualityMetric
    ? `${airQualityMetric}${airQualityUnit ? ` (${airQualityUnit})` : ''}`
    : `Air quality${airQualityUnit ? ` (${airQualityUnit})` : ''}`;
  // Stations without an oxygen sensor must land on the metric they actually report.
  const activeMetric = !hasOxygen && selectedMetric !== 'airQuality' ? 'airQuality' : selectedMetric;

  return (
    <Card variant="elevated" className="p-5 md:p-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest-700 font-mono">
            <BarChart3 className="w-4 h-4" />
            Historical Environmental Series
          </div>
          <h3 className="mt-1 text-xl font-extrabold text-charcoal-900 font-display">
            Shared Zone Telemetry Records
          </h3>
          <p className="mt-0.5 text-xs text-charcoal-600">
            Real physical sensor readings recorded by station{' '}
            <strong className="text-charcoal-900 font-mono">{historyData?.deviceId || 'ESP32'}</strong>.
          </p>
        </div>

        {/* Range Selector */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Historical time range">
          {['24h', '7d', '30d', 'custom'].map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => onTimeframeChange(tf)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                timeframe === tf
                  ? 'bg-forest-800 text-white shadow-2xs'
                  : 'bg-warm-100 text-charcoal-700 hover:bg-warm-200'
              }`}
              aria-pressed={timeframe === tf}
            >
              {tf === 'custom' ? 'Custom Range' : tf.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Range Inputs */}
      {timeframe === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 p-3 bg-warm-50 border border-warm-200 rounded-xl text-xs">
          <Calendar className="w-4 h-4 text-forest-700" />
          <span className="font-semibold text-charcoal-700">From:</span>
          <input
            type="date"
            value={customRange.from}
            onChange={(e) => onCustomRangeChange({ ...customRange, from: e.target.value })}
            className="px-2.5 py-1 bg-white border border-warm-300 rounded-lg text-charcoal-900 text-xs focus:ring-1 focus:ring-forest-600 outline-none"
          />
          <span className="font-semibold text-charcoal-700">To:</span>
          <input
            type="date"
            value={customRange.to}
            onChange={(e) => onCustomRangeChange({ ...customRange, to: e.target.value })}
            className="px-2.5 py-1 bg-white border border-warm-300 rounded-lg text-charcoal-900 text-xs focus:ring-1 focus:ring-forest-600 outline-none"
          />
        </div>
      )}

      {/* Metric Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-warm-200 pb-2 text-xs" role="group" aria-label="Chart metric">
        <span className="text-charcoal-500 font-semibold mr-1">Display:</span>
        {hasOxygen && (
          <button
            onClick={() => setSelectedMetric('oxygen')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
              activeMetric === 'oxygen' ? 'bg-forest-100 text-forest-900 font-bold border border-forest-300' : 'text-charcoal-600 hover:bg-warm-100'
            }`}
            aria-pressed={activeMetric === 'oxygen'}
          >
            <Wind className="w-3.5 h-3.5 text-forest-700" />
            Oxygen ({oxygenUnit})
          </button>
        )}
        <button
          onClick={() => setSelectedMetric('airQuality')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
            activeMetric === 'airQuality' ? 'bg-teal-100 text-teal-900 font-bold border border-teal-300' : 'text-charcoal-600 hover:bg-warm-100'
          }`}
          aria-pressed={activeMetric === 'airQuality'}
        >
          <Activity className="w-3.5 h-3.5 text-teal-700" />
          {airQualityLabel}
        </button>
        {hasOxygen && (
          <button
            onClick={() => setSelectedMetric('both')}
            className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
              activeMetric === 'both' ? 'bg-warm-200 text-charcoal-900 font-bold border border-warm-400' : 'text-charcoal-600 hover:bg-warm-100'
            }`}
            aria-pressed={activeMetric === 'both'}
          >
            Combined View
          </button>
        )}
      </div>

      {/* Chart Section */}
      {isLoading ? (
        <div className="h-72 flex items-center justify-center text-charcoal-500">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-forest-700 mr-2" />
          Loading telemetry series...
        </div>
      ) : chartPoints.length === 0 && historyError ? (
        <div className="h-64 flex flex-col items-center justify-center text-charcoal-600 bg-amber-50/70 rounded-2xl border border-amber-200 px-6 text-center">
          <AlertCircle className="w-8 h-8 text-amber-600 mb-2" />
          <p className="font-bold text-sm">Historical telemetry unavailable</p>
          <p className="text-xs text-charcoal-500 mt-1 max-w-md">{historyError}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 cursor-pointer"
            >
              Retry history
            </button>
          )}
        </div>
      ) : chartPoints.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center text-charcoal-500 bg-warm-50 rounded-2xl border border-warm-200">
          <AlertCircle className="w-8 h-8 text-charcoal-400 mb-2" />
          <p className="font-bold text-sm">No telemetry records found for this period</p>
          <p className="text-xs text-charcoal-400 mt-1">Try selecting a broader timeframe like 30 Days.</p>
        </div>
      ) : (
        <div className="h-72 w-full" role="img" aria-label={`Historical environmental chart showing ${activeMetric === 'both' ? 'oxygen and air quality' : activeMetric === 'oxygen' ? 'oxygen' : 'air quality'} readings`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartPoints} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d8" vertical={false} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#736d65' }}
              />
              <YAxis
                yAxisId="left"
                domain={['auto', 'auto']}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#736d65' }}
              />
              {activeMetric === 'both' && (
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={['auto', 'auto']}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#736d65' }}
                />
              )}
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #dcd5ca',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  fontSize: '12px',
                }}
                formatter={(val, name) => [
                  name === `Oxygen (${oxygenUnit})`
                    ? `${val}${oxygenUnit}`
                    : `${val}${airQualityUnit ? ` ${airQualityUnit}` : ''}`,
                  name,
                ]}
                labelFormatter={(lbl, items) => {
                  const item = items?.[0]?.payload;
                  return item?.rawTimestamp
                    ? new Date(item.rawTimestamp).toLocaleString()
                    : lbl;
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />

              {(activeMetric === 'oxygen' || activeMetric === 'both') && (
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="oxygen"
                  name={`Oxygen (${oxygenUnit})`}
                  stroke="#1d6a4f"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#1d6a4f' }}
                  activeDot={{ r: 6 }}
                />
              )}

              {(activeMetric === 'airQuality' || activeMetric === 'both') && (
                <Line
                  yAxisId={activeMetric === 'both' ? 'right' : 'left'}
                  type="monotone"
                  dataKey="airQuality"
                  name={airQualityLabel}
                  stroke="#0f766e"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#0f766e' }}
                  activeDot={{ r: 6 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Data Gaps Indicator per PRD-ZONE-10 */}
      {hasGaps && (
        <div className="flex items-center gap-2 p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            <strong>Transmission Gaps Detected:</strong> Unrecorded intervals reflect actual station offline periods. Data is not fabricated or interpolated.
          </span>
        </div>
      )}

      {/* Summary Statistics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-warm-200">
        <div className="p-3 bg-warm-50 rounded-xl border border-warm-200">
          <span className="text-[10px] uppercase font-bold text-charcoal-500 tracking-wider block font-mono">
            Readings Count
          </span>
          <span className="text-xl font-extrabold text-charcoal-900 block mt-1">
            {stats.count || chartPoints.length}
          </span>
          <span className="text-[11px] text-charcoal-500">Accepted records</span>
        </div>

        {hasOxygen && (
          <div className="p-3 bg-forest-50/80 rounded-xl border border-forest-200">
            <span className="text-[10px] uppercase font-bold text-forest-700 tracking-wider block font-mono">
              Avg Oxygen
            </span>
            <span className="text-xl font-extrabold text-forest-900 block mt-1">
              {stats.oxygen?.avg !== undefined ? `${stats.oxygen.avg}${oxygenUnit}` : '—'}
            </span>
            <span className="text-[11px] text-forest-700">
              Min: {stats.oxygen?.min || '—'}{oxygenUnit} • Max: {stats.oxygen?.max || '—'}{oxygenUnit}
            </span>
          </div>
        )}

        <div className="p-3 bg-teal-50/80 rounded-xl border border-teal-200">
          <span className="text-[10px] uppercase font-bold text-teal-700 tracking-wider block font-mono">
            {airQualityMetric ? `Avg ${airQualityMetric}` : 'Avg Air quality'}
          </span>
          <span className="text-xl font-extrabold text-teal-900 block mt-1">
            {stats.airQuality?.avg !== undefined ? `${stats.airQuality.avg}${airQualityUnit ? ` ${airQualityUnit}` : ''}` : '—'}
          </span>
          <span className="text-[11px] text-teal-700">
            Min: {stats.airQuality?.min || '—'} • Max: {stats.airQuality?.max || '—'}
          </span>
        </div>

        <div className="p-3 bg-warm-50 rounded-xl border border-warm-200">
          <span className="text-[10px] uppercase font-bold text-charcoal-500 tracking-wider block font-mono">
            Hardware Station
          </span>
          <span className="text-sm font-bold text-charcoal-900 block mt-1 font-mono">
            {historyData?.deviceId || 'ESP32'}
          </span>
          <span className="text-[11px] text-charcoal-500">Zone-level sensor</span>
        </div>
      </div>
    </Card>
  );
};
