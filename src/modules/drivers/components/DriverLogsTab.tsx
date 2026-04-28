import React from 'react';
import { Fuel, PenTool } from 'lucide-react';
import Card from '../../../components/ui/Card';
import { formatCurrency } from '../../../utils/format';
import { Driver, Vehicle } from '../types';

interface DriverLogsTabProps {
  fuelLogs: Array<{ driverId: string; amount: number; volume: number; mileage: number; date: string }>;
  maintenances: Array<{ vehicleId: string; type: string; cost: number; mileage: number; date: string }>;
  drivers: Driver[];
  vehicles: Vehicle[];
}

const DriverLogsTab: React.FC<DriverLogsTabProps> = ({ fuelLogs, maintenances, drivers, vehicles }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="p-6">
        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><Fuel className="w-5 h-5 text-orange-500" /> Nhật ký đổ xăng</h3>
        <div className="space-y-3">
          {fuelLogs.map((log, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="text-xs">
                <p className="font-bold text-slate-900">{formatCurrency(log.amount)}</p>
                <p className="text-[10px] text-slate-500">{log.volume}L • {drivers.find(d => d.id === log.driverId)?.name}</p>
              </div>
              <div className="text-right text-[10px]">
                <p className="font-mono text-slate-400">{log.mileage.toLocaleString()} km</p>
                <p className="text-slate-500">{new Date(log.date).toLocaleDateString('vi-VN')}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-6">
        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><PenTool className="w-5 h-5 text-rose-500" /> Nhật ký bảo trì</h3>
        <div className="space-y-3">
          {maintenances.map((log, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="text-xs">
                <p className="font-bold text-slate-900">{log.type}</p>
                <p className="text-[10px] text-slate-500">{formatCurrency(log.cost)} • {vehicles.find(v => v.id === log.vehicleId)?.plateNumber}</p>
              </div>
              <div className="text-right text-[10px]">
                <p className="font-mono text-slate-400">{log.mileage.toLocaleString()} km</p>
                <p className="text-slate-500">{log.date}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default DriverLogsTab;
