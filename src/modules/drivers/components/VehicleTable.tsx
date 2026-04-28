import React from 'react';
import { Eye, Edit2, Truck, Calendar } from 'lucide-react';
import Card from '../../../components/ui/Card';
import { Vehicle } from '../types';
import { VehicleStatusBadge } from './StatusBadges';

interface VehicleTableProps {
  vehicles: Vehicle[];
  onView: (vehicle: Vehicle) => void;
  onEdit: (vehicle: Vehicle) => void;
}

export const VehicleTable: React.FC<VehicleTableProps> = ({ vehicles, onView, onEdit }) => {
  return (
    <Card className="overflow-hidden border-none shadow-md">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr className="text-slate-500 text-[11px] uppercase tracking-wider font-bold">
              <th className="px-6 py-4">Biển số / Loại xe</th>
              <th className="px-6 py-4">Tải trọng</th>
              <th className="px-6 py-4">Km hiện tại</th>
              <th className="px-6 py-4">Bảo hiểm / Đăng kiểm</th>
              <th className="px-6 py-4">Trạng thái</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white text-sm">
            {vehicles.map((vehicle) => (
              <tr key={vehicle.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold text-slate-900 uppercase">{vehicle.plateNumber}</p>
                      <p className="text-[10px] text-slate-400 capitalize">{vehicle.type}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 font-bold text-slate-700">
                  {vehicle.capacity} kg
                </td>
                <td className="px-6 py-4 font-mono text-xs text-blue-600 font-bold">
                  {vehicle.currentMileage.toLocaleString()} km
                </td>
                <td className="px-6 py-4 text-[10px]">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-300" />
                      <span className="text-slate-500">BH: {vehicle.insuranceExpiry}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-300" />
                      <span className="text-slate-500">ĐK: {vehicle.registrationDate}</span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <VehicleStatusBadge status={vehicle.status} />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity text-[10px]">
                    <button onClick={() => onView(vehicle)} className="p-1.5 text-blue-600 hover:bg-white rounded-lg shadow-sm border border-transparent hover:border-blue-100"><Eye className="w-4 h-4" /></button>
                    <button onClick={() => onEdit(vehicle)} className="p-1.5 text-indigo-600 hover:bg-white rounded-lg shadow-sm border border-transparent hover:border-indigo-100"><Edit2 className="w-4 h-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
