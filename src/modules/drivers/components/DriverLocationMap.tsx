import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { MapPin, Navigation, RefreshCw, Clock, AlertTriangle } from 'lucide-react';
import Card from '../../../components/ui/Card';
import api from '../../../services/api';
import { Driver } from '../types';
import { DRIVER_STATUS_LABELS } from '../constants';

interface GpsLog {
  id: string;
  driverId: string;
  lat: number;
  lng: number;
  timestamp: string;
}

interface DriverMapProps {
  drivers: Driver[];
}

// Unique colors for each driver (up to 12, then repeats)
const DRIVER_COLORS = [
  '#3b82f6', // blue
  '#ef4444', // red
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#10b981', // emerald
  '#f97316', // orange
  '#6366f1', // indigo
  '#14b8a6', // teal
  '#e11d48', // rose
  '#84cc16', // lime
];

const STATUS_ICONS: Record<string, string> = {
  available: '🟢',
  delivering: '🚚',
  leave: '😴',
  inactive: '⚫',
  blocked: '🔒',
};

export const DriverLocationMap: React.FC<DriverMapProps> = ({ drivers }) => {
  const [gpsLogs, setGpsLogs] = useState<GpsLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [focusedDriver, setFocusedDriver] = useState<string | null>(null);

  const fetchLocations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<GpsLog[]>('/drivers/locations');
      setGpsLogs(data);
      setLastRefresh(new Date());
    } catch (err) {
      console.error('Failed to fetch GPS logs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 30000);
    return () => clearInterval(interval);
  }, [fetchLocations]);

  // Assign each driver a unique color by index
  const driverColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    drivers.forEach((d, i) => {
      map[d.id] = DRIVER_COLORS[i % DRIVER_COLORS.length];
    });
    return map;
  }, [drivers]);

  const driverLocations = drivers.map(driver => {
    const logs = gpsLogs.filter(g => g.driverId === driver.id);
    const latest = logs.length > 0 ? logs[0] : null;
    return { driver, gps: latest };
  }).filter(d => d.gps && d.gps.lat !== 0 && d.gps.lng !== 0);

  const driversWithoutGPS = drivers.filter(
    d => !driverLocations.find(dl => dl.driver.id === d.id)
  );

  const focused = focusedDriver
    ? driverLocations.find(d => d.driver.id === focusedDriver)
    : null;

  const center = focused?.gps
    ? { lat: focused.gps.lat, lng: focused.gps.lng }
    : driverLocations.length > 0
      ? { lat: driverLocations[0].gps!.lat, lng: driverLocations[0].gps!.lng }
      : { lat: 10.762622, lng: 106.660172 };

  // Build Leaflet map with unique colored markers per driver
  const mapHtml = useMemo(() => {
    const markers = driverLocations.map(({ driver, gps }) => {
      const color = driverColorMap[driver.id] || '#64748b';
      const statusLabel = DRIVER_STATUS_LABELS[driver.status] || driver.status;
      const statusIcon = STATUS_ICONS[driver.status] || '📍';
      const time = gps ? new Date(gps.timestamp).toLocaleTimeString('vi-VN') : '';
      const isFocused = focusedDriver === driver.id;
      const initials = driver.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
      return `
        // Circle marker
        L.circleMarker([${gps!.lat}, ${gps!.lng}], {
          radius: ${isFocused ? 16 : 12},
          fillColor: '${color}',
          color: '#fff',
          weight: ${isFocused ? 4 : 2},
          opacity: 1,
          fillOpacity: 0.9
        }).addTo(map).bindPopup(\`
          <div style="font-family:system-ui;min-width:160px">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <div style="width:28px;height:28px;border-radius:50%;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900">${initials}</div>
              <div>
                <p style="font-weight:900;font-size:13px;margin:0">${driver.name}</p>
                <p style="font-size:10px;color:#94a3b8;font-family:monospace;margin:0">${driver.code}</p>
              </div>
            </div>
            <p style="font-size:11px;margin:6px 0 0">${statusIcon} ${statusLabel}</p>
            <hr style="border:none;border-top:1px solid #f1f5f9;margin:6px 0"/>
            <p style="font-size:9px;color:#94a3b8;margin:0">📍 ${gps!.lat.toFixed(6)}, ${gps!.lng.toFixed(6)}</p>
            <p style="font-size:9px;color:#94a3b8;margin:2px 0 0">🕒 ${time}</p>
          </div>
        \`);

        // Name label next to marker
        L.marker([${gps!.lat}, ${gps!.lng}], {
          icon: L.divIcon({
            className: '',
            html: '<div style="background:${color};color:#fff;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:800;font-family:system-ui;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.15);border:2px solid #fff;transform:translate(16px,-8px)">${driver.name}</div>',
            iconSize: [0, 0]
          })
        }).addTo(map);
      `;
    }).join('\n');

    return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"><\/script>
<style>
  html,body,#map{margin:0;padding:0;width:100%;height:100%}
  .leaflet-popup-content-wrapper{border-radius:14px;box-shadow:0 4px 20px rgba(0,0,0,.12)}
  .leaflet-popup-content{margin:12px 14px}
</style>
</head><body>
<div id="map"></div>
<script>
  var map = L.map('map',{zoomControl:true}).setView([${center.lat},${center.lng}],${focusedDriver ? 15 : 13});
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
    attribution:'© OpenStreetMap',
    maxZoom:19
  }).addTo(map);
  ${markers}
  ${driverLocations.length > 1 && !focusedDriver ? `
    var bounds = L.latLngBounds([${driverLocations.map(d => `[${d.gps!.lat},${d.gps!.lng}]`).join(',')}]);
    map.fitBounds(bounds, {padding: [50, 50]});
  ` : ''}
