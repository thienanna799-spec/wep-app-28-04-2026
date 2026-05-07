/**
 * FinanceReceivableTab — Accounts receivable (Công nợ) analysis
 * ─────────────────────────────────────────────────────────────
 * Aging buckets, horizontal bar chart, and customer breakdown table.
 */

import React, { useMemo } from 'react';
import { AlertTriangle, Clock, XCircle } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import Card from '../../../components/ui/Card';
import ChartZoom from '../../../components/ui/ChartZoom';
import { formatCurrency } from '../../../utils/format';
import type { FinanceOrder } from '../types';

interface Props {
  orders: FinanceOrder[];
}

const FinanceReceivableTab: React.FC<Props> = ({ orders }) => {
  const unpaidOrders = useMemo(
    () => orders
      .filter(o => o.status === 'hoan_thanh' && o.paymentStatus !== 'da_thanh_toan' && (o.totalRevenue || 0) > 0)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders],
  );

  const totalUnpaid = unpaidOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0);
  const now = new Date();

  // Aging buckets
  const aging = useMemo(() => {
    const buckets = {
      current: { count: 0, amount: 0 },
      d30: { count: 0, amount: 0 },
      d60: { count: 0, amount: 0 },
      d90: { count: 0, amount: 0 },
      over90: { count: 0, amount: 0 },
    };
    unpaidOrders.forEach(o => {
      const days = Math.floor((now.getTime() - new Date(o.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      const rev = o.totalRevenue || 0;
      if (days <= 7) { buckets.current.count++; buckets.current.amount += rev; }
      else if (days <= 30) { buckets.d30.count++; buckets.d30.amount += rev; }
      else if (days <= 60) { buckets.d60.count++; buckets.d60.amount += rev; }
      else if (days <= 90) { buckets.d90.count++; buckets.d90.amount += rev; }
      else { buckets.over90.count++; buckets.over90.amount += rev; }
    });
    return buckets;
  }, [unpaidOrders]);

  const agingData = [
    { name: '0-7 ngày', amount: aging.current.amount, count: aging.current.count, fill: '#22c55e' },
    { name: '8-30 ngày', amount: aging.d30.amount, count: aging.d30.count, fill: '#f59e0b' },
    { name: '31-60 ngày', amount: aging.d60.amount, count: aging.d60.count, fill: '#f97316' },
    { name: '61-90 ngày', amount: aging.d90.amount, count: aging.d90.count, fill: '#ef4444' },
    { name: '>90 ngày', amount: aging.over90.amount, count: aging.over90.count, fill: '#991b1b' },
  ];

  // Group by customer
  const byCustomer = useMemo(() => {
    const map: Record<string, { name: string; amount: number; count: number; oldest: Date }> = {};
    unpaidOrders.forEach(o => {
      if (!map[o.customerName]) map[o.customerName] = { name: o.customerName, amount: 0, count: 0, oldest: new Date() };
      map[o.customerName].amount += o.totalRevenue || 0;
      map[o.customerName].count++;
      const d = new Date(o.createdAt);
      if (d < map[o.customerName].oldest) map[o.customerName].oldest = d;
    });
    return Object.values(map).sort((a, b) => b.amount - a.amount);
  }, [unpaidOrders]);

  return (
    <div className="space-y-6">
      {/* Aging Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {agingData.map((b, i) => (
          <Card key={i} className="p-4 text-center" style={{ borderTop: `4px solid ${b.fill}` }}>
            <p className="text-[10px] font-bold text-slate-400 uppercase">{b.name}</p>
            <p className="text-lg font-black mt-1" style={{ color: b.fill }}>{formatCurrency(b.amount)}</p>
            <p className="text-[10px] text-slate-400">{b.count} đơn</p>
          </Card>
        ))}
      </div>

      {/* Aging Chart */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-1">⏰ Phân tích công nợ theo thời gian</h3>
        <p className="text-xs text-slate-400 mb-4">Accounts Receivable Aging — Tổng: {formatCurrency(totalUnpaid)} ({unpaidOrders.length} đơn)</p>
        <ChartZoom title="Phân tích công nợ theo thời gian" height="250px">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agingData} layout="vertical" barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
              <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }} />
              <Bar dataKey="amount" name="Công nợ" radius={[0, 8, 8, 0]}>
                {agingData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartZoom>
      </Card>

      {/* By Customer Table */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">👥 Công nợ theo khách hàng</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-amber-50 text-amber-800 font-bold text-xs uppercase">
              <tr><th className="p-3">Khách hàng</th><th className="p-3 text-center">Số đơn</th><th className="p-3 text-right">Công nợ</th><th className="p-3">Đơn cũ nhất</th><th className="p-3">Tình trạng</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {byCustomer.length === 0
                ? <tr><td colSpan={5} className="p-8 text-center text-gray-400 italic">🎉 Không có công nợ!</td></tr>
                : byCustomer.map((c, i) => {
                    const days = Math.floor((now.getTime() - c.oldest.getTime()) / (1000 * 60 * 60 * 24));
                    return (
                      <tr key={i} className="hover:bg-amber-50/30 transition-colors">
                        <td className="p-3 font-bold">{c.name}</td>
                        <td className="p-3 text-center">{c.count}</td>
                        <td className="p-3 text-right font-bold text-amber-600">{formatCurrency(c.amount)}</td>
                        <td className="p-3 text-xs text-slate-500">{c.oldest.toLocaleDateString('vi-VN')}</td>
                        <td className="p-3">
                          {days > 60 ? <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded-full"><XCircle className="w-3 h-3" /> Quá hạn</span>
                            : days > 30 ? <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full"><AlertTriangle className="w-3 h-3" /> Cảnh báo</span>
                            : <span className="inline-flex items-center gap-1 text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full"><Clock className="w-3 h-3" /> Bình thường</span>}
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 pt-4 border-t flex justify-between text-sm font-bold">
          <span className="text-amber-700">Tổng công nợ:</span>
          <span className="text-amber-600 text-lg">{formatCurrency(totalUnpaid)}</span>
        </div>
      </Card>
    </div>
  );
};

export default FinanceReceivableTab;
