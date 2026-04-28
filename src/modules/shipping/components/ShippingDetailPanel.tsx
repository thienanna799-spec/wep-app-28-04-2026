/**
 * ShippingDetailPanel — Full detail view for a shipping order
 *
 * Replaces Google Maps iframe with Leaflet/OpenStreetMap.
 * Integrates: DeliveryMap, DeliveryTimeline, DriverInfoCard, ProofOfDelivery
 */
import React from 'react';
import {
  Truck, QrCode, Users, MapPin, AlertCircle, Clock,
  CheckCircle2, Package, Phone, User, XCircle
} from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Badge from '../../../components/ui/Badge';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { ShippingOrder, DeliveryLog } from '../types';
import { formatDateTime } from '../../../utils/format';
import DeliveryMap from './DeliveryMap';
import DeliveryTimeline from './DeliveryTimeline';
import DriverInfoCard from './DriverInfoCard';
import ProofOfDelivery from './ProofOfDelivery';

interface ShippingDetailPanelProps {
  detail: (ShippingOrder & { items: any[], deliveryLogs: DeliveryLog[], gpsLogs?: any[], driver?: any }) | null;
  detailLoading: boolean;
  onClose: () => void;
  scanCode: string;
  setScanCode: (v: string) => void;
  scanLoading: boolean;
  scanError: string | null;
  onScanRoll: () => void;
  assignData: { driverId: string; driverName: string; vehicle: string; deadline: string };
  setAssignData: (v: any) => void;
  onAssignDriver: () => void;
  onStatusChange: (action: string) => void;
  getStatusColor: (s: string) => string;
  getStatusLabel: (s: string) => string;
}

