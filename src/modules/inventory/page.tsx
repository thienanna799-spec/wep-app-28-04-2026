import React, { useState, useMemo } from 'react';
import { 
  Search, Plus, QrCode, History, MapPin, 
  Truck, ClipboardCheck, PackageCheck, ChevronRight,
  BarChart3, Layers, AlertTriangle, PackagePlus, Download, Loader2
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useInventory } from './hooks/useInventory';
import { ProductRoll, RollStatus, InventorySummary } from './types';
import { formatDate } from '../../utils/format';
import { StorageCapacityTab } from './components/StorageCapacityTab';
import WarehouseMap3D from './components/WarehouseMap3D';
import RollDetailModal from './components/RollDetailModal';
import InventorySummaryTab from './components/InventorySummaryTab';
import DefectiveRollsTab from './components/DefectiveRollsTab';

const InventoryPage: React.FC = () => {
  const { t } = useTranslation();
  const { rolls, loading } = useInventory();
  const [activeTab, setActiveTab] = useState<'status' | 'positions' | 'audit' | 'summary' | 'storage' | 'defective'>('summary');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [areaFilter, setAreaFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('');

  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCheckOpen, setIsCheckOpen] = useState(false);
  const [selectedRoll, setSelectedRoll] = useState<ProductRoll | null>(null);

  const [exporting, setExporting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const stats = useMemo(() => {
    const summary: Record<string, InventorySummary> = {};
    rolls.forEach(roll => {
      if (!summary[roll.productId]) {
        summary[roll.productId] = { productId: roll.productId, productName: roll.productName, totalPhysical: 0, totalReserved: 0, totalAvailable: 0 };
      }
      if (roll.status === 'trong_kho') { summary[roll.productId].totalPhysical++; summary[roll.productId].totalAvailable++; }
      else if (roll.status === 'da_giu_cho_don') { summary[roll.productId].totalPhysical++; summary[roll.productId].totalReserved++; }
    });
    return Object.values(summary);
  }, [rolls]);

  const filteredRolls = rolls.filter(r => {
    const matchesSearch = (r.code || '').toLowerCase().includes(searchTerm.toLowerCase()) || (r.qrCode || '').toLowerCase().includes(searchTerm.toLowerCase()) || (r.productName || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch && (statusFilter === 'All' || r.status === statusFilter) && (areaFilter === 'All' || r.positionArea === areaFilter) && (!dateFilter || r.productionDate.includes(dateFilter));
  });

  const getStatusBadge = (status: RollStatus) => {
    switch (status) {
      case 'trong_kho': return <Badge variant="green">{t('status.trong_kho')}</Badge>;
      case 'da_giu_cho_don': return <Badge variant="blue">{t('status.da_giu_cho_don')}</Badge>;
      case 'da_xuat_kho': return <Badge variant="gray">{t('status.da_xuat_kho')}</Badge>;
      case 'loi_hong': return <Badge variant="red">{t('status.loi_hong')}</Badge>;
      case 'dang_san_xuat': return <Badge variant="yellow">{t('status.dang_san_xuat')}</Badge>;
      case 'hoan_tra': return <Badge variant="purple">{t('status.hoan_tra')}</Badge>;
      default: return <Badge variant="gray">{status}</Badge>;
    }
  };

  const handleShowDetail = (roll: ProductRoll) => { setSelectedRoll(roll); setIsDetailOpen(true); };

  const handleExportExcel = async () => {
    if (filteredRolls.length === 0) {
      alert("Không có dữ liệu để xuất");
      return;
    }
    
    setExporting(true);
    try {
      const XLSX = await import('xlsx');
      
      const exportData = filteredRolls.map((roll, index) => ({
        'STT': index + 1,
        'SKU': roll.productName, // Hoặc ghép thêm thuộc tính nếu cần
        'XƯỞNG': roll.positionWarehouse || roll.supplier || '',
        'TÊN SP': roll.productName,
        'SUB-SKU': roll.code || roll.qrCode,
        'MÀU SẮC': '', // Không có trường màu sắc trong DB hiện tại
        'QUY CÁCH': roll.specification || '',
        'THÔNG SỐ KHÁC': roll.weight ? roll.weight.toString() : '',
        'GIÁ VỐN': '', // Không có giá vốn
        'Ghi chú': roll.productionDate ? formatDate(roll.productionDate) : '',
        'NOTE': t(`status.${roll.status}`) // Tạm dùng status cho Note hoặc để trống
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      
      const colWidths = [
        { wch: 5 },  // STT
        { wch: 30 }, // SKU
        { wch: 10 }, // XƯỞNG
        { wch: 15 }, // TÊN SP
        { wch: 30 }, // SUB-SKU
        { wch: 15 }, // MÀU SẮC
        { wch: 20 }, // QUY CÁCH
        { wch: 20 }, // THÔNG SỐ KHÁC
        { wch: 15 }, // GIÁ VỐN
        { wch: 20 }, // Ghi chú
        { wch: 20 }  // NOTE
      ];
      worksheet['!cols'] = colWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Inventory');
      
      const dateStr = new Date().toISOString().split('T')[0];
      XLSX.writeFile(workbook, `inventory_report_${dateStr}.xlsx`);
      
      setToastMessage("Xuất file thành công!");
      setTimeout(() => setToastMessage(null), 3000);
    } catch (error) {
      console.error("Export error:", error);
      alert("Lỗi khi xuất file");
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 font-sans tracking-tight">{t('inventory.title')}</h2>
          <p className="text-gray-500 text-sm">{t('inventory.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleExportExcel} disabled={exporting} className="gap-2 border-slate-200 text-green-700 hover:bg-green-50 hover:text-green-800">
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>Xuất Excel</span>
          </Button>
          <Button variant="secondary" onClick={() => setIsCheckOpen(true)} className="gap-2 border-slate-200"><ClipboardCheck className="w-4 h-4" /><span>{t('inventory.inventory_check')}</span></Button>
          <Button variant="secondary" className="gap-2 border-slate-200"><Truck className="w-4 h-4" /><span>{t('inventory.confirm_export')}</span></Button>
          <Button className="gap-2 bg-blue-600 shadow-md shadow-blue-200"><QrCode className="w-4 h-4" /><span>{t('inventory.scan_qr_stock')}</span></Button>
        </div>
      </div>

      {/* Summary Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: t('inventory.total_physical'), count: rolls.filter(r => ['trong_kho', 'da_giu_cho_don'].includes(r.status)).length, color: 'blue', filter: 'All' },
          { label: t('inventory.available_stock'), count: rolls.filter(r => r.status === 'trong_kho').length, color: 'green', filter: 'trong_kho' },
          { label: t('inventory.reserved'), count: rolls.filter(r => r.status === 'da_giu_cho_don').length, color: 'orange', filter: 'da_giu_cho_don' },
          { label: t('inventory.defective'), count: rolls.filter(r => r.status === 'loi_hong').length, color: 'red', filter: 'loi_hong' },
        ].map((s, i) => (
          <Card key={i}
            className={`p-4 border-l-4 border-${s.color}-500 bg-${s.color}-50/10 cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] ${(activeTab === 'status' && statusFilter === s.filter) || (s.filter === 'loi_hong' && activeTab === 'defective') ? `ring-2 ring-${s.color}-400 shadow-md` : ''}`}
            onClick={() => { if (s.filter === 'loi_hong') { setActiveTab('defective'); } else { setActiveTab('status'); setStatusFilter(s.filter); } }}
          >
            <p className="text-xs text-gray-500 font-bold uppercase mb-1">{s.label}</p>
            <p className="text-2xl font-bold text-gray-900">{s.count} <span className="text-sm font-normal text-gray-500">{t('common.rolls')}</span></p>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-8 overflow-x-auto custom-scrollbar">
        {[
          { key: 'summary' as const, label: t('inventory.summary_tab'), icon: BarChart3 },
          { key: 'storage' as const, label: t('inventory.storage_tab'), icon: Layers },
          { key: 'positions' as const, label: t('inventory.map_tab'), icon: MapPin },
          { key: 'defective' as const, label: t('inventory.defective_tab'), icon: AlertTriangle },
          { key: 'status' as const, label: t('inventory.roll_list'), icon: History },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`pb-4 text-sm font-bold flex items-center gap-2 transition-colors relative ${activeTab === tab.key ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
            <tab.icon className="w-4 h-4" />{tab.label}
            {activeTab === tab.key && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}
          </button>
        ))}
      </div>

      {activeTab === 'storage' && <StorageCapacityTab />}
      {activeTab === 'positions' && <WarehouseMap3D rolls={rolls} onRollClick={(roll) => handleShowDetail(roll as any)} />}
      {activeTab === 'summary' && <InventorySummaryTab />}
      {activeTab === 'defective' && <DefectiveRollsTab rolls={rolls} onRollClick={handleShowDetail} />}

      {activeTab === 'status' && (
        <div className="space-y-4">
          <Card className="p-4 bg-white shadow-sm flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input placeholder={t('inventory.search_placeholder')} className="pl-10 h-10" value={searchTerm} onChange={(e: any) => setSearchTerm(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{t('common.status')}</label>
              <select className="h-10 px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="All">{t('common.all')}</option>
                <option value="trong_kho">{t('status.trong_kho')}</option>
                <option value="da_giu_cho_don">{t('status.da_giu_cho_don')}</option>
                <option value="dang_san_xuat">{t('status.dang_san_xuat')}</option>
                <option value="loi_hong">{t('status.loi_hong')}</option>
                <option value="da_xuat_kho">{t('status.da_xuat_kho')}</option>
                <option value="hoan_tra">{t('status.hoan_tra')}</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{t('inventory.region')}</label>
              <select className="h-10 px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none" value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)}>
                <option value="All">{t('inventory.all_regions')}</option>
                <option value="Khu A">Khu A</option>
                <option value="Khu B">Khu B</option>
                <option value="Khu C">Khu C</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">{t('inventory.production_date')}</label>
              <Input type="date" className="h-10 text-sm" value={dateFilter} onChange={(e: any) => setDateFilter(e.target.value)} />
            </div>
          </Card>

          <Card className="overflow-hidden border-none shadow-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr className="text-slate-500 text-[11px] uppercase tracking-wider font-bold">
                    <th className="px-6 py-4">{t('inventory.product_spec')}</th>
                    <th className="px-6 py-4">{t('inventory.roll_qr')}</th>
                    <th className="px-6 py-4">{t('inventory.position')}</th>
                    <th className="px-6 py-4 text-center">{t('inventory.stats')}</th>
                    <th className="px-6 py-4">{t('inventory.production_date')}</th>
                    <th className="px-6 py-4">{t('common.status')}</th>
                    <th className="px-6 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredRolls.length === 0 ? (
                    <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400 italic">{t('inventory.no_rolls')}</td></tr>
                  ) : filteredRolls.map(roll => (
                    <tr key={roll.id} className="hover:bg-blue-50/30 transition-colors group cursor-pointer" onClick={() => handleShowDetail(roll)}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0"><PackageCheck className="w-5 h-5" /></div>
                          <div>
                            <p className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{roll.productName}</p>
                            <p className="text-[11px] text-slate-400 uppercase tracking-tight">{roll.specification}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs">
                        <p className="text-slate-900 font-bold">{roll.code}</p>
                        <p className="text-slate-400">{roll.qrCode}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded w-fit">
                          <MapPin className="w-3 h-3 text-red-500" />
                          <span>{roll.positionWarehouse || '?'}-{roll.positionArea || '?'}-{roll.positionSlot || '?'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col text-[11px] font-mono">
                          <span className="text-slate-700">{roll.length}m</span>
                          <span className="text-slate-400">{roll.weight}kg</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{formatDate(roll.productionDate)}</td>
                      <td className="px-6 py-4">{getStatusBadge(roll.status)}</td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-1.5 text-slate-400 hover:bg-white hover:text-slate-900 rounded-lg transition-colors"><ChevronRight className="w-5 h-5" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      <RollDetailModal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} roll={selectedRoll} onTransfer={() => setIsTransferOpen(true)} />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg shadow-green-200 flex items-center gap-2 animate-in slide-in-from-bottom-5">
          <PackageCheck className="w-5 h-5" />
          <span className="font-bold">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
