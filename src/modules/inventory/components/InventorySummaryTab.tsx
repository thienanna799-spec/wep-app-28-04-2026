import React from 'react';
import { BarChart3 } from 'lucide-react';
import Card from '../../../components/ui/Card';
import { InventorySummary } from '../types';

interface InventorySummaryTabProps {
  stats: InventorySummary[];
}

const InventorySummaryTab: React.FC<InventorySummaryTabProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {stats.map(item => (
        <Card key={item.productId} className="p-6 hover:shadow-lg transition-shadow border-t-4 border-blue-500">
          <div className="flex justify-between items-start mb-4">
            <h3 className="font-bold text-slate-900 leading-tight">{item.productName}</h3>
            <BarChart3 className="w-5 h-5 text-blue-400" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center p-2 rounded-lg bg-slate-50">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Thực tế</p>
              <p className="text-xl font-bold text-slate-900">{item.totalPhysical}</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-blue-50">
              <p className="text-[10px] font-bold text-blue-400 uppercase">Đã giữ</p>
              <p className="text-xl font-bold text-blue-600">{item.totalReserved}</p>
            </div>
            <div className="text-center p-2 rounded-lg bg-green-50">
              <p className="text-[10px] font-bold text-green-400 uppercase">Khả dụng</p>
              <p className="text-xl font-bold text-green-600">{item.totalAvailable}</p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs">
            <span className="text-slate-400 italic">Cập nhật lúc: {new Date().toLocaleTimeString()}</span>
            <button className="text-blue-600 font-bold hover:underline">Chi tiết</button>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default InventorySummaryTab;
