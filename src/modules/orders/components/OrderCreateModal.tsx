import React, { useState, useEffect, useRef } from 'react';
import { Plus, Loader2, Trash2, Search } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import { Order } from '../../../types/order.types';
import CustomerSearchInput from '../../customers/components/CustomerSearchInput';
import { bankAccountService } from '../../customers/services/customer.service';
import { BankAccount } from '../../customers/types';
import { inventoryService } from '../../inventory/services/inventory.service';
import api from '../../../services/api';

interface SubSkuResult {
  subSku: string; sku: string; productName: string; specification: string; supplier: string;
}
interface PricingRule {
  sku: string; price: number;
}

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
  const [formItems, setFormItems] = useState<Array<{
    subSku: string; sku: string; productName: string; specification: string;
    quantity: number; unitPrice: number; unit: string;
  }>>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [customerPricing, setCustomerPricing] = useState<PricingRule[]>([]);
  const pricingRef = useRef<PricingRule[]>([]);
  const customerIdRef = useRef<string>('');

  // SUB-SKU autocomplete state
  const [skuSearchIdx, setSkuSearchIdx] = useState<number | null>(null);
  const [skuResults, setSkuResults] = useState<SubSkuResult[]>([]);
  const [skuSearching, setSkuSearching] = useState(false);
  const skuTimerRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      bankAccountService.getAll().then(setBankAccounts).catch(() => {});
      setFormData({
        code: `ORD-${Date.now().toString().slice(-6)}`,
        customerName: '', customerPhone: '', customerAddress: '', customerEmail: '',
        note: '', status: 'cho_duyet', priority: 'trung_binh', quantity: 0
      });
      setFormItems([]);
      setCustomerPricing([]);
      pricingRef.current = [];
      customerIdRef.current = '';
    }
  }, [isOpen]);

  const selectCustomer = async (c: any) => {
    customerIdRef.current = c.id;
    setFormData(prev => ({
      ...prev,
      customerName: c.name, customerPhone: c.phone,
      customerEmail: c.email || '', customerAddress: c.address || '',
      customerId: c.id, paymentMethod: c.preferredPayment || 'cod',
      bankAccountNumber: c.bankAccountNumber || '',
      bankName: c.bankName || '', bankAccountHolder: c.bankAccountHolder || '',
    }));
    // Fetch customer pricing
    try {
      const pricing: PricingRule[] = await api.get(`/customers/${c.id}/pricing`);
      setCustomerPricing(pricing);
      pricingRef.current = pricing;
      // Auto-fill prices for existing items
      setFormItems(prev => prev.map(item => {
        if (item.sku) {
          const rule = pricing.find(p => p.sku.toUpperCase() === item.sku.toUpperCase());
          if (rule) return { ...item, unitPrice: rule.price };
        }
        return item;
      }));
    } catch (err) { console.error('[Order] Failed to load pricing:', err); setCustomerPricing([]); pricingRef.current = []; }
  };

  const handleCreate = async () => {
    if (!formData.customerName?.trim()) { alert('Vui lòng nhập tên khách hàng'); return; }
    if (!formData.customerPhone?.trim()) { alert('Vui lòng nhập SĐT'); return; }
    if (!formData.customerAddress?.trim()) { alert('Vui lòng nhập địa chỉ'); return; }
    if (formItems.length === 0) { alert('Vui lòng thêm ít nhất 1 sản phẩm'); return; }
    const totalQty = formItems.reduce((s, i) => s + i.quantity, 0) || formData.quantity || 1;
    const totalRevenue = formItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    await onSave({ ...formData, quantity: totalQty, totalRevenue: totalRevenue || undefined } as any, formItems);
  };

  const addFormItem = () => setFormItems(prev => [...prev, {
    subSku: '', sku: '', productName: '', specification: '',
    quantity: 1, unitPrice: 0, unit: 'cuộn'
  }]);

  const removeFormItem = (idx: number) => setFormItems(prev => prev.filter((_, i) => i !== idx));

  // SUB-SKU search with debounce
  const handleSubSkuChange = (idx: number, val: string) => {
    setFormItems(prev => prev.map((item, i) => i === idx ? { ...item, subSku: val } : item));
    setSkuSearchIdx(idx);
    if (skuTimerRef.current) clearTimeout(skuTimerRef.current);
    if (val.trim().length < 2) { setSkuResults([]); return; }
    setSkuSearching(true);
    skuTimerRef.current = setTimeout(async () => {
      try {
        const results = await inventoryService.lookupSubSku(val.trim());
        setSkuResults(results);
      } catch { setSkuResults([]); }
      finally { setSkuSearching(false); }
    }, 300);
  };

  const selectSubSku = async (idx: number, result: SubSkuResult) => {
    // Always use refs to get latest values (avoids stale closure)
    let pricing = pricingRef.current;
    const custId = customerIdRef.current;

    // If no pricing loaded yet but customer is selected, fetch now
    if (pricing.length === 0 && custId) {
      try {
        const pricing2: PricingRule[] = await api.get(`/customers/${custId}/pricing`);
        pricing = pricing2;
        setCustomerPricing(pricing);
        pricingRef.current = pricing;
      } catch { /* ignore */ }
    }

    const sku = (result.sku || '').trim();
    const rule = pricing.find(p => p.sku.trim().toUpperCase() === sku.toUpperCase());
    setFormItems(prev => prev.map((item, i) => i === idx ? {
      ...item,
      subSku: result.subSku || '',
      sku: sku,
      productName: result.productName || '',
      specification: result.specification || '',
      unitPrice: rule ? rule.price : item.unitPrice,
    } : item));
    setSkuResults([]);
    setSkuSearchIdx(null);
  };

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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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

        {/* Items - SUB-SKU based */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase">Sản phẩm</p>
            <button onClick={addFormItem} className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1">
              <Plus className="w-3 h-3" /> Thêm sản phẩm
            </button>
          </div>
          {formItems.length === 0 && <p className="text-xs text-slate-400 italic text-center py-2">Chưa có sản phẩm. Bấm "+ Thêm sản phẩm" rồi nhập mã SUB-SKU.</p>}
          {formItems.map((item, idx) => (
            <div key={idx} className="bg-white rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="flex gap-2 items-end">
                <div className="flex-[2] relative">
                  <label className="text-[10px] text-slate-400 font-bold">SUB-SKU *</label>
                  <div className="relative">
                    <Input value={item.subSku}
                      onChange={(e: any) => handleSubSkuChange(idx, e.target.value)}
                      onFocus={() => setSkuSearchIdx(idx)}
                      placeholder="Nhập mã SUB-SKU..."
                    />
                    {skuSearching && skuSearchIdx === idx && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" />
                    )}
                  </div>
                  {skuSearchIdx === idx && skuResults.length > 0 && (
                    <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-[200px] overflow-auto">
                      {skuResults.map((r, ri) => (
                        <button key={ri} type="button"
                          onClick={() => selectSubSku(idx, r)}
                          className="w-full text-left px-3 py-2 hover:bg-indigo-50 border-b border-slate-100 last:border-0 transition-colors"
                        >
                          <p className="text-xs font-bold text-slate-800 font-mono">{r.subSku}</p>
                          <p className="text-[10px] text-slate-500">
                            SKU: <span className="font-bold text-indigo-600">{r.sku || '—'}</span> · {r.productName} · Xưởng: {r.supplier || '—'}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex-[1.5]">
                  <label className="text-[10px] text-slate-400 font-bold">SKU <span className="text-green-500">(tự động)</span></label>
                  <Input value={item.sku} readOnly
                    className="bg-indigo-50 border-indigo-200 text-indigo-700 font-bold cursor-default" />
                </div>
                <div className="w-20">
                  <label className="text-[10px] text-slate-400 font-bold">Số lượng *</label>
                  <Input type="number" value={item.quantity}
                    onChange={(e: any) => setFormItems(prev => prev.map((it, i) => i === idx ? { ...it, quantity: parseInt(e.target.value) || 0 } : it))} />
                </div>
                <div className="w-32">
                  <label className="text-[10px] text-slate-400 font-bold">Đơn giá <span className="text-green-500">(tự động)</span></label>
                  <Input type="number" value={item.unitPrice}
                    onChange={(e: any) => setFormItems(prev => prev.map((it, i) => i === idx ? { ...it, unitPrice: parseInt(e.target.value) || 0 } : it))}
                    className={item.unitPrice > 0 ? 'bg-green-50 border-green-200 text-green-700 font-bold' : ''} />
                </div>
                <div className="flex-1 text-right pb-3">
                  <span className="text-xs font-bold text-slate-600">
                    = ₱{(item.quantity * item.unitPrice).toLocaleString('en-PH')}
                  </span>
                </div>
                <button onClick={() => removeFormItem(idx)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg mb-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {/* Price source hint */}
              {item.sku && item.unitPrice > 0 && (
                <p className="text-[10px] text-green-600 flex items-center gap-1">
                  ✓ Giá tự động từ bảng giá khách hàng (SKU: {item.sku})
                </p>
              )}
              {item.sku && item.unitPrice === 0 && (formData as any).customerId && (
                <p className="text-[10px] text-amber-600 flex items-center gap-1">
                  ⚠ Chưa có giá cho SKU "{item.sku}" trong bảng giá KH này. Vui lòng nhập thủ công hoặc khai báo giá tại mục Khách hàng.
                </p>
              )}
            </div>
          ))}
          {formItems.length > 0 && (
            <div className="text-right text-sm font-bold text-slate-700 pt-2 border-t">
              Tổng: <span className="text-indigo-700 text-base">₱{formItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0).toLocaleString('en-PH')}</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default OrderCreateModal;
