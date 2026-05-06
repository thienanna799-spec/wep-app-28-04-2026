import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BarChart3, Upload, RefreshCw, CheckCircle2, AlertTriangle,
  FileSpreadsheet, X, Download, Search
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { inventoryService } from '../services/inventory.service';

interface StockRow {
  supplier: string;
  subSku: string;
  productName: string;
  sku: string;
  specification: string;
  nhapKho: number;
  xuatKho: number;
  tonKho: number;
  createdAt: string;
}

const InventorySummaryTab: React.FC = () => {
  const [data, setData] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  // Advanced filters
  const [filterSupplier, setFilterSupplier] = useState('');
  const [filterSubSku, setFilterSubSku] = useState('');
  const [filterProductName, setFilterProductName] = useState('');
  const [filterSku, setFilterSku] = useState('');
  const [filterSpec, setFilterSpec] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Excel import state
  const [importing, setImporting] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    summary: { totalRows: number; matched: number; notFound: number; updated: number };
    errors: { row: number; message: string }[];
    details: { row: number; supplier: string; subSku: string; status: string; oldQty: number; newQty: number }[];
  } | null>(null);
  const [previewRows, setPreviewRows] = useState<Record<string, any>[] | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await inventoryService.getStockSummary();
      setData(result);
    } catch (err: any) {
      console.error('Error fetching stock summary:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // File handling
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = (ev.target?.result as string).split(',')[1];
      setFileBase64(base64);
      try {
        const XLSX = await import('xlsx');
        const buffer = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
        const wb = XLSX.read(buffer, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });
        setPreviewRows(rows.slice(0, 50));
      } catch { setPreviewRows(null); }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSync = async () => {
    if (!fileBase64) return;
    setImporting(true); setSyncResult(null);
    try {
      const result = await inventoryService.syncStock(fileBase64);
      setSyncResult(result);
      await fetchData();
    } catch (err: any) { alert('Lỗi đồng bộ: ' + (err.message || err)); }
    finally { setImporting(false); }
  };

  const handleCancelImport = () => { setPreviewRows(null); setFileBase64(null); setSyncResult(null); };

  // Unique values for dropdowns
  const uniqueSuppliers = [...new Set(data.map(r => r.supplier).filter(Boolean))].sort();
  const uniqueProducts = [...new Set(data.map(r => r.productName).filter(Boolean))].sort();
  const uniqueSkus = [...new Set(data.map(r => r.sku).filter(Boolean))].sort();

  const activeFilterCount = [filterSupplier, filterSubSku, filterProductName, filterSku, filterSpec, filterDateFrom, filterDateTo].filter(Boolean).length;

  const filteredData = data.filter(r => {
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      if (!(r.supplier || '').toLowerCase().includes(s)
        && !(r.subSku || '').toLowerCase().includes(s)
        && !(r.productName || '').toLowerCase().includes(s)
        && !(r.sku || '').toLowerCase().includes(s)) return false;
    }
    if (filterSupplier && r.supplier !== filterSupplier) return false;
    if (filterSubSku && !(r.subSku || '').toLowerCase().includes(filterSubSku.toLowerCase())) return false;
    if (filterProductName && r.productName !== filterProductName) return false;
    if (filterSku && r.sku !== filterSku) return false;
    if (filterSpec && !(r.specification || '').toLowerCase().includes(filterSpec.toLowerCase())) return false;
    if (filterDateFrom && r.createdAt < filterDateFrom) return false;
    if (filterDateTo && r.createdAt > filterDateTo + 'T23:59:59') return false;
    return true;
  });

  const totals = filteredData.reduce((acc, r) => ({
    nhapKho: acc.nhapKho + r.nhapKho, xuatKho: acc.xuatKho + r.xuatKho, tonKho: acc.tonKho + r.tonKho,
  }), { nhapKho: 0, xuatKho: 0, tonKho: 0 });

  const clearFilters = () => { setFilterSupplier(''); setFilterSubSku(''); setFilterProductName(''); setFilterSku(''); setFilterSpec(''); setFilterDateFrom(''); setFilterDateTo(''); setSearchTerm(''); };

  if (loading && data.length === 0) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Tổng hợp tồn kho</h3>
            <p className="text-xs text-slate-500">Đồng bộ dữ liệu từ Google Sheets theo XƯỞNG + SUB-SKU</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={fetchData} className="gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </Button>
          <Button
            onClick={() => fileInputRef.current?.click()}
            className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200"
          >
            <Upload className="w-4 h-4" /> Import Excel
          </Button>
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFileSelect} className="hidden" />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4 border-l-4 border-blue-500 bg-blue-50/30">
          <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">Tổng nhập kho</p>
          <p className="text-2xl font-black text-blue-700 mt-1">{totals.nhapKho.toLocaleString('vi-VN')}</p>
        </Card>
        <Card className="p-4 border-l-4 border-orange-500 bg-orange-50/30">
          <p className="text-[10px] font-bold text-orange-500 uppercase tracking-wider">Tổng xuất kho</p>
          <p className="text-2xl font-black text-orange-700 mt-1">{totals.xuatKho.toLocaleString('vi-VN')}</p>
        </Card>
        <Card className="p-4 border-l-4 border-green-500 bg-green-50/30">
          <p className="text-[10px] font-bold text-green-500 uppercase tracking-wider">Tổng tồn kho</p>
          <p className="text-2xl font-black text-green-700 mt-1">{totals.tonKho.toLocaleString('vi-VN')}</p>
        </Card>
      </div>

      {/* Excel Import Section */}
      {(previewRows || syncResult) && (
        <Card className="overflow-hidden border-2 border-indigo-200 bg-indigo-50/20">
          <div className="px-4 py-3 bg-indigo-50 border-b border-indigo-200 flex justify-between items-center">
            <h4 className="text-sm font-bold text-indigo-700 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" />
              {syncResult ? 'Kết quả đồng bộ' : 'Xem trước dữ liệu import'}
            </h4>
            <button onClick={handleCancelImport} className="p-1 rounded-lg hover:bg-indigo-100 text-indigo-500">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sync Result */}
          {syncResult && (
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-4 gap-3">
                <div className="text-center p-3 bg-white rounded-xl border border-slate-100">
                  <p className="text-xl font-black text-slate-700">{syncResult.summary.totalRows}</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">Tổng dòng</p>
                </div>
                <div className="text-center p-3 bg-white rounded-xl border border-green-200">
                  <p className="text-xl font-black text-green-600">{syncResult.summary.matched}</p>
                  <p className="text-[9px] font-bold text-green-400 uppercase">Khớp</p>
                </div>
                <div className="text-center p-3 bg-white rounded-xl border border-blue-200">
                  <p className="text-xl font-black text-blue-600">{syncResult.summary.updated}</p>
                  <p className="text-[9px] font-bold text-blue-400 uppercase">Cập nhật</p>
                </div>
                <div className="text-center p-3 bg-white rounded-xl border border-red-200">
                  <p className="text-xl font-black text-red-600">{syncResult.summary.notFound}</p>
                  <p className="text-[9px] font-bold text-red-400 uppercase">Không tìm thấy</p>
                </div>
              </div>

              {/* Updated/Created details */}
              {syncResult.details.filter(d => d.status === 'updated' || d.status === 'created').length > 0 && (
                <div className="max-h-[200px] overflow-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-green-50 sticky top-0">
                      <tr className="text-[10px] text-green-600 font-bold uppercase">
                        <th className="px-3 py-2 text-left">XƯỞNG</th>
                        <th className="px-3 py-2 text-left">SUB-SKU</th>
                        <th className="px-3 py-2 text-right">Cũ</th>
                        <th className="px-3 py-2 text-center">→</th>
                        <th className="px-3 py-2 text-right">Mới</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-green-100">
                      {syncResult.details.filter(d => d.status === 'updated' || d.status === 'created').map((d, i) => (
                        <tr key={i} className={`hover:bg-green-50/50 ${d.status === 'created' ? 'bg-emerald-50' : ''}`}>
                          <td className="px-3 py-1.5">{d.supplier}</td>
                          <td className="px-3 py-1.5 font-mono">{d.subSku}</td>
                          <td className="px-3 py-1.5 text-right text-slate-500">{d.oldQty}</td>
                          <td className="px-3 py-1.5 text-center text-green-500 font-bold">→</td>
                          <td className="px-3 py-1.5 text-right font-bold text-green-700">{d.newQty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Errors */}
              {syncResult.errors.length > 0 && (
                <div className="max-h-[150px] overflow-auto bg-red-50 rounded-lg p-3">
                  <p className="text-xs font-bold text-red-600 mb-2 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Lỗi ({syncResult.errors.length})
                  </p>
                  {syncResult.errors.map((err, i) => (
                    <p key={i} className="text-[11px] text-red-600">
                      Dòng {err.row}: {err.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Preview Table */}
          {previewRows && !syncResult && (
            <div className="p-4 space-y-3">
              <p className="text-xs text-slate-500">
                Hiển thị {previewRows.length} dòng đầu tiên. Cần có cột: <strong>XƯỞNG</strong> và <strong>SUB-SKU</strong>
              </p>
              <div className="max-h-[300px] overflow-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs min-w-[500px]">
                  <thead className="bg-slate-50 sticky top-0 z-10">
                    <tr className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                      <th className="px-3 py-2.5 text-left">#</th>
                      {Object.keys(previewRows[0] || {}).map(h => (
                        <th key={h} className="px-3 py-2.5 text-left whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/50">
                        <td className="px-3 py-1.5 text-slate-400 font-mono">{idx + 1}</td>
                        {Object.values(row).map((val, vi) => (
                          <td key={vi} className="px-3 py-1.5 whitespace-nowrap">{String(val)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={handleCancelImport} className="flex-1 text-sm">
                  Hủy
                </Button>
                <Button
                  onClick={handleSync}
                  disabled={importing}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-sm gap-1.5"
                >
                  {importing ? <LoadingSpinner /> : <><CheckCircle2 className="w-4 h-4" /> Đồng bộ vào hệ thống</>}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* File format hint */}
      <Card className="px-4 py-3 bg-amber-50/50 border border-amber-200">
        <p className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
          <FileSpreadsheet className="w-3.5 h-3.5" /> Cấu trúc file Excel:
        </p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {['XƯỞNG *', 'SUB-SKU *', 'NHẬP KHO', 'XUẤT KHO', 'TỒN'].map((col, i) => (
            <span
              key={i}
              className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                col.includes('*')
                  ? 'bg-red-100 text-red-700 border border-red-200'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {col}
            </span>
          ))}
        </div>
        <p className="text-[10px] text-amber-600 mt-1.5">
          * = bắt buộc · Điều kiện khớp: đúng cả 2 trường <strong>XƯỞNG</strong> và <strong>SUB-SKU</strong> để cập nhật tồn kho
        </p>
      </Card>

      {/* Search + Filter Toggle */}
      <Card className="p-4 bg-white space-y-3">
        <div className="flex gap-2">
          <input type="text" placeholder="Tìm kiếm nhanh theo xưởng, sub-sku, tên SP..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
          <button onClick={() => setShowFilters(!showFilters)}
            className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${showFilters ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400'}`}>
            <Search className="w-3.5 h-3.5" /> Bộ lọc {activeFilterCount > 0 && <span className="bg-red-500 text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center">{activeFilterCount}</span>}
          </button>
          {activeFilterCount > 0 && (
            <button onClick={clearFilters} className="px-3 py-2 rounded-lg text-xs font-bold text-red-600 border border-red-200 hover:bg-red-50 flex items-center gap-1">
              <X className="w-3 h-3" /> Xóa lọc
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Xưởng</label>
              <select value={filterSupplier} onChange={e => setFilterSupplier(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-400">
                <option value="">Tất cả</option>
                {uniqueSuppliers.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Sub-SKU</label>
              <input type="text" placeholder="Nhập sub-sku..." value={filterSubSku} onChange={e => setFilterSubSku(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-400" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Tên SP</label>
              <select value={filterProductName} onChange={e => setFilterProductName(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-400">
                <option value="">Tất cả</option>
                {uniqueProducts.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">SKU</label>
              <select value={filterSku} onChange={e => setFilterSku(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-400">
                <option value="">Tất cả</option>
                {uniqueSkus.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Quy cách</label>
              <input type="text" placeholder="Nhập quy cách..." value={filterSpec} onChange={e => setFilterSpec(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-400" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Từ ngày</label>
              <input type="date" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-400" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Đến ngày</label>
              <input type="date" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)}
                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-indigo-400" />
            </div>
          </div>
        )}
      </Card>

      {/* Main Data Table */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <BarChart3 className="w-4 h-4" /> Tổng hợp tồn ({filteredData.length} mục)
          </h4>
        </div>
        <div className="max-h-[600px] overflow-auto">
          {filteredData.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-400 text-sm italic">
              {data.length === 0 ? 'Chưa có dữ liệu tồn kho. Hãy nhập hàng trước hoặc import Excel.' : 'Không tìm thấy kết quả'}
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <tr className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                  <th className="px-3 py-2.5 sticky left-0 bg-slate-50 z-20">#</th>
                  <th className="px-3 py-2.5">XƯỞNG <span className="text-red-500">*</span></th>
                  <th className="px-3 py-2.5">SUB-SKU <span className="text-red-500">*</span></th>
                  <th className="px-3 py-2.5">TÊN SP</th>
                  <th className="px-3 py-2.5">SKU</th>
                  <th className="px-3 py-2.5">QUY CÁCH</th>
                  <th className="px-3 py-2.5">NGÀY NHẬP</th>
                  <th className="px-3 py-2.5 text-right">NHẬP KHO</th>
                  <th className="px-3 py-2.5 text-right">XUẤT KHO</th>
                  <th className="px-3 py-2.5 text-right">TỒN KHO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-3 py-2.5 text-slate-400 font-mono sticky left-0 bg-white border-r border-slate-100">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">{row.supplier || '—'}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">{row.subSku || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-900 max-w-[200px] truncate">{row.productName}</td>
                    <td className="px-3 py-2.5 text-slate-600 font-mono text-[11px]">{row.sku || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-500">{row.specification || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{row.createdAt ? new Date(row.createdAt).toLocaleDateString('vi-VN') : '—'}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{row.nhapKho.toLocaleString('vi-VN')}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded">{row.xuatKho.toLocaleString('vi-VN')}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className={`font-bold px-2 py-0.5 rounded ${row.tonKho > 0 ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'}`}>
                        {row.tonKho.toLocaleString('vi-VN')}
                      </span>
                    </td>
                  </tr>
                ))}
                {/* Totals row */}
                <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                  <td className="px-3 py-3 sticky left-0 bg-slate-50 border-r border-slate-100"></td>
                  <td className="px-3 py-3 text-slate-700" colSpan={6}>TỔNG CỘNG</td>
                  <td className="px-3 py-3 text-right text-blue-700">{totals.nhapKho.toLocaleString('vi-VN')}</td>
                  <td className="px-3 py-3 text-right text-orange-700">{totals.xuatKho.toLocaleString('vi-VN')}</td>
                  <td className="px-3 py-3 text-right text-green-700">{totals.tonKho.toLocaleString('vi-VN')}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
};

export default InventorySummaryTab;