<\/script>
</body></html>`;
  }, [driverLocations, center, focusedDriver, driverColorMap]);

  return (
    <div className="space-y-4">
      <Card className="p-0 overflow-hidden relative border-none shadow-lg bg-white">
        <div className="relative h-[500px]">
          <iframe
            key={`map-${focusedDriver}-${driverLocations.length}-${lastRefresh.getTime()}`}
            srcDoc={mapHtml}
            className="w-full h-full border-0"
            title="Driver Map"
          />

          {/* Bottom-right refresh */}
          <div className="absolute bottom-4 right-4 z-10">
            <button
              onClick={fetchLocations}
              className={`w-10 h-10 bg-white rounded-xl shadow-lg border border-slate-100 flex items-center justify-center text-slate-500 hover:text-blue-600 transition-colors ${loading ? 'animate-spin' : ''}`}
              title="Làm mới vị trí"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom-left info */}
          <div className="absolute bottom-4 left-4 z-10">
            <div className="bg-white/95 backdrop-blur px-4 py-3 rounded-xl shadow-lg border border-slate-100">
              <div className="flex items-center justify-between gap-4 mb-1">
                <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" /> Vị trí tài xế
                </h3>
                <span className="text-[9px] text-slate-400 font-mono">
                  {lastRefresh.toLocaleTimeString('vi-VN')}
                </span>
              </div>
              <div className="flex gap-3 text-[10px]">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-slate-500">{driverLocations.length} có GPS</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-slate-300" />
                  <span className="text-slate-500">{driversWithoutGPS.length} không GPS</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Driver cards — color matches map markers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {driverLocations.map(({ driver, gps }) => {
          const color = driverColorMap[driver.id] || '#64748b';
          return (
            <Card
              key={driver.id}
              onClick={() => setFocusedDriver(focusedDriver === driver.id ? null : driver.id)}
              className={`p-3 border-2 shadow-sm hover:shadow-md transition-all cursor-pointer ${
                focusedDriver === driver.id ? 'bg-slate-50' : ''
              }`}
              style={{ borderColor: focusedDriver === driver.id ? color : 'transparent' }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shadow-sm"
                  style={{ backgroundColor: color }}
                >
                  {driver.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{driver.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{driver.code}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-600">
                    {STATUS_ICONS[driver.status]} {DRIVER_STATUS_LABELS[driver.status]}
                  </p>
                  {gps && (
                    <p className="text-[8px] text-slate-400 flex items-center gap-0.5 justify-end">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(gps.timestamp).toLocaleTimeString('vi-VN')}
                    </p>
                  )}
                </div>
              </div>
              {gps && (
                <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full border-2 border-white shadow-sm" style={{ backgroundColor: color }} />
                  <p className="text-[9px] text-slate-400 font-mono">
                    {gps.lat.toFixed(6)}, {gps.lng.toFixed(6)}
                  </p>
                </div>
              )}
            </Card>
          );
        })}

        {driversWithoutGPS.map(driver => (
          <Card key={driver.id} className="p-3 border-2 border-transparent shadow-sm opacity-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-400 text-xs font-black">
                {driver.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-500 truncate">{driver.name}</p>
                <p className="text-[10px] text-slate-400 font-mono">{driver.code}</p>
              </div>
              <span className="text-[9px] text-amber-500 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Không GPS
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
