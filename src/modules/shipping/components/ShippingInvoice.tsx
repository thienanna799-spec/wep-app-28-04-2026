/**
 * ShippingInvoice — Reuses order invoice layout but without price columns.
 * Shows: product name, specification, quantity, unit, note
 */
import React, { useState, useEffect } from 'react';
import { FileText, Download, Printer, ExternalLink, Loader2, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { invoiceService, InvoiceData } from '../../orders/services/invoice.service';

interface ShippingInvoiceProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  orderCode: string;
}

const ShippingInvoice: React.FC<ShippingInvoiceProps> = ({ isOpen, onClose, orderId, orderCode }) => {
  const [data, setData] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);

  useEffect(() => {
    if (isOpen && orderId) {
      setLoading(true);
      invoiceService.getData(orderId)
        .then(setData)
        .catch(err => console.error('Failed to load invoice:', err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, orderId]);

  const buildPrintHTML = () => {
    if (!data) return '';
    const itemRows = data.items.length > 0
      ? data.items.map((item, idx) => `
        <tr${idx % 2 !== 0 ? ' style="background:#f0f4fa"' : ''}>
          <td>${item.no}</td>
          <td style="text-align:left;font-family:'Courier New',monospace;color:#047857;font-weight:700">${(item as any).sku || '—'}</td>
          <td class="product-name" style="text-align:left">${item.productName}</td>
          <td style="font-weight:700">${item.quantity}</td>
          <td>${item.unit}</td>
          <td style="text-align:left">${item.note || ''}</td>
        </tr>`).join('')
      : '<tr><td colspan="6" style="padding:20px;text-align:center;color:#8a8aa0;font-style:italic">Không có sản phẩm</td></tr>';

    const notesHTML = data.notes ? `
      <div class="notes-section">
        <div class="notes-label">Ghi chú:</div>
        <div>${data.notes}</div>
      </div>` : '';

    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Phiếu giao hàng - ${orderCode}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --brand-primary: #4a6fa5;
      --brand-dark: #2c3e6b;
      --brand-light: #b8cce4;
      --brand-bg: #e8eef6;
      --text-primary: #1a1a2e;
      --text-secondary: #4a4a6a;
      --text-muted: #8a8aa0;
      --border-color: #c5d3e8;
      --row-alt: #f0f4fa;
    }

    body {
      font-family: 'Segoe UI', 'Roboto', 'Arial', sans-serif;
      color: var(--text-primary);
      background: #fff;
      line-height: 1.5;
      font-size: 13px;
    }

    .invoice-page {
      width: 297mm;
      min-height: 210mm;
      margin: 0 auto;
      padding: 5mm 15mm 5mm;
      background: #fff;
      position: relative;
      display: flex;
      flex-direction: column;
    }

    .invoice-page::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 5px;
      background: linear-gradient(90deg, var(--brand-dark), var(--brand-primary));
    }

    .invoice-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 4mm;
    }

    .invoice-title {
      font-size: 24px;
      font-weight: 800;
      color: var(--brand-dark);
      letter-spacing: 1px;
      text-transform: uppercase;
    }

    .invoice-meta { text-align: right; }
    .invoice-meta-row {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-bottom: 4px;
      font-size: 12px;
    }
    .invoice-meta-label {
      color: var(--brand-primary);
      font-weight: 700;
      min-width: 50px;
    }
    .invoice-meta-value {
      color: var(--text-primary);
      font-weight: 600;
      border-bottom: 1.5px solid var(--border-color);
      min-width: 140px;
      padding-bottom: 2px;
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12mm;
      margin-bottom: 5mm;
    }
    .company-info {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .company-logo {
      width: 350px;
      height: 120px;
      object-fit: contain;
      object-position: left center;
      margin-left: 90px;
    }
    .customer-info { flex: 0 0 45%; }
    .customer-header {
      background: var(--brand-bg);
      color: var(--brand-dark);
      font-weight: 700;
      font-size: 12px;
      padding: 5px 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-left: 3px solid var(--brand-primary);
      margin-bottom: 6px;
    }
    .customer-row {
      display: flex;
      margin-bottom: 3px;
      font-size: 12px;
      border-bottom: 1px solid #e8ecf2;
      padding: 3px 0;
    }
    .customer-label {
      color: var(--text-secondary);
      font-weight: 600;
      min-width: 80px;
    }
    .customer-value {
      color: var(--text-primary);
      font-weight: 500;
      flex: 1;
    }

    .products-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 4mm;
      font-size: 12px;
    }
    .products-table thead th {
      background: var(--brand-bg);
      color: var(--brand-dark);
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 8px 10px;
      border: 1px solid var(--border-color);
      text-align: center;
    }
    .products-table thead th:nth-child(2) { text-align: left; }
    .products-table tbody td {
      padding: 7px 10px;
      border: 1px solid var(--border-color);
      text-align: center;
      vertical-align: middle;
    }
    .products-table tbody td:nth-child(2) { text-align: left; }
    .products-table tbody td.product-name { font-weight: 600; color: var(--text-primary); }

    .notes-section {
      margin-bottom: 5mm;
      padding: 8px 12px;
      background: #fafbfd;
      border-left: 3px solid var(--brand-light);
      border-radius: 0 6px 6px 0;
      font-size: 11px;
      color: var(--text-secondary);
    }
    .notes-label { font-weight: 700; color: var(--text-primary); margin-bottom: 2px; }

    .signatures {
      display: flex;
      justify-content: space-between;
      margin-top: 4mm;
    }
    .signature-box {
      text-align: center;
      width: 30%;
      margin-bottom: 20mm;
    }
    .signature-title {
      font-weight: 700;
      color: var(--brand-dark);
      font-size: 12px;
      margin-bottom: 2px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .signature-line {
      font-size: 10px;
      color: var(--text-muted);
      font-style: italic;
    }

    .invoice-footer {
      text-align: center;
      padding-top: 6mm;
      border-top: 2px solid var(--brand-bg);
      font-size: 9px;
      color: var(--text-muted);
      margin-top: auto;
    }
    .invoice-footer strong { color: var(--brand-primary); }

    @media print {
      body {
        background: #fff;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        margin: 0;
      }
      .invoice-page {
        margin: 0;
        padding: 5mm 15mm 20mm;
        width: 100%;
        min-height: 100vh;
        page-break-inside: avoid;
      }
      .invoice-footer {
        position: fixed;
        bottom: 0; left: 15mm; right: 15mm;
        padding-bottom: 5mm;
        background: white;
      }
      @page {
        size: A4 landscape;
        margin: 0;
      }
    }
  </style>
</head>
<body>
  <div class="invoice-page">
    <!-- Header -->
    <div class="invoice-header">
      <div class="invoice-title">PHIẾU GIAO HÀNG</div>
      <div class="invoice-meta">
        <div class="invoice-meta-row">
          <span class="invoice-meta-label">Ngày</span>
          <span class="invoice-meta-value">${data.invoiceDate}</span>
        </div>
        <div class="invoice-meta-row">
          <span class="invoice-meta-label">Mã đơn</span>
          <span class="invoice-meta-value">${orderCode}</span>
        </div>
      </div>
    </div>

    <!-- Company + Customer -->
    <div class="info-row">
      <div class="company-info">
        <img src="https://lh3.googleusercontent.com/d/1z8H8EFylPDsYjmuZvG8F8REP5dzOgcKw" alt="GEP Logo" class="company-logo" onerror="this.style.display='none'" />
      </div>
      <div class="customer-info">
        <div class="customer-header">Khách hàng</div>
        <div class="customer-row">
          <span class="customer-label">Tên</span>
          <span class="customer-value">${data.customerName}</span>
        </div>
        <div class="customer-row">
          <span class="customer-label">Địa chỉ</span>
          <span class="customer-value">${data.customerAddress}</span>
        </div>
        <div class="customer-row">
          <span class="customer-label">SĐT</span>
          <span class="customer-value">${data.customerPhone}</span>
        </div>
      </div>
    </div>

    <!-- Products Table -->
    <table class="products-table">
      <thead>
        <tr>
          <th style="width:50px">STT</th>
          <th>SKU</th>
          <th>Sản phẩm</th>
          <th style="width:80px">Số lượng</th>
          <th style="width:70px">ĐVT</th>
          <th style="width:150px">Ghi chú</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    ${notesHTML}

    <!-- Signatures -->
    <div class="signatures">
      <div class="signature-box">
        <div class="signature-title">Người giao</div>
        <div class="signature-line">Ký, ghi rõ họ tên</div>
      </div>
      <div class="signature-box">
        <div class="signature-title">Người nhận</div>
        <div class="signature-line">Ký, ghi rõ họ tên</div>
      </div>
      <div class="signature-box">
        <div class="signature-title">Tài xế</div>
        <div class="signature-line">Ký, ghi rõ họ tên</div>
      </div>
    </div>

    <!-- Footer -->
    <div class="invoice-footer">
      <strong>GEP Eco-Friendly Packaging</strong> · 275 Nguyễn Trãi, Thanh Xuân, Hà Nội · Tel: 08484847777
    </div>
  </div>
</body>
</html>`;
  };

  const handlePrint = () => {
    const html = buildPrintHTML();
    if (!html) return;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.addEventListener('load', () => {
      setTimeout(() => w.print(), 400);
    });
  };

  const handleDownload = async () => {
    setDownloadLoading(true);
    try { await invoiceService.downloadPDF(orderId, orderCode); }
    catch { alert('Lỗi tải PDF'); }
    finally { setDownloadLoading(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Phiếu giao hàng" size="lg"
      footer={
        <div className="flex flex-wrap gap-2 w-full">
          <Button variant="secondary" onClick={handlePrint} className="gap-1.5"><Printer className="w-4 h-4" />In</Button>
          <Button onClick={handleDownload} disabled={downloadLoading} className="gap-1.5 bg-blue-600">
            {downloadLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}Tải PDF
          </Button>
          <div className="flex-1" />
          <Button variant="secondary" onClick={onClose}>Đóng</Button>
        </div>
      }>
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-blue-500 animate-spin" /></div>
      ) : data ? (
        <div id="shipping-invoice-content" className="space-y-4">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-100 pb-4">
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">PHIẾU GIAO HÀNG</h3>
              <p className="text-xs text-slate-400 font-mono mt-1">{data.invoiceNumber}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-xs text-slate-500"><span className="font-bold text-slate-400">Ngày:</span> {data.invoiceDate}</p>
              <p className="text-xs text-slate-500"><span className="font-bold text-slate-400">Mã đơn:</span> {orderCode}</p>
            </div>
          </div>

          {/* Company + Customer */}
          <div className="flex justify-between items-start gap-6">
            <div className="flex items-center pl-16 w-[55%]">
              <img src="https://lh3.googleusercontent.com/d/1z8H8EFylPDsYjmuZvG8F8REP5dzOgcKw" alt="GEP" className="w-full h-32 object-contain object-left" onError={(e: any) => { e.target.style.display = 'none'; }} />
            </div>
            <div className="w-[45%] bg-slate-50 rounded-xl p-4 border border-slate-100">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Khách hàng</p>
              <p className="text-sm font-bold text-slate-900">{data.customerName}</p>
              <p className="text-xs text-slate-500 mt-1">{data.customerAddress}</p>
              <p className="text-xs text-slate-500 font-mono">{data.customerPhone}</p>
            </div>
          </div>

          {/* Products Table — NO PRICE COLUMNS */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-100 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-3 py-2.5 text-center w-10">STT</th>
                  <th className="px-3 py-2.5">SKU</th>
                  <th className="px-3 py-2.5">Sản phẩm</th>
                  <th className="px-3 py-2.5 text-center w-20">Số lượng</th>
                  <th className="px-3 py-2.5 text-center w-16">ĐVT</th>
                  <th className="px-3 py-2.5">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.length > 0 ? (
                  data.items.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                      <td className="px-3 py-2 text-center text-xs text-slate-400">{item.no}</td>
                      <td className="px-3 py-2 text-xs font-mono text-emerald-700 font-bold">{(item as any).sku || '—'}</td>
                      <td className="px-3 py-2 text-sm font-semibold text-slate-800">{item.productName}</td>
                      <td className="px-3 py-2 text-center text-sm font-bold text-slate-900">{item.quantity}</td>
                      <td className="px-3 py-2 text-center text-xs text-slate-500">{item.unit}</td>
                      <td className="px-3 py-2 text-xs text-slate-400">{item.note || ''}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400 italic">Không có sản phẩm</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Notes */}
          {data.notes && (
            <div className="bg-amber-50 border border-amber-100 rounded-lg px-4 py-3">
              <p className="text-xs font-bold text-amber-600 uppercase mb-1">Ghi chú</p>
              <p className="text-sm text-amber-800">{data.notes}</p>
            </div>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-200">
            {['NGƯỜI GIAO', 'NGƯỜI NHẬN', 'TÀI XẾ'].map((label) => (
              <div key={label} className="text-center space-y-12">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</p>
                <p className="text-[10px] text-slate-400 italic">Ký, ghi rõ họ tên</p>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="text-center text-[10px] text-slate-400 border-t border-slate-100 pt-3">
            GEP Eco-Friendly Packaging · 275 Nguyễn Trãi, Thanh Xuân, Hà Nội · Tel: 08484847777
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-sm text-slate-400 italic">Không tải được dữ liệu</div>
      )}
    </Modal>
  );
};

export default ShippingInvoice;
