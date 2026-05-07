/**
 * CustomerForm – Create/Edit customer modal
 * CRM fields → CustomerCRMFields, pricing → PricingSection
 */
import React, { useState, useEffect, useRef } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';
import { Customer, BankAccount } from '../types';
import { customerService, bankAccountService } from '../services/customer.service';
import { PROVINCES } from '../constants';
import CustomerCRMFields from './CustomerCRMFields';
import PricingSection from './PricingSection';

interface Props { isOpen: boolean; onClose: () => void; customer: Customer | null; onSaved: () => void; }

const emptyForm = (): Partial<Customer> => ({
  name: '', phone: '', email: '', address: '', province: '', district: '',
  customerType: 'ca_nhan', company: '', taxCode: '', contactPerson: '',
  preferredPayment: 'cod', bankAccountNumber: '', bankName: '', bankAccountHolder: '',
  telegramChatId: '', notes: '', recipientName: '', groupName: '', groupChatLink: '',
  operatingPlatform: '', customerCharacteristics: '', gipCode: '', product: '',
  operationalStatus: 'active', boss: '', tag: '', googleMapsLink: '',
});

const CustomerForm: React.FC<Props> = ({ isOpen, onClose, customer, onSaved }) => {
  const [formData, setFormData] = useState<Partial<Customer>>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [phoneWarning, setPhoneWarning] = useState('');
  const phoneCheckRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);

  useEffect(() => {
    if (isOpen) {
      setFormData(customer ? { ...customer } : emptyForm());
      setPhoneWarning('');
      bankAccountService.getAll().then(setBankAccounts).catch(() => {});
    }
  }, [isOpen, customer]);

  const setField = (key: string, value: any) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    if (key === 'phone' && value.length >= 9) {
      if (phoneCheckRef.current) clearTimeout(phoneCheckRef.current);
      phoneCheckRef.current = setTimeout(async () => {
        try {
          const r = await customerService.checkPhone(value, customer?.id);
          setPhoneWarning(r.exists && r.customer ? `SĐT đã tồn tại: ${r.customer.name} (${r.customer.code})` : '');
        } catch {}
      }, 500);
    }
  };

  const handleSave = async () => {
    if (!formData.name?.trim()) { alert('Vui lòng nhập tên khách hàng'); return; }
    if (!formData.phone?.trim()) { alert('Vui lòng nhập số điện thoại'); return; }
    if (!formData.address?.trim()) { alert('Vui lòng nhập địa chỉ'); return; }
    if (phoneWarning) { alert('Số điện thoại đã tồn tại'); return; }
    setSaving(true);
    try {
      customer ? await customerService.update(customer.id, formData) : await customerService.create(formData);
      onClose(); onSaved();
    } catch (e: any) { alert('Lỗi: ' + (e.message || '')); }
    finally { setSaving(false); }
  };

  const isEdit = !!customer;
  const sel = "w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? `Sửa: ${customer.name}` : 'Thêm khách hàng mới'} size="lg"
      footer={<div className="flex justify-end gap-2 w-full">
        <Button variant="secondary" onClick={onClose}>Hủy</Button>
        <Button onClick={handleSave} disabled={saving} className="bg-blue-600 shadow-md">
          {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}{isEdit ? 'Cập nhật' : 'Tạo mới'}
        </Button></div>}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto pr-1 custom-scrollbar">
        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Tên khách hàng *</label>
          <Input value={formData.name||''} onChange={(e:any)=>setField('name',e.target.value)} placeholder="Nguyễn Văn A"/></div>
        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Số điện thoại *</label>
          <Input value={formData.phone||''} onChange={(e:any)=>setField('phone',e.target.value)} placeholder="0901..."/>
          {phoneWarning&&<p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1"><AlertTriangle className="w-3 h-3"/>{phoneWarning}</p>}</div>
        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Email</label>
          <Input type="email" value={formData.email||''} onChange={(e:any)=>setField('email',e.target.value)} placeholder="email@..."/></div>
        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Loại khách hàng</label>
          <select value={formData.customerType||'ca_nhan'} onChange={e=>setField('customerType',e.target.value)} className={sel}>
            <option value="ca_nhan">Cá nhân</option><option value="doanh_nghiep">Doanh nghiệp</option></select></div>
        <div className="md:col-span-2"><label className="text-xs font-bold text-slate-500 mb-1 block">Địa chỉ *</label>
          <Input value={formData.address||''} onChange={(e:any)=>setField('address',e.target.value)} placeholder="123 Đường..."/></div>
        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Tỉnh / Thành</label>
          <select value={formData.province||''} onChange={e=>setField('province',e.target.value)} className={sel}>
            <option value="">-- Chọn --</option>{PROVINCES.map(p=><option key={p} value={p}>{p}</option>)}</select></div>
        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Quận / Huyện</label>
          <Input value={formData.district||''} onChange={(e:any)=>setField('district',e.target.value)} placeholder="Quận 9"/></div>
        {formData.customerType==='doanh_nghiep'&&(<>
          <div><label className="text-xs font-bold text-slate-500 mb-1 block">Công ty</label><Input value={formData.company||''} onChange={(e:any)=>setField('company',e.target.value)}/></div>
          <div><label className="text-xs font-bold text-slate-500 mb-1 block">Mã số thuế</label><Input value={formData.taxCode||''} onChange={(e:any)=>setField('taxCode',e.target.value)}/></div>
          <div><label className="text-xs font-bold text-slate-500 mb-1 block">Người liên hệ</label><Input value={formData.contactPerson||''} onChange={(e:any)=>setField('contactPerson',e.target.value)}/></div>
        </>)}
        <CustomerCRMFields formData={formData} setField={setField}/>
        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="text-xs font-bold text-slate-500 mb-1 block">Thanh toán ưu tiên</label>
            <select value={formData.preferredPayment||'cod'} onChange={e=>setField('preferredPayment',e.target.value)} className={sel}>
              <option value="cod">COD</option><option value="bank_transfer">Chuyển khoản</option><option value="credit">Công nợ</option></select></div>
          {formData.preferredPayment==='bank_transfer'&&(
            <div className="space-y-3 col-span-1 md:col-span-2">
              {bankAccounts.length>0&&(<div className="flex flex-wrap gap-2"><span className="text-[10px] font-bold text-slate-400 uppercase self-center mr-1">Chọn nhanh:</span>
                {bankAccounts.map(ba=>(<button key={ba.id} type="button" onClick={()=>{setField('bankName',ba.bankName);setField('bankAccountNumber',ba.accountNumber);setField('bankAccountHolder',ba.accountHolder);}}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${formData.bankName===ba.bankName&&formData.bankAccountNumber===ba.accountNumber?'bg-blue-600 text-white border-blue-600 shadow-md':'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50'}`}>
                  🏦 {ba.bankName} · {ba.accountNumber}{ba.isDefault&&<span className="ml-1 text-[10px] opacity-75">(Mặc định)</span>}</button>))}</div>)}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-100 rounded-xl">
                <div><label className="text-xs font-bold text-slate-500 mb-1 block">Ngân hàng</label><Input value={formData.bankName||''} onChange={(e:any)=>setField('bankName',e.target.value)} placeholder="VD: Vietcombank"/></div>
                <div><label className="text-xs font-bold text-slate-500 mb-1 block">Số tài khoản</label><Input value={formData.bankAccountNumber||''} onChange={(e:any)=>setField('bankAccountNumber',e.target.value)} placeholder="123456789"/></div>
                <div className="md:col-span-2"><label className="text-xs font-bold text-slate-500 mb-1 block">Chủ TK</label><Input value={formData.bankAccountHolder||''} onChange={(e:any)=>setField('bankAccountHolder',e.target.value)} placeholder="NGUYEN VAN A"/></div>
              </div></div>)}
        </div>
        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Telegram Chat ID</label>
          <Input value={formData.telegramChatId||''} onChange={(e:any)=>setField('telegramChatId',e.target.value)} placeholder="123456789"/></div>
        <div className="md:col-span-2"><label className="text-xs font-bold text-slate-500 mb-1 block">Ghi chú</label>
          <textarea value={formData.notes||''} onChange={e=>setField('notes',e.target.value)} rows={2} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-blue-500/20 outline-none"/></div>
        {isEdit&&customer?.pricingRules&&customer.pricingRules.length>0&&<PricingSection rules={customer.pricingRules} onSaved={onSaved}/>}
        {isEdit&&(!customer?.pricingRules||customer.pricingRules.length===0)&&(
          <div className="md:col-span-2 mt-2 p-3 bg-slate-50 rounded-xl border border-slate-100 text-center"><p className="text-xs text-slate-400">Chưa có giá bán — Dùng "Import giá bán" để thêm</p></div>)}
      </div>
    </Modal>
  );
};

export default CustomerForm;
