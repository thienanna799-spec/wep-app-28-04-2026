import React, { useState, useEffect } from 'react';
import { Clock, User, MapPin, Phone, FileText, CheckCircle2, Camera, X } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import { Order, OrderItem, OrderLog, OrderStatus, OrderPriority } from '../../../types/order.types';
import { formatDate, formatDateTime, formatCurrency } from '../../../utils/format';
import api from '../../../services/api';

interface DeliveryProof {
  id: string;
  fileType: string;
  fileName: string;
  fileUrl: string;
  uploadedBy: string;
  createdAt: string;
}

interface OrderDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  items: OrderItem[];
  logs: OrderLog[];
  isAdmin: boolean;
  onApprove: () => void;
  onReject: () => void;
  onCancel: () => void;
  onInvoice: () => void;
}

export const getStatusBadge = (status: OrderStatus) => {
  switch (status) {
    case 'nhap': return <Badge variant="gray">Nháp</Badge>;
    case 'cho_duyet': return <Badge variant="yellow">Chờ duyệt</Badge>;
    case 'da_duyet': return <Badge variant="green">Đã duyệt</Badge>;
    case 'tu_choi': return <Badge variant="red">Từ chối</Badge>;
    case 'dang_chuan_bi': return <Badge variant="blue">Chuẩn bị hàng</Badge>;
    case 'cho_xuat_kho': return <Badge variant="blue">Chờ xuất kho</Badge>;
    case 'dang_giao': return <Badge variant="orange">Đang giao</Badge>;
    case 'hoan_thanh': return <Badge variant="green" className="bg-green-600 text-white">Hoàn thành</Badge>;
    case 'huy': return <Badge variant="red" className="bg-red-600 text-white">Đã hủy</Badge>;
    default: return <Badge variant="gray">{status}</Badge>;
  }
};

export const getPriorityBadge = (priority: OrderPriority) => {
  switch (priority) {
    case 'thap': return <Badge variant="gray" className="bg-slate-100 text-slate-500 border-none">Thấp</Badge>;
    case 'trung_binh': return <Badge variant="blue" className="bg-blue-50 text-blue-500 border-none">Trung bình</Badge>;
    case 'cao': return <Badge variant="orange" className="bg-orange-50 text-orange-500 border-none font-bold italic">Cao</Badge>;
    case 'khan_cap': return <Badge variant="red" className="bg-rose-100 text-rose-600 border-none font-black animate-pulse">Khẩn cấp</Badge>;
    default: return <Badge variant="gray">{priority}</Badge>;
  }
};

