/**
 * CustomersPage – Main page orchestrating all customer components
 * ─────────────────────────────────────────────────────────
 * Clean architecture: all logic in hooks/services,
 * all UI in components. Page only orchestrates state.
 */

import React, { useState, useMemo } from 'react';
import { Users, Plus, Search, Building2, User, Download } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useCustomers } from './hooks/useCustomers';
import { customerService } from './services/customer.service';
import { Customer } from './types';
import { PROVINCES } from './constants';
import CustomerTable from './components/CustomerTable';
import CustomerForm from './components/CustomerForm';
import CustomerCrmDetail from './components/CustomerCrmDetail';
import BankAccountManager from './components/BankAccountManager';

const CustomersPage: React.FC = () => {
  // ── Data ──────────────────────────────────────────────
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('');
  const { customers, loading, refetch } = useCustomers(search, typeFilter, provinceFilter);

  // ── UI State ──────────────────────────────────────────
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);

  // ── Computed Stats ────────────────────────────────────
  const stats = useMemo(() => ({
    total: customers.length,
    active: customers.filter(c => c.isActive).length,
    business: customers.filter(c => c.customerType === 'doanh_nghiep').length,
    individual: customers.filter(c => c.customerType === 'ca_nhan').length,
  }), [customers]);

  // ── Actions ───────────────────────────────────────────
  const openCreate = () => { setSelected(null); setIsFormOpen(true); };
  const openEdit = (c: Customer) => { setSelected(c); setIsFormOpen(true); };
  const openDetail = (c: Customer) => { setSelected(c); setIsDetailOpen(true); };

  const handleDelete = async (id: string) => {
    if (!confirm('Xác nhận vô hiệu hóa khách hàng này?')) return;
    try {
      await customerService.delete(id);
      refetch();
    } catch (e: any) {
      alert('Lỗi: ' + (e.message || 'Không thể xóa'));
    }
  };

  const handleExport = () => {
    // CSV export
    const headers = ['Mã', 'Tên', 'SĐT', 'Email', 'Địa chỉ', 'Tỉnh', 'Quận/Huyện', 'Loại', 'Công ty', 'MST', 'Thanh toán', 'Đơn hàng', 'Doanh thu'];
    const rows = customers.map(c => [
      c.code, c.name, c.phone, c.email || '', c.address, c.province || '', c.district || '',
      c.customerType === 'doanh_nghiep' ? 'Doanh nghiệp' : 'Cá nhân',
      c.company || '', c.taxCode || '', c.preferredPayment,
      String(c._count?.orders || c.totalOrders), String(c.totalRevenue || 0),
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `khach-hang-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Quản lý Khách hàng</h1>
          <p className="text-sm text-slate-500">Danh sách khách hàng và đối tác kinh doanh.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={handleExport} className="text-slate-600">
            <Download className="w-4 h-4 mr-2" /> Xuất CSV
          </Button>
          <Button onClick={openCreate} className="shadow-lg shadow-blue-500/20">
            <Plus className="w-4 h-4 mr-2" /> Thêm khách hàng
          </Button>
        </div>
      </div>

      {/* ── KPIs ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Tổng KH', value: stats.total, icon: Users, color: 'blue' },
          { label: 'Đang hoạt động', value: stats.active, icon: User, color: 'green' },
          { label: 'Doanh nghiệp', value: stats.business, icon: Building2, color: 'purple' },
          { label: 'Cá nhân', value: stats.individual, icon: User, color: 'orange' },
        ].map((s, i) => (
          <Card key={i} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{s.label}</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{s.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl bg-${s.color}-50 flex items-center justify-center`}>
                <s.icon className={`w-5 h-5 text-${s.color}-500`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* ── Search + Filters ─────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input placeholder="Tìm tên, SĐT, mã KH..." className="pl-10" value={search} onChange={(e: any) => setSearch(e.target.value)} />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:ring-2 focus:ring-blue-500/20">
          <option value="">Tất cả loại</option>
          <option value="ca_nhan">Cá nhân</option>
          <option value="doanh_nghiep">Doanh nghiệp</option>
        </select>
        <select value={provinceFilter} onChange={e => setProvinceFilter(e.target.value)}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:ring-2 focus:ring-blue-500/20">
          <option value="">Tất cả khu vực</option>
          {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {/* ── Bank Accounts ─────────────────────────────── */}
      <Card className="p-4">
        <BankAccountManager />
      </Card>

      {/* ── Table ────────────────────────────────────────── */}
      <CustomerTable
        customers={customers}
        loading={loading}
        onView={openDetail}
        onEdit={openEdit}
        onDelete={handleDelete}
      />

      {/* ── Modals ───────────────────────────────────────── */}
      <CustomerForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        customer={selected}
        onSaved={refetch}
      />

      <CustomerCrmDetail
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        customer={selected}
      />
    </div>
  );
};

export default CustomersPage;
