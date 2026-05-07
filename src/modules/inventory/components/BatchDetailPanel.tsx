/**
 * BatchDetailPanel — Displays selected batch info, QR grid, and scan panel
 */

import React from 'react';
import { QrCode, Package, CheckCircle2, Clock, FileText, User } from 'lucide-react';
import Card from '../../../components/ui/Card';
import { formatDate } from '../../../utils/format';
import { ImportBatch } from '../types';
import BatchQRPrintView from './BatchQRPrintView';
import ScanToStockPanel from '../../production/components/ScanToStockPanel';

interface Props {
  activeBatch: ImportBatch | null;
  getBatchStatusSummary: (batch: ImportBatch) => { inStock: number; pending: number; defective: number; total: number };
  onScan: (code: string, quality: 'new' | 'loi' | 'hong') => Promise<boolean>;
}

const BatchDetailPanel: React.FC<Props> = ({ activeBatch, getBatchStatusSummary, onScan }) => {
  if (!activeBatch) {
    return (
      <Card className="p-12 text-center border-2 border-dashed border-slate-200 bg-slate-50/30">
        <QrCode className="w-12 h-12 text-slate-300 mx-auto mb-4" />
        <h4 className="text-lg font-bold text-slate-400">Chọn hoặc tạo lô nhập</h4>
        <p className="text-sm text-slate-400 mt-1">Chọn một lô từ danh sách bên trái hoặc tạo lô mới để bắt đầu</p>
      </Card>
    );
  }

  const s = getBatchStatusSummary(activeBatch);

  return (
    <>
      {/* Batch Info Header */}
      <Card className="p-5 bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold text-violet-500 uppercase tracking-wider">Lô nhập hàng</p>
            <p className="text-xl font-black text-slate-900 mt-1">{activeBatch.productName}</p>
            {activeBatch.specification && activeBatch.specification !== activeBatch.productName && (
              <p className="text-sm text-slate-500 mt-0.5">{activeBatch.specification}</p>
            )}
          </div>
          <div className="text-right">
            <p className="font-mono text-xs text-slate-500">{activeBatch.id.slice(-6).toUpperCase()}</p>
            <p className="text-xs text-slate-400 mt-0.5">{formatDate(activeBatch.createdAt)}</p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 mt-4">
          {[
            { label: 'Tổng', value: s.total, color: 'slate', icon: Package },
            { label: 'Đã nhập kho', value: s.inStock, color: 'green', icon: CheckCircle2 },
            { label: 'Chờ scan', value: s.pending, color: 'amber', icon: Clock },
            { label: 'Lỗi/Hỏng', value: s.defective, color: 'red', icon: FileText },
          ].map((stat, i) => (
            <div key={i} className="text-center p-2.5 bg-white rounded-xl border border-slate-100">
              <stat.icon className={`w-4 h-4 text-${stat.color}-500 mx-auto mb-1`} />
              <p className={`text-xl font-black text-${stat.color}-600`}>{stat.value}</p>
              <p className="text-[9px] font-bold text-slate-400 uppercase">{stat.label}</p>
            </div>
          ))}
        </div>

        {activeBatch.supplier && (
          <div className="flex items-center gap-2 mt-3 text-xs text-slate-600">
            <User className="w-3.5 h-3.5" /><span>NCC: <strong>{activeBatch.supplier}</strong></span>
          </div>
        )}

        {/* Detail info */}
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          {activeBatch.sku && <div className="flex gap-1"><span className="text-slate-400">SKU:</span><span className="text-slate-700 font-mono font-medium">{activeBatch.sku}</span></div>}
          {activeBatch.subSku && <div className="flex gap-1"><span className="text-slate-400">SUB-SKU:</span><span className="text-slate-700 font-mono font-medium">{activeBatch.subSku}</span></div>}
          {activeBatch.color && <div className="flex gap-1"><span className="text-slate-400">Màu sắc:</span><span className="text-slate-700">{activeBatch.color}</span></div>}
          {activeBatch.otherSpecs && <div className="flex gap-1"><span className="text-slate-400">Thông số khác:</span><span className="text-slate-700">{activeBatch.otherSpecs}</span></div>}
          {activeBatch.costPrice != null && <div className="flex gap-1"><span className="text-slate-400">Giá vốn:</span><span className="text-slate-700 font-bold">{activeBatch.costPrice.toLocaleString('vi-VN')}</span></div>}
        </div>

        {activeBatch.note && (
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
            <FileText className="w-3.5 h-3.5" /><span>{activeBatch.note}</span>
          </div>
        )}
      </Card>

      {/* QR Codes Grid */}
      {activeBatch.rolls && (
        <Card className="p-5">
          <BatchQRPrintView
            rolls={activeBatch.rolls}
            productName={activeBatch.productName}
            specification={activeBatch.specification}
            batchId={activeBatch.id}
          />
        </Card>
      )}

      {/* Scan Panel */}
      {activeBatch.statusCounts?.['dang_san_xuat'] && activeBatch.statusCounts['dang_san_xuat'] > 0 && (
        <ScanToStockPanel onScan={onScan} />
      )}
    </>
  );
};

export default BatchDetailPanel;