const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  isOpen, onClose, order, items, logs, isAdmin,
  onApprove, onReject, onCancel, onInvoice
}) => {
  const [proofs, setProofs] = useState<DeliveryProof[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && order) {
      api.get<DeliveryProof[]>(`/orders/${order.id}/delivery-proofs`)
        .then(setProofs)
        .catch(() => setProofs([]));
    } else {
      setProofs([]);
    }
  }, [isOpen, order?.id]);

  if (!order) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Chi tiết đơn hàng: #${order.code}`}
      size="lg"
      footer={
        <div className="flex justify-between w-full">
          <div className="flex gap-2">
            {isAdmin && order.status === 'cho_duyet' && (
              <>
                <Button variant="secondary" className="bg-red-50 text-red-600 border-red-200" onClick={onReject}>Từ chối đơn</Button>
                <Button className="bg-green-600 shadow-md shadow-green-100" onClick={onApprove}>Duyệt đơn hàng</Button>
              </>
            )}
            {order.status !== 'hoan_thanh' && order.status !== 'huy' && (
              <Button variant="secondary" className="border-slate-200" onClick={onCancel}>Hủy đơn</Button>
            )}
            <Button variant="secondary" className="gap-1.5 border-blue-200 text-blue-700 bg-blue-50" onClick={onInvoice}>
              <FileText className="w-4 h-4" />Xuất hóa đơn
            </Button>
          </div>
          <Button variant="secondary" onClick={onClose}>Đóng</Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 max-h-[70vh] overflow-y-auto px-1 custom-scrollbar">
        {/* Order Info */}
        <div className="md:col-span-7 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
              <User className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Khách hàng</p>
                <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
              <Phone className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Liên hệ</p>
                <p className="text-sm font-bold text-slate-900">{order.customerPhone || 'N/A'}</p>
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3 col-span-2">
              <MapPin className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Địa chỉ giao hàng</p>
                <p className="text-sm font-bold text-slate-900">{order.customerAddress}</p>
              </div>
            </div>
          </div>

          {/* Payment Status */}
          <div className={`p-3 rounded-xl border flex items-center justify-between ${
            order.paymentStatus === 'da_thanh_toan'
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
          }`}>
            <div className="flex items-center gap-2">
              <CheckCircle2 className={`w-5 h-5 ${order.paymentStatus === 'da_thanh_toan' ? 'text-green-600' : 'text-red-400'}`} />
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Thanh toán</p>
                <p className={`text-sm font-bold ${order.paymentStatus === 'da_thanh_toan' ? 'text-green-700' : 'text-red-600'}`}>
                  {order.paymentStatus === 'da_thanh_toan' ? '✅ Đã thanh toán' : '⏳ Chưa thanh toán'}
                </p>
              </div>
            </div>
            {order.totalRevenue && (
              <p className="text-lg font-black text-slate-800">{formatCurrency(order.totalRevenue)}</p>
            )}
          </div>

          {/* Items Table */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase border-b border-slate-100 pb-2">Hàng hóa yêu cầu</h3>
            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 font-bold">
                  <tr>
                    <th className="px-4 py-2 opacity-50">Sản phẩm</th>
                    <th className="px-4 py-2 opacity-50 text-center">SL</th>
                    <th className="px-4 py-2 opacity-50 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {items.map(item => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold">{item.productName}</p>
                        <p className="text-[10px] text-slate-400 italic">{item.specification}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <p className="font-bold">{item.quantity}</p>
                        <p className="text-[10px] text-slate-400">{item.unit}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-indigo-600">
                        {formatCurrency(item.quantity * item.unitPrice)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-indigo-50/30">
                    <td colSpan={2} className="px-4 py-3 font-bold text-slate-900">TỔNG CỘNG</td>
                    <td className="px-4 py-3 text-right font-black text-indigo-600 text-lg">
                      {formatCurrency(items.reduce((acc, i) => acc + (i.quantity * i.unitPrice), 0))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            {order.note && (
              <div className="p-3 bg-amber-50 text-amber-800 rounded-lg text-xs leading-relaxed italic">
                <strong>Ghi chú:</strong> {order.note}
              </div>
            )}
          </div>

          {/* Delivery Proof Photos */}
          {proofs.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <Camera className="w-4 h-4 text-green-500" />
                <h3 className="text-xs font-bold text-slate-400 uppercase">Chứng từ giao hàng</h3>
                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> {proofs.length} file
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {proofs.map((proof) => (
                  <div
                    key={proof.id}
                    className="group relative rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer"
                    onClick={() => setPreviewUrl(proof.fileUrl)}
                  >
                    {proof.fileType === 'image' ? (
                      <img src={proof.fileUrl} alt={proof.fileName} className="w-full h-24 object-cover" />
                    ) : (
                      <video src={proof.fileUrl} className="w-full h-24 object-cover" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-1.5">
                      <p className="text-white text-[9px] font-bold truncate">{proof.uploadedBy} · {formatDateTime(proof.createdAt)}</p>
                    </div>
                    <div className="absolute top-1 left-1">
                      <span className={`px-1 py-0.5 text-[8px] font-bold rounded-full ${
                        proof.fileType === 'video' ? 'bg-purple-500 text-white' : 'bg-blue-500 text-white'
                      }`}>
                        {proof.fileType === 'video' ? '🎥' : '📷'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Timeline & Progress */}
        <div className="md:col-span-5 space-y-6">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase border-b border-slate-100 pb-2">Tiến độ & Lịch sử</h3>
            <div className="space-y-6 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
              {logs.map((log, idx) => (
                <div key={log.id} className="relative pl-10">
                  <div className={`absolute left-0 top-0.5 w-8 h-8 rounded-full border-2 border-white flex items-center justify-center shadow-sm z-10 ${idx === 0 ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-500'}`}>
                    {idx === 0 ? <Clock className="w-4 h-4" /> : <div className="w-2 h-2 rounded-full bg-slate-400" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{log.action}</p>
                    <div className="flex items-center gap-2 mt-0.5 opacity-60">
                      <User className="w-3 h-3" />
                      <span className="text-[10px] font-medium">{log.createdBy}</span>
                      <span className="text-[10px]">•</span>
                      <span className="text-[10px]">{formatDateTime(log.createdAt)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 bg-slate-900 rounded-2xl text-white space-y-4">
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Hạn chót giao hàng dự kiến</p>
              <p className="text-lg font-black">{order.deliveryDeadline ? formatDate(order.deliveryDeadline) : 'Chưa xác định'}</p>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-slate-800">
              <div>
                <p className="text-[10px] font-bold text-slate-500 uppercase">Người tạo đơn</p>
                <p className="text-sm font-bold">{order.createdByName || 'N/A'}</p>
              </div>
              {order.approvedByName && (
                <div className="text-right">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Đã duyệt bởi</p>
                  <p className="text-sm font-bold text-green-400">{order.approvedByName}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full-screen Preview */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <button
            className="absolute top-4 right-4 p-2 bg-white/20 rounded-full text-white hover:bg-white/40 transition-colors"
            onClick={() => setPreviewUrl(null)}
          >
            <X className="w-6 h-6" />
          </button>
          {previewUrl.startsWith('data:video') ? (
            <video src={previewUrl} controls autoPlay className="max-w-full max-h-[90vh] rounded-xl" onClick={(e) => e.stopPropagation()} />
          ) : (
            <img src={previewUrl} alt="Preview" className="max-w-full max-h-[90vh] rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          )}
        </div>
      )}
    </Modal>
  );
};

export default OrderDetailModal;
