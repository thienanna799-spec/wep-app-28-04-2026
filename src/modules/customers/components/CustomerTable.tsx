/**
 * CustomerTable – Main data table for customer list
 */

import React from 'react';
import { Phone, Mail, Eye, Edit, Trash2 } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { Customer, CUSTOMER_TYPE_LABELS, PAYMENT_METHOD_LABELS } from '../types';

interface Props {
  customers: Customer[];
  loading: boolean;
  onView: (c: Customer) => void;
  onEdit: (c: Customer) => void;
  onDelete: (id: string) => void;
}

const CustomerTable: React.FC<Props> = ({ customers, loading, onView, onEdit, onDelete }) => {
  if (loading) {
    return (
      <Card className="overflow-hidden">
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Mã</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Khách hàng</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Liên hệ</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Khu vực</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Loại</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Đơn hàng</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Thanh toán</th>
              <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase w-32">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.length === 0 ? (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-400 italic">Chưa có khách hàng nào</td></tr>
            ) : customers.map(c => (
              <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-3">
                  <span className="text-xs font-mono font-bold text-blue-600">{c.code}</span>
                </td>
                <td className="px-4 py-3">
                  <p className="text-sm font-bold text-slate-900">{c.name}</p>
                  {c.company && <p className="text-[10px] text-slate-400">{c.company}</p>}
                </td>
                <td className="px-4 py-3">
                  <p className="text-xs text-slate-600 flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</p>
                  {c.email && <p className="text-[10px] text-slate-400 flex items-center gap-1"><Mail className="w-3 h-3" />{c.email}</p>}
                </td>
                <td className="px-4 py-3">
                  {c.province && <p className="text-xs text-slate-600">{c.province}</p>}
                  {c.district && <p className="text-[10px] text-slate-400">{c.district}</p>}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={c.customerType === 'doanh_nghiep' ? 'blue' : 'gray'}>
                    {CUSTOMER_TYPE_LABELS[c.customerType]}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm font-bold text-slate-700">{c._count?.orders || c.totalOrders}</span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-slate-500">{PAYMENT_METHOD_LABELS[c.preferredPayment]}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <button onClick={() => onView(c)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500" title="Xem chi tiết">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => onEdit(c)} className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500" title="Sửa">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400" title="Vô hiệu hóa">
                      <Trash2 className="w-4 h-4" />
                    </button>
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

export default CustomerTable;
