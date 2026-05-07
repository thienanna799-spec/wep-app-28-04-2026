/**
 * CustomerExcelImport – Modal panel for bulk importing customers via Excel/CSV
 * Result display extracted to CustomerImportResult component.
 */

import React, { useState, useRef, useCallback } from 'react';
import {
  FileSpreadsheet, Download, Upload, CheckCircle2,
  AlertTriangle, XCircle, Loader2, X, RefreshCw, Eye
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';
import Modal from '../../../components/ui/Modal';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import { customerService } from '../services/customer.service';
import CustomerImportResult from './CustomerImportResult';
import { getVal } from '../utils/customerImportColumns';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImported: () => void;
}

type Phase = 'upload' | 'preview' | 'importing' | 'result';

interface PreviewRow {
  rowNum: number;
  code: string;
  name: string;
  phone: string;
  groupName: string;
  platform: string;
  status: string;
  boss: string;
  valid: boolean;
  error?: string;
}

interface ImportResult {
  summary: { totalRows: number; created: number; updated: number; failed: number };
  errors: { row: number; message: string }[];
}

const CustomerExcelImport: React.FC<Props> = ({ isOpen, onClose, onImported }) => {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>('upload');
  const [fileName, setFileName] = useState('');
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [fileBase64, setFileBase64] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = () => { setPhase('upload'); setFileName(''); setPreviewRows([]); setFileBase64(''); setResult(null); };
  const handleClose = () => { reset(); onClose(); };

  const processFile = useCallback((file: File) => {
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

        if (rows.length === 0) {
          alert(t('inventory.excel_import.file_empty'));
          return;
        }

        // Store base64 for server submission
        const base64Reader = new FileReader();
        base64Reader.onload = (ev) => {
          const b64 = (ev.target!.result as string).split(',')[1];
          setFileBase64(b64);
        };
        base64Reader.readAsDataURL(file);

        // Client-side preview with validation
        const seenCodes = new Set<string>();
        const preview: PreviewRow[] = rows.slice(0, 200).map((row, idx) => {
          const code = getVal(row, 'code');
          const name = getVal(row, 'name');
          const phone = getVal(row, 'phone').replace(/[\s\-\.\(\)]/g, '');
          const groupName = getVal(row, 'groupName');
          const platform = getVal(row, 'platform');
          const status = getVal(row, 'status');
          const boss = getVal(row, 'boss');

          let valid = true;
          let error = '';

          if (!code) { valid = false; error = 'Missing code'; }
          else if (seenCodes.has(code.toUpperCase())) { valid = false; error = 'Duplicate code'; }

          if (code) seenCodes.add(code.toUpperCase());

          return { rowNum: idx + 2, code, name, phone, groupName, platform, status, boss, valid, error };
        });

        setPreviewRows(preview);
        setPhase('preview');
      } catch {
        alert(t('inventory.excel_import.file_invalid'));
      }
    };
    reader.readAsArrayBuffer(file);
  }, [t]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleImport = async () => {
    if (!fileBase64) return;
    setPhase('importing');
    try {
      const data = await customerService.importExcel(fileBase64);
      setResult(data);
      setPhase('result');
      if (data.summary.created > 0 || data.summary.updated > 0) {
        onImported();
      }
    } catch (err: any) {
      alert('Import error: ' + (err.message || 'Unknown error'));
      setPhase('preview');
    }
  };

  const handleDownloadTemplate = async () => {
    try { await customerService.downloadTemplate(); }
    catch { alert('Error downloading template'); }
  };

  const validCount = previewRows.filter(r => r.valid).length;
  const invalidCount = previewRows.filter(r => !r.valid).length;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={t('customers.excel_import.title')} size="lg">
      <div className="space-y-6">

        {/* ── UPLOAD PHASE ─────────────────────────────────── */}
        {phase === 'upload' && (
          <>
            {/* Template Download */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
              <div>
                <p className="text-sm font-bold text-blue-900">{t('customers.excel_import.template_info')}</p>
                <p className="text-xs text-blue-600 mt-0.5">{t('customers.excel_import.template_desc')}</p>
              </div>
              <Button variant="secondary" onClick={handleDownloadTemplate} className="gap-2 text-blue-700 border-blue-200 hover:bg-blue-100">
                <Download className="w-4 h-4" />{t('inventory.excel_import.download_template')}
              </Button>
            </div>

            {/* Drop Zone */}
            <div
              className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer
                ${dragOver ? 'border-blue-500 bg-blue-50/50 scale-[1.01]' : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/20'}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
            >
              <Upload className={`w-12 h-12 mx-auto mb-4 ${dragOver ? 'text-blue-500' : 'text-slate-300'}`} />
              <p className="font-bold text-slate-700">{t('inventory.excel_import.drag_or_click')}</p>
              <p className="text-xs text-slate-400 mt-2">{t('customers.excel_import.supported_formats')}</p>
              <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileSelect} />
            </div>

            {/* Column info */}
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">{t('customers.excel_import.columns_accepted')}</p>
              <div className="flex flex-wrap gap-2">
                {['CUSTOMER CODE *', 'CUSTOMER NAME *', 'Phone number', 'ADDRESS', 'GROUP NAME', 'OPERATING PLATFORM', 'CUSTOMER CHARACTERISTICS', 'GIP code', 'PRODUCT', 'OPERATIONAL STATUS', 'BOSS', 'NOTE', 'DATE OF ORIGIN'].map(col => (
                  <span key={col} className={`text-[11px] px-2 py-1 rounded-lg font-mono ${col.includes('*') ? 'bg-rose-50 text-rose-700 font-bold' : 'bg-white text-slate-600 border border-slate-100'}`}>
                    {col}
                  </span>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 mt-2">* = {t('inventory.excel_import.required_mark')} · Import sẽ tự động cập nhật nếu CUSTOMER CODE đã tồn tại</p>
            </div>
          </>
        )}

        {/* ── PREVIEW PHASE ────────────────────────────────── */}
        {phase === 'preview' && (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-sm font-bold text-slate-900">{fileName}</p>
                  <p className="text-xs text-slate-500">{previewRows.length} {t('common.rows')} · <span className="text-green-600">{validCount} OK</span> · <span className="text-red-500">{invalidCount} {t('common.error').toLowerCase()}</span></p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={reset} className="gap-1.5">
                <RefreshCw className="w-3.5 h-3.5" />{t('inventory.excel_import.choose_other')}
              </Button>
            </div>

            {/* Preview Table */}
            <div className="max-h-[380px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 sticky top-0">
                  <tr className="text-[11px] uppercase text-slate-500 font-bold tracking-wider">
                    <th className="px-3 py-2.5 w-10">#</th>
                    <th className="px-3 py-2.5">Mã KH</th>
                    <th className="px-3 py-2.5">{t('common.name')}</th>
                    <th className="px-3 py-2.5">{t('common.phone')}</th>
                    <th className="px-3 py-2.5">Nhóm</th>
                    <th className="px-3 py-2.5">Nền tảng</th>
                    <th className="px-3 py-2.5">Boss</th>
                    <th className="px-3 py-2.5 text-center">{t('common.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.map(row => (
                    <tr key={row.rowNum} className={`${row.valid ? 'bg-white' : 'bg-red-50/50'}`}>
                      <td className="px-3 py-2 text-[11px] font-mono text-slate-400">{row.rowNum}</td>
                      <td className="px-3 py-2 font-mono text-xs font-bold text-blue-600">{row.code || <span className="text-red-400 italic">—</span>}</td>
                      <td className="px-3 py-2 font-medium text-slate-900 truncate max-w-[150px]">{row.name || '—'}</td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-700">{row.phone || '—'}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{row.groupName || '—'}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{row.platform || '—'}</td>
                      <td className="px-3 py-2 text-xs text-slate-500">{row.boss || '—'}</td>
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

            {/* Import Button */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                {t('customers.excel_import.upsert_note')}
              </p>
              <Button
                onClick={handleImport}
                disabled={validCount === 0}
                className="gap-2 bg-green-600 hover:bg-green-700 shadow-lg shadow-green-200 px-6"
              >
                <Upload className="w-4 h-4" />
                {t('customers.excel_import.import_btn', { count: validCount })}
              </Button>
            </div>
          </>
        )}

        {/* ── IMPORTING PHASE ──────────────────────────────── */}
        {phase === 'importing' && (
          <div className="py-16 text-center">
            <Loader2 className="w-12 h-12 text-blue-500 mx-auto animate-spin mb-4" />
            <p className="font-bold text-slate-900">{t('inventory.excel_import.importing')}</p>
            <p className="text-sm text-slate-500 mt-1">{t('customers.excel_import.importing_desc')}</p>
          </div>
        )}

        {/* ── RESULT PHASE ─────────────────────────────────── */}
        {phase === 'result' && result && (
          <CustomerImportResult result={result} onReset={reset} onClose={handleClose} />
        )}
      </div>
    </Modal>
  );
};

export default CustomerExcelImport;
