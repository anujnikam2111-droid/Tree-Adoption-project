import React, { useEffect, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Radio, AlertTriangle, RefreshCw, Cpu, Activity, Play, WifiOff } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { authService, monitoringZoneService } from '@/services';
import { SharedZoneBanner } from './SharedZoneBanner';
import { MonitoringSummary } from './MonitoringSummary';
import { HistoricalChart } from './HistoricalChart';

export const TreeMonitoringSection = ({ treeId, treeCode }) => {
  const { showToast } = useToast();
  const [latestData, setLatestData] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [timeframe, setTimeframe] = useState('24h');
  const [customRange, setCustomRange] = useState({ from: '', to: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [historyError, setHistoryError] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const { data: currentUser } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authService.getCurrentUser,
    retry: false,
    staleTime: 60000,
  });
  const canSimulate = ['ngo', 'government', 'admin'].includes(currentUser?.role);

  // Fetch monitoring data
  const fetchData = useCallback(async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    else setIsRefreshing(true);
    setError(null);

    const customRangeIncomplete = timeframe === 'custom' && (!customRange.from || !customRange.to);
    try {
      // Latest and history load independently so a history failure never hides a live reading.
      const [latestResult, historyResult] = await Promise.allSettled([
        monitoringZoneService.getTreeLatestMonitoring(treeId),
        customRangeIncomplete
          ? Promise.resolve(null)
          : monitoringZoneService.getTreeHistoricalMonitoring(treeId, {
            timeframe,
            from: customRange.from,
            to: customRange.to,
          }),
      ]);

      if (latestResult.status === 'rejected') throw latestResult.reason;
      setLatestData(latestResult.value);

      if (historyResult.status === 'rejected') {
        console.error('[TreeMonitoringSection] History error:', historyResult.reason);
        setHistoryData(null);
        setHistoryError(historyResult.reason?.message || 'Unable to load historical telemetry.');
      } else {
        setHistoryData(historyResult.value || null);
        setHistoryError(null);
      }
    } catch (err) {
      console.error('[TreeMonitoringSection] Fetch error:', err);
      setError(err.message || 'Unable to load shared zone telemetry.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [treeId, timeframe, customRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle live simulation
  const handleSimulateTelemetry = async () => {
    if (!latestData?.deviceId) return;
    setIsSimulating(true);
    try {
      await monitoringZoneService.simulateTelemetry({ deviceId: latestData.deviceId });
      showToast({
        type: 'success',
        title: 'ESP32 Reading Ingested',
        message: `Station ${latestData.deviceId} transmitted a fresh environmental reading to this zone.`,
      });
      await fetchData(true);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Simulation failed',
        message: err.message,
      });
    } finally {
      setIsSimulating(false);
    }
  };

  // Handle simulate offline
  const handleSimulateOffline = async () => {
    if (!latestData?.deviceId) return;
    try {
      await monitoringZoneService.simulateDeviceOffline(latestData.deviceId);
      showToast({
        type: 'info',
        title: 'Station Status Pushed to Offline',
        message: `Station ${latestData.deviceId} timestamp shifted back. All trees in this zone will reflect Offline state.`,
      });
      await fetchData(true);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Offline simulation failed',
        message: err.message,
      });
    }
  };

  if (isLoading) {
    return (
      <Card variant="warm" className="p-8 text-center space-y-3">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-forest-700" />
        <h4 className="font-bold text-charcoal-900">Connecting to shared zone telemetry station...</h4>
        <p className="text-xs text-charcoal-500">Resolving tree membership and sensor timestamps.</p>
      </Card>
    );
  }

  if (error) {
    return (
      <Card variant="warm" className="p-6 text-center space-y-3">
        <AlertTriangle className="mx-auto w-8 h-8 text-amber-600" />
        <h4 className="font-bold text-charcoal-900">Monitoring Station Unavailable</h4>
        <p className="text-sm text-charcoal-600 max-w-md mx-auto">{error}</p>
        <Button variant="outline" size="sm" onClick={() => fetchData()}>
          <RefreshCw className="w-3.5 h-3.5 mr-1" /> Retry Connection
        </Button>
      </Card>
    );
  }

  if (!latestData?.hasMonitoring) {
    return (
      <Card variant="warm" className="p-6 text-center space-y-2">
        <Radio className="mx-auto w-8 h-8 text-charcoal-400" />
        <h4 className="font-bold text-charcoal-800">Unassigned to Monitoring Zone</h4>
        <p className="text-sm text-charcoal-600 max-w-md mx-auto">
          {latestData?.message || 'This tree has not yet been assigned to a physical ESP32 monitoring zone.'}
        </p>
      </Card>
    );
  }

  const { monitoringZone, deviceId, zoneStatus, latestReading, disclaimer } = latestData;

  return (
    <div className="space-y-6">
      {/* 1. Mandatory Shared Zone Banner with explicit disclaimer */}
      <SharedZoneBanner
        zoneName={monitoringZone?.name}
        zoneCode={monitoringZone?.zoneCode}
        deviceId={deviceId}
        treeCount={monitoringZone?.treeCount || 1}
      />

      {/* 2. Interactive Testing & Simulation Bar (organization operators only) */}
      {canSimulate && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white border border-warm-200 rounded-2xl text-xs shadow-2xs">
          <div className="flex items-center gap-2 text-charcoal-600">
            <Cpu className="w-4 h-4 text-forest-700" />
            <span>IoT Hardware Controls:</span>
            <span className="font-mono font-bold text-charcoal-900">{deviceId}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSimulateTelemetry}
              disabled={isSimulating}
              className="text-xs"
            >
              <Play className={`w-3.5 h-3.5 mr-1 text-emerald-600 ${isSimulating ? 'animate-spin' : ''}`} />
              Trigger ESP32 Telemetry
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleSimulateOffline}
              className="text-xs text-rose-700 hover:text-rose-800 border-rose-200 hover:bg-rose-50"
            >
              <WifiOff className="w-3.5 h-3.5 mr-1" />
              Simulate Station Offline
            </Button>
          </div>
        </div>
      )}

      {/* 3. Latest Telemetry Metrics */}
      <MonitoringSummary
        latestReading={latestReading}
        zoneStatus={zoneStatus}
        deviceId={deviceId}
        zoneName={monitoringZone?.name}
        lastSeenAt={latestData?.lastSeenAt}
        onRefresh={() => fetchData(true)}
        isRefreshing={isRefreshing}
      />

      {/* 4. Historical Time-Series Chart */}
      <HistoricalChart
        historyData={historyData}
        historyError={historyError}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        customRange={customRange}
        onCustomRangeChange={setCustomRange}
        isLoading={isRefreshing}
        onRetry={() => fetchData(true)}
      />
    </div>
  );
};
