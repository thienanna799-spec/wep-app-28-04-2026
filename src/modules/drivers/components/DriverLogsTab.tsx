import React, { useState, useEffect, useCallback } from 'react';
import {
  Fuel, Clock, Camera, RefreshCw, Search, AlertTriangle,
  ChevronLeft, ChevronRight, Truck, CalendarDays, MapPin,
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import { formatCurrency } from '../../../utils/format';
import api from '../../../services/api';
import PhotoLightbox from './PhotoLightbox';
import { Driver, Vehicle } from '../types';

interface FuelEntry {
  id: string;
  fuelKm: number | null;
  fuelKmPhoto: string | null;
  fuelCost: number | null;
  fuelCostPhoto: string | null;
  fuelPricePerLiter: number | null;
  fuelPricePhoto: string | null;
  fuelVolume: number | null;
  fuelNotes: string | null;
  createdAt: string;
}

interface DailyLog {
  id: string;
  logDate: string;
  vehicleId: string;
  driverId: string;
  plateNumber: string;
  driverName: string;
  startKm: number | null;
  startKmPhoto: string | null;
  checkInTime: string | null;
  endKm: number | null;
  endKmPhoto: string | null;
  checkOutTime: string | null;
  totalKm: number | null;
  status: string;
  fuelEntries: FuelEntry[];
  vehicle?: { id: string; plateNumber: string; type: string };
  driver?: { id: string; name: string; code: string; avatar?: string };
}

// Flatten log into display rows: 1 session row + N fuel rows
interface DisplayRow {
  type: 'session' | 'fuel';
  log: DailyLog;
  fuelEntry?: FuelEntry;
  isFirst: boolean; // first row of this log group
  groupSize: number; // total rows in this group
}

interface DriverLogsTabProps {
  fuelLogs: any[];
  maintenances: any[];
  drivers: Driver[];
  vehicles: Vehicle[];
}

// Clickable value — click opens lightbox if photo exists
const ClickableValue: React.FC<{
  value: string | number | null;
  photo: string | null;
  format?: 'km' | 'currency' | 'price';
  onViewPhoto: (src: string, alt: string) => void;
  label: string;
}> = ({ value, photo, format, onViewPhoto, label }) => {
  if (value === null || value === undefined) return <span className="text-slate-300">—</span>;

  let displayValue: string;
  switch (format) {
    case 'km':
      displayValue = Number(value).toLocaleString('vi-VN');
      break;
    case 'currency':
      displayValue = formatCurrency(Number(value));
      break;
    case 'price':
      displayValue = `${Number(value).toLocaleString('vi-VN')}`;
      break;
    default:
      displayValue = String(value);
  }

  if (photo) {
    return (
      <button
        onClick={() => onViewPhoto(photo, label)}
        className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold transition-colors group"
        title="Click để xem ảnh chứng từ"
      >
        <span className="group-hover:underline">{displayValue}</span>
        <Camera className="w-3 h-3 opacity-50 group-hover:opacity-100" />
      </button>
    );
  }

  // No photo — show warning for KM values
  if (format === 'km' || format === 'currency') {
    return (
      <span className="font-semibold text-slate-700 inline-flex items-center gap-1" title="Chưa có ảnh chứng từ">
        {displayValue}
        <AlertTriangle className="w-3 h-3 text-amber-400" />
      </span>
    );
  }

  return <span className="font-semibold text-slate-700">{displayValue}</span>;
};

const DriverLogsTab: React.FC<DriverLogsTabProps> = ({ drivers, vehicles }) => {
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);

  // Filters
  const [filterPlate, setFilterPlate] = useState('');
  const [filterDriver, setFilterDriver] = useState('');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);

  // Pagination
  const [page, setPage] = useState(1);
  const perPage = 15;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      let url = '/daily-logs?';
      if (dateFrom) url += `from=${dateFrom}&`;
      if (dateTo) url += `to=${dateTo}&`;
      if (filterPlate) url += `plateNumber=${encodeURIComponent(filterPlate)}&`;
      if (filterDriver) url += `driverId=${filterDriver}&`;
      const data = await api.get<DailyLog[]>(url);
      setLogs(data);
      setPage(1);
    } catch (err) {
      console.error('Failed to fetch daily logs:', err);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, filterPlate, filterDriver]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const openLightbox = (src: string, alt: string) => setLightbox({ src, alt });

  // Flatten logs into display rows
  const displayRows: DisplayRow[] = [];
  for (const log of logs) {
    const fuelCount = log.fuelEntries?.length || 0;
    const groupSize = 1 + fuelCount;

    // Session row (always first)
    displayRows.push({ type: 'session', log, isFirst: true, groupSize });

    // Fuel entry rows
    if (log.fuelEntries) {
      for (const entry of log.fuelEntries) {
        displayRows.push({ type: 'fuel', log, fuelEntry: entry, isFirst: false, groupSize });
      }
    }
  }

  // Pagination on display rows
  const totalPages = Math.ceil(displayRows.length / perPage);
  const paginatedRows = displayRows.slice((page - 1) * perPage, page * perPage);

  // Stats
  const totalKm = logs.reduce((sum, l) => sum + (l.totalKm || 0), 0);
  const allFuel = logs.flatMap(l => l.fuelEntries || []);
  const totalFuelCost = allFuel.reduce((sum, f) => sum + (f.fuelCost || 0), 0);

  return (
    <div className="space-y-4">
      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4 border-none shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ca làm việc</p>
              <p className="text-xl font-black text-slate-900">{logs.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-none shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tổng KM</p>
              <p className="text-xl font-black text-slate-900">{totalKm.toLocaleString('vi-VN')}</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-none shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Fuel className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Đổ xăng</p>
              <p className="text-xl font-black text-amber-600">{allFuel.length} lượt</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-none shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
              <Fuel className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tổng chi phí</p>
              <p className="text-xl font-black text-rose-600">{formatCurrency(totalFuelCost)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 border-none shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[140px]">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Từ ngày</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400"
            />
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Đến ngày</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400"
            />
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Biển số xe</label>
            <select
              value={filterPlate}
              onChange={(e) => setFilterPlate(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400"
            >
              <option value="">Tất cả xe</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.plateNumber}>{v.plateNumber}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Tài xế</label>
            <select
              value={filterDriver}
              onChange={(e) => setFilterDriver(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400"
            >
              <option value="">Tất cả tài xế</option>
              {drivers.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <button
            onClick={fetchLogs}
            className={`h-9 px-4 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1.5 ${loading ? 'opacity-50' : ''}`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Lọc
          </button>
        </div>
      </Card>

      {/* Data Table */}
      <Card className="border-none shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider w-10">STT</th>
                <th className="text-left py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">
                  <CalendarDays className="w-3 h-3 inline mr-1" />Ngày
                </th>
                <th className="text-left py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">Loại</th>
                <th className="text-left py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">Tài xế</th>
                <th className="text-left py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">
                  <Truck className="w-3 h-3 inline mr-1" />Biển số
                </th>
                <th className="text-right py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">KM đầu</th>
                <th className="text-right py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">KM cuối</th>
                <th className="text-right py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">Tổng KM</th>
                <th className="text-right py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">KM đổ xăng</th>
                <th className="text-right py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">Chi phí</th>
                <th className="text-right py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">Giá/lít</th>
                <th className="text-center py-3 px-3 font-bold text-slate-500 text-[10px] uppercase tracking-wider">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={12} className="text-center py-12">
                    <div className="flex items-center justify-center gap-2 text-slate-400">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span className="text-xs font-medium">Đang tải...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <Search className="w-8 h-8" />
                      <p className="text-sm font-bold">Chưa có nhật ký</p>
                      <p className="text-[10px]">Dữ liệu sẽ hiện khi tài xế check-in/đổ xăng qua APK</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, idx) => {
                  const stt = (page - 1) * perPage + idx + 1;
                  const isSession = row.type === 'session';
                  const isFuel = row.type === 'fuel';
                  const fuel = row.fuelEntry;
                  const log = row.log;

                  // Highlight: negative totalKm is red
                  const totalKmBad = log.totalKm !== null && log.totalKm < 0;

                  return (
                    <tr
                      key={`${log.id}-${row.type}-${fuel?.id || 'session'}`}
                      className={`border-b border-slate-50 hover:bg-blue-50/30 transition-colors ${
                        isFuel ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      {/* STT */}
                      <td className="py-3 px-3 text-slate-400 font-mono text-[10px]">{stt}</td>

                      {/* Ngày — only show on first row of group */}
                      <td className="py-3 px-3">
                        {row.isFirst ? (
                          <>
                            <p className="font-bold text-slate-800">
                              {new Date(log.logDate).toLocaleDateString('vi-VN')}
                            </p>
                            {log.checkInTime && (
                              <p className="text-[9px] text-slate-400 mt-0.5">
                                {new Date(log.checkInTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                {log.checkOutTime && ` → ${new Date(log.checkOutTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`}
                              </p>
                            )}
                          </>
                        ) : (
                          <span className="text-[9px] text-slate-300 pl-2">└</span>
                        )}
                      </td>

                      {/* Loại */}
                      <td className="py-3 px-3">
                        {isSession ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                            <Clock className="w-3 h-3" /> Ca
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold">
                            <Fuel className="w-3 h-3" /> Xăng
                          </span>
                        )}
                      </td>

                      {/* Tài xế */}
                      <td className="py-3 px-3">
                        {row.isFirst ? (
                          <>
                            <p className="font-bold text-slate-800 truncate max-w-[120px]">{log.driverName}</p>
                            {log.driver?.code && (
                              <p className="text-[9px] text-slate-400 font-mono">{log.driver.code}</p>
                            )}
                          </>
                        ) : null}
                      </td>

                      {/* Biển số */}
                      <td className="py-3 px-3">
                        {row.isFirst ? (
                          <span className="inline-flex items-center px-2 py-1 bg-slate-100 text-slate-700 text-[10px] font-black rounded-md tracking-wider">
                            {log.plateNumber}
                          </span>
                        ) : null}
                      </td>

                      {/* KM đầu */}
                      <td className="py-3 px-3 text-right">
                        {isSession ? (
                          <ClickableValue
                            value={log.startKm}
                            photo={log.startKmPhoto}
                            format="km"
                            onViewPhoto={openLightbox}
                            label={`KM bắt đầu — ${log.plateNumber}`}
                          />
                        ) : <span className="text-slate-200">—</span>}
                      </td>

                      {/* KM cuối */}
                      <td className="py-3 px-3 text-right">
                        {isSession ? (
                          <ClickableValue
                            value={log.endKm}
                            photo={log.endKmPhoto}
                            format="km"
                            onViewPhoto={openLightbox}
                            label={`KM kết thúc — ${log.plateNumber}`}
                          />
                        ) : <span className="text-slate-200">—</span>}
                      </td>

                      {/* Tổng KM */}
                      <td className="py-3 px-3 text-right">
                        {isSession && log.totalKm !== null ? (
                          <span className={`font-black ${totalKmBad ? 'text-red-600' : 'text-emerald-600'}`}>
                            {totalKmBad ? '' : '+'}{log.totalKm.toLocaleString('vi-VN')} km
                          </span>
                        ) : isSession && log.status === 'active' ? (
                          <span className="text-[10px] text-amber-500 font-bold animate-pulse">Đang chạy...</span>
                        ) : <span className="text-slate-200">—</span>}
                      </td>

                      {/* KM đổ xăng */}
                      <td className="py-3 px-3 text-right">
                        {isFuel && fuel ? (
                          <ClickableValue
                            value={fuel.fuelKm}
                            photo={fuel.fuelKmPhoto}
                            format="km"
                            onViewPhoto={openLightbox}
                            label={`KM đổ xăng — ${log.plateNumber}`}
                          />
                        ) : <span className="text-slate-200">—</span>}
                      </td>

                      {/* Chi phí */}
                      <td className="py-3 px-3 text-right">
                        {isFuel && fuel ? (
                          <ClickableValue
                            value={fuel.fuelCost}
                            photo={fuel.fuelCostPhoto}
                            format="currency"
                            onViewPhoto={openLightbox}
                            label={`Hóa đơn xăng — ${log.plateNumber}`}
                          />
                        ) : <span className="text-slate-200">—</span>}
                      </td>

                      {/* Giá/lít */}
                      <td className="py-3 px-3 text-right">
                        {isFuel && fuel ? (
                          <ClickableValue
                            value={fuel.fuelPricePerLiter}
                            photo={fuel.fuelPricePhoto}
                            format="price"
                            onViewPhoto={openLightbox}
                            label={`Giá/lít — ${log.plateNumber}`}
                          />
                        ) : <span className="text-slate-200">—</span>}
                      </td>

                      {/* Trạng thái */}
                      <td className="py-3 px-3 text-center">
                        {isSession ? (
                          log.status === 'active' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              ● Đang chạy
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                              Hoàn thành
                            </span>
                          )
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <p className="text-[10px] text-slate-400 font-medium">
              Hiện {(page - 1) * perPage + 1}–{Math.min(page * perPage, displayRows.length)} / {displayRows.length} dòng
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                if (p > totalPages) return null;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg text-[10px] font-bold flex items-center justify-center transition-colors ${
                      p === page ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Lightbox */}
      {lightbox && (
        <PhotoLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
};

export default DriverLogsTab;
