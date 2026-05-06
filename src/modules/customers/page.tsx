/**
 * CustomersPage – CRM Mini v3 (Global State Architecture)
 * ─────────────────────────────────────────────────────────
 * Uses CustomerContext as single source of truth.
 * All tabs/modals share the same data store.
 */

import React, { useState } from 'react';
import { Users, Plus, Search, Download, FileSpreadsheet, Activity, UserCheck, UserX, DollarSign } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { CustomerProvider, useCustomerStore } from './context/CustomerContext';
import { customerService } from './services/customer.service';
import { Customer, OPERATIONAL_STATUS_LABELS, PLATFORM_OPTIONS } from './types';
import CustomerTable from './components/CustomerTable';
import CustomerForm from './components/CustomerForm';
import CustomerCrmDetail from './components/CustomerCrmDetail';
import BankAccountManager from './components/BankAccountManager';
import CustomerExcelImport from './components/CustomerExcelImport';
import PricingImportModal from './components/PricingImportModal';

// ── Inner component that consumes the store ─────────────
const CustomersPageInner: React.FC = () => {
  const { t } = useTranslation();
  const {
    customers, loading, filters, setFilter,
    stats, uniqueGroups, uniqueBosses, refetch,
  } = useCustomerStore();

  // ── UI State ──────────────────────────────────────────
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isPricingImportOpen, setIsPricingImportOpen] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);

  // ── Actions ───────────────────────────────────────────
  const openCreate = () => { setSelected(null); setIsFormOpen(true); };
  const openEdit = (c: Customer) => { setSelected(c); setIsFormOpen(true); };
  const openDetail = (c: Customer) => { setSelected(c); setIsDetailOpen(true); };

  const handleDelete = async (id: string) => {
    if (!confirm(t('customers.confirm_deactivate') || 'Xác nhận vô hiệu hóa khách hàng này?')) return;
    try {
      await customerService.delete(id);
      refetch(); // ← updates global store
    } catch (e: any) {
      alert(t('common.error') + ': ' + (e.message || ''));
    }
  };

  const handleExport = () => {
    const headers = [t('common.code'), t('common.name'), t('customers.recipient'), t('common.phone'), t('common.address'), t('customers.group'), t('customers.platform'), t('common.status'), 'Boss', t('common.products'), 'GIP', t('common.note')];
    const rows = customers.map(c => [
      c.code, c.name, c.recipientName || '', c.phone, c.address,
      c.groupName || '', c.operatingPlatform || '',
      OPERATIONAL_STATUS_LABELS[c.operationalStatus || 'active'],
      c.boss || '', c.product || '', c.gipCode || '', c.notes || '',
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectClass = "h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:ring-2 focus:ring-blue-500/20 min-w-[120px]";

  return (
    <div className="space-y-6">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">{t('customers.title')}</h1>
          <p className="text-sm text-slate-500">{t('customers.subtitle')}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" onClick={() => setIsImportOpen(true)} className="text-green-700 border-green-200 hover:bg-green-50 gap-2">
            <FileSpreadsheet className="w-4 h-4" /> {t('common.import')} KH
          </Button>
          <Button variant="secondary" onClick={() => setIsPricingImportOpen(true)} className="text-amber-700 border-amber-200 hover:bg-amber-50 gap-2">
            <DollarSign className="w-4 h-4" /> {t('common.import')} {t('common.price')}
          </Button>
          <Button variant="secondary" onClick={() => customerService.exportPricing()} className="text-purple-600 border-purple-200 hover:bg-purple-50 gap-2">
            <Download className="w-4 h-4" /> {t('common.export')} {t('common.price')}
          </Button>
          <Button variant="secondary" onClick={handleExport} className="text-slate-600">
            <Download className="w-4 h-4 mr-2" /> {t('common.export')} CSV
          </Button>
          <Button onClick={openCreate} className="shadow-lg shadow-blue-500/20">
            <Plus className="w-4 h-4 mr-2" /> {t('customers.new_customer')}
          </Button>
        </div>
      </div>

      {/* ── KPIs ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: t('customers.total_customers'), value: stats.total, icon: Users, bg: 'bg-blue-50', tc: 'text-blue-500' },
          { label: t('customers.active_customers'), value: stats.active, icon: UserCheck, bg: 'bg-emerald-50', tc: 'text-emerald-500' },
          { label: t('customers.paused'), value: stats.inactive, icon: Activity, bg: 'bg-amber-50', tc: 'text-amber-500' },
          { label: t('customers.stopped'), value: stats.stopped, icon: UserX, bg: 'bg-red-50', tc: 'text-red-500' },
          { label: t('common.price'), value: stats.totalPricingRules, icon: DollarSign, bg: 'bg-purple-50', tc: 'text-purple-500' },
        ].map((s, i) => (
          <Card key={i} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{s.label}</p>
                <p className="text-2xl font-black text-slate-900 mt-1">{s.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}>
                <s.icon className={`w-5 h-5 ${s.tc}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* ── Search + Filters ─────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-3 flex-wrap">
        <div className="flex-1 relative min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input placeholder={t('customers.search_placeholder')} className="pl-10" value={filters.search || ''} onChange={(e: any) => setFilter('search', e.target.value)} />
        </div>
        <select value={filters.status || ''} onChange={e => setFilter('status', e.target.value)} className={selectClass}>
          <option value="">{t('common.all_statuses')}</option>
          <option value="active">🟢 {t('customers.active_customers')}</option>
          <option value="inactive">🟡 {t('customers.paused')}</option>
          <option value="stopped">🔴 {t('customers.stopped')}</option>
        </select>
        <select value={filters.platform || ''} onChange={e => setFilter('platform', e.target.value)} className={selectClass}>
          <option value="">{t('customers.all_platforms')}</option>
          {PLATFORM_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={filters.group || ''} onChange={e => setFilter('group', e.target.value)} className={selectClass}>
          <option value="">{t('common.all_groups')}</option>
          {uniqueGroups.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={filters.boss || ''} onChange={e => setFilter('boss', e.target.value)} className={selectClass}>
          <option value="">{t('customers.all_boss')}</option>
          {uniqueBosses.map(b => <option key={b} value={b}>{b}</option>)}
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
        onRefresh={refetch}
      />

      {/* ── Modals (all call refetch → updates global store) */}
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

      <CustomerExcelImport
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImported={refetch}
      />

      <PricingImportModal
        isOpen={isPricingImportOpen}
        onClose={() => setIsPricingImportOpen(false)}
        onImported={refetch}
      />
    </div>
  );
};

// ── Root component wraps with Provider ─────────────────
const CustomersPage: React.FC = () => (
  <CustomerProvider>
    <CustomersPageInner />
  </CustomerProvider>
);

export default CustomersPage;
