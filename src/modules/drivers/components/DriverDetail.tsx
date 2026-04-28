import React from 'react';
import { 
  User, 
  MapPin, 
  Calendar, 
  CreditCard, 
  Phone, 
  Mail, 
  Clock, 
  Truck, 
  CheckCircle, 
  XCircle, 
  Fuel, 
  History 
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import { Driver, Vehicle } from '../types';
import { DriverStatusBadge } from './StatusBadges';
import { formatCurrency } from '../../../utils/format';

interface DriverDetailProps {
  driver: Driver;
  vehicle?: Vehicle;
  onClose: () => void;
}

export const DriverDetail: React.FC<DriverDetailProps> = ({ driver, vehicle, onClose }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-6">
        {/* Left: Avatar & Basic Info */}
        <div className="md:w-1/3 flex flex-col items-center">
          <img 
            src={driver.avatar || `https://ui-avatars.com/api/?name=${driver.name}&size=256`} 
            alt={driver.name} 
            className="w-32 h-32 rounded-full border-4 border-slate-50 shadow-sm mb-4 object-cover" 
            referrerPolicy="no-referrer"
          />
          <h3 className="text-xl font-black text-slate-900">{driver.name}</h3>
          <p className="text-xs font-mono font-bold text-blue-600 mb-2">{driver.code}</p>
          <DriverStatusBadge status={driver.status} />
          
          <div className="w-full mt-6 space-y-3 pt-6 border-t border-slate-100">
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{driver.phone}</span>
             </div>
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <Mail className="w-4 h-4 text-slate-400" />
                <span className="truncate">{driver.email}</span>
             </div>
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span className="text-xs">{driver.address}</span>
             </div>
          </div>
        </div>

        {/* Right: Detailed Tabs/Groups */}
        <div className="flex-1 space-y-6">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4 bg-slate-50 border-none">
                 <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <CreditCard className="w-3 h-3" /> Hồ sơ năng lực
                 </h4>
                 <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                       <span className="text-slate-500">Bằng lái:</span>
                       <span className="font-bold text-slate-900 uppercase">{driver.licenseNo} ({driver.licenseType})</span>
                    </div>
                    <div className="flex justify-between">
                       <span className="text-slate-500">Hết hạn:</span>
                       <span className="font-bold text-rose-600">{driver.licenseExpiry}</span>
                    </div>
                    <div className="flex justify-between">
                       <span className="text-slate-500">CMND/CCCD:</span>
                       <span className="font-bold text-slate-900">{driver.idCard}</span>
                    </div>
                    <div className="flex justify-between">
                       <span className="text-slate-500">Ngày sinh:</span>
                       <span className="font-bold text-slate-900">{driver.dob}</span>
                    </div>
                 </div>
              </Card>

              <Card className="p-4 bg-slate-50 border-none">
                 <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Truck className="w-3 h-3" /> Phương tiện đang dùng
                 </h4>
                 {vehicle ? (
                   <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                         <span className="text-slate-500">Biển số:</span>
                         <span className="font-mono font-bold text-indigo-600 uppercase">{vehicle.plateNumber}</span>
                      </div>
                      <div className="flex justify-between">
                         <span className="text-slate-500">Loại xe:</span>
                         <span className="font-bold text-slate-900">{vehicle.type}</span>
                      </div>
                      <div className="flex justify-between">
                         <span className="text-slate-500">Tải trọng:</span>
                         <span className="font-bold text-slate-900">{vehicle.capacity} kg</span>
                      </div>
                   </div>
                 ) : (
                   <p className="text-xs text-slate-400 italic">Chưa gán phương tiện</p>
                 )}
              </Card>
           </div>

           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Giao hàng', val: '124', sub: 'Đơn', icon: CheckCircle, color: 'text-emerald-500' },
                { label: 'Thành công', val: '98%', sub: 'Tỷ lệ', icon: TrendingUp, color: 'text-blue-500' },
                { label: 'Nhiên liệu', val: '4.2M', sub: 'VNĐ', icon: Fuel, color: 'text-orange-500' },
                { label: 'GPS Lần cuối', val: '15p', sub: 'trước', icon: Clock, color: 'text-slate-500' },
              ].map((stat, i) => (
                <div key={i} className="text-center p-3 rounded-2xl bg-white border border-slate-100">
                   <stat.icon className={`w-4 h-4 mx-auto mb-1 ${stat.color}`} />
                   <p className="text-lg font-black text-slate-900 leading-tight">{stat.val}</p>
                   <p className="text-[9px] font-bold text-slate-400 uppercase">{stat.label}</p>
                </div>
              ))}
           </div>

           <Card className="p-4">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center justify-between">
                 <span className="flex items-center gap-2"><History className="w-3 h-3" /> Lịch sử giao hàng gần đây</span>
                 <button className="text-blue-600 hover:underline">Tất cả</button>
              </h4>
              <div className="space-y-3">
                 {[1, 2, 3].map(i => (
                   <div key={i} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100">
                      <div className="flex items-center gap-3 text-xs">
                         <div className="w-2 h-2 rounded-full bg-emerald-500" />
                         <div>
                            <p className="font-bold text-slate-900">ORD-992{i}</p>
                            <p className="text-[10px] text-slate-400">12/04/2026</p>
                         </div>
                      </div>
                      <Badge variant="green" className="text-[9px]">Thành công</Badge>
                   </div>
                 ))}
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
};

const TrendingUp = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
);
