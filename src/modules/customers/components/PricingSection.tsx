/**
 * PricingSection — Editable SKU pricing table for customer form
 */

import React, { useState } from 'react';
import { Loader2, X, Check } from 'lucide-react';
import { PricingRule } from '../types';
import { customerService } from '../services/customer.service';

interface Props {
  rules: PricingRule[];
  onSaved: () => void;
}

const PricingSection: React.FC<Props> = ({ rules, onSaved }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const startEdit = (pr: PricingRule) => { setEditingId(pr.id); setEditPrice(String(pr.price)); };
  const cancelEdit = () => { setEditingId(null); setEditPrice(''); };

  const saveEdit = async (prId: string) => {
    const price = Number(editPrice.replace(/[,\s]/g, ''));
    if (isNaN(price) || price < 0) { alert('Giá không hợp lệ'); return; }
    setSaving(true);
    try { await customerService.updatePricingRule(prId, price); setEditingId(null); onSaved(); }
    catch (err: any) { alert('Lỗi: ' + (err.message || '')); }
    finally { setSaving(false); }
  };

  const handleKeyDown = (e: React.KeyboardEvent, prId: string) => {
    if (e.key === 'Enter') saveEdit(prId);
    if (e.key === 'Escape') cancelEdit();
  };

  return (
    <div className="md:col-span-2 mt-2">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">💰 Bảng giá theo SKU</span>
        <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-full">{rules.length} SKU</span>
        <span className="text-[10px] text-slate-400 ml-auto">Click giá để sửa</span>
      </div>
      <div className="border border-amber-100 rounded-xl overflow-hidden bg-amber-50/30">
        <table className="w-full text-left">
          <thead className="bg-amber-50">
            <tr>
              <th className="px-3 py-2 text-[10px] font-bold text-amber-700 uppercase w-8">#</th>
              <th className="px-3 py-2 text-[10px] font-bold text-amber-700 uppercase">SKU</th>
              <th className="px-3 py-2 text-[10px] font-bold text-amber-700 uppercase text-right">Giá bán</th>
              <th className="px-3 py-2 text-[10px] font-bold text-amber-700 uppercase text-right">Người sửa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-100">
            {rules.map((pr, idx) => (
              <tr key={pr.id} className="bg-white hover:bg-amber-50/50 transition-colors">
                <td className="px-3 py-2 text-[11px] text-slate-400 font-mono">{idx + 1}</td>
                <td className="px-3 py-2 text-xs font-mono font-bold text-slate-800">{pr.sku}</td>
                <td className="px-3 py-2 text-right">
                  {editingId === pr.id ? (
                    <div className="flex items-center gap-1 justify-end">
                      <input type="text" value={editPrice} onChange={e => setEditPrice(e.target.value)}
                        onKeyDown={e => handleKeyDown(e, pr.id)} autoFocus
                        className="w-24 text-xs text-right font-bold border border-amber-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-amber-400/50 bg-white" />
                      <button onClick={() => saveEdit(pr.id)} disabled={saving}
                        className="p-1 text-green-600 hover:bg-green-50 rounded-lg" title="Lưu (Enter)">
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      </button>
                      <button onClick={cancelEdit} className="p-1 text-slate-400 hover:bg-slate-100 rounded-lg" title="Hủy (Esc)">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => startEdit(pr)}
                      className="text-xs font-bold text-amber-700 hover:text-amber-900 hover:bg-amber-100 px-2 py-0.5 rounded cursor-pointer transition-all"
                      title="Click để sửa giá">
                      {pr.price.toLocaleString('vi-VN')}
                    </button>
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="text-[10px] text-slate-400 leading-tight">
                    {pr.updatedByName && <span className="font-medium text-slate-600 block">{pr.updatedByName}</span>}
                    <span>{new Date(pr.updatedAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PricingSection;
