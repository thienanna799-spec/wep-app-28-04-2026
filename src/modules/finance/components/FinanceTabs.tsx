import React from 'react';
import { ArrowUpRight, ArrowDownRight, Calendar } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import { formatCurrency } from '../../../utils/format';

interface Order {
  id: string; code: string; customerName: string; status: string;
  totalRevenue?: number; createdAt: string; paymentStatus?: string;
}

interface MaterialTxn {
  id: string; type: 'import' | 'export'; date: string;
  supplier?: string;
  items: { materialName: string; quantity: number; unitPrice?: number }[];
}

interface Transaction {
  id: string; type: 'income' | 'expense'; date: string; desc: string; amount: number;
}

const fmt = (d: string) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

interface FinanceRevenueTabProps { recentRevenue: Order[]; totalRevenue: number; }
export const FinanceRevenueTab: React.FC<FinanceRevenueTabProps> = ({ recentRevenue, totalRevenue }) => (
  <Card className="p-6">
    <h3 className="text-lg font-bold text-gray-900 mb-4">💰 Doanh thu từ đơn hàng hoàn thành</h3>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-green-50 text-green-800 font-bold text-xs uppercase">
          <tr><th className="p-3">Mã đơn</th><th className="p-3">Khách hàng</th><th className="p-3">Ngày</th><th className="p-3 text-right">Doanh thu</th><th className="p-3">Thanh toán</th></tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {recentRevenue.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-gray-400 italic">Chưa có đơn hoàn thành</td></tr> : recentRevenue.map(o => (
            <tr key={o.id} className="hover:bg-green-50/30 transition-colors">
              <td className="p-3 font-mono font-bold text-blue-600">{o.code}</td>
              <td className="p-3 font-medium">{o.customerName}</td>
              <td className="p-3 text-gray-500">{fmt(o.createdAt)}</td>
              <td className="p-3 text-right font-bold text-green-600">+{formatCurrency(o.totalRevenue || 0)}</td>
              <td className="p-3"><Badge variant={o.paymentStatus === 'da_thanh_toan' ? 'green' : 'yellow'}>{o.paymentStatus === 'da_thanh_toan' ? 'Đã TT' : 'Chưa TT'}</Badge></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="mt-4 pt-4 border-t flex justify-between text-sm font-bold"><span>Tổng doanh thu:</span><span className="text-green-600">{formatCurrency(totalRevenue)}</span></div>
  </Card>
);

interface FinanceExpenseTabProps { recentExpense: MaterialTxn[]; totalExpense: number; }
export const FinanceExpenseTab: React.FC<FinanceExpenseTabProps> = ({ recentExpense, totalExpense }) => (
  <Card className="p-6">
    <h3 className="text-lg font-bold text-gray-900 mb-4">📦 Chi phí nhập kho nguyên liệu</h3>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-red-50 text-red-800 font-bold text-xs uppercase"><tr><th className="p-3">Ngày</th><th className="p-3">NCC</th><th className="p-3">Nguyên liệu</th><th className="p-3 text-right">Thành tiền</th></tr></thead>
        <tbody className="divide-y divide-gray-100">
          {recentExpense.length === 0 ? <tr><td colSpan={4} className="p-8 text-center text-gray-400 italic">Chưa có phiếu nhập kho</td></tr> : recentExpense.map(t => {
            const total = t.items.reduce((s, i) => s + (i.quantity * (i.unitPrice || 0)), 0);
            return (
              <tr key={t.id} className="hover:bg-red-50/30 transition-colors">
                <td className="p-3 text-gray-500">{fmt(t.date)}</td>
                <td className="p-3 font-medium">{t.supplier || '---'}</td>
                <td className="p-3 text-gray-600">{t.items.map(i => i.materialName).join(', ')}</td>
                <td className="p-3 text-right font-bold text-red-600">-{formatCurrency(total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    <div className="mt-4 pt-4 border-t flex justify-between text-sm font-bold"><span>Tổng chi phí:</span><span className="text-red-600">{formatCurrency(totalExpense)}</span></div>
  </Card>
);

interface FinanceTransactionsTabProps { transactions: Transaction[]; }
export const FinanceTransactionsTab: React.FC<FinanceTransactionsTabProps> = ({ transactions }) => (
  <Card className="p-6">
    <h3 className="text-lg font-bold text-gray-900 mb-4">📋 Lịch sử giao dịch</h3>
    <div className="space-y-2">
      {transactions.map(tx => (
        <div key={tx.id} className="flex items-center justify-between p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
              {tx.type === 'income' ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
            </div>
            <div><p className="text-sm font-bold text-gray-900">{tx.desc}</p><p className="text-xs text-gray-400 flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(tx.date).toLocaleDateString('vi-VN')}</p></div>
          </div>
          <div className="text-right">
            <p className={`font-bold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}</p>
            <Badge variant={tx.type === 'income' ? 'green' : 'red'}>{tx.type === 'income' ? 'Thu' : 'Chi'}</Badge>
          </div>
        </div>
      ))}
      {transactions.length === 0 && <p className="text-center text-gray-400 italic py-8">Chưa có giao dịch</p>}
    </div>
  </Card>
);
