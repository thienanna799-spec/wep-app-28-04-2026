import React, { useState, useEffect } from 'react';
import { Plus, Loader2, Trash2 } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import { Order } from '../../../types/order.types';
import CustomerSearchInput from '../../customers/components/CustomerSearchInput';
import { bankAccountService } from '../../customers/services/customer.service';
import { BankAccount } from '../../customers/types';

interface OrderCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (formData: Partial<Order>, items: any[]) => Promise<void>;
  saving: boolean;
}

const OrderCreateModal: React.FC<OrderCreateModalProps> = ({ isOpen, onClose, onSave, saving }) => {
  const [formData, setFormData] = useState<Partial<Order>>({
    code: `ORD-${Date.now().toString().slice(-6)}`,
    customerName: '', customerPhone: '', customerAddress: '', customerEmail: '',
    note: '', status: 'cho_duyet', priority: 'trung_binh', quantity: 0
  });
  const [formItems, setFormItems] = useState<Array<{ productName: string; specification: string; quantity: number; unitPrice: number; unit: string }>>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);

  useEffect(() => {
    if (isOpen) {
      bankAccountService.getAll().then(setBankAccounts).catch(() => {});
      setFormData({
        code: `ORD-${Date.now().toString().slice(-6)}`,
        customerName: '', customerPhone: '', customerAddress: '', customerEmail: '',
        note: '', status: 'cho_duyet', priority: 'trung_binh', quantity: 0
      });
      setFormItems([]);
    }
  }, [isOpen]);

  const selectCustomer = (c: any) => {
    setFormData(prev => ({
      ...prev,
      customerName: c.name, customerPhone: c.phone,
      customerEmail: c.email || '', customerAddress: c.address || '',
      customerId: c.id, paymentMethod: c.preferredPayment || 'cod',
      bankAccountNumber: c.bankAccountNumber || '',
      bankName: c.bankName || '', bankAccountHolder: c.bankAccountHolder || '',
    }));
  };

  const handleCreate = async () => {
    if (!formData.customerName?.trim()) { alert('Vui lòng nhập tên khách hàng'); return; }
    if (!formData.customerPhone?.trim()) { alert('Vui lòng nhập SĐT'); return; }
    if (!formData.customerAddress?.trim()) { alert('Vui lòng nhập địa chỉ'); return; }
    const totalQty = formItems.reduce((s, i) => s + i.quantity, 0) || formData.quantity || 1;
    const totalRevenue = formItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    await onSave({ ...formData, quantity: totalQty, totalRevenue: totalRevenue || undefined } as any, formItems);
  };

  const addFormItem = () => setFormItems(prev => [...prev, { productName: '', specification: '', quantity: 1, unitPrice: 0, unit: 'cuộn' }]);
  const updateFormItem = (idx: number, field: string, val: any) => setFormItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: val } : item));
  const removeFormItem = (idx: number) => setFormItems(prev => prev.filter((_, i) => i !== idx));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Tạo đơn hàng mới" size="lg"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={handleCreate} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
            Tạo đơn hàng
          </Button>
        </div>
      }
    >
      <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
        {/* Customer info */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase">Thông tin khách hàng</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Tên khách hàng *</label>
              <CustomerSearchInput value={formData.customerName || ''} onChange={(val) => setFormData(p => ({ ...p, customerName: val }))} onSelect={selectCustomer} autoFocus placeholder="Tìm hoặc nhập tên..." />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Số điện thoại *</label>
              <Input value={formData.customerPhone || ''} onChange={(e: any) => setFormData(p => ({ ...p, customerPhone: e.target.value }))} placeholder="0901..." />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Email</label>
              <Input value={formData.customerEmail || ''} onChange={(e: any) => setFormData(p => ({ ...p, customerEmail: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Địa chỉ *</label>
              <Input value={formData.customerAddress || ''} onChange={(e: any) => setFormData(p => ({ ...p, customerAddress: e.target.value }))} placeholder="123 Đường..." />
            </div>
          </div>
        </div>

        {/* Order config */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase">Cấu hình đơn</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Độ ưu tiên</label>
              <select value={formData.priority || 'trung_binh'} onChange={e => setFormData(p => ({ ...p, priority: e.target.value as any }))} className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
                <option value="thap">Thấp</option>
                <option value="trung_binh">Trung bình</option>
                <option value="cao">Cao</option>
                <option value="khan_cap">Khẩn cấp</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Số lượng</label>
              <Input type="number" value={formData.quantity || ''} onChange={(e: any) => setFormData(p => ({ ...p, quantity: parseInt(e.target.value) || 0 }))} placeholder="0" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Ghi chú</label>
              <Input value={formData.note || ''} onChange={(e: any) => setFormData(p => ({ ...p, note: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Payment Method */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase">Thanh toán</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Phương thức thanh toán</label>
              <select value={(formData as any).paymentMethod || 'cod'} onChange={e => setFormData(p => ({ ...p, paymentMethod: e.target.value as any }))} className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
                <option value="cod">COD (Thu hộ)</option>
                <option value="bank_transfer">Chuyển khoản</option>
                <option value="credit">Công nợ</option>
              </select>
            </div>
          </div>
          {(formData as any).paymentMethod === 'bank_transfer' && (
            <div className="space-y-3">
              {bankAccounts.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {bankAccounts.map(ba => (
                    <button key={ba.id} type="button"
                      onClick={() => setFormData(p => ({ ...p, bankAccountId: ba.id, bankName: ba.bankName, bankAccountNumber: ba.accountNumber, bankAccountHolder: ba.accountHolder }))}
                      className={`px-3 py-2 rounded-lg border text-xs font-bold transition-all ${(formData as any).bankAccountId === ba.id ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50'}`}
                    >
                      🏦 {ba.bankName} · {ba.accountNumber}
                      {ba.isDefault && <span className="ml-1 text-[10px] opacity-75">(Mặc định)</span>}
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Ngân hàng</label>
                  <Input value={(formData as any).bankName || ''} onChange={(e: any) => setFormData(p => ({ ...p, bankName: e.target.value }))} placeholder="VD: Vietcombank" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Số tài khoản</label>
                  <Input value={(formData as any).bankAccountNumber || ''} onChange={(e: any) => setFormData(p => ({ ...p, bankAccountNumber: e.target.value }))} placeholder="VD: 123456789" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Chủ tài khoản</label>
                  <Input value={(formData as any).bankAccountHolder || ''} onChange={(e: any) => setFormData(p => ({ ...p, bankAccountHolder: e.target.value }))} placeholder="VD: NGUYEN VAN A" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Items */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase">Sản phẩm</p>
            <button onClick={addFormItem} className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1">
              <Plus className="w-3 h-3" /> Thêm sản phẩm
            </button>
          </div>
          {formItems.length === 0 && <p className="text-xs text-slate-400 italic text-center py-2">Chưa có sản phẩm</p>}
          {formItems.map((item, idx) => (
            <div key={idx} className="flex gap-2 items-end">
              <div className="flex-1">
                <label className="text-[10px] text-slate-400">Tên SP</label>
                <Input value={item.productName} onChange={(e: any) => updateFormItem(idx, 'productName', e.target.value)} placeholder="Bọc chống sốc..." />
              </div>
              <div className="flex-1">
                <label className="text-[10px] text-slate-400">Quy cách</label>
                <Input value={(item as any).specification || ''} onChange={(e: any) => updateFormItem(idx, 'specification', e.target.value)} placeholder="50cm x 100m..." />
              </div>
              <div className="w-16">
                <label className="text-[10px] text-slate-400">SL</label>
                <Input type="number" value={item.quantity} onChange={(e: any) => updateFormItem(idx, 'quantity', parseInt(e.target.value) || 0)} />
              </div>
              <div className="w-28">
                <label className="text-[10px] text-slate-400">Đơn giá</label>
                <Input type="number" value={item.unitPrice} onChange={(e: any) => updateFormItem(idx, 'unitPrice', parseInt(e.target.value) || 0)} />
              </div>
              <button onClick={() => removeFormItem(idx)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg mb-1">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {formItems.length > 0 && (
            <div className="text-right text-sm font-bold text-slate-700 pt-2 border-t">
              Tổng: {formItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0).toLocaleString('vi-VN')}đ
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default OrderCreateModal;
