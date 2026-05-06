/**
 * PickingSlipPreview — Modal previewing a picking slip for warehouse staff.
 * Shows SUB-SKU for internal warehouse staff to pick correct items.
 * Uses the same layout as ShippingInvoice for print consistency.
 */
import React, { useState, useEffect } from 'react';
import {
  Download, Printer, ExternalLink, Loader2,
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import api from '../../../services/api';

interface PickingSlipItem {
  no: number;
  productName: string;
  subSku: string;
  sku: string;
  pcs: number;
  quantity: number;
  unit: string;
  note?: string;
}

interface PickingSlipData {
  pickingSlipNumber: string;
  orderCode: string;
  slipDate: string;
  customerName: string;
  customerAddress: string;
  customerPhone: string;
  statusLabel: string;
  items: PickingSlipItem[];
  totalItems: number;
  totalQuantity: number;
  notes?: string;
}

interface PickingSlipPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  shippingId: string;
  shippingCode: string;
}

const PickingSlipPreview: React.FC<PickingSlipPreviewProps> = ({
  isOpen, onClose, shippingId, shippingCode,
}) => {
  const [data, setData] = useState<PickingSlipData | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloadLoading, setDownloadLoading] = useState(false);

  useEffect(() => {
    if (isOpen && shippingId) {
      setLoading(true);

      // Try shipping picking-slip API first, fallback to building from order data
      api.get<PickingSlipData>(`/shipping/${shippingId}/picking-slip/data`)
        .then(setData)
        .catch(() => {
          // Fallback: shippingId might actually be an orderId
          // Fetch order data directly and build picking slip from it
          api.get<any>(`/orders/${shippingId}`)
            .then(order => {
              const items: PickingSlipItem[] = (order.items || []).map((item: any, idx: number) => ({
                no: idx + 1,
                productName: item.productName || '',
                subSku: item.subSku || '',
                sku: item.sku || '',
                pcs: 1,
                quantity: item.quantity || 0,
                unit: item.unit || 'cuộn',
                note: item.note || '',
              }));
              setData({
                pickingSlipNumber: `PK-${order.code}`,
                orderCode: order.code,
                slipDate: new Date().toLocaleDateString('vi-VN'),
                customerName: order.customerName || '',
                customerAddress: order.customerAddress || '',
                customerPhone: order.customerPhone || '',
                statusLabel: order.status || '',
                items,
                totalItems: items.length,
                totalQuantity: items.reduce((s: number, i: PickingSlipItem) => s + i.quantity, 0),
                notes: order.note || '',
              });
            })
            .catch(err => console.error('Failed to load picking slip:', err));
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, shippingId]);

  const buildPrintHTML = () => {
    if (!data) return '';
    const itemRows = data.items.length > 0
      ? data.items.map((item, idx) => `
        <tr${idx % 2 !== 0 ? ' style="background:#f0f4fa"' : ''}>
          <td>${item.no}</td>
          <td style="text-align:left;font-family:'Courier New',monospace;color:#1e40af;font-weight:700">${item.subSku || '—'}</td>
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
  <title>Phiếu lấy hàng - ${data.orderCode}</title>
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
      background: linear-gradient(90deg, #065f46, #047857);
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
      color: #065f46;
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
      color: #047857;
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
      background: #ecfdf5;
      color: #065f46;
      font-weight: 700;
      font-size: 12px;
      padding: 5px 12px;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-left: 3px solid #047857;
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
      background: #ecfdf5;
      color: #065f46;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 8px 10px;
      border: 1px solid #a7f3d0;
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
      color: #065f46;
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
      border-top: 2px solid #ecfdf5;
      font-size: 9px;
      color: var(--text-muted);
      margin-top: auto;
    }
    .invoice-footer strong { color: #047857; }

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
      <div class="invoice-title">PHIẾU LẤY HÀNG</div>
      <div class="invoice-meta">
        <div class="invoice-meta-row">
          <span class="invoice-meta-label">Ngày</span>
          <span class="invoice-meta-value">${data.slipDate}</span>
        </div>
        <div class="invoice-meta-row">
          <span class="invoice-meta-label">Mã đơn</span>
          <span class="invoice-meta-value">${data.orderCode}</span>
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
          <th>SUB-SKU</th>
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
        <div class="signature-title">Người lấy hàng</div>
        <div class="signature-line">Ký, ghi rõ họ tên</div>
      </div>
      <div class="signature-box">
        <div class="signature-title">Thủ kho</div>
        <div class="signature-line">Ký, ghi rõ họ tên</div>
      </div>
      <div class="signature-box">
        <div class="signature-title">Quản lý</div>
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

  const handleDownloadPDF = async () => {
    setDownloadLoading(true);
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/shipping/${shippingId}/picking-slip/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Failed to download');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Phieu_lay_hang_${data?.orderCode || shippingCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: print from browser
      handlePrint();
    } finally {
      setDownloadLoading(false);
    }
  };

  const handleOpenPreview = () => {
    const html = buildPrintHTML();
    if (!html) return;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(html);
    w.document.close();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Phiếu lấy hàng"
      size="lg"
      footer={
        <div className="flex flex-wrap gap-2 w-full">
          <Button
            variant="secondary"
            onClick={handleOpenPreview}
            className="gap-1.5 border-slate-200"
          >
            <ExternalLink className="w-4 h-4" />
            Xem HTML
          </Button>
          <Button
            variant="secondary"
            onClick={handlePrint}
            className="gap-1.5 border-slate-200"
          >
            <Printer className="w-4 h-4" />
            In
          </Button>
          <Button
            onClick={handleDownloadPDF}
            disabled={downloadLoading}
            className="gap-1.5 bg-emerald-600 shadow-md shadow-emerald-100"
          >
            {downloadLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Tải PDF
          </Button>
          <div className="flex-1" />
          <Button variant="secondary" onClick={onClose}>
            Đóng
          </Button>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 text-emerald-500 animate-spin" /></div>
      ) : data ? (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-emerald-100 pb-4">
            <div>
              <h3 className="text-xl font-black text-emerald-800 tracking-tight">PHIẾU LẤY HÀNG</h3>
              <p className="text-xs text-slate-400 font-mono mt-1">{data.pickingSlipNumber}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-xs text-slate-500"><span className="font-bold text-emerald-600">Ngày:</span> {data.slipDate}</p>
              <p className="text-xs text-slate-500"><span className="font-bold text-emerald-600">Mã đơn:</span> {data.orderCode}</p>
            </div>
          </div>

          {/* Company + Customer */}
          <div className="flex justify-between items-start gap-6">
            <div className="flex items-center pl-16 w-[55%]">
              <img src="https://lh3.googleusercontent.com/d/1z8H8EFylPDsYjmuZvG8F8REP5dzOgcKw" alt="GEP" className="w-full h-32 object-contain object-left" onError={(e: any) => { e.target.style.display = 'none'; }} />
            </div>
            <div className="w-[45%] bg-emerald-50 rounded-xl p-4 border border-emerald-100">
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-2">Khách hàng</p>
              <p className="text-sm font-bold text-slate-900">{data.customerName}</p>
              <p className="text-xs text-slate-500 mt-1">{data.customerAddress}</p>
              <p className="text-xs text-slate-500 font-mono">{data.customerPhone}</p>
            </div>
          </div>

          {/* Products Table with SUB-SKU */}
          <div className="overflow-hidden rounded-xl border border-emerald-200">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-emerald-50 text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                  <th className="px-3 py-2.5 text-center w-10">STT</th>
                  <th className="px-3 py-2.5">SUB-SKU</th>
                  <th className="px-3 py-2.5">Sản phẩm</th>
                  <th className="px-3 py-2.5 text-center w-20">Số lượng</th>
                  <th className="px-3 py-2.5 text-center w-16">ĐVT</th>
                  <th className="px-3 py-2.5">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-100">
                {data.items.length > 0 ? (
                  data.items.map((item, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-emerald-50/30'}>
                      <td className="px-3 py-2 text-center text-xs text-slate-400">{item.no}</td>
                      <td className="px-3 py-2 text-xs font-mono text-blue-700 font-bold">{item.subSku || '—'}</td>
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
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-emerald-200">
            {['NGƯỜI LẤY HÀNG', 'THỦ KHO', 'QUẢN LÝ'].map((label) => (
              <div key={label} className="text-center space-y-12">
                <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">{label}</p>
                <p className="text-[10px] text-slate-400 italic">Ký, ghi rõ họ tên</p>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="text-center text-[10px] text-slate-400 border-t border-emerald-100 pt-3">
            GEP Eco-Friendly Packaging · 275 Nguyễn Trãi, Thanh Xuân, Hà Nội · Tel: 08484847777
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-sm text-slate-400 italic">
          Không tải được dữ liệu phiếu lấy hàng
        </div>
      )}
    </Modal>
  );
};

export default PickingSlipPreview;
