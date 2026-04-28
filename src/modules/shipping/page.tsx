/**
 * Dispatch Center — Xuất kho & Giao hàng
 *
 * Full pipeline: da_duyet → dang_chuan_bi → cho_xuat_kho → dang_giao → hoan_thanh
 * Integrates: Leaflet map, delivery timeline, driver info, proof of delivery, shipping invoice
 */
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Truck, Search, Package, CheckCircle2, XCircle, Loader2,
  MapPin, Clock, PackageCheck, ClipboardList, FileText, X, Eye
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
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
import { DetailItems, DriverAssignForm } from './components/DispatchDetailPanels';

interface DispatchPageProps { profile: UserProfile; }

const PIPELINE_STATUSES = ['da_duyet', 'dang_chuan_bi', 'cho_xuat_kho', 'dang_giao', 'hoan_thanh'];

type ViewFilter = 'all' | 'preparing' | 'ready' | 'delivering' | 'completed';

export default function DispatchPage({ profile }: DispatchPageProps) {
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
  const [driverName, setDriverName] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [assignLoading, setAssignLoading] = useState(false);

  // Invoice
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoiceOrderId, setInvoiceOrderId] = useState('');
  const [invoiceOrderCode, setInvoiceOrderCode] = useState('');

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

  useSocket({
    onOrderUpdate: () => fetchAll(),
    onShippingUpdate: () => { fetchAll(); if (selectedOrderId) fetchDetail(selectedOrderId); },
    onInventoryUpdate: () => fetchAll(),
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
    if (!selectedOrderId || !driverName || !vehicle || !deadline) { alert('Vui lòng điền đủ thông tin'); return; }
    setAssignLoading(true);
    try {
      await api.post(`/orders/${selectedOrderId}/assign-driver`, { driverName, vehicle, deadline });
      setDriverName(''); setVehicle(''); setDeadline('');
      await fetchAll();
    } catch (err: any) { alert(err.message); }
    finally { setAssignLoading(false); }
  };

  const handleCompleteDelivery = async () => {
    if (!selectedOrderId || !confirm('Xác nhận giao hàng thành công?')) return;
    try { await api.post(`/orders/${selectedOrderId}/complete-delivery`, {}); await fetchAll(); }
    catch (err: any) { alert(err.message); }
  };

  const handleFailDelivery = async () => {
    if (!selectedOrderId) return;
    const reason = prompt('Lý do giao thất bại:');
    if (!reason) return;
    try { await api.post(`/orders/${selectedOrderId}/fail-delivery`, { reason }); await fetchAll(); setSelectedOrderId(null); }
    catch (err: any) { alert(err.message); }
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
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Xuất kho & Giao hàng</h2>
          <p className="text-sm font-medium text-slate-500">Dispatch Center — Realtime</p>
        </div>

        {/* KPI cards */}
        {!selectedOrderId && (
          <div className="grid grid-cols-4 gap-3 px-2">
            {([
              { label: 'Đang soạn', val: kpis.preparing, borderColor: 'border-blue-400', filter: 'preparing' as ViewFilter, icon: Clock },
              { label: 'Sẵn sàng xuất', val: kpis.ready, borderColor: 'border-purple-400', filter: 'ready' as ViewFilter, icon: PackageCheck },
              { label: 'Đang giao', val: kpis.delivering, borderColor: 'border-orange-400', filter: 'delivering' as ViewFilter, icon: Truck },
              { label: 'Hoàn thành', val: kpis.completed, borderColor: 'border-green-400', filter: 'completed' as ViewFilter, icon: CheckCircle2 },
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
            <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><Input placeholder="Tìm mã đơn, khách hàng..." className="pl-9 h-10 w-full" value={searchTerm} onChange={(e: any) => setSearchTerm(e.target.value)} /></div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-slate-50/50">
            {filteredOrders.length === 0 ? (
              <div className="text-center p-8 text-slate-400 italic text-sm">
                {orders.length === 0 ? 'Chưa có đơn hàng nào được duyệt' : 'Không tìm thấy đơn phù hợp'}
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
                  <div className="flex items-center gap-1.5"><Package className="w-3.5 h-3.5" />{order.quantity} cuộn</div>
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
                    <h3 className="text-xl font-black text-slate-900">Đơn #{selectedOrder.code}</h3>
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
                    <FileText className="w-3.5 h-3.5" />Phiếu giao
                  </Button>
                  <button onClick={() => setSelectedOrderId(null)} className="p-1.5 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-400" /></button>
                </div>
              </div>

              {/* Scrollable content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
                {/* Products */}
                <DetailItems items={selectedOrder.items} />

                {/* ── TRACKING VIEW (when shipping exists) ── */}
                {trackingData && ['da_ban_giao_tai_xe', 'dang_giao', 'giao_thanh_cong', 'giao_that_bai'].includes(trackingData.status) && (
                  <>
                    {/* Map + Driver */}
                    <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
                      <div className="xl:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm" style={{ minHeight: 350 }}>
                        <div className="p-3 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                          <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-emerald-500" /> Bản đồ giao hàng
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
                            <Button onClick={handleCompleteDelivery} className="flex-1 bg-green-600 hover:bg-green-700 gap-1.5 text-sm">
                              <CheckCircle2 className="w-4 h-4" />Giao thành công
                            </Button>
                            <Button onClick={handleFailDelivery} variant="secondary" className="flex-1 bg-red-50 text-red-600 border-red-200 hover:bg-red-100 gap-1.5 text-sm">
                              <XCircle className="w-4 h-4" />Thất bại
                            </Button>
                          </div>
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

                    {/* Proof of delivery */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                      <ProofOfDelivery
                        deliveryLogs={trackingData.deliveryLogs || []}
                        deliveredAt={trackingData.deliveredAt}
                      />
                    </div>
                  </>
                )}

                {/* ── ASSIGN DRIVER (when cho_xuat_kho) ── */}
                {selectedOrder.status === 'cho_xuat_kho' && (
                  <DriverAssignForm
                    drivers={drivers}
                    driverName={driverName} vehicle={vehicle} deadline={deadline}
                    setDriverName={setDriverName} setVehicle={setVehicle} setDeadline={setDeadline}
                    onAssign={handleAssignDriver} loading={assignLoading}
                  />
                )}

                {/* ── WAITING STATUS ── */}
                {['da_duyet', 'dang_chuan_bi'].includes(selectedOrder.status) && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-2">
                      <Clock className="w-5 h-5 text-blue-600" />
                      <h4 className="text-sm font-bold text-blue-800">
                        {selectedOrder.status === 'da_duyet' ? 'Đơn đã duyệt — Chờ soạn hàng' : 'Đang soạn hàng (Picking)'}
                      </h4>
                    </div>
                    <p className="text-xs text-blue-700">
                      {selectedOrder.status === 'da_duyet'
                        ? 'Đơn hàng đã được duyệt. Nhân viên kho đang chuẩn bị soạn hàng bên tab "Chuẩn bị xuất".'
                        : 'Nhân viên đang quét QR để soạn cuộn hàng cho đơn này. Khi soạn xong, trạng thái sẽ chuyển sang "Sẵn sàng xuất".'}
                    </p>
                  </div>
                )}

                {/* ── COMPLETED ── */}
                {selectedOrder.status === 'hoan_thanh' && (
                  <>
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                      <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-2" />
                      <p className="font-bold text-green-800">Đơn hàng đã giao thành công!</p>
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
                        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                          <ProofOfDelivery deliveryLogs={trackingData.deliveryLogs || []} deliveredAt={trackingData.deliveredAt} />
                        </div>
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
    </div>
  );
}
