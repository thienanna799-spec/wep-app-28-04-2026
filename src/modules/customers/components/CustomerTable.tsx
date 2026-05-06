/**
 * CustomerTable – CRM data table with SKU pricing popup
 * ─────────────────────────────────────────────────────────
 * Click "8 SKU" → simple popup showing SKU + Price only.
 * Editing is done in the CustomerForm (edit modal).
 */

import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { Phone, Eye, Edit, Trash2, X, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { Customer, PricingRule, OPERATIONAL_STATUS_LABELS, OPERATIONAL_STATUS_COLORS } from '../types';

interface Props {
  customers: Customer[];
  loading: boolean;
  onView: (c: Customer) => void;
  onEdit: (c: Customer) => void;
  onDelete: (id: string) => void;
  onRefresh?: () => void;
}

/* ── Simple Pricing Popup (read-only, SKU + Giá bán only) ─ */
const PricingPopup: React.FC<{
  customer: Customer;
  anchorRect: DOMRect;
  onClose: () => void;
}> = ({ customer, anchorRect, onClose }) => {
  const { t } = useTranslation();
  const popupRef = useRef<HTMLDivElement>(null);
  const rules = customer.pricingRules || [];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) onClose();
    };
    const keyHandler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, [onClose]);

  const top = anchorRect.bottom + 8;
  const left = Math.max(12, Math.min(anchorRect.left - 80, window.innerWidth - 340));

  const popup = (
    <div
      ref={popupRef}
      className="fixed z-[99999] bg-white rounded-xl shadow-2xl border border-amber-200 w-[320px] max-h-[360px] overflow-hidden"
      style={{ top: `${top}px`, left: `${left}px` }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-100">
        <div>
          <p className="text-xs font-black text-amber-900">{customer.name}</p>
          <p className="text-[10px] text-amber-600">{customer.code} · {rules.length} SKU</p>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-amber-200/50 text-amber-600">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Simple table: SKU + Price */}
      <div className="max-h-[290px] overflow-y-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 sticky top-0">
            <tr>
              <th className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase">SKU</th>
              <th className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase text-right">{t('common.price')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rules.map((pr: PricingRule) => (
              <tr key={pr.id} className="hover:bg-amber-50/30 transition-colors">
                <td className="px-3 py-1.5 text-xs font-mono font-bold text-slate-800">{pr.sku}</td>
                <td className="px-3 py-1.5 text-xs font-bold text-amber-700 text-right">
                  {pr.price.toLocaleString('vi-VN')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return ReactDOM.createPortal(popup, document.body);
};

/* ── Main Table ─────────────────────────────────────────── */
const CustomerTable: React.FC<Props> = ({ customers, loading, onView, onEdit, onDelete, onRefresh }) => {
  const { t } = useTranslation();
  const [pricingPopup, setPricingPopup] = useState<{ customer: Customer; rect: DOMRect } | null>(null);

  if (loading) {
    return (
      <Card className="overflow-hidden">
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      </Card>
    );
  }

  const formatDate = (d?: string) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('vi-VN');
  };

  const handlePricingClick = (e: React.MouseEvent, c: Customer) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setPricingPopup(prev => prev?.customer.id === c.id ? null : { customer: c, rect });
  };

  return (
    <>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('common.code')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('common.name')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('common.phone')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('customers.group')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('customers.platform')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('common.status')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">Boss</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('common.created_at')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('orders.title')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase">{t('common.price')}</th>
                <th className="px-3 py-3 text-[10px] font-bold text-slate-500 uppercase w-24">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length === 0 ? (
                <tr><td colSpan={11} className="px-4 py-12 text-center text-sm text-slate-400 italic">{t('customers.no_customers')}</td></tr>
              ) : customers.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-3 py-2.5">
                    <span className="text-xs font-mono font-bold text-blue-600">{c.code}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    {c.groupChatLink ? (
                      <a
                        href={c.groupChatLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/link flex items-center gap-1.5 max-w-[200px]"
                        title={`Mở nhóm: ${c.groupName || c.name}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <p className="text-sm font-bold text-blue-600 hover:text-blue-800 truncate underline decoration-blue-300 underline-offset-2 transition-colors cursor-pointer">{c.name}</p>
                        <ExternalLink className="w-3 h-3 text-blue-400 opacity-0 group-hover/link:opacity-100 transition-opacity shrink-0" />
                      </a>
                    ) : (
                      <p className="text-sm font-bold text-slate-900 truncate max-w-[180px]">{c.name}</p>
                    )}
                    {c.recipientName && c.recipientName !== c.name && (
                      <p className="text-[10px] text-slate-400 truncate">→ {c.recipientName}</p>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="text-xs text-slate-600 flex items-center gap-1"><Phone className="w-3 h-3" />{c.phone}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    {c.groupName ? (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-medium">{c.groupName}</span>
                    ) : <span className="text-xs text-slate-300">—</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    {c.operatingPlatform ? (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-medium">{c.operatingPlatform}</span>
                    ) : <span className="text-xs text-slate-300">—</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant={OPERATIONAL_STATUS_COLORS[c.operationalStatus || 'active'] as any}>
                      {OPERATIONAL_STATUS_LABELS[c.operationalStatus || 'active']}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="text-xs text-slate-600">{c.boss || '—'}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="text-xs text-slate-500">{formatDate(c.dateOfOrigin || c.createdAt)}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="text-sm font-bold text-slate-700">{c._count?.orders || c.totalOrders}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    {(c.pricingRules?.length || 0) > 0 ? (
                      <button
                        onClick={(e) => handlePricingClick(e, c)}
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full transition-all cursor-pointer border
                          ${pricingPopup?.customer.id === c.id
                            ? 'bg-amber-500 text-white border-amber-500 shadow-md'
                            : 'bg-amber-50 text-amber-700 border-amber-200/50 hover:bg-amber-100 hover:shadow-sm'
                          }`}
                      >
                        {c.pricingRules!.length} SKU
                      </button>
                    ) : <span className="text-xs text-slate-300">—</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-0.5">
                      <button onClick={() => onView(c)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500" title={t('common.detail')}>
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => onEdit(c)} className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500" title={t('common.edit')}>
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => onDelete(c.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400" title={t('common.delete')}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {pricingPopup && (
        <PricingPopup
          customer={pricingPopup.customer}
          anchorRect={pricingPopup.rect}
          onClose={() => setPricingPopup(null)}
        />
      )}
    </>
  );
};

export default CustomerTable;
