import React, { useMemo } from 'react';
import { ArrowUpRight, ArrowDownRight, Calendar, AlertTriangle, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Area, AreaChart } from 'recharts';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import { formatCurrency } from '../../../utils/format';
import ChartZoom from '../../../components/ui/ChartZoom';

interface Order {
  id: string; code: string; customerName: string; status: string;
  totalRevenue?: number; totalCost?: number; profit?: number;
  quantity: number; createdAt: string; paymentStatus?: string;
  items?: { unitPrice: number; quantity: number; productName: string }[];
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
const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

// ─── REVENUE TAB ────────────────────────────────────────
interface FinanceRevenueTabProps { recentRevenue: Order[]; totalRevenue: number; allOrders: Order[]; }
export const FinanceRevenueTab: React.FC<FinanceRevenueTabProps> = ({ recentRevenue, totalRevenue, allOrders }) => {
  const completedOrders = allOrders.filter(o => o.status === 'hoan_thanh');

  // Revenue by customer
  const revenueByCustomer = useMemo(() => {
    const map: Record<string, number> = {};
    completedOrders.forEach(o => { map[o.customerName] = (map[o.customerName] || 0) + (o.totalRevenue || 0); });
    return Object.entries(map).map(([name, value]) => ({ name: name.length > 20 ? name.slice(0, 20) + '…' : name, value }))
      .sort((a, b) => b.value - a.value).slice(0, 8);
  }, [completedOrders]);

  // Revenue trend by week
  const weeklyRevenue = useMemo(() => {
    const map: Record<string, { revenue: number; profit: number; count: number }> = {};
    completedOrders.forEach(o => {
      const d = new Date(o.createdAt);
      const weekStart = new Date(d); weekStart.setDate(d.getDate() - d.getDay() + 1);
      const key = `${weekStart.getDate().toString().padStart(2, '0')}/${(weekStart.getMonth() + 1).toString().padStart(2, '0')}`;
      if (!map[key]) map[key] = { revenue: 0, profit: 0, count: 0 };
      map[key].revenue += o.totalRevenue || 0;
      map[key].profit += o.profit || 0;
      map[key].count++;
    });
    return Object.entries(map).map(([week, d]) => ({ week: `W ${week}`, ...d })).slice(-8);
  }, [completedOrders]);

  return (
    <div className="space-y-6">
      {/* Revenue & Profit Chart */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-1">📈 Doanh thu & Lợi nhuận theo tuần</h3>
        <p className="text-xs text-slate-400 mb-4">Revenue vs Gross Profit — 8 tuần gần nhất</p>
        <ChartZoom title="Doanh thu & Lợi nhuận theo tuần" height="320px">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyRevenue} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }} />
              <Legend />
              <Bar dataKey="revenue" name="Doanh thu" fill="#6366f1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="profit" name="Lợi nhuận" fill="#22c55e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartZoom>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Customer Pie */}
        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">🏢 Doanh thu theo khách hàng</h3>
          <ChartZoom title="Doanh thu theo khách hàng" height="280px">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={revenueByCustomer} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={{ stroke: '#cbd5e1' }}>
                  {revenueByCustomer.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          </ChartZoom>
        </Card>

        {/* Revenue Table */}
        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">💰 Đơn hàng hoàn thành gần đây</h3>
          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-indigo-50 text-indigo-800 font-bold text-xs uppercase sticky top-0">
                <tr><th className="p-3">Mã đơn</th><th className="p-3">Khách hàng</th><th className="p-3 text-right">Doanh thu</th><th className="p-3">TT</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentRevenue.length === 0 ? <tr><td colSpan={4} className="p-8 text-center text-gray-400 italic">Chưa có đơn hoàn thành</td></tr> : recentRevenue.map(o => (
                  <tr key={o.id} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="p-3 font-mono font-bold text-indigo-600 text-xs">{o.code}</td>
                    <td className="p-3 font-medium text-xs">{o.customerName}</td>
                    <td className="p-3 text-right font-bold text-green-600">+{formatCurrency(o.totalRevenue || 0)}</td>
                    <td className="p-3"><Badge variant={o.paymentStatus === 'da_thanh_toan' ? 'green' : 'yellow'}>{o.paymentStatus === 'da_thanh_toan' ? 'Đã TT' : 'Chưa TT'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 pt-4 border-t flex justify-between text-sm font-bold"><span>Tổng doanh thu:</span><span className="text-green-600">{formatCurrency(totalRevenue)}</span></div>
        </Card>
      </div>
    </div>
  );
};

// ─── EXPENSE TAB ────────────────────────────────────────
interface FinanceExpenseTabProps { recentExpense: MaterialTxn[]; totalExpense: number; }
export const FinanceExpenseTab: React.FC<FinanceExpenseTabProps> = ({ recentExpense, totalExpense }) => {
  // Expense by supplier
  const expenseBySupplier = useMemo(() => {
    const map: Record<string, number> = {};
    recentExpense.forEach(t => {
      const supplier = t.supplier || 'Không rõ';
      map[supplier] = (map[supplier] || 0) + t.items.reduce((s, i) => s + (i.quantity * (i.unitPrice || 0)), 0);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [recentExpense]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📊 Chi phí theo NCC</h3>
          <ChartZoom title="Chi phí theo NCC" height="280px">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseBySupplier} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {expenseBySupplier.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          </ChartZoom>
        </Card>
        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📦 Phiếu nhập kho gần đây</h3>
          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-red-50 text-red-800 font-bold text-xs uppercase sticky top-0"><tr><th className="p-3">Ngày</th><th className="p-3">NCC</th><th className="p-3">NL</th><th className="p-3 text-right">Tiền</th></tr></thead>
              <tbody className="divide-y divide-gray-50">
                {recentExpense.length === 0 ? <tr><td colSpan={4} className="p-8 text-center text-gray-400 italic">Chưa có phiếu nhập kho</td></tr> : recentExpense.map(t => (
                  <tr key={t.id} className="hover:bg-red-50/30 transition-colors">
                    <td className="p-3 text-gray-500 text-xs">{fmt(t.date)}</td>
                    <td className="p-3 font-medium text-xs">{t.supplier || '---'}</td>
                    <td className="p-3 text-gray-600 text-xs">{t.items.map(i => i.materialName).join(', ').slice(0, 30)}</td>
                    <td className="p-3 text-right font-bold text-red-600">-{formatCurrency(t.items.reduce((s, i) => s + (i.quantity * (i.unitPrice || 0)), 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 pt-4 border-t flex justify-between text-sm font-bold"><span>Tổng chi phí:</span><span className="text-red-600">{formatCurrency(totalExpense)}</span></div>
        </Card>
      </div>
    </div>
  );
};

// ─── ACCOUNTS RECEIVABLE (CÔNG NỢ) TAB ─────────────────
interface FinanceReceivableTabProps { orders: Order[]; }
export const FinanceReceivableTab: React.FC<FinanceReceivableTabProps> = ({ orders }) => {
  const unpaidOrders = useMemo(() =>
    orders.filter(o => o.status === 'hoan_thanh' && o.paymentStatus !== 'da_thanh_toan' && (o.totalRevenue || 0) > 0)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders]
  );

  const totalUnpaid = unpaidOrders.reduce((s, o) => s + (o.totalRevenue || 0), 0);
  const now = new Date();

  // Aging buckets
  const aging = useMemo(() => {
    const buckets = { current: { count: 0, amount: 0 }, d30: { count: 0, amount: 0 }, d60: { count: 0, amount: 0 }, d90: { count: 0, amount: 0 }, over90: { count: 0, amount: 0 } };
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
              {byCustomer.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-gray-400 italic">🎉 Không có công nợ!</td></tr> : byCustomer.map((c, i) => {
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

// ─── TRANSACTIONS TAB ───────────────────────────────────
interface FinanceTransactionsTabProps { transactions: Transaction[]; }
export const FinanceTransactionsTab: React.FC<FinanceTransactionsTabProps> = ({ transactions }) => (
  <Card className="p-6">
    <h3 className="text-lg font-bold text-gray-900 mb-4">📋 Lịch sử giao dịch ({transactions.length})</h3>
    <div className="space-y-2 max-h-[600px] overflow-y-auto">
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

// ─── CASH FLOW TAB ──────────────────────────────────────
interface FinanceCashFlowTabProps {
  orders: { id: string; status: string; totalRevenue?: number; createdAt: string; paymentStatus?: string }[];
  materialTxns: { id: string; type: string; date: string; items: { quantity: number; unitPrice?: number }[] }[];
  fuelLogs: { id: string; amount: number; date: string }[];
}
export const FinanceCashFlowTab: React.FC<FinanceCashFlowTabProps> = ({ orders, materialTxns, fuelLogs }) => {
  const weeklyData = useMemo(() => {
    const map: Record<string, { week: string; income: number; expense: number; net: number }> = {};

    const getWeekKey = (d: Date) => {
      const weekStart = new Date(d); weekStart.setDate(d.getDate() - d.getDay() + 1);
      return `${weekStart.getDate().toString().padStart(2, '0')}/${(weekStart.getMonth() + 1).toString().padStart(2, '0')}`;
    };

    // Income from paid orders
    orders.filter(o => o.paymentStatus === 'da_thanh_toan' && o.totalRevenue).forEach(o => {
      const key = getWeekKey(new Date(o.createdAt));
      if (!map[key]) map[key] = { week: `W ${key}`, income: 0, expense: 0, net: 0 };
      map[key].income += o.totalRevenue || 0;
    });

    // Expense from materials
    materialTxns.filter(t => t.type === 'import').forEach(t => {
      const key = getWeekKey(new Date(t.date));
      if (!map[key]) map[key] = { week: `W ${key}`, income: 0, expense: 0, net: 0 };
      map[key].expense += t.items.reduce((s, i) => s + (i.quantity * (i.unitPrice || 0)), 0);
    });

    // Expense from fuel
    fuelLogs.forEach(f => {
      const key = getWeekKey(new Date(f.date));
      if (!map[key]) map[key] = { week: `W ${key}`, income: 0, expense: 0, net: 0 };
      map[key].expense += f.amount || 0;
    });

    return Object.values(map).map(d => ({ ...d, net: d.income - d.expense })).slice(-12);
  }, [orders, materialTxns, fuelLogs]);

  const totalIn = weeklyData.reduce((s, d) => s + d.income, 0);
  const totalOut = weeklyData.reduce((s, d) => s + d.expense, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5 border-l-4 border-green-500 text-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Tổng thu</p>
          <p className="text-xl font-black text-green-600">{formatCurrency(totalIn)}</p>
        </Card>
        <Card className="p-5 border-l-4 border-red-500 text-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Tổng chi</p>
          <p className="text-xl font-black text-red-600">{formatCurrency(totalOut)}</p>
        </Card>
        <Card className="p-5 border-l-4 border-blue-500 text-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Dòng tiền ròng</p>
          <p className={`text-xl font-black ${totalIn - totalOut >= 0 ? 'text-blue-600' : 'text-red-600'}`}>{formatCurrency(totalIn - totalOut)}</p>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-1">💰 Dòng tiền theo tuần</h3>
        <p className="text-xs text-slate-400 mb-4">Cash Flow — Thu nhập vs Chi phí vs Ròng</p>
        {weeklyData.length === 0 ? (
          <p className="text-center text-gray-400 italic py-12">Chưa có dữ liệu dòng tiền trong khoảng thời gian này</p>
        ) : (
          <ChartZoom title="Dòng tiền theo tuần" height="350px">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }} />
                <Legend />
                <Area type="monotone" dataKey="income" name="Thu" stroke="#22c55e" fill="#22c55e" fillOpacity={0.15} strokeWidth={2} />
                <Area type="monotone" dataKey="expense" name="Chi" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} strokeWidth={2} />
                <Line type="monotone" dataKey="net" name="Ròng" stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartZoom>
        )}
      </Card>
    </div>
  );
};

// ─── CUSTOMER ANALYTICS TAB ─────────────────────────────
interface FinanceCustomerTabProps {
  orders: { id: string; customerName: string; customerId?: string; totalRevenue?: number; status: string; createdAt: string; paymentStatus?: string }[];
  customers: { id: string; name: string; totalOrders: number; totalRevenue: number; createdAt: string }[];
}
export const FinanceCustomerTab: React.FC<FinanceCustomerTabProps> = ({ orders, customers }) => {
  const topCustomers = useMemo(() => {
    const map: Record<string, { name: string; revenue: number; orders: number; paid: number; unpaid: number }> = {};
    orders.filter(o => ['hoan_thanh', 'dang_giao'].includes(o.status) && (o.totalRevenue || 0) > 0).forEach(o => {
      const key = o.customerName;
      if (!map[key]) map[key] = { name: key, revenue: 0, orders: 0, paid: 0, unpaid: 0 };
      map[key].revenue += o.totalRevenue || 0;
      map[key].orders++;
      if (o.paymentStatus === 'da_thanh_toan') map[key].paid += o.totalRevenue || 0;
      else map[key].unpaid += o.totalRevenue || 0;
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }, [orders]);

  const chartData = topCustomers.slice(0, 8).map(c => ({
    name: c.name.length > 15 ? c.name.slice(0, 15) + '…' : c.name,
    revenue: c.revenue,
    orders: c.orders,
  }));

  // Monthly order trend
  const monthlyTrend = useMemo(() => {
    const map: Record<string, number> = {};
    orders.forEach(o => {
      const m = new Date(o.createdAt).toISOString().slice(0, 7);
      map[m] = (map[m] || 0) + 1;
    });
    return Object.entries(map).sort().slice(-6).map(([month, count]) => ({ month: month.slice(5), count }));
  }, [orders]);

  // New vs returning
  const newCount = customers.filter(c => {
    const d = new Date(c.createdAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const totalCustomerCount = customers.length;
  const activeCustomerCount = new Set(orders.map(o => o.customerName)).size;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 text-center border-t-4 border-blue-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Tổng KH</p>
          <p className="text-2xl font-black text-blue-600">{totalCustomerCount}</p>
        </Card>
        <Card className="p-4 text-center border-t-4 border-green-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">KH hoạt động</p>
          <p className="text-2xl font-black text-green-600">{activeCustomerCount}</p>
        </Card>
        <Card className="p-4 text-center border-t-4 border-purple-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">KH mới (tháng)</p>
          <p className="text-2xl font-black text-purple-600">{newCount}</p>
        </Card>
        <Card className="p-4 text-center border-t-4 border-amber-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Giá trị TB/KH</p>
          <p className="text-lg font-black text-amber-600">{activeCustomerCount > 0 ? formatCurrency(topCustomers.reduce((s, c) => s + c.revenue, 0) / activeCustomerCount) : '0'}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">🏆 Top khách hàng theo doanh thu</h3>
          {chartData.length === 0 ? (
            <p className="text-center text-gray-400 italic py-8">Chưa có dữ liệu</p>
          ) : (
            <ChartZoom title="Top khách hàng doanh thu" height="300px">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" barSize={20}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }} />
                  <Bar dataKey="revenue" name="Doanh thu" fill="#6366f1" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartZoom>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">📈 Xu hướng đơn hàng theo tháng</h3>
          {monthlyTrend.length === 0 ? (
            <p className="text-center text-gray-400 italic py-8">Chưa có dữ liệu</p>
          ) : (
            <ChartZoom title="Xu hướng đơn hàng theo tháng" height="300px">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }} />
                  <Line type="monotone" dataKey="count" name="Đơn hàng" stroke="#22c55e" strokeWidth={3} dot={{ r: 5, fill: '#22c55e' }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartZoom>
          )}
        </Card>
      </div>

      {/* Top Customers Table */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">👥 Chi tiết doanh thu theo khách hàng</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-indigo-50 text-indigo-800 font-bold text-xs uppercase">
              <tr><th className="p-3">#</th><th className="p-3">Khách hàng</th><th className="p-3 text-center">Đơn</th><th className="p-3 text-right">Doanh thu</th><th className="p-3 text-right">Đã TT</th><th className="p-3 text-right">Chưa TT</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {topCustomers.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-gray-400 italic">Chưa có dữ liệu</td></tr> : topCustomers.map((c, i) => (
                <tr key={i} className="hover:bg-indigo-50/30 transition-colors">
                  <td className="p-3 font-bold text-slate-400">{i + 1}</td>
                  <td className="p-3 font-bold">{c.name}</td>
                  <td className="p-3 text-center">{c.orders}</td>
                  <td className="p-3 text-right font-bold text-blue-600">{formatCurrency(c.revenue)}</td>
                  <td className="p-3 text-right font-bold text-green-600">{formatCurrency(c.paid)}</td>
                  <td className="p-3 text-right font-bold text-amber-600">{formatCurrency(c.unpaid)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

// ─── OPERATING COST TAB ─────────────────────────────────
interface FinanceOperatingCostTabProps {
  fuelLogs: { id: string; amount: number; volume: number; date: string; driverId: string }[];
}
export const FinanceOperatingCostTab: React.FC<FinanceOperatingCostTabProps> = ({ fuelLogs }) => {
  const totalFuel = fuelLogs.reduce((s, f) => s + (f.amount || 0), 0);
  const totalVolume = fuelLogs.reduce((s, f) => s + (f.volume || 0), 0);
  const avgPerEntry = fuelLogs.length > 0 ? totalFuel / fuelLogs.length : 0;

  // Weekly fuel spending
  const weeklyFuel = useMemo(() => {
    const map: Record<string, { week: string; amount: number; volume: number; count: number }> = {};
    fuelLogs.forEach(f => {
      const d = new Date(f.date);
      const weekStart = new Date(d); weekStart.setDate(d.getDate() - d.getDay() + 1);
      const key = `${weekStart.getDate().toString().padStart(2, '0')}/${(weekStart.getMonth() + 1).toString().padStart(2, '0')}`;
      if (!map[key]) map[key] = { week: `W ${key}`, amount: 0, volume: 0, count: 0 };
      map[key].amount += f.amount || 0;
      map[key].volume += f.volume || 0;
      map[key].count++;
    });
    return Object.values(map).slice(-8);
  }, [fuelLogs]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 text-center border-t-4 border-orange-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Tổng chi xăng dầu</p>
          <p className="text-xl font-black text-orange-600">{formatCurrency(totalFuel)}</p>
        </Card>
        <Card className="p-4 text-center border-t-4 border-blue-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Tổng lít</p>
          <p className="text-xl font-black text-blue-600">{totalVolume.toFixed(1)} L</p>
        </Card>
        <Card className="p-4 text-center border-t-4 border-purple-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Số lần đổ</p>
          <p className="text-xl font-black text-purple-600">{fuelLogs.length}</p>
        </Card>
        <Card className="p-4 text-center border-t-4 border-green-500">
          <p className="text-[10px] font-bold text-slate-400 uppercase">TB / lần đổ</p>
          <p className="text-xl font-black text-green-600">{formatCurrency(avgPerEntry)}</p>
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-1">⛽ Chi phí xăng dầu theo tuần</h3>
        <p className="text-xs text-slate-400 mb-4">Fuel Cost Weekly Trend</p>
        {weeklyFuel.length === 0 ? (
          <p className="text-center text-gray-400 italic py-12">Chưa có dữ liệu xăng dầu trong khoảng thời gian này</p>
        ) : (
          <ChartZoom title="Chi phí xăng dầu theo tuần" height="320px">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyFuel} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip formatter={(v: number, name: string) => name === 'Lít' ? `${v.toFixed(1)} L` : formatCurrency(v)} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }} />
                <Legend />
                <Bar dataKey="amount" name="Chi phí" fill="#f97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartZoom>
        )}
      </Card>

      {/* Recent fuel logs */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">📋 Lịch sử đổ xăng gần đây</h3>
        <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-orange-50 text-orange-800 font-bold text-xs uppercase sticky top-0">
              <tr><th className="p-3">Ngày</th><th className="p-3 text-right">Số tiền</th><th className="p-3 text-right">Lít</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {fuelLogs.length === 0 ? <tr><td colSpan={3} className="p-8 text-center text-gray-400 italic">Chưa có dữ liệu</td></tr> :
                fuelLogs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 20).map(f => (
                  <tr key={f.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="p-3 text-xs text-slate-500">{new Date(f.date).toLocaleDateString('vi-VN')}</td>
                    <td className="p-3 text-right font-bold text-orange-600">{formatCurrency(f.amount)}</td>
                    <td className="p-3 text-right font-bold text-blue-600">{f.volume?.toFixed(1) || '0'} L</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 pt-4 border-t flex justify-between text-sm font-bold">
          <span>Tổng chi xăng dầu:</span>
          <span className="text-orange-600">{formatCurrency(totalFuel)}</span>
        </div>
      </Card>
    </div>
  );
};
