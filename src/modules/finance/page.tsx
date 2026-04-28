import React, { useState, useEffect, useMemo } from 'react';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { ArrowUpCircle, ArrowDownCircle, TrendingUp, ShoppingCart, BarChart3, ArrowUpRight, ArrowDownRight, FileText } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import api from '../../services/api';
import { FinanceRevenueTab, FinanceExpenseTab, FinanceTransactionsTab } from './components/FinanceTabs';

interface Order { id: string; code: string; customerName: string; status: string; totalRevenue?: number; totalCost?: number; profit?: number; quantity: number; createdAt: string; paymentStatus?: string; }
interface MaterialTxn { id: string; type: 'import' | 'export'; date: string; supplier?: string; operator: string; notes?: string; items: { materialName: string; quantity: number; unitPrice?: number }[]; }

const FinancePage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [txns, setTxns] = useState<MaterialTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'revenue' | 'expense' | 'transactions'>('overview');

  useEffect(() => {
    Promise.all([api.get<Order[]>('/orders').catch(() => []), api.get<MaterialTxn[]>('/materials/transactions').catch(() => [])]).then(([o, t]) => { setOrders(o); setTxns(t); }).finally(() => setLoading(false));
  }, []);

  const now = new Date();
  const thisMonth = now.getMonth();
  const thisYear = now.getFullYear();
  const isThisMonth = (d: string) => { const dt = new Date(d); return dt.getMonth() === thisMonth && dt.getFullYear() === thisYear; };

  const stats = useMemo(() => {
    const completedOrders = orders.filter(o => o.status === 'hoan_thanh');
    const monthOrders = orders.filter(o => isThisMonth(o.createdAt));
    const monthCompleted = completedOrders.filter(o => isThisMonth(o.createdAt));
    const pendingOrders = orders.filter(o => !['hoan_thanh', 'huy', 'tu_choi'].includes(o.status));
    const totalRevenue = completedOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0);
    const monthRevenue = monthCompleted.reduce((s, o) => s + (o.totalRevenue || 0), 0);
    const importTxns = txns.filter(t => t.type === 'import');
    const totalExpense = importTxns.reduce((s, t) => s + t.items.reduce((si, i) => si + (i.quantity * (i.unitPrice || 0)), 0), 0);
    const monthExpense = importTxns.filter(t => isThisMonth(t.date)).reduce((s, t) => s + t.items.reduce((si, i) => si + (i.quantity * (i.unitPrice || 0)), 0), 0);
    return { totalRevenue, monthRevenue, pendingRevenue: pendingOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0), totalExpense, monthExpense, balance: totalRevenue - totalExpense, monthProfit: monthRevenue - monthExpense, totalOrders: orders.length, completedOrders: completedOrders.length, monthOrders: monthOrders.length, pendingOrders: pendingOrders.length };
  }, [orders, txns]);

  const recentRevenue = useMemo(() => orders.filter(o => o.status === 'hoan_thanh' && o.totalRevenue).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 8), [orders]);
  const recentExpense = useMemo(() => txns.filter(t => t.type === 'import').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8), [txns]);
  const allTransactions = useMemo(() => {
    const rev = orders.filter(o => o.status === 'hoan_thanh' && o.totalRevenue).map(o => ({ id: o.id, type: 'income' as const, date: o.createdAt, desc: `Đơn hàng #${o.code} - ${o.customerName}`, amount: o.totalRevenue || 0 }));
    const exp = txns.filter(t => t.type === 'import').map(t => ({ id: t.id, type: 'expense' as const, date: t.date, desc: `Nhập kho NL${t.supplier ? ` - ${t.supplier}` : ''}`, amount: t.items.reduce((s, i) => s + (i.quantity * (i.unitPrice || 0)), 0) }));
    return [...rev, ...exp].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 20);
  }, [orders, txns]);

  const fmt = (d: string) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

  if (loading) return <LoadingSpinner />;

  const tabs = [{ key: 'overview' as const, label: 'Tổng quan', icon: BarChart3 }, { key: 'revenue' as const, label: 'Doanh thu', icon: ArrowUpCircle }, { key: 'expense' as const, label: 'Chi phí', icon: ArrowDownCircle }, { key: 'transactions' as const, label: 'Giao dịch', icon: FileText }];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div><h2 className="text-2xl font-bold text-gray-900">Quản lý Tài chính</h2><p className="text-gray-500 text-sm">Theo dõi dòng tiền, công nợ và lợi nhuận</p></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 bg-gradient-to-br from-blue-600 to-blue-800 text-white border-none shadow-xl shadow-blue-200">
          <p className="text-blue-100 text-sm font-bold uppercase tracking-wider mb-1">Số dư hiện tại</p>
          <h3 className="text-3xl font-black">{formatCurrency(stats.balance)}</h3>
          <div className="mt-4 pt-4 border-t border-blue-500/30 flex justify-between text-xs"><span className="opacity-80">Doanh thu dự kiến</span><span className="font-bold">+{formatCurrency(stats.pendingRevenue)}</span></div>
        </Card>
        <Card className="p-6 border-l-4 border-green-500">
          <div className="flex items-center gap-4"><div className="p-3 bg-green-50 text-green-600 rounded-xl"><ArrowUpCircle className="w-6 h-6" /></div><div><p className="text-xs font-bold text-gray-400 uppercase">Thu vào (Tháng này)</p><p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.monthRevenue)}</p></div></div>
        </Card>
        <Card className="p-6 border-l-4 border-red-500">
          <div className="flex items-center gap-4"><div className="p-3 bg-red-50 text-red-600 rounded-xl"><ArrowDownCircle className="w-6 h-6" /></div><div><p className="text-xs font-bold text-gray-400 uppercase">Chi ra (Tháng này)</p><p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.monthExpense)}</p></div></div>
        </Card>
      </div>

      <div className="flex border-b border-gray-200 gap-6">
        {tabs.map(t => (<button key={t.key} onClick={() => setActiveTab(t.key)} className={`pb-3 text-sm font-medium transition-colors relative flex items-center gap-2 ${activeTab === t.key ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}><t.icon className="w-4 h-4" />{t.label}{activeTab === t.key && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}</button>))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-blue-500" /> Tóm tắt tài chính</h3>
            <div className="space-y-3">
              {[{ label: 'Tổng doanh thu', value: stats.totalRevenue, color: 'text-green-600', bg: 'bg-green-50', icon: '💰' }, { label: 'Tổng chi phí NL', value: stats.totalExpense, color: 'text-red-600', bg: 'bg-red-50', icon: '📦' }, { label: 'Lợi nhuận gộp', value: stats.balance, color: stats.balance >= 0 ? 'text-emerald-600' : 'text-red-600', bg: stats.balance >= 0 ? 'bg-emerald-50' : 'bg-red-50', icon: '📊' }, { label: 'Lợi nhuận tháng', value: stats.monthProfit, color: stats.monthProfit >= 0 ? 'text-blue-600' : 'text-red-600', bg: stats.monthProfit >= 0 ? 'bg-blue-50' : 'bg-red-50', icon: '📈' }].map((item, i) => (
                <div key={i} className={`flex justify-between items-center p-3 ${item.bg} rounded-xl`}><span className="text-sm text-gray-700 flex items-center gap-2"><span>{item.icon}</span>{item.label}</span><span className={`font-bold ${item.color}`}>{formatCurrency(item.value)}</span></div>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-indigo-500" /> Thống kê đơn hàng</h3>
            <div className="grid grid-cols-2 gap-3">
              {[{ label: 'Tổng đơn', value: stats.totalOrders, icon: '📋', bg: 'bg-slate-50' }, { label: 'Hoàn thành', value: stats.completedOrders, icon: '✅', bg: 'bg-green-50' }, { label: 'Tháng này', value: stats.monthOrders, icon: '📅', bg: 'bg-blue-50' }, { label: 'Đang xử lý', value: stats.pendingOrders, icon: '⏳', bg: 'bg-amber-50' }].map((item, i) => (
                <div key={i} className={`p-4 ${item.bg} rounded-xl text-center`}><div className="text-2xl mb-1">{item.icon}</div><p className="text-2xl font-black text-gray-900">{item.value}</p><p className="text-xs text-gray-500 font-medium">{item.label}</p></div>
              ))}
            </div>
          </Card>
          <Card className="p-6 lg:col-span-2">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><FileText className="w-5 h-5 text-slate-500" /> Giao dịch gần đây</h3>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {allTransactions.length === 0 ? <p className="text-sm text-gray-400 italic text-center py-8">Chưa có giao dịch nào</p> : allTransactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${tx.type === 'income' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>{tx.type === 'income' ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}</div>
                    <div><p className="text-sm font-bold text-gray-900">{tx.desc}</p><p className="text-[10px] text-gray-400">{fmt(tx.date)}</p></div>
                  </div>
                  <span className={`font-bold text-sm ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>{tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'revenue' && <FinanceRevenueTab recentRevenue={recentRevenue} totalRevenue={stats.totalRevenue} />}
      {activeTab === 'expense' && <FinanceExpenseTab recentExpense={recentExpense} totalExpense={stats.totalExpense} />}
      {activeTab === 'transactions' && <FinanceTransactionsTab transactions={allTransactions} />}
    </div>
  );
};

export default FinancePage;
