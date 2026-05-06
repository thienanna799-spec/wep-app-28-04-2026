/**
 * Dispatch Center — Xuất kho & Giao hàng
 *
 * Full pipeline: da_duyet → dang_chuan_bi → cho_xuat_kho → dang_giao → hoan_thanh
 * Integrates: Leaflet map, delivery timeline, driver info, proof of delivery, shipping invoice
 */
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Truck, Search, Package, CheckCircle2, XCircle, Loader2,
  MapPin, Clock, PackageCheck, ClipboardList, FileText, X, Eye, PackageSearch, ArrowRight, Download
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useTranslation } from 'react-i18next';
import { UserProfile } from '../../types/user.types';
import api from '../../services/api';
import { useSocket } from '../../hooks/useSocket';
import { ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '../../services/orderFlowService';

// Sub-components
import DeliveryMap from './components/DeliveryMap';
import DeliveryTimeline from './components/DeliveryTimeline';
import DriverInfoCard from './components/DriverInfoCard';
import ProofOfDelivery from './components/ProofOfDelivery';
import ShippingInvoice from './components/ShippingInvoice';
import PickingSlipPreview from './components/PickingSlipPreview';
import DeliveryProofUpload from './components/DeliveryProofUpload';
import { DetailItems, DriverAssignForm } from './components/DispatchDetailPanels';

interface DispatchPageProps { profile: UserProfile; }

const PIPELINE_STATUSES = ['da_duyet', 'dang_chuan_bi', 'cho_xuat_kho', 'dang_giao', 'hoan_thanh'];

type ViewFilter = 'all' | 'preparing' | 'ready' | 'delivering' | 'completed';

export default function DispatchPage({ profile }: DispatchPageProps) {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<any[]>([]);
  const [shippingOrders, setShippingOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewFilter, setViewFilter] = useState<ViewFilter>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [trackingData, setTrackingData] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [drivers, setDrivers] = useState<any[]>([]);

  // Assign driver form
  const [driverId, setDriverId] = useState<string | null>(null);
  const [driverName, setDriverName] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  // Invoice
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoiceOrderId, setInvoiceOrderId] = useState('');
  const [invoiceOrderCode, setInvoiceOrderCode] = useState('');

  // Picking Slip
  const [pickingSlipOpen, setPickingSlipOpen] = useState(false);
  const [pickingSlipShippingId, setPickingSlipShippingId] = useState('');
  const [pickingSlipShippingCode, setPickingSlipShippingCode] = useState('');

  // Delivery proof
  const [hasProofs, setHasProofs] = useState(false);
  const [downloadingProofs, setDownloadingProofs] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [ordersData, shippingData, driversData] = await Promise.all([
        api.get<any[]>('/orders'),
        api.get<any[]>('/shipping'),
        api.get<any[]>('/drivers').catch(() => []),
      ]);
      setOrders(ordersData.filter(o => PIPELINE_STATUSES.includes(o.status)));
      setShippingOrders(shippingData);
      setDrivers(driversData);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Debounced refresh to prevent rapid-fire re-fetching from socket events
  const refreshTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const debouncedRefresh = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => fetchAll(), 500);
  }, [fetchAll]);

  useSocket({
    onOrderUpdate: () => debouncedRefresh(),
    onShippingUpdate: () => { debouncedRefresh(); if (selectedOrderId) fetchDetail(selectedOrderId); },
    onInventoryUpdate: () => debouncedRefresh(),
    onDriverVehicleUpdate: () => debouncedRefresh(),
  });

  const kpis = useMemo(() => ({
    preparing: orders.filter(o => ['da_duyet', 'dang_chuan_bi'].includes(o.status)).length,
    ready: orders.filter(o => o.status === 'cho_xuat_kho').length,
    delivering: orders.filter(o => o.status === 'dang_giao').length,
    completed: orders.filter(o => o.status === 'hoan_thanh').length,
  }), [orders]);

  const filteredOrders = useMemo(() => {
    let filtered = orders;
    if (viewFilter === 'preparing') filtered = orders.filter(o => ['da_duyet', 'dang_chuan_bi'].includes(o.status));
    else if (viewFilter === 'ready') filtered = orders.filter(o => o.status === 'cho_xuat_kho');
    else if (viewFilter === 'delivering') filtered = orders.filter(o => o.status === 'dang_giao');
    else if (viewFilter === 'completed') filtered = orders.filter(o => o.status === 'hoan_thanh');
    return filtered.filter(o =>
      (o.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.customerName || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [orders, viewFilter, searchTerm]);

  const fetchDetail = async (orderId: string) => {
    setDetailLoading(true);
    try {
      const order = await api.get<any>(`/orders/${orderId}`);
      const shipping = shippingOrders.find(s => s.orderId === orderId);
      setSelectedOrder({ ...order, shippingOrder: shipping || null });

      // Fetch tracking data if there's a shipping order
      if (shipping) {
        try {
          const tracking = await api.get<any>(`/shipping/${shipping.id}/tracking`);
          setTrackingData(tracking);
        } catch { setTrackingData(null); }
      } else {
        setTrackingData(null);
      }
    } catch (err) { console.error(err); }
    finally { setDetailLoading(false); }
  };

  useEffect(() => {
    if (selectedOrderId) fetchDetail(selectedOrderId);
    else { setSelectedOrder(null); setTrackingData(null); }
  }, [selectedOrderId, shippingOrders]);

  const handleAssignDriver = async () => {
    if (!selectedOrderId || !driverName || !deadline) { alert(t('shipping.fill_all_info')); return; }
    setAssignLoading(true);
    try {
      await api.post(`/orders/${selectedOrderId}/assign-driver`, {
        driverId: driverId || undefined,
        driverName,
        vehicle: vehicle || undefined,
        deadline,
      });
      setDriverId(null); setDriverName(''); setVehicle(''); setDeadline('');
      await fetchAll();
    } catch (err: any) { alert(err.message); }
    finally { setAssignLoading(false); }
  };

  const handleCompleteDelivery = async () => {
    if (!selectedOrderId || !confirm(t('shipping.confirm_delivery'))) return;
    try { await api.post(`/orders/${selectedOrderId}/complete-delivery`, {}); await fetchAll(); }
    catch (err: any) { alert(err.message); }
  };

  const handleFailDelivery = async () => {
    if (!selectedOrderId) return;
    const reason = prompt(t('shipping.fail_reason'));
    if (!reason) return;
    try { await api.post(`/orders/${selectedOrderId}/fail-delivery`, { reason }); await fetchAll(); setSelectedOrderId(null); }
    catch (err: any) { alert(err.message); }
  };

  const handleUpdateStatus = async (newStatus: string, confirmMsg: string) => {
    if (!selectedOrderId || !confirm(confirmMsg)) return;
    try {
      await api.put(`/orders/${selectedOrderId}/status`, { status: newStatus });
      await fetchAll();
    } catch (err: any) { alert(err.message); }
  };

  const handleDownloadProofs = async () => {
    if (!selectedOrderId || !selectedOrder) return;
    setDownloadingProofs(true);
    try {
      const proofs = await api.get<any[]>(`/orders/${selectedOrderId}/delivery-proofs`);
      if (!proofs || proofs.length === 0) {
        alert('Chưa có chứng từ để tải');
        return;
      }
      for (const proof of proofs) {
        const link = document.createElement('a');
        link.href = proof.fileUrl;
        // Extract extension from fileName or default
        const fileName = proof.fileName || `chungtu_${proof.id}`;
        link.download = `${selectedOrder.code}_${fileName}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        // Small delay between downloads to avoid browser blocking
        if (proofs.length > 1) await new Promise(r => setTimeout(r, 300));
      }
    } catch (err: any) {
      alert(err.message || 'Lỗi tải chứng từ');
    } finally {
      setDownloadingProofs(false);
    }
  };

  const getStatusBadge = (status: string) => (
    <Badge variant={(ORDER_STATUS_COLORS[status] || 'gray') as any}>{ORDER_STATUS_LABELS[status] || status}</Badge>
  );

  const getOrderIcon = (status: string) => {
    if (['da_duyet', 'dang_chuan_bi'].includes(status)) return <ClipboardList className="w-4 h-4" />;
    if (status === 'cho_xuat_kho') return <PackageCheck className="w-4 h-4" />;
    if (status === 'dang_giao') return <Truck className="w-4 h-4" />;
    return <CheckCircle2 className="w-4 h-4" />;
  };

  const getIconBg = (status: string) => {
    if (['da_duyet', 'dang_chuan_bi'].includes(status)) return 'bg-blue-100 text-blue-600';
    if (status === 'cho_xuat_kho') return 'bg-purple-100 text-purple-600';
    if (status === 'dang_giao') return 'bg-orange-100 text-orange-600';
    return 'bg-green-100 text-green-600';
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="flex h-[calc(100vh-100px)] gap-6 -m-2">
      {/* ─── LEFT PANEL: ORDER LIST ─── */}
      <div className={`flex flex-col gap-4 transition-all duration-500 ${selectedOrderId ? 'w-[30%]' : 'w-full'}`}>
        <div className="px-2">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">{t('shipping.title')}</h2>
          <p className="text-sm font-medium text-slate-500">{t('shipping.subtitle')}</p>
        </div>

        {/* KPI cards */}
        {!selectedOrderId && (
          <div className="grid grid-cols-4 gap-3 px-2">
            {([
              { label: t('shipping.preparing'), val: kpis.preparing, borderColor: 'border-blue-400', filter: 'preparing' as ViewFilter, icon: Clock },
              { label: t('shipping.ready_to_ship'), val: kpis.ready, borderColor: 'border-purple-400', filter: 'ready' as ViewFilter, icon: PackageCheck },
              { label: t('shipping.in_delivery'), val: kpis.delivering, borderColor: 'border-orange-400', filter: 'delivering' as ViewFilter, icon: Truck },
              { label: t('shipping.completed'), val: kpis.completed, borderColor: 'border-green-400', filter: 'completed' as ViewFilter, icon: CheckCircle2 },
            ]).map((k, i) => (
              <Card key={i}
                className={`p-3 border-l-4 ${k.borderColor} shadow-sm cursor-pointer hover:shadow-md transition-all ${viewFilter === k.filter ? 'ring-2 ring-blue-500 shadow-md scale-[1.02]' : ''}`}
                onClick={() => setViewFilter(viewFilter === k.filter ? 'all' : k.filter)}>
                <div className="flex items-center gap-2 mb-1">
                  <k.icon className="w-3.5 h-3.5 text-slate-400" />
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{k.label}</p>
                </div>
                <p className="text-2xl font-black text-slate-900">{k.val}</p>
              </Card>
            ))}
          </div>
        )}

        {/* Search + List */}
        <Card className="flex-1 flex flex-col overflow-hidden mx-2 shadow-md border border-slate-200">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><Input placeholder={t('shipping.search_placeholder')} className="pl-9 h-10 w-full" value={searchTerm} onChange={(e: any) => setSearchTerm(e.target.value)} /></div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-slate-50/50">
            {filteredOrders.length === 0 ? (
              <div className="text-center p-8 text-slate-400 italic text-sm">
                {orders.length === 0 ? t('shipping.no_approved_orders') : t('shipping.no_matching_orders')}
              </div>
            ) : filteredOrders.map(order => (
              <div key={order.id} onClick={() => setSelectedOrderId(order.id === selectedOrderId ? null : order.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedOrderId === order.id ? 'border-indigo-500 bg-indigo-50 shadow-md ring-1 ring-indigo-500/50' : 'border-slate-200 bg-white hover:border-indigo-300 hover:shadow-sm'}`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-lg ${getIconBg(order.status)} flex items-center justify-center shrink-0`}>{getOrderIcon(order.status)}</div>
                    <div><p className="font-bold text-sm text-slate-900">#{order.code}</p><p className="text-[10px] text-slate-500">{order.customerName}</p></div>
                  </div>
                  {getStatusBadge(order.status)}
                </div>
                <div className="flex items-center gap-4 text-[11px] font-medium text-slate-500 bg-slate-50/50 p-2 rounded-lg">
                  <div className="flex items-center gap-1.5"><Package className="w-3.5 h-3.5" />{order.quantity} {t('common.rolls')}</div>
                  {order.customerAddress && <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /><span className="truncate max-w-[120px]">{order.customerAddress?.substring(0, 30)}</span></div>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ─── RIGHT PANEL: DETAIL VIEW ─── */}
      {selectedOrderId && (
        <Card className="w-[70%] flex flex-col overflow-hidden shadow-xl border-slate-200/60">
          {detailLoading ? (
            <div className="flex-1 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-500" /></div>
          ) : selectedOrder ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 bg-white flex justify-between items-start shrink-0">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="text-xl font-black text-slate-900">{t('shipping.order_prefix')} #{selectedOrder.code}</h3>
                    {getStatusBadge(selectedOrder.status)}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span>{selectedOrder.customerName}</span>
                    {selectedOrder.customerPhone && <span className="font-mono text-slate-400">{selectedOrder.customerPhone}</span>}
                  </div>
                  {selectedOrder.customerAddress && (
                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" />{selectedOrder.customerAddress}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" className="gap-1.5 text-xs" onClick={() => {
                    setInvoiceOrderId(selectedOrder.id);
                    setInvoiceOrderCode(selectedOrder.code);
                    setInvoiceOpen(true);
                  }}>
                    <FileText className="w-3.5 h-3.5" />{t('shipping.delivery_slip')}
                  </Button>
                  <Button size="sm" variant="secondary" className="gap-1.5 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50" onClick={() => {
                    // Find the shipping order matching this order
                    const ship = shippingOrders.find(s => s.orderId === selectedOrder.id);
                    if (ship) {
                      setPickingSlipShippingId(ship.id);
                      setPickingSlipShippingCode(ship.code);
                    } else {
                      // Fallback: use orderId for direct lookup
                      setPickingSlipShippingId(selectedOrder.id);
                      setPickingSlipShippingCode(selectedOrder.code);
                    }
                    setPickingSlipOpen(true);
                  }}>
                    <PackageSearch className="w-3.5 h-3.5" />Phiếu lấy hàng
                  </Button>
                  {selectedOrder.status === 'hoan_thanh' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="gap-1.5 text-xs text-amber-700 border-amber-200 hover:bg-amber-50"
                      onClick={handleDownloadProofs}
                      disabled={downloadingProofs}
                    >
                      {downloadingProofs ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      Tải chứng từ
                    </Button>
                  )}
                  <button onClick={() => setSelectedOrderId(null)} className="p-1.5 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-400" /></button>
                </div>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
                {/* Products */}
                <DetailItems items={selectedOrder.items} />

                {/* Delivery Proof Upload — visible for all statuses */}
                <DeliveryProofUpload
                  orderId={selectedOrder.id}
                  orderStatus={selectedOrder.status}
                  onProofsChange={setHasProofs}
                />

                {/* ── TRACKING VIEW (when shipping exists) ── */}
                {trackingData && ['da_ban_giao_tai_xe', 'dang_giao', 'giao_thanh_cong', 'giao_that_bai'].includes(trackingData.status) && (
                  <>
                    {/* Map + Driver */}
                    <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
                      <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm" style={{ minHeight: 350 }}>
                        <div className="p-3 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-emerald-500" /> {t('shipping.delivery_map')}
                          </h4>
                          <span className="flex h-2.5 w-2.5 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                          </span>
                        </div>
                        <DeliveryMap
                          deliveryLogs={trackingData.deliveryLogs || []}
                          gpsLogs={trackingData.gpsLogs || []}
                          driverName={trackingData.assignedDriverName}
                          vehiclePlate={trackingData.assignedVehicle}
                          className="h-[320px]"
                        />
                      </div>
                      <div className="xl:col-span-2 space-y-4">
                        <DriverInfoCard
                          driver={trackingData.driver}
                          vehicle={trackingData.assignedVehicle}
                          shippedAt={trackingData.shippedAt}
                          deliveryDeadline={trackingData.deliveryDeadline}
                        />
                        {/* Delivery actions */}
                        {selectedOrder.status === 'dang_giao' && (
                          <div className="flex gap-2">
                            <Button onClick={handleCompleteDelivery} disabled={!hasProofs} className={`flex-1 gap-1.5 text-sm ${hasProofs ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-300 cursor-not-allowed'}`}>
                              <CheckCircle2 className="w-4 h-4" />{t('shipping.delivery_success')}
                            </Button>
                            <Button onClick={handleFailDelivery} variant="secondary" className="flex-1 bg-red-50 text-red-600 border-red-200 hover:bg-red-100 gap-1.5 text-sm">
                              <XCircle className="w-4 h-4" />{t('shipping.delivery_failed')}
                            </Button>
                          </div>
                        )}
                        {selectedOrder.status === 'dang_giao' && !hasProofs && (
                          <p className="text-[10px] text-amber-600 font-medium text-center mt-1">⚠ Upload chứng từ bên dưới trước khi hoàn thành</p>
                        )}
                      </div>
                    </div>

                    {/* Timeline */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                      <DeliveryTimeline
                        status={trackingData.status}
                        deliveryLogs={trackingData.deliveryLogs || []}
                        createdAt={trackingData.createdAt}
                        shippedAt={trackingData.shippedAt}
                        deliveredAt={trackingData.deliveredAt}
                        failedAt={trackingData.failedAt}
                        failReason={trackingData.failReason}
                      />
                    </div>

                    {/* Proof of delivery upload */}
                    <DeliveryProofUpload
                      orderId={selectedOrder.id}
                      orderStatus={selectedOrder.status}
                      onProofsChange={setHasProofs}
                    />
                  </>
                )}

                {/* ── CHỜ XUẤT KHO: 2 options ── */}
                {selectedOrder.status === 'cho_xuat_kho' && (
                  <div className="space-y-4">
                    {/* Option 1: Tự xử lý trên máy tính */}
                    <div className="bg-green-50 border border-green-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-green-600 text-white flex items-center justify-center text-xs font-black">1</div>
                        <h4 className="text-sm font-bold text-green-800">Tự xác nhận giao hàng (trên máy tính)</h4>
                      </div>
                      <p className="text-xs text-green-700 pl-9">
                        Upload ảnh/video chứng từ ở phần bên trên, sau đó nhấn nút bên dưới để hoàn thành đơn hàng.
                      </p>
                      <div className="pl-9">
                        <Button
                          onClick={() => handleUpdateStatus('hoan_thanh', 'Xác nhận đã giao hàng thành công? (Đảm bảo đã upload chứng từ)')}
                          disabled={!hasProofs}
                          className={`gap-1.5 text-sm w-full ${hasProofs ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-300 cursor-not-allowed'}`}
                        >
                          <CheckCircle2 className="w-4 h-4" /> Xác nhận giao hàng thành công
                        </Button>
                        {!hasProofs && (
                          <p className="text-[10px] text-amber-600 font-medium text-center mt-1.5">⚠ Cần upload ít nhất 1 ảnh chứng từ trước khi xác nhận</p>
                        )}
                      </div>
                    </div>

                    {/* Divider */}
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-px bg-slate-200"></div>
                      <span className="text-xs font-bold text-slate-400 uppercase">Hoặc</span>
                      <div className="flex-1 h-px bg-slate-200"></div>
                    </div>

                    {/* Option 2: Gán tài xế */}
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center text-xs font-black">2</div>
                        <h4 className="text-sm font-bold text-blue-800">Gán tài xế giao hàng (qua App)</h4>
                      </div>
                      <p className="text-xs text-blue-700 pl-9">
                        Tài xế sẽ nhận đơn trên app APK, tự upload ảnh chứng từ và xác nhận giao hàng.
                      </p>
                      <div className="pl-9">
                        <DriverAssignForm
                          drivers={drivers}
                          driverName={driverName} vehicle={vehicle} deadline={deadline}
                          setDriverName={setDriverName} setVehicle={setVehicle} setDeadline={setDeadline}
                          onAssign={handleAssignDriver} loading={assignLoading}
                          onDriverSelect={(id: string | null) => setDriverId(id)}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* ── WAITING STATUS with transition buttons ── */}
                {['da_duyet', 'dang_chuan_bi'].includes(selectedOrder.status) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-5 h-5 text-blue-600" />
                      <h4 className="text-sm font-bold text-blue-800">
                        {selectedOrder.status === 'da_duyet' ? t('shipping.order_approved_waiting') : t('shipping.picking_in_progress')}
                      </h4>
                    </div>
                    <p className="text-xs text-blue-700">
                      {selectedOrder.status === 'da_duyet'
                        ? t('shipping.approved_desc')
                        : t('shipping.picking_desc')}
                    </p>

                    {/* Status transition buttons */}
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-blue-200">
                      {selectedOrder.status === 'da_duyet' && (
                        <Button
                          onClick={() => handleUpdateStatus('dang_chuan_bi', 'Bắt đầu soạn hàng cho đơn này?')}
                          className="gap-1.5 bg-blue-600 hover:bg-blue-700 text-sm"
                        >
                          <PackageSearch className="w-4 h-4" /> Bắt đầu soạn hàng <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {selectedOrder.status === 'dang_chuan_bi' && (
                        <Button
                          onClick={() => handleUpdateStatus('cho_xuat_kho', 'Xác nhận đã soạn hàng xong?')}
                          className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-sm"
                        >
                          <PackageCheck className="w-4 h-4" /> Soạn hàng xong <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* ── COMPLETED ── */}
                {selectedOrder.status === 'hoan_thanh' && (
                  <>
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                      <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-2" />
                      <p className="font-bold text-green-800">{t('shipping.order_completed')}</p>
                    </div>
                    {trackingData && (
                      <>
                        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                          <DeliveryTimeline
                            status={trackingData.status}
                            deliveryLogs={trackingData.deliveryLogs || []}
                            createdAt={trackingData.createdAt}
                            deliveredAt={trackingData.deliveredAt}
                          />
                        </div>
                        <DeliveryProofUpload
                          orderId={selectedOrder.id}
                          orderStatus={selectedOrder.status}
                        />
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : null}
        </Card>
      )}

      {/* Invoice Modal */}
      <ShippingInvoice isOpen={invoiceOpen} onClose={() => setInvoiceOpen(false)} orderId={invoiceOrderId} orderCode={invoiceOrderCode} />

      {/* Picking Slip Modal */}
      <PickingSlipPreview isOpen={pickingSlipOpen} onClose={() => setPickingSlipOpen(false)} shippingId={pickingSlipShippingId} shippingCode={pickingSlipShippingCode} />
    </div>
  );
}
