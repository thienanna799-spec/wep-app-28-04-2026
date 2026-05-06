/**
 * CustomerForm – Create/Edit customer modal form
 * ─────────────────────────────────────────────────────────
 * Features:
 *  - All required fields with validation
 *  - Dynamic business fields (company/tax/contact)
 *  - Province autocomplete
 *  - Phone duplicate detection (live)
 *  - Payment preference selection
 */

import React, { useState, useEffect, useRef } from 'react';
import { Loader2, AlertTriangle, X, Check } from 'lucide-react';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import { Customer, BankAccount, PricingRule, PLATFORM_OPTIONS } from '../types';
import { customerService, bankAccountService } from '../services/customer.service';
import { PROVINCES } from '../constants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null; // null = create mode
  onSaved: () => void;
}

const emptyForm = (): Partial<Customer> => ({
  name: '', phone: '', email: '', address: '', province: '', district: '',
  customerType: 'ca_nhan', company: '', taxCode: '', contactPerson: '',
  preferredPayment: 'cod', bankAccountNumber: '', bankName: '', bankAccountHolder: '',
  telegramChatId: '', notes: '',
  // CRM fields
  recipientName: '', groupName: '', groupChatLink: '', operatingPlatform: '', customerCharacteristics: '',
  gipCode: '', product: '', operationalStatus: 'active', boss: '', tag: '',
});

