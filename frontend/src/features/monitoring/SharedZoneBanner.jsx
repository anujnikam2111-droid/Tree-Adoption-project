import React from 'react';
import { Radio, Cpu } from 'lucide-react';

export const SharedZoneBanner = ({
  zoneName = 'Monitoring Zone',
  zoneCode = 'ZONE',
  deviceId = 'ESP32 Station',
  treeCount = 1,
  className = '',
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-warm-300 bg-warm-50 p-4 md:p-5 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="rounded-lg border border-warm-300 bg-white p-2 text-charcoal-700 shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span               className="text-[11px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white text-charcoal-800 border border-warm-300">
                Shared Zone Monitoring
              </span>
              <span className="text-xs font-mono text-charcoal-500 font-semibold">
                {zoneCode} • {zoneName}
              </span>
            </div>
            <p className="mt-1.5 text-xs md:text-sm text-charcoal-700 leading-relaxed font-medium">
              These measurements represent environmental conditions around this monitoring zone. They are shared by nearby trees and are not individual-tree measurements.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 sm:self-center bg-white border border-warm-300 rounded-lg px-3 py-1.5">
          <Cpu className="w-4 h-4 text-charcoal-700" />
          <div className="text-left text-xs font-mono">
            <span className="text-[10px] text-charcoal-500 block uppercase font-bold">Assigned ESP32</span>
            <span className="font-bold text-charcoal-900">{deviceId || 'Station Pending'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
