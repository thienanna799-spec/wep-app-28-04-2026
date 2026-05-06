import React, { useState, useEffect, useMemo } from 'react';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { ArrowUpCircle, ArrowDownCircle, TrendingUp, ShoppingCart, BarChart3, ArrowUpRight, ArrowDownRight, FileText, CalendarDays, Filter, Users, DollarSign, Truck } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import api from '../../services/api';
import { FinanceRevenueTab, FinanceExpenseTab, FinanceReceivableTab, FinanceTransactionsTab, FinanceCashFlowTab, FinanceCustomerTab, FinanceOperatingCostTab } from './components/FinanceTabs';

interface Order { id: string; code: string; customerName: string; customerId?: string; status: string; totalRevenue?: number; totalCost?: number; profit?: number; quantity: number; createdAt: string; paymentStatus?: string; }
interface MaterialTxn { id: string; type: 'import' | 'export'; date: string; supplier?: string; operator: string; notes?: string; items: { materialName: string; quantity: number; unitPrice?: number }[]; }
interface FuelLogEntry { id: string; amount: number; volume: number; date: string; driverId: string; }
interface MaintenanceEntry { id: string; cost: number; date: string; type: string; vehicleId: string; }
interface CustomerEntry { id: string; name: string; totalOrders: number; totalRevenue: number; createdAt: string; }

type DatePreset = 'today' | 'yesterday' | 'this_week' | 'this_month' | 'last_month' | 'this_quarter' | 'this_year' | 'all' | 'custom';

const DATE_PRESETS: { key: DatePreset; label: string }[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: 'yesterday', label: 'Hôm qua' },
  { key: 'this_week', label: 'Tuần này' },
  { key: 'this_month', label: 'Tháng này' },
  { key: 'last_month', label: 'Tháng trước' },
  { key: 'this_quarter', label: 'Quý này' },
  { key: 'this_year', label: 'Năm nay' },
  { key: 'all', label: 'Tất cả' },
  { key: 'custom', label: 'Tùy chọn' },
];

function getDateRange(preset: DatePreset, customFrom?: string, customTo?: string): { from: Date; to: Date } {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  switch (preset) {
    case 'today':
      return { from: startOfDay(now), to: endOfDay(now) };
    case 'yesterday': {
      const y = new Date(now); y.setDate(y.getDate() - 1);
      return { from: startOfDay(y), to: endOfDay(y) };
    }
    case 'this_week': {
      const day = now.getDay() || 7;
      const mon = new Date(now); mon.setDate(now.getDate() - day + 1);
      return { from: startOfDay(mon), to: endOfDay(now) };
    }
    case 'this_month':
      return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: endOfDay(now) };
    case 'last_month':
      return { from: new Date(now.getFullYear(), now.getMonth() - 1, 1), to: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999) };
    case 'this_quarter': {
      const q = Math.floor(now.getMonth() / 3);
      return { from: new Date(now.getFullYear(), q * 3, 1), to: endOfDay(now) };
    }
    case 'this_year':
      return { from: new Date(now.getFullYear(), 0, 1), to: endOfDay(now) };
    case 'all':
      return { from: new Date(2020, 0, 1), to: endOfDay(now) };
    case 'custom':
      return {
        from: customFrom ? startOfDay(new Date(customFrom)) : new Date(2020, 0, 1),
        to: customTo ? endOfDay(new Date(customTo)) : endOfDay(now),
      };
    default:
      return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: endOfDay(now) };
  }
}

type TabKey = 'overview' | 'revenue' | 'expense' | 'receivable' | 'cashflow' | 'customers' | 'operating' | 'transactions';