const ShippingDetailPanel: React.FC<ShippingDetailPanelProps> = ({
  detail, detailLoading, onClose,
  scanCode, setScanCode, scanLoading, scanError, onScanRoll,
  assignData, setAssignData, onAssignDriver, onStatusChange,
  getStatusColor, getStatusLabel
}) => {
  if (detailLoading || !detail) {
    return <div className="flex-1 flex items-center justify-center"><LoadingSpinner /></div>;
  }

  const isTracking = ['da_ban_giao_tai_xe', 'da_ban_giao', 'dang_giao', 'giao_thanh_cong', 'giao_that_bai'].includes(detail.status);

  return (
    <>
      {/* Header */}
      <div className="p-6 border-b border-slate-100 bg-white shrink-0">
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h3 className="text-2xl font-black text-slate-900">{detail.code}</h3>
              <Badge variant={detail.status.includes('thanh_cong') ? 'green' : 'blue'}>{getStatusLabel(detail.status)}</Badge>
            </div>
            <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
              <span className="text-slate-400">Đơn hàng:</span> <span className="font-bold text-slate-700">#{detail.orderId}</span>
            </p>
          </div>
          <Button variant="secondary" onClick={onClose}>Đóng Panel</Button>
        </div>

        {/* Customer Info */}
        <div className="flex gap-6 p-4 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-start gap-3 flex-1">
            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0"><User className="w-5 h-5" /></div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Khách hàng</p>
              <p className="font-bold text-sm text-slate-900">{detail.customerName}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1"><Phone className="w-3 h-3"/> {detail.customerPhone}</p>
            </div>
          </div>
          <div className="w-px bg-slate-200 shrink-0" />
          <div className="flex items-start gap-3 flex-1">
            <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shrink-0"><MapPin className="w-5 h-5" /></div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Địa chỉ giao hàng</p>
              <p className="font-medium text-sm text-slate-900 line-clamp-2">{detail.customerAddress}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Scrollable */}
      <div className="flex-1 overflow-y-auto bg-slate-50/50 p-6 space-y-6 custom-scrollbar">
        
        {/* 1. XUẤT KHO PANEL (if waiting/preparing) */}
        {['cho_xuat_kho', 'dang_chuan_bi'].includes(detail.status) && (
          <div className="space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-indigo-100 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
              <h4 className="font-bold text-lg text-slate-900 flex items-center gap-2 mb-4">
                <QrCode className="text-indigo-500" /> Soạn hàng & Xuất kho
              </h4>
              
              <div className="flex items-center gap-6 mb-6 p-4 bg-indigo-50/50 rounded-xl">
                <div className="flex-1">
                  <div className="flex justify-between text-sm font-bold mb-2">
                    <span className="text-slate-600">Tiến độ xuất kho</span>
                    <span className="text-indigo-600">{detail.totalQuantity} / {detail.totalRolls} cuộn</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${(detail.totalQuantity / detail.totalRolls) * 100}%` }} />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mb-4">
                <Input autoFocus placeholder="Quét mã QR cuộn thành phẩm..." value={scanCode} onChange={(e: any) => setScanCode(e.target.value)} onKeyDown={(e: any) => e.key === 'Enter' && onScanRoll()} className={`flex-1 h-12 text-lg ${scanError ? 'border-red-500 focus:ring-red-500' : ''}`} />
                <Button onClick={onScanRoll} disabled={scanLoading || !scanCode} className="h-12 px-8 bg-indigo-600 hover:bg-indigo-700">
                  {scanLoading ? <LoadingSpinner size="sm" /> : 'Xác nhận'}
                </Button>
              </div>
              {scanError && <p className="text-sm text-red-600 font-bold mb-4 flex items-center gap-1"><AlertCircle className="w-4 h-4"/>{scanError}</p>}

              {/* Scanned Items List */}
              {detail.items && detail.items.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase mb-3">Cuộn đã xuất ({detail.items.length})</p>
                  <div className="grid grid-cols-2 gap-3">
                    {detail.items.map((item: any) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl text-sm shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-green-100 text-green-600 flex items-center justify-center"><CheckCircle2 className="w-4 h-4"/></div>
                          <div>
                            <p className="font-bold text-slate-900">{item.qrCode}</p>
                            <p className="text-[10px] text-slate-500">{item.productName}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. GÁN TÀI XẾ PANEL */}
        {detail.status === 'da_xuat_kho' && (
          <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
            <h4 className="font-bold text-lg text-slate-900 flex items-center gap-2 mb-6">
              <Users className="text-blue-500" /> Điều phối tài xế & Phương tiện
            </h4>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Tài xế</label>
                <input className="w-full h-11 px-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500/20" value={assignData.driverName} onChange={(e) => setAssignData({...assignData, driverName: e.target.value})} placeholder="Tên tài xế" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Biển số xe</label>
                <Input value={assignData.vehicle} onChange={(e: any) => setAssignData({...assignData, vehicle: e.target.value})} className="h-11 bg-slate-50" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Deadline giao hàng dự kiến</label>
                <Input type="datetime-local" value={assignData.deadline} onChange={(e: any) => setAssignData({...assignData, deadline: e.target.value})} className="h-11 bg-slate-50" />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button onClick={onAssignDriver} disabled={!assignData.deadline} className="bg-blue-600 hover:bg-blue-700 px-8">Xác nhận điều phối</Button>
            </div>
          </div>
        )}

        {/* 3. TRACKING — Leaflet Map + Timeline + Driver + Proof */}
        {isTracking && (
          <>
            {/* Map + Driver Info side by side */}
            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
              {/* Map */}
              <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col" style={{ minHeight: 400 }}>
                <div className="p-3 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-500" /> Bản đồ giao hàng — Leaflet
                  </h4>
                </div>
                <div className="flex-1 relative">
                  <DeliveryMap
                    deliveryLogs={detail.deliveryLogs || []}
                    gpsLogs={(detail as any).gpsLogs || []}
                    driverName={detail.assignedDriverName || undefined}
                    vehiclePlate={detail.assignedVehicle || undefined}
                    className="absolute inset-0"
                  />
                </div>
              </div>

              {/* Driver + Actions */}
              <div className="xl:col-span-2 space-y-4">
                <DriverInfoCard
                  driver={(detail as any).driver || (detail.assignedDriverName ? {
                    name: detail.assignedDriverName,
                    phone: '',
                    code: '',
                    status: 'delivering',
                  } : null)}
                  vehicle={detail.assignedVehicle || undefined}
                  deliveryDeadline={detail.deliveryDeadline ? String(detail.deliveryDeadline) : undefined}
                />

                {/* Action buttons */}
                {['da_ban_giao_tai_xe', 'da_ban_giao', 'dang_giao'].includes(detail.status) && (
                  <div className="space-y-2">
                    {detail.status !== 'dang_giao' && (
                      <Button onClick={() => onStatusChange('Bắt đầu giao hàng')} className="w-full bg-orange-500 hover:bg-orange-600 gap-1.5">
                        <Truck className="w-4 h-4" /> Bắt đầu giao hàng
                      </Button>
                    )}
                    {detail.status === 'dang_giao' && (
                      <>
                        <Button onClick={() => onStatusChange('Giao hàng thành công')} className="w-full bg-green-600 hover:bg-green-700 gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Giao thành công
                        </Button>
                        <Button onClick={() => onStatusChange('Giao hàng thất bại')} variant="secondary" className="w-full bg-red-50 text-red-600 border-red-200 hover:bg-red-100 gap-1.5">
                          <XCircle className="w-4 h-4" /> Giao thất bại
                        </Button>
                      </>
                    )}
                  </div>
                )}

                {/* Completed */}
                {detail.status === 'giao_thanh_cong' && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                    <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-1" />
                    <p className="font-bold text-green-800 text-sm">Giao hàng thành công!</p>
                    {detail.deliveredAt && <p className="text-[10px] text-green-600 mt-1">{formatDateTime(detail.deliveredAt)}</p>}
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Timeline */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <DeliveryTimeline
                status={detail.status}
                deliveryLogs={detail.deliveryLogs || []}
                createdAt={detail.createdAt as any}
                shippedAt={detail.shippedAt as any}
                deliveredAt={detail.deliveredAt as any}
                failedAt={detail.failedAt as any}
                failReason={detail.failReason || undefined}
              />
            </div>

            {/* Proof of Delivery */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <ProofOfDelivery
                deliveryLogs={detail.deliveryLogs || []}
                deliveredAt={detail.deliveredAt as any}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default ShippingDetailPanel;
