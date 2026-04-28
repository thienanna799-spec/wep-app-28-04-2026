import React, { useState, useMemo } from 'react';
import { 
  Search, Plus, QrCode, History, MapPin, 
  Truck, ClipboardCheck, PackageCheck, ChevronRight,
  BarChart3, Layers, AlertTriangle
} from 'lucide-react';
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
  const { rolls, loading } = useInventory();
  const [activeTab, setActiveTab] = useState<'status' | 'positions' | 'audit' | 'summary' | 'storage' | 'defective'>('status');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [areaFilter, setAreaFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('');

  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCheckOpen, setIsCheckOpen] = useState(false);
  const [selectedRoll, setSelectedRoll] = useState<ProductRoll | null>(null);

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
      case 'trong_kho': return <Badge variant="green">Trong kho</Badge>;
      case 'da_giu_cho_don': return <Badge variant="blue">Đã giữ</Badge>;
      case 'da_xuat_kho': return <Badge variant="gray">Đã xuất</Badge>;
      case 'loi_hong': return <Badge variant="red">Lỗi/Hỏng</Badge>;
      case 'dang_san_xuat': return <Badge variant="yellow">Đang SX</Badge>;
      case 'hoan_tra': return <Badge variant="purple">Hoàn trả</Badge>;
      default: return <Badge variant="gray">{status}</Badge>;
    }
  };

  const handleShowDetail = (roll: ProductRoll) => { setSelectedRoll(roll); setIsDetailOpen(true); };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 font-sans tracking-tight">Quản lý Tồn kho</h2>
          <p className="text-gray-500 text-sm">Quản lý vị trí, trạng thái và lịch sử thành phẩm</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setIsCheckOpen(true)} className="gap-2 border-slate-200"><ClipboardCheck className="w-4 h-4" /><span>Kiểm kê kho</span></Button>
          <Button variant="secondary" className="gap-2 border-slate-200"><Truck className="w-4 h-4" /><span>Xác nhận xuất</span></Button>
          <Button className="gap-2 bg-blue-600 shadow-md shadow-blue-200"><QrCode className="w-4 h-4" /><span>Scan QR Nhập kho</span></Button>
        </div>
      </div>

      {/* Summary Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Tổng tồn thực tế', count: rolls.filter(r => ['trong_kho', 'da_giu_cho_don'].includes(r.status)).length, color: 'blue', filter: 'All' },
          { label: 'Tồn khả dụng', count: rolls.filter(r => r.status === 'trong_kho').length, color: 'green', filter: 'trong_kho' },
          { label: 'Đã giữ đơn', count: rolls.filter(r => r.status === 'da_giu_cho_don').length, color: 'orange', filter: 'da_giu_cho_don' },
          { label: 'Lỗi / Hỏng', count: rolls.filter(r => r.status === 'loi_hong').length, color: 'red', filter: 'loi_hong' },
        ].map((s, i) => (
          <Card key={i}
            className={`p-4 border-l-4 border-${s.color}-500 bg-${s.color}-50/10 cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] ${(activeTab === 'status' && statusFilter === s.filter) || (s.filter === 'loi_hong' && activeTab === 'defective') ? `ring-2 ring-${s.color}-400 shadow-md` : ''}`}
            onClick={() => { if (s.filter === 'loi_hong') { setActiveTab('defective'); } else { setActiveTab('status'); setStatusFilter(s.filter); } }}
          >
            <p className="text-xs text-gray-500 font-bold uppercase mb-1">{s.label}</p>
            <p className="text-2xl font-bold text-gray-900">{s.count} <span className="text-sm font-normal text-gray-500">cuộn</span></p>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-8 overflow-x-auto custom-scrollbar">
        {[
          { key: 'status' as const, label: 'Danh sách cuộn', icon: History },
          { key: 'defective' as const, label: 'Lỗi / Hỏng', icon: AlertTriangle },
          { key: 'summary' as const, label: 'Tổng hợp tồn', icon: BarChart3 },
          { key: 'positions' as const, label: 'Sơ đồ kho', icon: MapPin },
          { key: 'storage' as const, label: 'Diện tích kho', icon: Layers },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`pb-4 text-sm font-bold flex items-center gap-2 transition-colors relative ${activeTab === tab.key ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
            <tab.icon className="w-4 h-4" />{tab.label}
            {activeTab === tab.key && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}
          </button>
        ))}
      </div>

      {activeTab === 'storage' && <StorageCapacityTab />}
      {activeTab === 'positions' && <WarehouseMap3D rolls={rolls} onRollClick={(roll) => handleShowDetail(roll as any)} />}
      {activeTab === 'summary' && <InventorySummaryTab stats={stats} />}
      {activeTab === 'defective' && <DefectiveRollsTab rolls={rolls} onRollClick={handleShowDetail} />}

      {activeTab === 'status' && (
        <div className="space-y-4">
          <Card className="p-4 bg-white shadow-sm flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input placeholder="Tìm QR, mã cuộn, sản phẩm..." className="pl-10 h-10" value={searchTerm} onChange={(e: any) => setSearchTerm(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Trạng thái</label>
              <select className="h-10 px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="All">Tất cả</option>
                <option value="trong_kho">Trong kho</option>
                <option value="da_giu_cho_don">Đã giữ đơn</option>
                <option value="dang_san_xuat">Đang SX</option>
                <option value="loi_hong">Lỗi / Hỏng</option>
                <option value="da_xuat_kho">Đã xuất</option>
                <option value="hoan_tra">Hoàn trả</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Khu vực</label>
              <select className="h-10 px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none" value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)}>
                <option value="All">Tất cả khu</option>
                <option value="Khu A">Khu A</option>
                <option value="Khu B">Khu B</option>
                <option value="Khu C">Khu C</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Ngày SX</label>
              <Input type="date" className="h-10 text-sm" value={dateFilter} onChange={(e: any) => setDateFilter(e.target.value)} />
            </div>
          </Card>

          <Card className="overflow-hidden border-none shadow-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr className="text-slate-500 text-[11px] uppercase tracking-wider font-bold">
                    <th className="px-6 py-4">Sản phẩm & Quy cách</th>
                    <th className="px-6 py-4">Mã Cuộn / QR</th>
                    <th className="px-6 py-4">Vị trí</th>
                    <th className="px-6 py-4 text-center">Thông số</th>
                    <th className="px-6 py-4">Ngày Sản xuất</th>
                    <th className="px-6 py-4">Trạng thái</th>
                    <th className="px-6 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredRolls.length === 0 ? (
                    <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400 italic">Không tìm thấy dữ liệu phù hợp</td></tr>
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
    </div>
  );
};

export default InventoryPage;
