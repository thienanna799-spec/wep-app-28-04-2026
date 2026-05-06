/**
 * PricingImportModal — Import giá bán theo khách hàng (lần 2)
 * ─────────────────────────────────────────────────────────
 * Chỉ cập nhật pricingRules, KHÔNG tạo khách hàng mới.
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  DollarSign, Download, Upload, CheckCircle2,
  AlertTriangle, XCircle, Loader2, RefreshCw, FileSpreadsheet
} from 'lucide-react';
import * as XLSX from 'xlsx';
import Modal from '../../../components/ui/Modal';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import { customerService } from '../services/customer.service';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImported: () => void;
}

type Phase = 'upload' | 'preview' | 'importing' | 'result';

interface PreviewRow {
  rowNum: number;
  customerCode: string;
  customerName: string;
  sku: string;
  price: string;
  valid: boolean;
  error?: string;
}

interface ImportResult {
  summary: { totalRows: number; success: number; failed: number; skipped: number };
  errors: { row: number; message: string }[];
}

const COLUMN_MAP: Record<string, string> = {
  'mã khách hàng': 'customerCode', 'ma khach hang': 'customerCode', 'customer code': 'customerCode',
  'tên khách hàng': 'customerName', 'ten khach hang': 'customerName', 'customer name': 'customerName',
  'sku': 'sku', 'mã sku': 'sku',
  'giá bán': 'price', 'gia ban': 'price', 'price': 'price', 'đơn giá': 'price', 'unit price': 'price',
};

const PricingImportModal: React.FC<Props> = ({ isOpen, onClose, onImported }) => {
  const [phase, setPhase] = useState<Phase>('upload');
  const [fileName, setFileName] = useState('');
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [fileBase64, setFileBase64] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setPhase('upload');
    setFileName('');
    setPreviewRows([]);
    setFileBase64('');
    setResult(null);
  };
  const handleClose = () => { reset(); onClose(); };

  const getVal = (row: Record<string, any>, canonical: string): string => {
    for (const [raw, mapped] of Object.entries(COLUMN_MAP)) {
      if (mapped === canonical && raw in row) return String(row[raw] || '').trim();
    }
    for (const key of Object.keys(row)) {
      const mapped = COLUMN_MAP[key.toLowerCase().trim()];
      if (mapped === canonical) return String(row[key] || '').trim();
    }
    return '';
  };

  const processFile = useCallback((file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(ws, { defval: '' });
        if (rows.length === 0) { alert('File trống'); return; }

        const base64Reader = new FileReader();
        base64Reader.onload = (ev) => setFileBase64((ev.target!.result as string).split(',')[1]);
        base64Reader.readAsDataURL(file);

        const preview: PreviewRow[] = rows.slice(0, 200).map((row, idx) => {
          const customerCode = getVal(row, 'customerCode');
          const customerName = getVal(row, 'customerName');
          const sku = getVal(row, 'sku');
          const price = getVal(row, 'price');

          let valid = true;
          let error = '';
          if (!customerCode) { valid = false; error = 'Thiếu mã KH'; }
          else if (!customerName) { valid = false; error = 'Thiếu tên KH'; }
          else if (!sku) { valid = false; error = 'Thiếu SKU'; }
          else {
            const p = Number(price.replace(/[,\s]/g, ''));
            if (isNaN(p) || p < 0) { valid = false; error = 'Giá không hợp lệ'; }
          }

          return { rowNum: idx + 2, customerCode, customerName, sku, price, valid, error };
        });

        setPreviewRows(preview);
        setPhase('preview');
      } catch { alert('File không hợp lệ'); }
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleImport = async () => {
    if (!fileBase64) return;
    setPhase('importing');
    try {
      const data = await customerService.importPricing(fileBase64);
      setResult(data);
      setPhase('result');
      if (data.summary.success > 0) onImported();
    } catch (err: any) {
      alert('Import error: ' + (err.message || 'Unknown'));
      setPhase('preview');
    }
  };

  const validCount = previewRows.filter(r => r.valid).length;
  const invalidCount = previewRows.filter(r => !r.valid).length;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Import giá bán theo khách hàng" size="lg">
      <div className="space-y-5">

        {/* ── UPLOAD ──────────────────────────────── */}
        {phase === 'upload' && (
          <>
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-100">
              <div>
                <p className="text-sm font-bold text-amber-900">📊 Template bảng giá theo KH</p>
                <p className="text-xs text-amber-600 mt-0.5">Gồm: MÃ KH, TÊN KH, SKU, GIÁ BÁN</p>
              </div>
              <Button variant="secondary" onClick={() => customerService.downloadPricingTemplate()} className="gap-2 text-amber-700 border-amber-200 hover:bg-amber-100">
                <Download className="w-4 h-4" /> Tải template
              </Button>
            </div>

            <div
              className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer
                ${dragOver ? 'border-amber-500 bg-amber-50/50 scale-[1.01]' : 'border-slate-200 hover:border-amber-300 hover:bg-amber-50/20'}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
            >
              <DollarSign className={`w-10 h-10 mx-auto mb-3 ${dragOver ? 'text-amber-500' : 'text-slate-300'}`} />
              <p className="font-bold text-slate-700">Kéo thả hoặc chọn file Excel bảng giá</p>
              <p className="text-xs text-slate-400 mt-1">.xlsx, .xls</p>
              <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }} />
            </div>

            <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-700 space-y-1">
              <p className="font-bold">⚠️ Lưu ý quan trọng:</p>
              <ul className="list-disc ml-4 space-y-0.5">
                <li>Chỉ cập nhật giá bán — <b>KHÔNG</b> tạo khách hàng mới</li>
                <li>MÃ KH + TÊN KH phải khớp chính xác với DB</li>
                <li>Nếu SKU đã có giá → cập nhật giá mới</li>
                <li>Nếu SKU chưa có → thêm mới vào bảng giá</li>
              </ul>
            </div>
          </>
        )}

        {/* ── PREVIEW ─────────────────────────────── */}
        {phase === 'preview' && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900">{fileName}</p>
                  <p className="text-xs text-slate-500">{previewRows.length} dòng · <span className="text-green-600">{validCount} OK</span> · <span className="text-red-500">{invalidCount} lỗi</span></p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={reset} className="gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" /> Chọn file khác
              </Button>
            </div>

            <div className="max-h-[350px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 sticky top-0">
                  <tr className="text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                    <th className="px-3 py-2.5 w-10">#</th>
                    <th className="px-3 py-2.5">Mã KH</th>
                    <th className="px-3 py-2.5">Tên KH</th>
                    <th className="px-3 py-2.5">SKU</th>
                    <th className="px-3 py-2.5 text-right">Giá bán</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.map(row => (
                    <tr key={row.rowNum} className={row.valid ? 'bg-white' : 'bg-red-50/50'}>
                      <td className="px-3 py-2 text-[11px] font-mono text-slate-400">{row.rowNum}</td>
                      <td className="px-3 py-2 font-mono text-xs font-bold text-blue-600">{row.customerCode || '—'}</td>
                      <td className="px-3 py-2 text-xs text-slate-700 truncate max-w-[140px]">{row.customerName || '—'}</td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-600">{row.sku || '—'}</td>
                      <td className="px-3 py-2 text-xs text-right font-bold text-slate-900">
                        {row.price ? Number(row.price.replace(/[,\s]/g, '')).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {row.valid
                          ? <CheckCircle2 className="w-4 h-4 text-green-500 mx-auto" />
                          : <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">{row.error}</span>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500">SKU đã tồn tại → cập nhật giá · SKU mới → thêm vào bảng giá</p>
              <Button
                onClick={handleImport}
                disabled={validCount === 0}
                className="gap-2 bg-amber-600 hover:bg-amber-700 shadow-lg shadow-amber-200 px-6"
              >
                <Upload className="w-4 h-4" />
                Import {validCount} dòng giá
              </Button>
            </div>
          </>
        )}

        {/* ── IMPORTING ──────────────────────────── */}
        {phase === 'importing' && (
          <div className="py-16 text-center">
            <Loader2 className="w-12 h-12 text-amber-500 mx-auto animate-spin mb-4" />
            <p className="font-bold text-slate-900">Đang import giá bán...</p>
            <p className="text-sm text-slate-500 mt-1">Đang đối chiếu mã KH và cập nhật bảng giá</p>
          </div>
        )}

        {/* ── RESULT ─────────────────────────────── */}
        {phase === 'result' && result && (
          <>
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: 'Tổng dòng', value: result.summary.totalRows, color: 'slate' },
                { label: 'Thành công', value: result.summary.success, color: 'green' },
                { label: 'Bỏ qua', value: result.summary.skipped, color: 'amber' },
                { label: 'Lỗi', value: result.summary.failed, color: 'red' },
              ].map((s, i) => (
                <Card key={i} className={`p-3 border-l-4 border-${s.color}-400`}>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{s.label}</p>
                  <p className="text-xl font-black text-slate-900">{s.value}</p>
                </Card>
              ))}
            </div>

            {result.summary.success > 0 && (
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-100">
                <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0" />
                <p className="text-sm font-bold text-green-900">
                  Đã cập nhật {result.summary.success} giá bán thành công!
                </p>
              </div>
            )}

            {result.errors.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-red-600 uppercase">Chi tiết lỗi ({result.errors.length})</p>
                <div className="max-h-[200px] overflow-auto rounded-lg bg-red-50/50 border border-red-100 p-3 space-y-1">
                  {result.errors.map((err, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs">
                      <Badge variant="red" className="shrink-0">Dòng {err.row}</Badge>
                      <span className="text-red-700">{err.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={reset} className="gap-2 flex-1">
                <Upload className="w-4 h-4" /> Import thêm
              </Button>
              <Button onClick={handleClose} className="flex-1">Đóng</Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default PricingImportModal;