/* ── Editable Pricing Section ──────────────────────────── */
const PricingSection: React.FC<{ rules: PricingRule[]; onSaved: () => void }> = ({ rules, onSaved }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const startEdit = (pr: PricingRule) => {
    setEditingId(pr.id);
    setEditPrice(String(pr.price));
  };
  const cancelEdit = () => { setEditingId(null); setEditPrice(''); };

  const saveEdit = async (prId: string) => {
    const price = Number(editPrice.replace(/[,\s]/g, ''));
    if (isNaN(price) || price < 0) { alert('Giá không hợp lệ'); return; }
    setSaving(true);
    try {
      await customerService.updatePricingRule(prId, price);
      setEditingId(null);
      onSaved();
    } catch (err: any) {
      alert('Lỗi: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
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

const CustomerForm: React.FC<Props> = ({ isOpen, onClose, customer, onSaved }) => {
  const [formData, setFormData] = useState<Partial<Customer>>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [phoneWarning, setPhoneWarning] = useState('');
  const phoneCheckRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initialize form when opening
  useEffect(() => {
    if (isOpen) {
      setFormData(customer ? { ...customer } : emptyForm());
      setPhoneWarning('');
    }
  }, [isOpen, customer]);

  // Load company bank accounts for quick selection
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  useEffect(() => {
    if (isOpen) {
      bankAccountService.getAll().then(setBankAccounts).catch(() => {});
    }
  }, [isOpen]);

  const setField = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));

    // Live phone duplicate check
    if (key === 'phone' && value.length >= 9) {
      if (phoneCheckRef.current) clearTimeout(phoneCheckRef.current);
      phoneCheckRef.current = setTimeout(async () => {
        try {
          const result = await customerService.checkPhone(value, customer?.id);
          if (result.exists && result.customer) {
            setPhoneWarning(`SĐT đã tồn tại: ${result.customer.name} (${result.customer.code})`);
          } else {
            setPhoneWarning('');
          }
        } catch { /* ignore */ }
      }, 500);
    }
  };

  const handleSave = async () => {
    if (!formData.name?.trim()) { alert('Vui lòng nhập tên khách hàng'); return; }
    if (!formData.phone?.trim()) { alert('Vui lòng nhập số điện thoại'); return; }
    if (!formData.address?.trim()) { alert('Vui lòng nhập địa chỉ'); return; }
    if (phoneWarning) { alert('Số điện thoại đã tồn tại, vui lòng kiểm tra lại'); return; }

    setSaving(true);
    try {
      if (customer) {
        await customerService.update(customer.id, formData);
      } else {
        await customerService.create(formData);
      }
      onClose();
      onSaved();
    } catch (e: any) {
      alert('Lỗi: ' + (e.message || 'Không thể lưu khách hàng'));
    } finally {
      setSaving(false);
    }
  };

  const isEdit = !!customer;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Sửa: ${customer.name}` : 'Thêm khách hàng mới'}
      size="lg"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={handleSave} disabled={saving} className="bg-blue-600 shadow-md">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {isEdit ? 'Cập nhật' : 'Tạo mới'}
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto pr-1 custom-scrollbar">
        {/* Name */}
        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Tên khách hàng *</label>
          <Input value={formData.name || ''} onChange={(e: any) => setField('name', e.target.value)} placeholder="Nguyễn Văn A" />
        </div>

        {/* Phone with live duplicate check */}
        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Số điện thoại *</label>
          <Input value={formData.phone || ''} onChange={(e: any) => setField('phone', e.target.value)} placeholder="0901..." />
          {phoneWarning && (
            <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> {phoneWarning}
            </p>
          )}
        </div>

        {/* Email */}
        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Email</label>
          <Input type="email" value={formData.email || ''} onChange={(e: any) => setField('email', e.target.value)} placeholder="email@..." />
        </div>

        {/* Customer Type */}
        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Loại khách hàng</label>
          <select value={formData.customerType || 'ca_nhan'} onChange={(e) => setField('customerType', e.target.value)}
            className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
            <option value="ca_nhan">Cá nhân</option>
            <option value="doanh_nghiep">Doanh nghiệp</option>
          </select>
        </div>

        {/* Address */}
        <div className="md:col-span-2">
          <label className="text-xs font-bold text-slate-500 mb-1 block">Địa chỉ *</label>
          <Input value={formData.address || ''} onChange={(e: any) => setField('address', e.target.value)} placeholder="123 Đường..." />
        </div>

        {/* Province */}
        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Tỉnh / Thành</label>
          <select value={formData.province || ''} onChange={(e) => setField('province', e.target.value)}
            className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
            <option value="">-- Chọn --</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {/* District */}
        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Quận / Huyện</label>
          <Input value={formData.district || ''} onChange={(e: any) => setField('district', e.target.value)} placeholder="Quận 9" />
        </div>

        {/* Business fields */}
        {formData.customerType === 'doanh_nghiep' && (<>
          <div>
            <label className="text-xs font-bold text-slate-500 mb-1 block">Công ty</label>
            <Input value={formData.company || ''} onChange={(e: any) => setField('company', e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 mb-1 block">Mã số thuế</label>
            <Input value={formData.taxCode || ''} onChange={(e: any) => setField('taxCode', e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 mb-1 block">Người liên hệ</label>
            <Input value={formData.contactPerson || ''} onChange={(e: any) => setField('contactPerson', e.target.value)} />
          </div>
        </>)}

        {/* ── CRM Fields ─────────────────────────────── */}
        <div className="md:col-span-2 border-t border-slate-100 pt-4 mt-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Thông tin CRM</p>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Người nhận (Recipient)</label>
          <Input value={formData.recipientName || ''} onChange={(e: any) => setField('recipientName', e.target.value)} placeholder="Tên người nhận hàng" />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Nhóm (Group)</label>
          <Input value={formData.groupName || ''} onChange={(e: any) => setField('groupName', e.target.value)} placeholder="Đại lý cấp 1, Khách lẻ..." />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">🔗 Link nhóm chat</label>
          <Input value={formData.groupChatLink || ''} onChange={(e: any) => setField('groupChatLink', e.target.value)} placeholder="https://zalo.me/g/... hoặc https://t.me/..." />
          <p className="text-[10px] text-slate-400 mt-1">Link nhóm Zalo / Messenger / Telegram (click tên KH để mở)</p>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Nền tảng (Platform)</label>
          <select value={formData.operatingPlatform || ''} onChange={(e) => setField('operatingPlatform', e.target.value)}
            className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
            <option value="">-- Chọn --</option>
            {PLATFORM_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Trạng thái hoạt động</label>
          <select value={formData.operationalStatus || 'active'} onChange={(e) => setField('operationalStatus', e.target.value)}
            className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
            <option value="active">🟢 Hoạt động</option>
            <option value="inactive">🟡 Tạm dừng</option>
            <option value="stopped">🔴 Đã ngừng</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Sản phẩm chính</label>
          <Input value={formData.product || ''} onChange={(e: any) => setField('product', e.target.value)} placeholder="Băng dính, Màng co..." />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">GIP Code</label>
          <Input value={formData.gipCode || ''} onChange={(e: any) => setField('gipCode', e.target.value)} placeholder="GIP-001" />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Boss (Phụ trách)</label>
          <Input value={formData.boss || ''} onChange={(e: any) => setField('boss', e.target.value)} placeholder="Tên người phụ trách" />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Tag</label>
          <Input value={formData.tag || ''} onChange={(e: any) => setField('tag', e.target.value)} placeholder="VIP, Tiềm năng..." />
        </div>

        <div className="md:col-span-2">
          <label className="text-xs font-bold text-slate-500 mb-1 block">Đặc điểm KH</label>
          <textarea value={formData.customerCharacteristics || ''} onChange={(e) => setField('customerCharacteristics', e.target.value)} rows={2}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-blue-500/20 outline-none" placeholder="Mô tả đặc điểm khách hàng..." />
        </div>

        {/* Payment preference */}
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-500 mb-1 block">Thanh toán ưu tiên</label>
            <select value={formData.preferredPayment || 'cod'} onChange={(e) => setField('preferredPayment', e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
              <option value="cod">COD (Thu hộ)</option>
              <option value="bank_transfer">Chuyển khoản</option>
              <option value="credit">Công nợ</option>
            </select>
          </div>

          {/* Bank Account Details (Conditional) */}
          {formData.preferredPayment === 'bank_transfer' && (
            <div className="space-y-3 col-span-1 md:col-span-2">
              {/* Quick select buttons */}
              {bankAccounts.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase self-center mr-1">Chọn nhanh:</span>
                  {bankAccounts.map(ba => (
                    <button
                      key={ba.id}
                      type="button"
                      onClick={() => {
                        setField('bankName', ba.bankName);
                        setField('bankAccountNumber', ba.accountNumber);
                        setField('bankAccountHolder', ba.accountHolder);
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                        formData.bankName === ba.bankName && formData.bankAccountNumber === ba.accountNumber
                          ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50'
                      }`}
                    >
                      🏦 {ba.bankName} · {ba.accountNumber}
                      {ba.isDefault && <span className="ml-1 text-[10px] opacity-75">(Mặc định)</span>}
                    </button>
                  ))}
                </div>
              )}
              {/* Manual input fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ngân hàng</label>
                  <Input value={formData.bankName || ''} onChange={(e: any) => setField('bankName', e.target.value)} placeholder="VD: Vietcombank" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Số tài khoản</label>
                  <Input value={formData.bankAccountNumber || ''} onChange={(e: any) => setField('bankAccountNumber', e.target.value)} placeholder="VD: 123456789" />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Tên chủ tài khoản</label>
                  <Input value={formData.bankAccountHolder || ''} onChange={(e: any) => setField('bankAccountHolder', e.target.value)} placeholder="VD: NGUYEN VAN A" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Telegram */}
        <div>
          <label className="text-xs font-bold text-slate-500 mb-1 block">Telegram Chat ID</label>
          <Input value={formData.telegramChatId || ''} onChange={(e: any) => setField('telegramChatId', e.target.value)} placeholder="123456789" />
        </div>

        {/* Notes */}
        <div className="md:col-span-2">
          <label className="text-xs font-bold text-slate-500 mb-1 block">Ghi chú</label>
          <textarea value={formData.notes || ''} onChange={(e) => setField('notes', e.target.value)} rows={2}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-blue-500/20 outline-none" />
        </div>

        {/* ── Pricing Rules (EDITABLE in edit mode) ── */}
        {isEdit && customer?.pricingRules && customer.pricingRules.length > 0 && (
          <PricingSection rules={customer.pricingRules} onSaved={onSaved} />
        )}

        {isEdit && (!customer?.pricingRules || customer.pricingRules.length === 0) && (
          <div className="md:col-span-2 mt-2 p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
            <p className="text-xs text-slate-400">Chưa có giá bán — Dùng "Import giá bán" để thêm</p>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default CustomerForm;
