/**
 * OrderCreateModal — UI shell for order creation
 * Logic in useOrderCreateForm hook.
 */
import React from 'react';
import { Plus, Loader2, Trash2 } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import { Order } from '../../../types/order.types';
import CustomerSearchInput from '../../customers/components/CustomerSearchInput';
import { useOrderCreateForm } from '../hooks/useOrderCreateForm';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (formData: Partial<Order>, items: any[]) => Promise<void>;
  saving: boolean;
}

const OrderCreateModal: React.FC<Props> = ({ isOpen, onClose, onSave, saving }) => {
  const h = useOrderCreateForm(isOpen);
  const sel = "w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm";

  const handleCreate = async () => {
    if (!h.formData.customerName?.trim()) { alert('Vui lòng nhập tên khách hàng'); return; }
    if (!h.formData.customerPhone?.trim()) { alert('Vui lòng nhập SĐT'); return; }
    if (!h.formData.customerAddress?.trim()) { alert('Vui lòng nhập địa chỉ'); return; }
    if (h.formItems.length === 0) { alert('Vui lòng thêm ít nhất 1 sản phẩm'); return; }
    const totalQty = h.formItems.reduce((s, i) => s + i.quantity, 0) || h.formData.quantity || 1;
    const totalRevenue = h.formItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    await onSave({ ...h.formData, quantity: totalQty, totalRevenue: totalRevenue || undefined } as any, h.formItems);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Tạo đơn hàng mới" size="lg"
      footer={<div className="flex justify-end gap-2 w-full">
        <Button variant="secondary" onClick={onClose}>Hủy</Button>
        <Button onClick={handleCreate} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}Tạo đơn hàng
        </Button></div>}>
      <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
        {/* Customer */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase">Thông tin khách hàng</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><label className="text-xs font-bold text-slate-500 mb-1 block">Tên khách hàng *</label>
              <CustomerSearchInput value={h.formData.customerName||''} onChange={val=>h.setFormData(p=>({...p,customerName:val}))} onSelect={h.selectCustomer} autoFocus placeholder="Tìm hoặc nhập tên..."/></div>
            <div><label className="text-xs font-bold text-slate-500 mb-1 block">SĐT *</label>
              <Input value={h.formData.customerPhone||''} onChange={(e:any)=>h.setFormData(p=>({...p,customerPhone:e.target.value}))} placeholder="0901..."/></div>
            <div><label className="text-xs font-bold text-slate-500 mb-1 block">Email</label>
              <Input value={h.formData.customerEmail||''} onChange={(e:any)=>h.setFormData(p=>({...p,customerEmail:e.target.value}))}/></div>
            <div><label className="text-xs font-bold text-slate-500 mb-1 block">Địa chỉ *</label>
              <Input value={h.formData.customerAddress||''} onChange={(e:any)=>h.setFormData(p=>({...p,customerAddress:e.target.value}))} placeholder="123 Đường..."/></div>
          </div>
        </div>
        {/* Config */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase">Cấu hình đơn</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><label className="text-xs font-bold text-slate-500 mb-1 block">Độ ưu tiên</label>
              <select value={h.formData.priority||'trung_binh'} onChange={e=>h.setFormData(p=>({...p,priority:e.target.value as any}))} className={sel}>
                <option value="thap">Thấp</option><option value="trung_binh">Trung bình</option><option value="cao">Cao</option><option value="khan_cap">Khẩn cấp</option></select></div>
            <div><label className="text-xs font-bold text-slate-500 mb-1 block">Ghi chú</label>
              <Input value={h.formData.note||''} onChange={(e:any)=>h.setFormData(p=>({...p,note:e.target.value}))}/></div>
          </div>
        </div>
        {/* Payment */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <p className="text-xs font-bold text-slate-400 uppercase">Thanh toán</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div><label className="text-xs font-bold text-slate-500 mb-1 block">Phương thức</label>
              <select value={(h.formData as any).paymentMethod||'cod'} onChange={e=>h.setFormData(p=>({...p,paymentMethod:e.target.value as any}))} className={sel}>
                <option value="cod">COD</option><option value="bank_transfer">Chuyển khoản</option><option value="credit">Công nợ</option></select></div>
          </div>
          {(h.formData as any).paymentMethod==='bank_transfer'&&(
            <div className="space-y-3">
              {h.bankAccounts.length>0&&(<div className="flex flex-wrap gap-2">
                {h.bankAccounts.map(ba=>(<button key={ba.id} type="button" onClick={()=>h.setFormData(p=>({...p,bankAccountId:ba.id,bankName:ba.bankName,bankAccountNumber:ba.accountNumber,bankAccountHolder:ba.accountHolder}))}
                  className={`px-3 py-2 rounded-lg border text-xs font-bold transition-all ${(h.formData as any).bankAccountId===ba.id?'bg-blue-600 text-white border-blue-600':'bg-white text-slate-700 border-slate-200 hover:border-blue-400'}`}>
                  🏦 {ba.bankName} · {ba.accountNumber}{ba.isDefault&&<span className="ml-1 text-[10px] opacity-75">(Mặc định)</span>}</button>))}</div>)}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                <div><label className="text-xs font-bold text-slate-500 mb-1 block">Ngân hàng</label><Input value={(h.formData as any).bankName||''} onChange={(e:any)=>h.setFormData(p=>({...p,bankName:e.target.value}))}/></div>
                <div><label className="text-xs font-bold text-slate-500 mb-1 block">Số TK</label><Input value={(h.formData as any).bankAccountNumber||''} onChange={(e:any)=>h.setFormData(p=>({...p,bankAccountNumber:e.target.value}))}/></div>
                <div><label className="text-xs font-bold text-slate-500 mb-1 block">Chủ TK</label><Input value={(h.formData as any).bankAccountHolder||''} onChange={(e:any)=>h.setFormData(p=>({...p,bankAccountHolder:e.target.value}))}/></div>
              </div></div>)}
        </div>
        {/* Items */}
        <div className="bg-slate-50 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-400 uppercase">Sản phẩm</p>
            <button onClick={h.addFormItem} className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1"><Plus className="w-3 h-3"/>Thêm SP</button>
          </div>
          {h.formItems.length===0&&<p className="text-xs text-slate-400 italic text-center py-2">Chưa có sản phẩm. Bấm "+ Thêm SP" rồi nhập mã SUB-SKU.</p>}
          {h.formItems.map((item,idx)=>(
            <div key={idx} className="bg-white rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="flex gap-2 items-end">
                <div className="flex-[2] relative">
                  <label className="text-[10px] text-slate-400 font-bold">SUB-SKU *</label>
                  <div className="relative">
                    <Input value={item.subSku} onChange={(e:any)=>h.handleSubSkuChange(idx,e.target.value)} onFocus={()=>h.setSkuSearchIdx(idx)} placeholder="Nhập mã SUB-SKU..."/>
                    {h.skuSearching&&h.skuSearchIdx===idx&&<Loader2 className="w-3.5 h-3.5 animate-spin absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"/>}
                  </div>
                  {h.skuSearchIdx===idx&&h.skuResults.length>0&&(
                    <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-[200px] overflow-auto">
                      {h.skuResults.map((r,ri)=>(<button key={ri} type="button" onClick={()=>h.selectSubSku(idx,r)} className="w-full text-left px-3 py-2 hover:bg-indigo-50 border-b border-slate-100 last:border-0">
                        <p className="text-xs font-bold text-slate-800 font-mono">{r.subSku}</p>
                        <p className="text-[10px] text-slate-500">SKU: <span className="font-bold text-indigo-600">{r.sku||'—'}</span> · {r.productName} · Xưởng: {r.supplier||'—'}</p>
                      </button>))}</div>)}
                </div>
                <div className="flex-[1.5]"><label className="text-[10px] text-slate-400 font-bold">SKU <span className="text-green-500">(tự động)</span></label>
                  <Input value={item.sku} readOnly className="bg-indigo-50 border-indigo-200 text-indigo-700 font-bold cursor-default"/></div>
                <div className="w-20"><label className="text-[10px] text-slate-400 font-bold">SL *</label>
                  <Input type="number" value={item.quantity} onChange={(e:any)=>h.setFormItems(prev=>prev.map((it,i)=>i===idx?{...it,quantity:parseInt(e.target.value)||0}:it))}/></div>
                <div className="w-32"><label className="text-[10px] text-slate-400 font-bold">Đơn giá</label>
                  <Input type="number" value={item.unitPrice} onChange={(e:any)=>h.setFormItems(prev=>prev.map((it,i)=>i===idx?{...it,unitPrice:parseInt(e.target.value)||0}:it))}
                    className={item.unitPrice>0?'bg-green-50 border-green-200 text-green-700 font-bold':''}/></div>
                <div className="flex-1 text-right pb-3"><span className="text-xs font-bold text-slate-600">= ₱{(item.quantity*item.unitPrice).toLocaleString('en-PH')}</span></div>
                <button onClick={()=>h.removeFormItem(idx)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg mb-1"><Trash2 className="w-4 h-4"/></button>
              </div>
              {item.sku&&item.unitPrice>0&&<p className="text-[10px] text-green-600">✓ Giá tự động từ bảng giá KH (SKU: {item.sku})</p>}
              {item.sku&&item.unitPrice===0&&(h.formData as any).customerId&&<p className="text-[10px] text-amber-600">⚠ Chưa có giá cho SKU "{item.sku}" — nhập thủ công hoặc khai báo tại Khách hàng.</p>}
            </div>))}
          {h.formItems.length>0&&(<div className="text-right text-sm font-bold text-slate-700 pt-2 border-t">
            Tổng: <span className="text-indigo-700 text-base">₱{h.formItems.reduce((s,i)=>s+i.quantity*i.unitPrice,0).toLocaleString('en-PH')}</span></div>)}
        </div>
      </div>
    </Modal>
  );
};

export default OrderCreateModal;
