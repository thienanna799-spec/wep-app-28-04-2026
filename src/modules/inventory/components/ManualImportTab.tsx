import React, { useState, useEffect, useCallback } from 'react';
import {
  PackagePlus, Boxes, Plus, ChevronRight, Clock, CheckCircle2,
  QrCode, Zap, Search, RefreshCw, Package, User, FileText, FileSpreadsheet
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Badge from '../../../components/ui/Badge';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { inventoryService } from '../services/inventory.service';
import { ImportBatch } from '../types';
import { formatDate } from '../../../utils/format';
import BatchQRPrintView from './BatchQRPrintView';
import ScanToStockPanel from '../../production/components/ScanToStockPanel';
import ExcelImportPanel from './ExcelImportPanel';

const ManualImportTab: React.FC = () => {
  const { t } = useTranslation();
  // ── State ─────────────────────────────────────────────
  const [batches, setBatches] = useState<ImportBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [activeBatch, setActiveBatch] = useState<ImportBatch | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [sku, setSku] = useState('');
  const [productName, setProductName] = useState('');
  const [subSku, setSubSku] = useState('');
  const [specification, setSpecification] = useState('');
  const [color, setColor] = useState('');
  const [otherSpecs, setOtherSpecs] = useState('');
  const [costPrice, setCostPrice] = useState<string>('');
  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [quickImport, setQuickImport] = useState(false);

  // ── Data fetching ─────────────────────────────────────
  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      const data = await inventoryService.getImportBatches();
      setBatches(data);
    } catch (err: any) {
      console.error('Error fetching import batches:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchBatchDetail = useCallback(async (id: string) => {
    try {
      const data = await inventoryService.getImportBatch(id);
      setActiveBatch(data);
    } catch (err: any) {
      console.error('Error fetching batch detail:', err);
    }
  }, []);

  useEffect(() => { fetchBatches(); }, [fetchBatches]);

  // ── Handlers ──────────────────────────────────────────
  const handleCreateBatch = async () => {
    if (!productName.trim()) { alert('Vui lòng nhập tên sản phẩm'); return; }

    setCreating(true);
    try {
      const batch = await inventoryService.createImportBatch({
        productName: productName.trim(),
        sku: sku.trim() || undefined,
        subSku: subSku.trim() || undefined,
        specification: specification.trim() || undefined,
        color: color.trim() || undefined,
        otherSpecs: otherSpecs.trim() || undefined,
        costPrice: costPrice ? Number(costPrice) : undefined,
        quantity: 0,
        supplier: supplier.trim() || undefined,
        note: note.trim() || undefined,
        quickImport,
      });
      setActiveBatch(batch);
      setShowForm(false);
      resetForm();
      fetchBatches();
    } catch (err: any) {
      alert('Lỗi tạo lô: ' + (err.message || err));
    } finally {
      setCreating(false);
    }
  };

  const resetForm = () => {
    setSku(''); setProductName(''); setSubSku(''); setSpecification('');
    setColor(''); setOtherSpecs(''); setCostPrice('');
    setSupplier(''); setNote(''); setQuickImport(false);
  };

  const handleScanManual = async (code: string, quality: 'new' | 'loi' | 'hong') => {
    try {
      await inventoryService.scanManualRoll(code, quality);
      // Refresh active batch detail
      if (activeBatch) fetchBatchDetail(activeBatch.id);
      fetchBatches();
      return true;
    } catch {
      return false;
    }
  };

  // ── Helpers ───────────────────────────────────────────
  const getBatchStatusSummary = (batch: ImportBatch) => {
    const sc = batch.statusCounts || {};
    const inStock = (sc['trong_kho'] || 0) + (sc['da_giu_cho_don'] || 0) + (sc['da_xuat_kho'] || 0);
    const pending = sc['dang_san_xuat'] || 0;
    const defective = sc['loi_hong'] || 0;
    return { inStock, pending, defective, total: batch.quantity };
  };

  // ── Render ────────────────────────────────────────────
  if (loading && !batches.length) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center">
            <PackagePlus className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">{t('inventory.manual_import.title', 'Khai báo sản phẩm')}</h3>
            <p className="text-xs text-slate-500">{t('inventory.manual_import.subtitle', 'Khai báo sản phẩm từ nhà cung cấp, hàng không qua sản xuất')}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={fetchBatches} className="gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Làm mới
          </Button>
          <Button onClick={() => { setShowForm(true); setActiveBatch(null); }} className="gap-1.5 bg-violet-600 hover:bg-violet-700 shadow-md shadow-violet-200">
            <Plus className="w-4 h-4" /> Tạo lô nhập
          </Button>
        </div>
      </div>

      {/* Excel Import Section */}
      <ExcelImportPanel onImportComplete={() => { fetchBatches(); setActiveBatch(null); }} />

      {/* ── Batch History Table (full width) ─────────── */}

      {/* Create Form */}
      {showForm && (
        <Card className="p-5 space-y-4 border-2 border-violet-200 bg-violet-50/30 animate-in fade-in slide-in-from-top-2">
          <h4 className="text-sm font-bold text-violet-700 flex items-center gap-2">
            <Plus className="w-4 h-4" /> Tạo lô nhập mới
          </h4>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">SKU</label>
              <Input
                placeholder="VD: BWP-OPP"
                value={sku}
                onChange={(e: any) => setSku(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">XƯỞNG (Nhà cung cấp)</label>
              <Input
                placeholder="Tùy chọn..."
                value={supplier}
                onChange={(e: any) => setSupplier(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1 lg:col-span-2">
              <label className="text-xs font-bold text-slate-600">TÊN SP <span className="text-red-500">*</span></label>
              <Input
                placeholder="VD: Băng keo OPP trong"
                value={productName}
                onChange={(e: any) => setProductName(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">SUB-SKU</label>
              <Input
                placeholder="VD: TT-BWP-BLACK"
                value={subSku}
                onChange={(e: any) => setSubSku(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">MÀU SẮC</label>
              <Input
                placeholder="VD: Đen, Trắng..."
                value={color}
                onChange={(e: any) => setColor(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">QUY CÁCH</label>
              <Input
                placeholder="VD: 48mm x 100m"
                value={specification}
                onChange={(e: any) => setSpecification(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">THÔNG SỐ KHÁC</label>
              <Input
                placeholder="Tùy chọn..."
                value={otherSpecs}
                onChange={(e: any) => setOtherSpecs(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">GIÁ VỐN</label>
              <Input
                type="number" min={0} step="any"
                placeholder="0"
                value={costPrice}
                onChange={(e: any) => setCostPrice(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1 lg:col-span-3">
              <label className="text-xs font-bold text-slate-600">Ghi chú</label>
              <Input
                placeholder="Thông tin thêm..."
                value={note}
                onChange={(e: any) => setNote(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          {/* Quick Import Toggle */}
          <div
            className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
              quickImport
                ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-400/30'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
            onClick={() => setQuickImport(!quickImport)}
          >
            <div className="flex items-center gap-2">
              <Zap className={`w-4 h-4 ${quickImport ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span className={`text-sm font-bold ${quickImport ? 'text-emerald-700' : 'text-slate-600'}`}>
                Nhập kho nhanh
              </span>
            </div>
            <p className={`text-[10px] mt-1 ${quickImport ? 'text-emerald-600' : 'text-slate-400'}`}>
              Bỏ qua bước scan QR — sản phẩm vào kho ngay lập tức
            </p>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => { setShowForm(false); resetForm(); }} className="flex-1 text-sm">
              Hủy
            </Button>
            <Button
              onClick={handleCreateBatch}
              disabled={creating || !productName.trim()}
              className="flex-1 bg-violet-600 hover:bg-violet-700 text-sm gap-1.5"
            >
              {creating ? <LoadingSpinner /> : <><PackagePlus className="w-4 h-4" /> Lưu thông tin SKU</>}
            </Button>
          </div>
        </Card>
      )}

      {/* Batch History */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <Boxes className="w-4 h-4" /> Lịch sử lô nhập ({batches.length})
          </h4>
        </div>
        <div className="max-h-[600px] overflow-y-auto overflow-x-auto">
          {batches.length === 0 ? (
            <div className="px-4 py-8 text-center text-slate-400 text-sm italic">
              Chưa có lô nhập nào
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[800px]">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <tr className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                  <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50 sticky left-0 z-20">SKU</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50">XƯỞNG</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50">TÊN SP</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50">SUB-SKU</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50">MÀU SẮC</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50">QUY CÁCH</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50">THÔNG SỐ KHÁC</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50 text-right">GIÁ VỐN</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50 text-center">SL</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50">NGÀY</th>
                      <th className="px-3 py-2.5 whitespace-nowrap bg-slate-50 text-center">TT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {batches.map(batch => {
                      const s = getBatchStatusSummary(batch);
                      const isActive = activeBatch?.id === batch.id;
                      const allDone = s.pending === 0;
                      return (
                        <tr
                          key={batch.id}
                          onClick={() => fetchBatchDetail(batch.id)}
                          className={`cursor-pointer transition-all hover:bg-blue-50/50 ${
                            isActive ? 'bg-violet-50 ring-1 ring-inset ring-violet-300' : ''
                          }`}
                        >
                          <td className="px-3 py-2.5 font-mono text-slate-700 font-medium whitespace-nowrap bg-white sticky left-0 border-r border-slate-100">
                            {batch.sku || <span className="text-slate-300">—</span>}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{batch.supplier || '—'}</td>
                          <td className="px-3 py-2.5 font-medium text-slate-900 max-w-[180px] truncate">{batch.productName}</td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap font-mono text-[11px]">{batch.subSku || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{batch.color || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{batch.specification || '—'}</td>
                          <td className="px-3 py-2.5 text-slate-500 max-w-[150px] truncate">{batch.otherSpecs || '—'}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-700 whitespace-nowrap">
                            {batch.costPrice != null ? batch.costPrice.toLocaleString('vi-VN') : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="font-bold text-slate-900">{batch.quantity}</span>
                          </td>
                          <td className="px-3 py-2.5 text-slate-400 text-[10px] whitespace-nowrap">{formatDate(batch.createdAt)}</td>
                          <td className="px-3 py-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {allDone
                                ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                                : <Clock className="w-3.5 h-3.5 text-amber-500" />
                              }
                              {s.defective > 0 && <span className="text-[9px] px-1 py-0.5 rounded-full bg-red-100 text-red-700 font-bold">{s.defective}✗</span>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
      </Card>

      {/* ── Batch Detail + QR Grid + Scan ──────── */}
        <div className="space-y-4">
          {!activeBatch ? (
            <Card className="p-12 text-center border-2 border-dashed border-slate-200 bg-slate-50/30">
              <QrCode className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h4 className="text-lg font-bold text-slate-400">Chọn hoặc tạo lô nhập</h4>
              <p className="text-sm text-slate-400 mt-1">
                Chọn một lô từ danh sách bên trái hoặc tạo lô mới để bắt đầu
              </p>
            </Card>
          ) : (
            <>
              {/* Batch Info Header */}
              <Card className="p-5 bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-bold text-violet-500 uppercase tracking-wider">Lô nhập hàng</p>
                    <p className="text-xl font-black text-slate-900 mt-1">{activeBatch.productName}</p>
                    {activeBatch.specification && activeBatch.specification !== activeBatch.productName && (
                      <p className="text-sm text-slate-500 mt-0.5">{activeBatch.specification}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs text-slate-500">{activeBatch.id.slice(-6).toUpperCase()}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(activeBatch.createdAt)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3 mt-4">
                  {(() => {
                    const s = getBatchStatusSummary(activeBatch);
                    return [
                      { label: 'Tổng', value: s.total, color: 'slate', icon: Package },
                      { label: 'Đã nhập kho', value: s.inStock, color: 'green', icon: CheckCircle2 },
                      { label: 'Chờ scan', value: s.pending, color: 'amber', icon: Clock },
                      { label: 'Lỗi/Hỏng', value: s.defective, color: 'red', icon: FileText },
                    ].map((stat, i) => (
                      <div key={i} className="text-center p-2.5 bg-white rounded-xl border border-slate-100">
                        <stat.icon className={`w-4 h-4 text-${stat.color}-500 mx-auto mb-1`} />
                        <p className={`text-xl font-black text-${stat.color}-600`}>{stat.value}</p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase">{stat.label}</p>
                      </div>
                    ));
                  })()}
                </div>

                {activeBatch.supplier && (
                  <div className="flex items-center gap-2 mt-3 text-xs text-slate-600">
                    <User className="w-3.5 h-3.5" />
                    <span>NCC: <strong>{activeBatch.supplier}</strong></span>
                  </div>
                )}

                {/* Detail info table */}
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  {activeBatch.sku && (
                    <div className="flex gap-1"><span className="text-slate-400">SKU:</span><span className="text-slate-700 font-mono font-medium">{activeBatch.sku}</span></div>
                  )}
                  {activeBatch.subSku && (
                    <div className="flex gap-1"><span className="text-slate-400">SUB-SKU:</span><span className="text-slate-700 font-mono font-medium">{activeBatch.subSku}</span></div>
                  )}
                  {activeBatch.color && (
                    <div className="flex gap-1"><span className="text-slate-400">Màu sắc:</span><span className="text-slate-700">{activeBatch.color}</span></div>
                  )}
                  {activeBatch.otherSpecs && (
                    <div className="flex gap-1"><span className="text-slate-400">Thông số khác:</span><span className="text-slate-700">{activeBatch.otherSpecs}</span></div>
                  )}
                  {activeBatch.costPrice != null && (
                    <div className="flex gap-1"><span className="text-slate-400">Giá vốn:</span><span className="text-slate-700 font-bold">{activeBatch.costPrice.toLocaleString('vi-VN')}</span></div>
                  )}
                </div>

                {activeBatch.note && (
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                    <FileText className="w-3.5 h-3.5" />
                    <span>{activeBatch.note}</span>
                  </div>
                )}
              </Card>

              {/* QR Codes Grid */}
              {activeBatch.rolls && (
                <Card className="p-5">
                  <BatchQRPrintView
                    rolls={activeBatch.rolls}
                    productName={activeBatch.productName}
                    specification={activeBatch.specification}
                    batchId={activeBatch.id}
                  />
                </Card>
              )}

              {/* Scan Panel — only if there are pending items */}
              {activeBatch.statusCounts?.['dang_san_xuat'] && activeBatch.statusCounts['dang_san_xuat'] > 0 && (
                <ScanToStockPanel onScan={handleScanManual} />
              )}
            </>
          )}
        </div>
    </div>
  );
};

export default ManualImportTab;
