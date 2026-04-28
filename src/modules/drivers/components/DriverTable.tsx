import React from 'react';
import { Eye, Edit2, Lock, Unlock, Phone, MoreVertical } from 'lucide-react';
import Card from '../../../components/ui/Card';
import { Driver, Vehicle } from '../types';
import { DriverStatusBadge } from './StatusBadges';

interface DriverTableProps {
  drivers: Driver[];
  vehicles: Vehicle[];
  onView: (driver: Driver) => void;
  onEdit: (driver: Driver) => void;
  onBlock: (driver: Driver) => void;
}

export const DriverTable: React.FC<DriverTableProps> = ({ drivers, vehicles, onView, onEdit, onBlock }) => {
  const getVehiclePlate = (vId?: string) => {
    if (!vId) return 'Chưa gán xe';
    return vehicles.find(v => v.id === vId)?.plateNumber || 'Không xác định';
  };

  return (
    <Card className="overflow-hidden border-none shadow-md">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr className="text-slate-500 text-[11px] uppercase tracking-wider font-bold">
              <th className="px-6 py-4">Tài xế</th>
              <th className="px-6 py-4">Mã / Liên hệ</th>
              <th className="px-6 py-4">Bằng lái</th>
              <th className="px-6 py-4">Trạng thái</th>
              <th className="px-6 py-4">Xe sử dụng</th>
              <th className="px-6 py-4">Hoạt động</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white text-sm">
            {drivers.map((driver) => (
              <tr key={driver.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4 text-sm font-bold text-slate-800">
                  <div className="flex items-center gap-3">
                    <img src={driver.avatar || `https://ui-avatars.com/api/?name=${driver.name}`} alt="" className="w-10 h-10 rounded-full border border-slate-200" />
                    <span>{driver.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div>
                    <p className="font-mono text-xs font-bold text-blue-600">{driver.code}</p>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400">
                       <Phone className="w-3 h-3" />
                       {driver.phone}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-xs">
                  <span className="font-bold text-slate-700 uppercase bg-slate-100 px-1.5 py-0.5 rounded">{driver.licenseType}</span>
                  <p className="text-[10px] text-slate-400 mt-1">Hết hạn: {driver.licenseExpiry}</p>
                </td>
                <td className="px-6 py-4">
                  <DriverStatusBadge status={driver.status} />
                </td>
                <td className="px-6 py-4 font-mono text-xs font-bold">
                  {getVehiclePlate(driver.currentVehicleId)}
                </td>
                <td className="px-6 py-4 text-xs text-slate-500">
                   0 đơn đang giao
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => onView(driver)} className="p-1.5 text-blue-600 hover:bg-white rounded-lg shadow-sm border border-transparent hover:border-blue-100"><Eye className="w-4 h-4" /></button>
                    <button onClick={() => onEdit(driver)} className="p-1.5 text-indigo-600 hover:bg-white rounded-lg shadow-sm border border-transparent hover:border-indigo-100"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => onBlock(driver)} className={`p-1.5 rounded-lg shadow-sm border border-transparent transition-all ${driver.status === 'blocked' ? 'text-emerald-600 hover:border-emerald-100' : 'text-rose-600 hover:border-rose-100'}`}>
                      {driver.status === 'blocked' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </button>
                    <button className="p-1.5 text-slate-400"><MoreVertical className="w-4 h-4" /></button>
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
