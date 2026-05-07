import React from 'react';
import Card from '../../../components/ui/Card';
import { formatCurrency } from '../../../utils/format';

interface DriverStatsTabProps {
  stats: {
    totalDrivers: number;
    availableDrivers: number;
    deliveringDrivers: number;
    activeVehicles: number;
    maintenanceVehicles: number;
    totalFuelCost: number;
    totalMaintenanceCost: number;
    successfulDeliveries: number;
    failedDeliveries: number;
  };
  totalVehicles: number;
  fuelLogsCount: number;
  maintenancesCount: number;
}

export const DriverStatsTab: React.FC<DriverStatsTabProps> = ({
  stats, totalVehicles, fuelLogsCount, maintenancesCount,
}) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="p-5 border-none shadow-md">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tổng tài xế</p>
        <p className="text-3xl font-black text-slate-900 mt-1">{stats.totalDrivers}</p>
        <p className="text-xs text-emerald-600 mt-1">{stats.availableDrivers} sẵn sàng · {stats.deliveringDrivers} đang giao</p>
      </Card>
      <Card className="p-5 border-none shadow-md">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phương tiện</p>
        <p className="text-3xl font-black text-slate-900 mt-1">{totalVehicles}</p>
        <p className="text-xs text-blue-600 mt-1">{stats.activeVehicles} hoạt động · {stats.maintenanceVehicles} bảo trì</p>
      </Card>
      <Card className="p-5 border-none shadow-md">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chi phí nhiên liệu</p>
        <p className="text-3xl font-black text-orange-600 mt-1">{formatCurrency(stats.totalFuelCost)}</p>
        <p className="text-xs text-slate-400 mt-1">{fuelLogsCount} lượt nạp</p>
      </Card>
      <Card className="p-5 border-none shadow-md">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chi phí bảo trì</p>
        <p className="text-3xl font-black text-rose-600 mt-1">{formatCurrency(stats.totalMaintenanceCost)}</p>
        <p className="text-xs text-slate-400 mt-1">{maintenancesCount} lần bảo trì</p>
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
);
