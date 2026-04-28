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

  const handlePrint = () => {
    const el = document.getElementById('shipping-invoice-content');
    if (!el) return;
    const w = window.open('', '_blank', 'width=800,height=900');
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head><title>Phiếu giao hàng - ${orderCode}</title>
<style>body{font-family:Arial,sans-serif;margin:20px;color:#333}
table{width:100%;border-collapse:collapse;margin:20px 0}
th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:13px}
th{background:#f5f5f5;font-weight:bold;text-transform:uppercase;font-size:11px}
.header{display:flex;justify-content:space-between;border-bottom:2px solid #333;padding-bottom:15px;margin-bottom:20px}
.logo{font-size:28px;font-weight:900;color:#1e3a5f}
.customer{background:#f9f9f9;padding:15px;border-radius:8px;margin:15px 0}
.signatures{display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;margin-top:40px;text-align:center}
.sig-box{padding:20px 10px;border-top:1px solid #ccc}
.sig-label{font-weight:bold;font-size:11px;text-transform:uppercase;letter-spacing:1px}
.sig-sub{font-size:10px;color:#999;font-style:italic;margin-top:4px}
.footer{text-align:center;font-size:10px;color:#999;margin-top:30px;border-top:1px solid #eee;padding-top:10px}
@media print{body{margin:0}}</style></head><body>
${el.innerHTML}
<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>
</body></html>`);
    w.document.close();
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
                      <td className="px-3 py-2 text-sm font-semibold text-slate-800">{item.productName}</td>
                      <td className="px-3 py-2 text-center text-sm font-bold text-slate-900">{item.quantity}</td>
                      <td className="px-3 py-2 text-center text-xs text-slate-500">{item.unit}</td>
                      <td className="px-3 py-2 text-xs text-slate-400">{item.note || ''}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400 italic">Không có sản phẩm</td></tr>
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
