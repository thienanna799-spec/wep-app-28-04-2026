import React, { useState, useMemo } from 'react';
import { Users, Truck, Map as MapIcon, Settings, Fuel, PenTool, Plus, Search, Filter, BarChart3, Calendar, AlertTriangle } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

// Hooks & Services
import { useDrivers } from './hooks/useDrivers';
import { useVehicles } from './hooks/useVehicles';
import { useFuelLogs } from './hooks/useFuelLogs';
import { useVehicleMaintenances } from './hooks/useVehicleMaintenances';
import { driverService } from './services/driver.service';
import { vehicleService } from './services/vehicle.service';
import { useSocket } from '../../hooks/useSocket';

// Components
import { DriverStatsCards } from './components/DriverStatsCards';
import { DriverTable } from './components/DriverTable';
import { VehicleTable } from './components/VehicleTable';
import { DriverDetail } from './components/DriverDetail';
import { VehicleDetail } from './components/VehicleDetail';
import { DriverForm } from './components/DriverForm';
import { VehicleForm } from './components/VehicleForm';
import { AssignDriverModal } from './components/AssignDriverModal';
import { DriverLocationMap } from './components/DriverLocationMap';
import { Driver, Vehicle } from './types';
import { DRIVER_STATUS_LABELS } from './constants';
import { formatCurrency, formatDate } from '../../utils/format';
import DriverLogsTab from './components/DriverLogsTab';

const DriverTeamPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'drivers' | 'vehicles' | 'map' | 'logs' | 'stats'>('drivers');
  const { drivers, loading: driversLoading, refetch: refetchDrivers } = useDrivers();
  const { vehicles, loading: vehiclesLoading, refetch: refetchVehicles } = useVehicles();
  const { fuelLogs } = useFuelLogs();
  const { maintenances } = useVehicleMaintenances();

  // Real-time: auto-refresh drivers when APK users register or check-in vehicles
  useSocket({
    onUserUpdate: () => refetchDrivers(),
    onDriverVehicleUpdate: () => { refetchDrivers(); refetchVehicles(); },
  });

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals state
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isFormLoading, setIsFormLoading] = useState(false);

  // Memos for filtering
  const filteredDrivers = useMemo(() => {
    return drivers.filter(d => 
      (d.name.toLowerCase().includes(searchTerm.toLowerCase()) || d.code.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (!statusFilter || d.status === statusFilter)
    );
  }, [drivers, searchTerm, statusFilter]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter(v => 
      v.plateNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [vehicles, searchTerm]);

  // KPI Calculations
  const stats = useMemo(() => ({
    totalDrivers: drivers.length,
    deliveringDrivers: drivers.filter(d => d.status === 'delivering').length,
    availableDrivers: drivers.filter(d => d.status === 'available').length,
    activeVehicles: vehicles.filter(v => v.status === 'available' || v.status === 'in_use').length,
    maintenanceVehicles: vehicles.filter(v => v.status === 'maintenance').length,
    successfulDeliveries: 124, // Mock
    failedDeliveries: 3, // Mock
    totalFuelCost: fuelLogs.reduce((acc, l) => acc + (l.amount || 0), 0),
    totalMaintenanceCost: maintenances.reduce((acc, l) => acc + (l.cost || 0), 0)
  }), [drivers, vehicles, fuelLogs, maintenances]);

  // Actions
  const handleDriverSubmit = async (data: Partial<Driver>) => {
    setIsFormLoading(true);
    try {
      if (selectedDriver) {
        await driverService.update(selectedDriver.id, data);
      } else {
        await driverService.create(data as Omit<Driver, 'id'>);
      }
      setIsDriverModalOpen(false);
      setSelectedDriver(null);
      refetchDrivers();
    } catch (error: any) {
      console.error(error);
      alert('Lỗi: ' + (error.message || 'Không thể lưu tài xế'));
    } finally {
      setIsFormLoading(false);
    }
  };

  const handleVehicleSubmit = async (data: Partial<Vehicle>) => {
    setIsFormLoading(true);
    try {
      if (selectedVehicle) {
        await vehicleService.update(selectedVehicle.id, data);
      } else {
        await vehicleService.create(data as Omit<Vehicle, 'id'>);
      }
      setIsVehicleModalOpen(false);
      setSelectedVehicle(null);
      refetchVehicles();
    } catch (error: any) {
      console.error(error);
      alert('Lỗi: ' + (error.message || 'Không thể lưu phương tiện'));
    } finally {
      setIsFormLoading(false);
    }
  };

  const handleAssignVehicle = async (vId: string) => {
    if (!selectedDriver) return;
    setIsFormLoading(true);
    try {
      // 1. Update driver's current vehicle
      await driverService.update(selectedDriver.id, { currentVehicleId: vId });
      // 2. Update vehicle's status
      await vehicleService.update(vId, { status: 'in_use' });
      
      setIsAssignModalOpen(false);
      setSelectedDriver(null);
      refetchDrivers();
      refetchVehicles();
    } catch (error) {
      console.error(error);
    } finally {
      setIsFormLoading(false);
    }
  };

  if (driversLoading || vehiclesLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Đội ngũ Tài xế</h1>
          <p className="text-sm text-slate-500">Quản lý tài xế, phương tiện và theo dõi vận hành.</p>
        </div>
        <div className="flex gap-2">
          {activeTab === 'drivers' && (
            <Button onClick={() => { setSelectedDriver(null); setIsDriverModalOpen(true); }} className="shadow-lg shadow-blue-500/20">
              <Plus className="w-4 h-4 mr-2" /> Thêm tài xế
            </Button>
          )}

        </div>
      </div>

      <DriverStatsCards stats={stats} />

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-white p-1 rounded-2xl shadow-sm border border-slate-100 w-fit overflow-x-auto max-w-full">
        {[
          { id: 'drivers', label: 'Tài xế', icon: Users },
          { id: 'vehicles', label: 'Đội xe', icon: Truck },
          { id: 'map', label: 'Bản đồ', icon: MapIcon },
          { id: 'logs', label: 'Nhật ký', icon: Fuel },
          { id: 'stats', label: 'Báo cáo', icon: BarChart3 }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all
              ${activeTab === tab.id 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-500 hover:bg-slate-50'
              }
            `}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'drivers' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                placeholder="Tìm tên hoặc mã tài xế..." 
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
               <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500/20"
               >
                 <option value="">Tất cả trạng thái</option>
                 {Object.entries(DRIVER_STATUS_LABELS).map(([val, label]) => (
                   <option key={val} value={val}>{label}</option>
                 ))}
               </select>
            </div>
          </div>
          <DriverTable 
            drivers={filteredDrivers} 
            vehicles={vehicles}
            onView={(d) => { setSelectedDriver(d); setIsDetailOpen(true); }}
            onEdit={(d) => { setSelectedDriver(d); setIsDriverModalOpen(true); }}
            onBlock={async (d) => { 
               const action = d.status === 'blocked' ? 'Mở khóa' : 'Khóa';
               if (!confirm(`${action} tài xế ${d.name}?`)) return;
               try {
                 await driverService.update(d.id, { status: d.status === 'blocked' ? 'available' : 'blocked' });
                 refetchDrivers();
               } catch (e: any) {
                 alert('Lỗi: ' + (e.message || 'Không thể cập nhật'));
               }
            }}
            onAssign={(d) => { setSelectedDriver(d); setIsAssignModalOpen(true); }}
          />
        </div>
      )}

      {activeTab === 'vehicles' && (
        <VehicleTable 
          vehicles={filteredVehicles} 
          onView={(v) => { setSelectedVehicle(v); setIsDetailOpen(true); }}
          onEdit={(v) => { setSelectedVehicle(v); setIsVehicleModalOpen(true); }}
          onAdd={() => { setSelectedVehicle(null); setIsVehicleModalOpen(true); }}
        />
      )}

      {activeTab === 'map' && (
        <DriverLocationMap drivers={drivers} />
      )}

      {activeTab === 'logs' && (
        <DriverLogsTab fuelLogs={fuelLogs} maintenances={maintenances} drivers={drivers} vehicles={vehicles} />
      )}

      {activeTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5 border-none shadow-md">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tổng tài xế</p>
              <p className="text-3xl font-black text-slate-900 mt-1">{stats.totalDrivers}</p>
              <p className="text-xs text-emerald-600 mt-1">{stats.availableDrivers} sẵn sàng · {stats.deliveringDrivers} đang giao</p>
            </Card>
            <Card className="p-5 border-none shadow-md">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phương tiện</p>
              <p className="text-3xl font-black text-slate-900 mt-1">{vehicles.length}</p>
              <p className="text-xs text-blue-600 mt-1">{stats.activeVehicles} hoạt động · {stats.maintenanceVehicles} bảo trì</p>
            </Card>
            <Card className="p-5 border-none shadow-md">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chi phí nhiên liệu</p>
              <p className="text-3xl font-black text-orange-600 mt-1">{formatCurrency(stats.totalFuelCost)}</p>
              <p className="text-xs text-slate-400 mt-1">{fuelLogs.length} lượt nạp</p>
            </Card>
            <Card className="p-5 border-none shadow-md">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chi phí bảo trì</p>
              <p className="text-3xl font-black text-rose-600 mt-1">{formatCurrency(stats.totalMaintenanceCost)}</p>
              <p className="text-xs text-slate-400 mt-1">{maintenances.length} lần bảo trì</p>
            </Card>
          </div>
          <Card className="p-6 border-none shadow-md">
            <h3 className="text-sm font-black text-slate-700 mb-4">Giao hàng</h3>
            <div className="flex items-center gap-8">
              <div>
                <p className="text-4xl font-black text-emerald-600">{stats.successfulDeliveries}</p>
                <p className="text-xs text-slate-400">Thành công</p>
              </div>
              <div>
                <p className="text-4xl font-black text-rose-500">{stats.failedDeliveries}</p>
                <p className="text-xs text-slate-400">Thất bại</p>
              </div>
              <div>
                <p className="text-4xl font-black text-blue-600">
                  {stats.successfulDeliveries + stats.failedDeliveries > 0
                    ? Math.round((stats.successfulDeliveries / (stats.successfulDeliveries + stats.failedDeliveries)) * 100)
                    : 0}%
                </p>
                <p className="text-xs text-slate-400">Tỷ lệ thành công</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Modals */}
      <Modal 
        isOpen={isDriverModalOpen} 
        onClose={() => setIsDriverModalOpen(false)} 
        title={selectedDriver ? 'Cập nhật tài xế' : 'Thêm tài xế mới'}
      >
        <DriverForm 
          initialData={selectedDriver || undefined} 
          onSubmit={handleDriverSubmit} 
          onCancel={() => setIsDriverModalOpen(false)}
          loading={isFormLoading}
        />
      </Modal>

      <Modal 
        isOpen={isVehicleModalOpen} 
        onClose={() => setIsVehicleModalOpen(false)} 
        title={selectedVehicle ? 'Cập nhật phương tiện' : 'Thêm xe mới'}
      >
        <VehicleForm 
          initialData={selectedVehicle || undefined} 
          onSubmit={handleVehicleSubmit} 
          onCancel={() => setIsVehicleModalOpen(false)}
          loading={isFormLoading}
        />
      </Modal>

      <Modal 
        isOpen={isDetailOpen} 
        onClose={() => { setIsDetailOpen(false); setSelectedDriver(null); setSelectedVehicle(null); }} 
        title={selectedDriver ? 'Chi tiết tài xế' : 'Chi tiết phương tiện'}
        size="lg"
      >
        {selectedDriver ? (
          <DriverDetail 
            driver={selectedDriver} 
            vehicle={vehicles.find(v => v.id === selectedDriver.currentVehicleId)}
            onClose={() => setIsDetailOpen(false)} 
          />
        ) : selectedVehicle ? (
          <VehicleDetail 
            vehicle={selectedVehicle} 
            maintenances={maintenances.filter(m => m.vehicleId === selectedVehicle.id)}
            fuelLogs={fuelLogs.filter(f => f.vehicleId === selectedVehicle.id)}
            onClose={() => setIsDetailOpen(false)}
          />
        ) : null}
      </Modal>

      {selectedDriver && (
        <AssignDriverModal 
          isOpen={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          driver={selectedDriver}
          vehicles={vehicles}
          onAssign={handleAssignVehicle}
          loading={isFormLoading}
        />
      )}
    </div>
  );
};

export default DriverTeamPage;
