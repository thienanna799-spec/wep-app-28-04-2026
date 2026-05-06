import React, { useState, useMemo, useCallback } from 'react';
import { 
  ClipboardList, 
  Plus, 
  Play, 
  CheckCircle,
  XCircle,
  Settings,
  Calendar,
  User,
  ArrowRight,
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  Archive,
  GripVertical,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { format } from 'date-fns';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import { useOrders } from '../../hooks/useOrders';
import { useProductionOrders } from '../../hooks/useProductionOrders';
import { createProductionOrder, updateProductionOrderStatus } from '../../services/productionOrderService';
import { formatDate } from '../../utils/format';
import { UserProfile } from '../../types/user.types';
import { PRODUCTION_ORDER_STATUS_DATA } from '../../utils/constants';

const PRIORITY_LABELS: Record<string, { label: string; color: string; textColor: string; borderColor: string }> = {
  khan_cap: { label: 'Khẩn cấp', color: 'bg-red-100', textColor: 'text-red-700', borderColor: 'border-red-200' },
  cao:      { label: 'Cao', color: 'bg-orange-100', textColor: 'text-orange-700', borderColor: 'border-orange-200' },
  trung_binh: { label: 'Trung bình', color: 'bg-blue-100', textColor: 'text-blue-700', borderColor: 'border-blue-200' },
  thap:     { label: 'Thấp', color: 'bg-gray-100', textColor: 'text-gray-600', borderColor: 'border-gray-200' },
};

const ProductionOrdersPage: React.FC<{ profile: UserProfile }> = ({ profile }) => {
  const { orders: approvedOrders } = useOrders('da_duyet');
  const { productionOrders, refetch } = useProductionOrders();
  
  const [view, setView] = useState<'list' | 'create'>('list');
  const [showCompleted, setShowCompleted] = useState(false);

  // Queue priority: map orderId → queue position (1-based)
  const [queueOrder, setQueueOrder] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('lsx_queue_order');
      return saved ? JSON.parse(saved) : {};
    } catch { return {}; }
  });

  const saveQueueOrder = useCallback((newQueue: Record<string, number>) => {
    setQueueOrder(newQueue);
    localStorage.setItem('lsx_queue_order', JSON.stringify(newQueue));
  }, []);

  // Sort approved orders by assigned queue number, unassigned go to end
  const sortedApprovedOrders = useMemo(() => {
    return [...approvedOrders].sort((a, b) => {
      const posA = queueOrder[a.id] ?? 999;
      const posB = queueOrder[b.id] ?? 999;
      if (posA !== posB) return posA - posB;
      // Same position: sort by creation date
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }, [approvedOrders, queueOrder]);

  const handleSetQueuePosition = (orderId: string, position: number) => {
    const newQueue = { ...queueOrder };
    if (position <= 0) {
      delete newQueue[orderId];
    } else {
      newQueue[orderId] = position;
    }
    saveQueueOrder(newQueue);
  };

  const handleMoveUp = (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentIndex = sortedApprovedOrders.findIndex(o => o.id === orderId);
    if (currentIndex <= 0) return;
    
    const newQueue = { ...queueOrder };
    const prevOrder = sortedApprovedOrders[currentIndex - 1];
    const prevPos = newQueue[prevOrder.id] ?? currentIndex;
    const curPos = newQueue[orderId] ?? currentIndex + 1;
    
    // Swap positions
    newQueue[orderId] = prevPos;
    newQueue[prevOrder.id] = curPos;
    saveQueueOrder(newQueue);
  };

  const handleMoveDown = (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentIndex = sortedApprovedOrders.findIndex(o => o.id === orderId);
    if (currentIndex >= sortedApprovedOrders.length - 1) return;
    
    const newQueue = { ...queueOrder };
    const nextOrder = sortedApprovedOrders[currentIndex + 1];
    const nextPos = newQueue[nextOrder.id] ?? currentIndex + 2;
    const curPos = newQueue[orderId] ?? currentIndex + 1;
    
    // Swap positions
    newQueue[orderId] = nextPos;
    newQueue[nextOrder.id] = curPos;
    saveQueueOrder(newQueue);
  };

  const [newOrder, setNewOrder] = useState({
    code: '',
    productionDate: format(new Date(), 'yyyy-MM-dd'),
    personInChargeName: '',
    requiredQuantity: 0,
    specs: '',
    productName: '',
    targetRolls: 0,
    rollLength: 0,
    rollWeight: 0,
    machineArea: '',
    notes: '',
    deadline: format(new Date(), 'yyyy-MM-dd'),
    orderId: ''
  });

  // Split production orders into active vs finished
  const { activeOrders, finishedOrders } = useMemo(() => {
    const active: typeof productionOrders = [];
    const finished: typeof productionOrders = [];
    for (const po of productionOrders) {
      if (po.status === 'completed' || po.status === 'cancelled') {
        finished.push(po);
      } else {
        active.push(po);
      }
    }
    return { activeOrders: active, finishedOrders: finished };
  }, [productionOrders]);

  const handleCreateProductionOrder = async () => {
    if (!newOrder.requiredQuantity || !newOrder.specs) {
      alert("Vui lòng điền số lượng và quy cách");
      return;
    }

    const code = `LSX-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
    
    const orderData: any = {
      code,
      productionDate: new Date(newOrder.productionDate).toISOString(),
      requiredQuantity: newOrder.requiredQuantity,
      specs: newOrder.specs,
      productName: newOrder.productName || newOrder.specs,
      status: 'waiting_material',
      materials: [], 
      targetRolls: newOrder.targetRolls || newOrder.requiredQuantity,
      rollLength: newOrder.rollLength || 0,
      rollWeight: newOrder.rollWeight || 0,
      machineArea: newOrder.machineArea || "",
      notes: newOrder.notes || "",
      deadline: new Date(newOrder.deadline).toISOString(),
    };

    if (newOrder.orderId) {
      orderData.orderId = newOrder.orderId;
    }
    
    try {
      await createProductionOrder(orderData);
      refetch();
      setView('list');
      setNewOrder({
        code: '',
        productionDate: format(new Date(), 'yyyy-MM-dd'),
        personInChargeName: '',
        requiredQuantity: 0,
        specs: '',
        productName: '',
        targetRolls: 0,
        rollLength: 0,
        rollWeight: 0,
        machineArea: '',
        notes: '',
        deadline: format(new Date(), 'yyyy-MM-dd'),
        orderId: ''
      });
    } catch (err: any) {
      console.error('Lỗi tạo lệnh sản xuất:', err);
      alert(`Lỗi tạo lệnh: ${err.message || 'Không xác định'}`);
    }
  };

  const handleSelectApprovedOrder = (order: any) => {
    setNewOrder({
      ...newOrder,
      orderId: order.id,
      requiredQuantity: order.quantity,
      specs: `Đơn hàng: ${order.customerName}`,
      targetRolls: order.quantity
    });
    setView('create');
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await updateProductionOrderStatus(id, status as any);
      await refetch();

      // ── Auto-create next LSX only when completing (NOT when cancelling) ──
      if (status === 'completed' && sortedApprovedOrders.length > 0) {
        // Find the completed PO to know which order it was linked to
        const completedPO = productionOrders.find(po => po.id === id);
        // Pick the first order in queue that is NOT the one we just completed
        const nextOrder = sortedApprovedOrders.find(o => o.id !== completedPO?.orderId);
        if (nextOrder) {
          const code = `LSX-${format(new Date(), 'yyyyMMdd-HHmmss')}`;
          const orderData: any = {
            code,
            productionDate: new Date().toISOString(),
            requiredQuantity: nextOrder.quantity,
            specs: `Đơn hàng: ${nextOrder.customerName}`,
            productName: `Đơn hàng: ${nextOrder.customerName}`,
            status: 'waiting_material',
            targetRolls: nextOrder.quantity,
            rollLength: 0,
            rollWeight: 0,
            deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            orderId: nextOrder.id,
          };
          try {
            await createProductionOrder(orderData);
            refetch();
          } catch {
            // silent — don't block the completion flow
          }
        }
      }
    } catch (err: any) {
      alert(`Lỗi cập nhật trạng thái: ${err.message || 'Không xác định'}`);
    }
  };

  /** Renders a single production order card */
  const renderOrderCard = (lsx: typeof productionOrders[0]) => {
    const completedTime = lsx.completedAt
      ? format(new Date(lsx.completedAt), 'HH:mm dd/MM/yyyy')
      : formatDate(lsx.updatedAt);

    const goodRolls = lsx._goodRolls ?? 0;
    const defectRolls = lsx._defectRolls ?? 0;
    const remaining = Math.max(0, lsx.targetRolls - goodRolls);
    const percent = lsx.targetRolls > 0 ? Math.min(100, Math.round((goodRolls / lsx.targetRolls) * 100)) : 0;
    const isActive = lsx.status !== 'completed' && lsx.status !== 'cancelled';

    return (
      <Card
        key={lsx.id}
        className={`p-0 overflow-hidden shadow-sm hover:shadow-md transition-shadow ${
          lsx.status === 'completed'
            ? 'border-green-200 bg-green-50/20'
            : lsx.status === 'cancelled'
              ? 'border-red-200 bg-red-50/20 opacity-60'
              : 'border-gray-100'
        }`}
      >
        <div className="px-6 py-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
          <div className="flex items-center gap-4">
            <span className="font-mono font-bold text-lg text-blue-600 bg-blue-50 px-3 py-1 rounded-lg border border-blue-100">{lsx.code}</span>
            <Badge variant={(PRODUCTION_ORDER_STATUS_DATA as any)[lsx.status]?.color}>
              {(PRODUCTION_ORDER_STATUS_DATA as any)[lsx.status]?.label}
            </Badge>
          </div>
          <div className="flex gap-2 items-center">
            {lsx.status === 'completed' && (
              <div className="flex items-center gap-2 px-4 py-1.5 bg-green-100 text-green-700 rounded-lg border border-green-200">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-xs font-bold">Done</span>
                <span className="text-[10px] text-green-600 font-medium">{completedTime}</span>
              </div>
            )}
            {lsx.status === 'cancelled' && (
              <div className="flex items-center gap-2 px-4 py-1.5 bg-red-100 text-red-600 rounded-lg border border-red-200">
                <XCircle className="w-4 h-4" />
                <span className="text-xs font-bold">Đã hủy</span>
                <span className="text-[10px] text-red-500 font-medium">{formatDate(lsx.updatedAt)}</span>
              </div>
            )}
            {lsx.status === 'waiting_material' && (
              <Button variant="secondary" className="px-4 py-1.5 text-xs font-bold" onClick={() => handleStatusUpdate(lsx.id, 'ready')}>Xác nhận NL</Button>
            )}
            {lsx.status === 'ready' && (
              <Button variant="primary" className="px-4 py-1.5 text-xs font-bold gap-2" onClick={() => handleStatusUpdate(lsx.id, 'producing')}>
                <Play className="w-3 h-3 fill-current" /> Bắt đầu máy
              </Button>
            )}
            {lsx.status === 'producing' && (
              <Button variant="primary" className="px-4 py-1.5 text-xs font-bold gap-2 bg-green-600 hover:bg-green-700 border-none" onClick={() => handleStatusUpdate(lsx.id, 'completed')}>
                <CheckCircle className="w-3 h-3" /> Hoàn tất LSX
              </Button>
            )}
            {(lsx.status !== 'completed' && lsx.status !== 'cancelled') && (
              <Button variant="ghost" className="px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 font-bold" onClick={() => handleStatusUpdate(lsx.id, 'cancelled')}>
                <XCircle className="w-3 h-3" /> Hủy
              </Button>
            )}
          </div>
        </div>

        {/* Roll production progress */}
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-slate-50/50 to-blue-50/30">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sản lượng cuộn (hàng tốt)</p>
            <span className={`text-xs font-bold ${percent >= 100 ? 'text-green-600' : 'text-blue-600'}`}>{percent}%</span>
          </div>
          <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden mb-3">
            <div
              className={`h-full transition-all duration-700 rounded-full ${percent >= 100 ? 'bg-green-500' : 'bg-blue-500'}`}
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-2 bg-white rounded-lg border border-green-100">
              <p className="text-[9px] font-bold text-green-500 uppercase tracking-wider">Đã SX</p>
              <p className="text-lg font-black text-green-600">{goodRolls}</p>
            </div>
            <div className="text-center p-2 bg-white rounded-lg border border-orange-100">
              <p className="text-[9px] font-bold text-orange-500 uppercase tracking-wider">Chờ SX</p>
              <p className="text-lg font-black text-orange-600">{remaining}</p>
            </div>
            <div className="text-center p-2 bg-white rounded-lg border border-slate-100">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Mục tiêu</p>
              <p className="text-lg font-black text-slate-700">{lsx.targetRolls}</p>
            </div>
          </div>
          {defectRolls > 0 && (
            <p className="mt-2 text-[10px] font-semibold text-red-500 bg-red-50 px-2 py-1 rounded text-center border border-red-100">
              ⚠ {defectRolls} cuộn lỗi/hỏng (không tính vào sản lượng)
            </p>
          )}
          {remaining <= 0 && isActive && (
            <p className="mt-2 text-xs text-green-700 font-bold bg-green-100 px-3 py-1.5 rounded-lg text-center">
              ✅ Đã sản xuất đủ số lượng!
            </p>
          )}
        </div>

        <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Tiến độ
            </p>
            <p className="font-bold text-gray-800 text-sm">
              {lsx.status === 'completed'
                ? `✅ Hoàn thành: ${completedTime}`
                : `Chạy: ${formatDate(lsx.productionDate)}`
              }
            </p>
          </div>
          <div className="space-y-1 font-inter">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
              <User className="w-3 h-3" /> Phụ trách
            </p>
            <p className="font-bold text-gray-800 text-sm truncate">{lsx.personInChargeName || 'Kỹ thuật'}</p>
          </div>
          <div className="space-y-1 md:col-span-2">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sản phẩm & Quy cách</p>
            <p className="font-bold text-gray-800 text-sm">{lsx.requiredQuantity}kg ({lsx.targetRolls} cuộn) • {lsx.specs}</p>
          </div>
        </div>
        {lsx.notes && (
          <div className="px-6 py-3 bg-amber-50/50 border-t border-amber-100 text-[11px] text-amber-700 font-medium">
            <span className="font-bold uppercase mr-2 opacity-50 tracking-tighter">Ghi chú xưởng:</span>
            {lsx.notes}
          </div>
        )}
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Lệnh sản xuất</h2>
          <p className="text-gray-500 text-sm">Điều hành và giám sát tiến độ xưởng</p>
        </div>
        <div className="flex gap-2">
           <Button variant={view === 'create' ? 'secondary' : 'primary'} onClick={() => setView(view === 'list' ? 'create' : 'list')} className="gap-2">
              {view === 'list' ? <Plus className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} 
              {view === 'list' ? ' Tạo lệnh mới' : ' Hủy bỏ'}
           </Button>
        </div>
      </div>

      {view === 'create' ? (
        <Card className="p-8 border-2 border-blue-100">
          <h4 className="text-xl font-bold text-gray-900 mb-8 border-b border-gray-100 pb-4">Thiết lập Lệnh sản xuất mới</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-4">
              <Input label="Ngày sản xuất" type="date" value={newOrder.productionDate} onChange={(e: any) => setNewOrder({...newOrder, productionDate: e.target.value})} />
              <Input label="Deadline hoàn thiện" type="date" value={newOrder.deadline} onChange={(e: any) => setNewOrder({...newOrder, deadline: e.target.value})} />
              <Input label="Người phụ trách" value={newOrder.personInChargeName} onChange={(e: any) => setNewOrder({...newOrder, personInChargeName: e.target.value})} placeholder="Tên kỹ thuật viên phụ trách" />
            </div>
            <div className="space-y-4">
              <Input label="Tên sản phẩm" value={newOrder.productName} onChange={(e: any) => setNewOrder({...newOrder, productName: e.target.value})} placeholder="Ví dụ: Bọc chống sốc 50cm" />
              <Input label="Quy cách (specification)" value={newOrder.specs} onChange={(e: any) => setNewOrder({...newOrder, specs: e.target.value})} placeholder="Ví dụ: 50cm x 100m" />
              <Input label="Số lượng cần (kg/m)" type="number" value={newOrder.requiredQuantity} onChange={(e: any) => setNewOrder({...newOrder, requiredQuantity: Number(e.target.value)})} />
              <Input label="Số cuộn mục tiêu" type="number" value={newOrder.targetRolls} onChange={(e: any) => setNewOrder({...newOrder, targetRolls: Number(e.target.value)})} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="Chiều dài / cuộn (m)" type="number" value={newOrder.rollLength} onChange={(e: any) => setNewOrder({...newOrder, rollLength: Number(e.target.value)})} placeholder="0" />
                <Input label="Trọng lượng / cuộn (kg)" type="number" value={newOrder.rollWeight} onChange={(e: any) => setNewOrder({...newOrder, rollWeight: Number(e.target.value)})} placeholder="0" />
              </div>
            </div>
            <div className="space-y-4">
              <Input label="Máy / Khu vực sx" value={newOrder.machineArea} onChange={(e: any) => setNewOrder({...newOrder, machineArea: e.target.value})} />
              <div className="space-y-1">
                <label className="text-sm font-bold text-gray-500 uppercase tracking-wider">Ghi chú vận hành</label>
                <textarea 
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-blue-500 min-h-[100px] text-sm"
                  value={newOrder.notes}
                  onChange={(e) => setNewOrder({...newOrder, notes: e.target.value})}
                  placeholder="Yêu cầu cụ thể cho xưởng..."
                />
              </div>
            </div>
          </div>
          <div className="mt-10 flex justify-end gap-3 border-t border-gray-100 pt-6">
             <Button variant="secondary" onClick={() => setView('list')} className="px-8">Bỏ qua</Button>
             <Button onClick={handleCreateProductionOrder} className="px-8 bg-blue-600">Khởi tạo Lệnh</Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">Đơn hàng chờ LSX</h4>
            {sortedApprovedOrders.length === 0 ? (
              <div className="p-12 text-center bg-gray-50 border border-dashed border-gray-200 rounded-2xl flex flex-col items-center gap-3">
                 <div className="p-3 bg-white rounded-full shadow-sm">
                   <ShoppingCart className="w-6 h-6 text-gray-200" />
                 </div>
                <p className="text-sm text-gray-400 italic">Hết đơn hàng chờ duyệt</p>
              </div>
            ) : (
              sortedApprovedOrders.map((order, index) => {
                const pri = PRIORITY_LABELS[order.priority] || PRIORITY_LABELS.trung_binh;
                const queuePos = queueOrder[order.id];

                return (
                  <Card key={order.id} className="p-0 overflow-hidden hover:border-blue-500 transition-all group shadow-sm">
                    {/* Priority header bar */}
                    <div className="flex items-center justify-between px-4 py-2 bg-gray-50/80 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        {/* Queue position badge */}
                        <div className="flex items-center gap-1">
                          <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                            {queuePos ?? index + 1}
                          </span>
                        </div>
                        {/* Priority label */}
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${pri.color} ${pri.textColor} ${pri.borderColor}`}>
                          {pri.label}
                        </span>
                      </div>
                      {/* Move up/down controls */}
                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={(e) => handleMoveUp(order.id, e)}
                          disabled={index === 0}
                          className="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-colors"
                          title="Tăng ưu tiên"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleMoveDown(order.id, e)}
                          disabled={index === sortedApprovedOrders.length - 1}
                          className="w-6 h-6 rounded flex items-center justify-center text-gray-400 hover:text-blue-600 hover:bg-blue-50 disabled:opacity-20 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-colors"
                          title="Giảm ưu tiên"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {/* Direct number input */}
                        <input
                          type="number"
                          min="1"
                          max="99"
                          value={queuePos ?? ''}
                          placeholder="#"
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleSetQueuePosition(order.id, Number(e.target.value));
                          }}
                          className="w-9 h-6 text-center text-[11px] font-bold border border-gray-200 rounded bg-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200 transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          title="Nhập số thứ tự ưu tiên"
                        />
                      </div>
                    </div>
                    {/* Order content - clickable to create production order */}
                    <div className="p-4 cursor-pointer" onClick={() => handleSelectApprovedOrder(order)}>
                      <div className="flex justify-between items-start">
                        <div className="space-y-1.5">
                          <p className="font-bold text-gray-900 leading-tight">{order.customerName}</p>
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1 font-bold text-slate-700">
                              {order.quantity} cuộn
                            </span>
                            <span>•</span>
                            <span>{formatDate(order.createdAt)}</span>
                          </div>
                        </div>
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all">
                          <ArrowRight className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>

          <div className="lg:col-span-8 space-y-4">
             <h4 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">Theo dõi Lệnh đang chạy</h4>
             
             {/* Active orders - always visible on top */}
             {activeOrders.length === 0 && finishedOrders.length === 0 ? (
               <div className="p-20 text-center bg-white border border-gray-100 rounded-3xl space-y-4 shadow-sm border-dashed">
                 <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
                    <Settings className="w-8 h-8 animate-spin-slow" />
                 </div>
                 <p className="text-slate-400 font-medium">Hệ thống đang sẵn sàng cho lệnh mới</p>
               </div>
             ) : (
               <div className="space-y-5">
                 {activeOrders.length === 0 && (
                   <div className="p-8 text-center bg-white border border-dashed border-gray-200 rounded-2xl">
                     <p className="text-sm text-gray-400">Không có lệnh đang chạy — sẵn sàng nhận lệnh mới</p>
                   </div>
                 )}
                 {activeOrders.map(lsx => renderOrderCard(lsx))}
               </div>
             )}

             {/* Finished orders - collapsible section below */}
             {finishedOrders.length > 0 && (
               <div className="mt-6">
                 <button
                   onClick={() => setShowCompleted(!showCompleted)}
                   className="w-full flex items-center justify-between px-5 py-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl transition-colors group"
                 >
                   <div className="flex items-center gap-3">
                     <Archive className="w-4 h-4 text-gray-400" />
                     <span className="text-sm font-semibold text-gray-500">
                       Đã hoàn thành / Đã hủy
                     </span>
                     <span className="text-xs font-bold text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">
                       {finishedOrders.length}
                     </span>
                   </div>
                   {showCompleted
                     ? <ChevronUp className="w-4 h-4 text-gray-400" />
                     : <ChevronDown className="w-4 h-4 text-gray-400" />
                   }
                 </button>
                 {showCompleted && (
                   <div className="space-y-4 mt-4">
                     {finishedOrders.map(lsx => renderOrderCard(lsx))}
                   </div>
                 )}
               </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductionOrdersPage;