const FinancePage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [txns, setTxns] = useState<MaterialTxn[]>([]);
  const [fuelLogs, setFuelLogs] = useState<FuelLogEntry[]>([]);
  const [customers, setCustomers] = useState<CustomerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  // Date filter state
  const [datePreset, setDatePreset] = useState<DatePreset>('this_month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<Order[]>('/orders').catch(() => []),
      api.get<MaterialTxn[]>('/materials/transactions').catch(() => []),
      api.get<FuelLogEntry[]>('/fuel-logs').catch(() => []),
      api.get<CustomerEntry[]>('/customers').catch(() => []),
    ]).then(([o, t, f, c]) => {
      setOrders(o);
      setTxns(t);
      setFuelLogs(f);
      setCustomers(c);
    }).finally(() => setLoading(false));
  }, []);

  const { from: dateFrom, to: dateTo } = useMemo(() => getDateRange(datePreset, customFrom, customTo), [datePreset, customFrom, customTo]);
  const inRange = (d: string) => { const dt = new Date(d); return dt >= dateFrom && dt <= dateTo; };

  const dateLabel = useMemo(() => {
    if (datePreset === 'all') return 'Tất cả thời gian';
    const f = dateFrom.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const t = dateTo.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `${f} — ${t}`;
  }, [dateFrom, dateTo, datePreset]);

  // Filtered data
  const filteredOrders = useMemo(() => orders.filter(o => inRange(o.createdAt)), [orders, dateFrom, dateTo]);
  const filteredTxns = useMemo(() => txns.filter(t => inRange(t.date)), [txns, dateFrom, dateTo]);
  const filteredFuel = useMemo(() => fuelLogs.filter(f => inRange(f.date)), [fuelLogs, dateFrom, dateTo]);

  const stats = useMemo(() => {
    // Revenue: include hoan_thanh + dang_giao (orders that generated revenue)
    const revenueOrders = filteredOrders.filter(o => ['hoan_thanh', 'dang_giao'].includes(o.status) && (o.totalRevenue || 0) > 0);
    const completedOrders = filteredOrders.filter(o => o.status === 'hoan_thanh');
    const pendingOrders = filteredOrders.filter(o => !['hoan_thanh', 'huy', 'tu_choi'].includes(o.status));
    const paidOrders = completedOrders.filter(o => o.paymentStatus === 'da_thanh_toan');
    const unpaidOrders = filteredOrders.filter(o => 
      ['hoan_thanh', 'dang_giao'].includes(o.status) && o.paymentStatus !== 'da_thanh_toan' && (o.totalRevenue || 0) > 0
    );

    const totalRevenue = revenueOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0);
    const paidRevenue = paidOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0);
    const unpaidRevenue = unpaidOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0);

    // Material costs
    const importTxns = filteredTxns.filter(t => t.type === 'import');
    const materialExpense = importTxns.reduce((s, t) => s + t.items.reduce((si, i) => si + (i.quantity * (i.unitPrice || 0)), 0), 0);

    // Operating costs (fuel)
    const fuelExpense = filteredFuel.reduce((s, f) => s + (f.amount || 0), 0);

    const totalExpense = materialExpense + fuelExpense;

    return {
      totalRevenue, paidRevenue, unpaidRevenue,
      pendingRevenue: pendingOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0),
      materialExpense, fuelExpense, totalExpense,
      balance: totalRevenue - totalExpense,
      profit: paidRevenue - totalExpense,
      totalOrders: filteredOrders.length,
      completedOrders: completedOrders.length,
      pendingOrders: pendingOrders.length,
      paidCount: paidOrders.length,
      unpaidCount: unpaidOrders.length,
    };
  }, [filteredOrders, filteredTxns, filteredFuel]);

  const recentRevenue = useMemo(() =>
    filteredOrders.filter(o => ['hoan_thanh', 'dang_giao'].includes(o.status) && o.totalRevenue)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10),
    [filteredOrders]
  );
  const recentExpense = useMemo(() =>
    filteredTxns.filter(t => t.type === 'import')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10),
    [filteredTxns]
  );
  const allTransactions = useMemo(() => {
    const rev = filteredOrders.filter(o => ['hoan_thanh', 'dang_giao'].includes(o.status) && o.totalRevenue).map(o => ({
      id: o.id, type: 'income' as const, date: o.createdAt,
      desc: `Đơn hàng #${o.code} - ${o.customerName}`, amount: o.totalRevenue || 0,
    }));
    const matExp = filteredTxns.filter(t => t.type === 'import').map(t => ({
      id: t.id, type: 'expense' as const, date: t.date,
      desc: `Nhập kho NL${t.supplier ? ` - ${t.supplier}` : ''}`,
      amount: t.items.reduce((s, i) => s + (i.quantity * (i.unitPrice || 0)), 0),
    }));
    const fuelExp = filteredFuel.map(f => ({
      id: f.id, type: 'expense' as const, date: f.date,
      desc: `Xăng dầu`, amount: f.amount || 0,
    }));
    return [...rev, ...matExp, ...fuelExp].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [filteredOrders, filteredTxns, filteredFuel]);

  const fmt = (d: string) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

  if (loading) return <LoadingSpinner />;

  const tabs: { key: TabKey; label: string; icon: any }[] = [
    { key: 'overview', label: 'Tổng quan', icon: BarChart3 },
    { key: 'revenue', label: 'Doanh thu', icon: ArrowUpCircle },
    { key: 'expense', label: 'Chi phí NL', icon: ArrowDownCircle },
    { key: 'operating', label: 'Vận hành', icon: Truck },
    { key: 'receivable', label: 'Công nợ', icon: ShoppingCart },
    { key: 'cashflow', label: 'Dòng tiền', icon: DollarSign },
    { key: 'customers', label: 'Khách hàng', icon: Users },
    { key: 'transactions', label: 'Giao dịch', icon: FileText },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Quản lý Tài chính</h2>
          <p className="text-gray-500 text-sm">Theo dõi dòng tiền, công nợ và lợi nhuận</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg">
          <CalendarDays className="w-3.5 h-3.5" />
          <span className="font-medium">{dateLabel}</span>
        </div>
      </div>

      {/* Date Filter Bar */}
      <Card className="p-4 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 mr-1" />
          {DATE_PRESETS.map(p => (
            <button
              key={p.key}
              onClick={() => setDatePreset(p.key)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                datePreset === p.key
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Custom date range */}
        {datePreset === 'custom' && (
          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">Từ:</label>
              <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <span className="text-slate-300">→</span>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">Đến:</label>
              <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
          </div>
        )}
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-5 bg-gradient-to-br from-blue-600 to-blue-800 text-white border-none shadow-xl shadow-blue-200">
          <p className="text-blue-200 text-[10px] font-bold uppercase tracking-wider mb-1">Lợi nhuận thực nhận</p>
          <h3 className="text-2xl font-black">{formatCurrency(stats.profit)}</h3>
          <div className="mt-3 pt-3 border-t border-blue-500/30 flex justify-between text-[10px]">
            <span className="opacity-80">Doanh thu dự kiến</span>
            <span className="font-bold">+{formatCurrency(stats.pendingRevenue)}</span>
          </div>
        </Card>
        <Card className="p-5 border-l-4 border-green-500">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-green-50 text-green-600 rounded-xl"><ArrowUpCircle className="w-5 h-5" /></div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase">Đã thanh toán</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(stats.paidRevenue)}</p>
              <p className="text-[10px] text-gray-400">{stats.paidCount} đơn</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-l-4 border-amber-500">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl"><ShoppingCart className="w-5 h-5" /></div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase">Chưa thanh toán</p>
              <p className="text-xl font-bold text-amber-600">{formatCurrency(stats.unpaidRevenue)}</p>
              <p className="text-[10px] text-gray-400">{stats.unpaidCount} đơn</p>
            </div>
          </div>
        </Card>
        <Card className="p-5 border-l-4 border-red-500">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-50 text-red-600 rounded-xl"><ArrowDownCircle className="w-5 h-5" /></div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase">Tổng chi phí</p>
              <p className="text-xl font-bold text-red-600">{formatCurrency(stats.totalExpense)}</p>
              <p className="text-[10px] text-gray-400">NL: {formatCurrency(stats.materialExpense)} | Xăng: {formatCurrency(stats.fuelExpense)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-1 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`pb-3 px-3 text-sm font-medium transition-colors relative flex items-center gap-2 whitespace-nowrap ${activeTab === t.key ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
            <t.icon className="w-4 h-4" />{t.label}
            {activeTab === t.key && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-blue-500" /> Tóm tắt tài chính</h3>
            <div className="space-y-3">
              {[
                { label: 'Tổng doanh thu', value: stats.totalRevenue, color: 'text-green-600', bg: 'bg-green-50', icon: '💰' },
                { label: 'Đã thanh toán', value: stats.paidRevenue, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: '✅' },
                { label: 'Chưa thanh toán (Công nợ)', value: stats.unpaidRevenue, color: 'text-amber-600', bg: 'bg-amber-50', icon: '⏳' },
                { label: 'Chi phí nguyên liệu', value: stats.materialExpense, color: 'text-red-600', bg: 'bg-red-50', icon: '📦' },
                { label: 'Chi phí xăng dầu', value: stats.fuelExpense, color: 'text-orange-600', bg: 'bg-orange-50', icon: '⛽' },
                { label: 'Lợi nhuận gộp', value: stats.balance, color: stats.balance >= 0 ? 'text-emerald-600' : 'text-red-600', bg: stats.balance >= 0 ? 'bg-emerald-50' : 'bg-red-50', icon: '📊' },
                { label: 'Lợi nhuận thực (Đã TT - Chi phí)', value: stats.profit, color: stats.profit >= 0 ? 'text-blue-600' : 'text-red-600', bg: stats.profit >= 0 ? 'bg-blue-50' : 'bg-red-50', icon: '📈' },
              ].map((item, i) => (
                <div key={i} className={`flex justify-between items-center p-3 ${item.bg} rounded-xl`}><span className="text-sm text-gray-700 flex items-center gap-2"><span>{item.icon}</span>{item.label}</span><span className={`font-bold ${item.color}`}>{formatCurrency(item.value)}</span></div>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-indigo-500" /> Thống kê đơn hàng</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Tổng đơn', value: stats.totalOrders, icon: '📋', bg: 'bg-slate-50' },
                { label: 'Hoàn thành', value: stats.completedOrders, icon: '✅', bg: 'bg-green-50' },
                { label: 'Đã thanh toán', value: stats.paidCount, icon: '💵', bg: 'bg-emerald-50' },
                { label: 'Chưa TT', value: stats.unpaidCount, icon: '⏳', bg: 'bg-amber-50' },
                { label: 'Đang xử lý', value: stats.pendingOrders, icon: '🔄', bg: 'bg-blue-50' },
              ].map((item, i) => (
                <div key={i} className={`p-4 ${item.bg} rounded-xl text-center`}><div className="text-2xl mb-1">{item.icon}</div><p className="text-2xl font-black text-gray-900">{item.value}</p><p className="text-xs text-gray-500 font-medium">{item.label}</p></div>
              ))}
            </div>
          </Card>
          <Card className="p-6 lg:col-span-2">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2"><FileText className="w-5 h-5 text-slate-500" /> Giao dịch trong kỳ ({allTransactions.length})</h3>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {allTransactions.length === 0 ? <p className="text-sm text-gray-400 italic text-center py-8">Chưa có giao dịch nào trong khoảng thời gian này</p> : allTransactions.slice(0, 20).map(tx => (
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

      {activeTab === 'revenue' && <FinanceRevenueTab recentRevenue={recentRevenue} totalRevenue={stats.totalRevenue} allOrders={filteredOrders} />}
      {activeTab === 'expense' && <FinanceExpenseTab recentExpense={recentExpense} totalExpense={stats.materialExpense} />}
      {activeTab === 'operating' && <FinanceOperatingCostTab fuelLogs={filteredFuel} />}
      {activeTab === 'receivable' && <FinanceReceivableTab orders={filteredOrders} />}
      {activeTab === 'cashflow' && <FinanceCashFlowTab orders={filteredOrders} materialTxns={filteredTxns} fuelLogs={filteredFuel} />}
      {activeTab === 'customers' && <FinanceCustomerTab orders={filteredOrders} customers={customers} />}
      {activeTab === 'transactions' && <FinanceTransactionsTab transactions={allTransactions} />}
    </div>
  );
};

export default FinancePage;
