/**
 * InventorySummaryTab — Stock summary with sync + filters
 * ───────────────────────────────────────────────────────
 * Logic in useStockSummary hook, panels in StockSyncPanel + StockFilterBar.
 */

import React from 'react';
import { BarChart3, Upload, RefreshCw, FileSpreadsheet } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { useStockSummary } from '../hooks/useStockSummary';
import StockSyncPanel from './StockSyncPanel';
import StockFilterBar from './StockFilterBar';

const InventorySummaryTab: React.FC = () => {
  const h = useStockSummary();

  if (h.loading && h.data.length === 0) return <LoadingSpinner />;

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
          <Button variant="secondary" onClick={h.fetchData} className="gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </Button>
          <Button onClick={() => h.fileInputRef.current?.click()} className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200">
            <Upload className="w-4 h-4" /> Import Excel
          </Button>
          <input ref={h.fileInputRef} type="file" accept=".xlsx,.xls" onChange={h.handleFileSelect} className="hidden" />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4 border-l-4 border-blue-500 bg-blue-50/30">
          <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">Tổng nhập kho</p>
          <p className="text-2xl font-black text-blue-700 mt-1">{h.totals.nhapKho.toLocaleString('vi-VN')}</p>
        </Card>
        <Card className="p-4 border-l-4 border-orange-500 bg-orange-50/30">
          <p className="text-[10px] font-bold text-orange-500 uppercase tracking-wider">Tổng xuất kho</p>
          <p className="text-2xl font-black text-orange-700 mt-1">{h.totals.xuatKho.toLocaleString('vi-VN')}</p>
        </Card>
        <Card className="p-4 border-l-4 border-green-500 bg-green-50/30">
          <p className="text-[10px] font-bold text-green-500 uppercase tracking-wider">Tổng tồn kho</p>
          <p className="text-2xl font-black text-green-700 mt-1">{h.totals.tonKho.toLocaleString('vi-VN')}</p>
        </Card>
      </div>

      {/* Excel Sync Panel */}
      <StockSyncPanel syncResult={h.syncResult} previewRows={h.previewRows} importing={h.importing} onSync={h.handleSync} onCancel={h.handleCancelImport} />

      {/* File format hint */}
      <Card className="px-4 py-3 bg-amber-50/50 border border-amber-200">
        <p className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
          <FileSpreadsheet className="w-3.5 h-3.5" /> Cấu trúc file Excel:
        </p>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {['XƯỞNG *', 'SUB-SKU *', 'NHẬP KHO', 'XUẤT KHO', 'TỒN'].map((col, i) => (
            <span key={i} className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${col.includes('*') ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>{col}</span>
          ))}
        </div>
        <p className="text-[10px] text-amber-600 mt-1.5">* = bắt buộc · Điều kiện khớp: đúng cả 2 trường <strong>XƯỞNG</strong> và <strong>SUB-SKU</strong> để cập nhật tồn kho</p>
      </Card>

      {/* Search + Filter Bar */}
      <StockFilterBar
        searchTerm={h.searchTerm} setSearchTerm={h.setSearchTerm}
        showFilters={h.showFilters} setShowFilters={h.setShowFilters}
        activeFilterCount={h.activeFilterCount} clearFilters={h.clearFilters}
        filterSupplier={h.filterSupplier} setFilterSupplier={h.setFilterSupplier}
        filterSubSku={h.filterSubSku} setFilterSubSku={h.setFilterSubSku}
        filterProductName={h.filterProductName} setFilterProductName={h.setFilterProductName}
        filterSku={h.filterSku} setFilterSku={h.setFilterSku}
        filterSpec={h.filterSpec} setFilterSpec={h.setFilterSpec}
        filterDateFrom={h.filterDateFrom} setFilterDateFrom={h.setFilterDateFrom}
        filterDateTo={h.filterDateTo} setFilterDateTo={h.setFilterDateTo}
        uniqueSuppliers={h.uniqueSuppliers} uniqueProducts={h.uniqueProducts} uniqueSkus={h.uniqueSkus}
      />

      {/* Main Data Table */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <BarChart3 className="w-4 h-4" /> Tổng hợp tồn ({h.filteredData.length} mục)
          </h4>
        </div>
        <div className="max-h-[600px] overflow-auto">
          {h.filteredData.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-400 text-sm italic">
              {h.data.length === 0 ? 'Chưa có dữ liệu tồn kho. Hãy nhập hàng trước hoặc import Excel.' : 'Không tìm thấy kết quả'}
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
                {h.filteredData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-3 py-2.5 text-slate-400 font-mono sticky left-0 bg-white border-r border-slate-100">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800 whitespace-nowrap">{row.supplier || '—'}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">{row.subSku || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-900 max-w-[200px] truncate">{row.productName}</td>
                    <td className="px-3 py-2.5 text-slate-600 font-mono text-[11px]">{row.sku || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-500">{row.specification || '—'}</td>
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{row.createdAt ? new Date(row.createdAt).toLocaleDateString('vi-VN') : '—'}</td>
                    <td className="px-3 py-2.5 text-right"><span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{row.nhapKho.toLocaleString('vi-VN')}</span></td>
                    <td className="px-3 py-2.5 text-right"><span className="font-bold text-orange-700 bg-orange-50 px-2 py-0.5 rounded">{row.xuatKho.toLocaleString('vi-VN')}</span></td>
                    <td className="px-3 py-2.5 text-right"><span className={`font-bold px-2 py-0.5 rounded ${row.tonKho > 0 ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50'}`}>{row.tonKho.toLocaleString('vi-VN')}</span></td>
                  </tr>
                ))}
                <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold">
                  <td className="px-3 py-3 sticky left-0 bg-slate-50 border-r border-slate-100"></td>
                  <td className="px-3 py-3 text-slate-700" colSpan={6}>TỔNG CỘNG</td>
                  <td className="px-3 py-3 text-right text-blue-700">{h.totals.nhapKho.toLocaleString('vi-VN')}</td>
                  <td className="px-3 py-3 text-right text-orange-700">{h.totals.xuatKho.toLocaleString('vi-VN')}</td>
                  <td className="px-3 py-3 text-right text-green-700">{h.totals.tonKho.toLocaleString('vi-VN')}</td>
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
