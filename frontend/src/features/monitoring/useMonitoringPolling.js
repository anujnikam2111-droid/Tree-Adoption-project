import { useEffect, useRef, useState } from 'react';
import { monitoringService } from '@/services';

export const POLLING_INTERVALS = [
  { value: 15000, label: '15 seconds' },
  { value: 30000, label: '30 seconds' },
  { value: 60000, label: '1 minute' },
  { value: 0, label: 'Paused' },
];

// The transport contract is intentionally small so a future SSE/WebSocket
// adapter can provide the same subscribe/unsubscribe behavior to the view.
export const createPollingTransport = (fetchLatest = monitoringService.getTreeLatest.bind(monitoringService)) => ({
  subscribe({ treeId, onData, onError, interval, signal, immediate = true }) {
    let timer;
    let stopped = false;
    let inFlight = false;
    const request = async () => {
      if (stopped || inFlight || document.visibilityState === 'hidden') return;
      inFlight = true;
      try {
        onData(await fetchLatest(treeId));
      } catch (error) {
        if (!stopped && error.name !== 'AbortError') onError(error);
      } finally {
        inFlight = false;
      }
    };
    const schedule = () => {
      if (!stopped && interval > 0 && document.visibilityState !== 'hidden') {
        timer = window.setTimeout(async () => {
          await request();
          schedule();
        }, interval);
      }
    };
    if (immediate) request();
    schedule();
    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
      signal?.abort();
    };
  },
});

export const useMonitoringPolling = ({
  treeId,
  enabled = true,
  interval = 30000,
  initialData = null,
  transport = createPollingTransport(),
}) => {
  const [data, setData] = useState(initialData);
  const [isUpdating, setIsUpdating] = useState(false);
  const [networkError, setNetworkError] = useState(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(initialData ? Date.now() : null);
  const activeRef = useRef(false);
  const transportRef = useRef(transport);

  useEffect(() => {
    setData(initialData);
    if (initialData) setLastUpdatedAt(Date.now());
  }, [initialData]);

  useEffect(() => {
    transportRef.current = transport;
  }, [transport]);

  useEffect(() => {
    if (!enabled || !treeId || interval === 0) return undefined;
    let cleanup;
    let visible = document.visibilityState !== 'hidden';
    const controller = new AbortController();
    const start = () => {
      if (activeRef.current || !visible) return;
      activeRef.current = true;
      setIsUpdating(true);
      cleanup = transportRef.current.subscribe({
        treeId,
        interval,
        signal: controller,
        immediate: !initialData,
        onData: (nextData) => {
          setData(nextData);
          setLastUpdatedAt(Date.now());
          setNetworkError(null);
          setIsUpdating(false);
        },
        onError: (error) => {
          setNetworkError(error);
          setIsUpdating(false);
        },
      });
    };
    const stop = () => {
      activeRef.current = false;
      cleanup?.();
      cleanup = undefined;
      setIsUpdating(false);
    };
    const handleVisibility = () => {
      visible = document.visibilityState !== 'hidden';
      if (visible) start();
      else stop();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    start();
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      stop();
      controller.abort();
    };
  }, [enabled, treeId, interval]);

  return { data, isUpdating, networkError, lastUpdatedAt };
};
