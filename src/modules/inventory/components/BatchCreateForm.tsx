/**
 * BatchCreateForm — Form to create a new import batch
 */

import React from 'react';
import { PackagePlus, Plus, Zap } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';

interface Props {
  sku: string; setSku: (v: string) => void;
  productName: string; setProductName: (v: string) => void;
  subSku: string; setSubSku: (v: string) => void;
  specification: string; setSpecification: (v: string) => void;
  color: string; setColor: (v: string) => void;
  otherSpecs: string; setOtherSpecs: (v: string) => void;
  costPrice: string; setCostPrice: (v: string) => void;
  supplier: string; setSupplier: (v: string) => void;
  note: string; setNote: (v: string) => void;
  quickImport: boolean; setQuickImport: (v: boolean) => void;
  creating: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}

const BatchCreateForm: React.FC<Props> = ({
  sku, setSku, productName, setProductName, subSku, setSubSku,
  specification, setSpecification, color, setColor, otherSpecs, setOtherSpecs,
  costPrice, setCostPrice, supplier, setSupplier, note, setNote,
  quickImport, setQuickImport, creating, onSubmit, onCancel,
}) => (
  <Card className="p-5 space-y-4 border-2 border-violet-200 bg-violet-50/30 animate-in fade-in slide-in-from-top-2">
    <h4 className="text-sm font-bold text-violet-700 flex items-center gap-2">
      <Plus className="w-4 h-4" /> Tạo lô nhập mới
    </h4>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-600">SKU</label>
        <Input placeholder="VD: BWP-OPP" value={sku} onChange={(e: any) => setSku(e.target.value)} className="h-9 text-sm" />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-600">XƯỞNG (Nhà cung cấp)</label>
        <Input placeholder="Tùy chọn..." value={supplier} onChange={(e: any) => setSupplier(e.target.value)} className="h-9 text-sm" />
      </div>
      <div className="space-y-1 lg:col-span-2">
        <label className="text-xs font-bold text-slate-600">TÊN SP <span className="text-red-500">*</span></label>
        <Input placeholder="VD: Băng keo OPP trong" value={productName} onChange={(e: any) => setProductName(e.target.value)} className="h-9 text-sm" />
      </div>
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-600">SUB-SKU</label>
        <Input placeholder="VD: TT-BWP-BLACK" value={subSku} onChange={(e: any) => setSubSku(e.target.value)} className="h-9 text-sm" />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-600">MÀU SẮC</label>
        <Input placeholder="VD: Đen, Trắng..." value={color} onChange={(e: any) => setColor(e.target.value)} className="h-9 text-sm" />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-600">QUY CÁCH</label>
        <Input placeholder="VD: 48mm x 100m" value={specification} onChange={(e: any) => setSpecification(e.target.value)} className="h-9 text-sm" />
      </div>
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-600">THÔNG SỐ KHÁC</label>
        <Input placeholder="Tùy chọn..." value={otherSpecs} onChange={(e: any) => setOtherSpecs(e.target.value)} className="h-9 text-sm" />
      </div>
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-600">GIÁ VỐN</label>
        <Input type="number" min={0} step="any" placeholder="0" value={costPrice} onChange={(e: any) => setCostPrice(e.target.value)} className="h-9 text-sm" />
      </div>
      <div className="space-y-1 lg:col-span-3">
        <label className="text-xs font-bold text-slate-600">Ghi chú</label>
        <Input placeholder="Thông tin thêm..." value={note} onChange={(e: any) => setNote(e.target.value)} className="h-9 text-sm" />
      </div>
    </div>
    {/* Quick Import Toggle */}
    <div className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${quickImport ? 'border-emerald-400 bg-emerald-50 ring-2 ring-emerald-400/30' : 'border-slate-200 bg-white hover:border-slate-300'}`} onClick={() => setQuickImport(!quickImport)}>
      <div className="flex items-center gap-2">
        <Zap className={`w-4 h-4 ${quickImport ? 'text-emerald-600' : 'text-slate-400'}`} />
        <span className={`text-sm font-bold ${quickImport ? 'text-emerald-700' : 'text-slate-600'}`}>Nhập kho nhanh</span>
      </div>
      <p className={`text-[10px] mt-1 ${quickImport ? 'text-emerald-600' : 'text-slate-400'}`}>Bỏ qua bước scan QR — sản phẩm vào kho ngay lập tức</p>
    </div>
    <div className="flex gap-2">
      <Button variant="secondary" onClick={onCancel} className="flex-1 text-sm">Hủy</Button>
      <Button onClick={onSubmit} disabled={creating || !productName.trim()} className="flex-1 bg-violet-600 hover:bg-violet-700 text-sm gap-1.5">
        {creating ? <LoadingSpinner /> : <><PackagePlus className="w-4 h-4" /> Lưu thông tin SKU</>}
      </Button>
    </div>
  </Card>
);

export default BatchCreateForm;
