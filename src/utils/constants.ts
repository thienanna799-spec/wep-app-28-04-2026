import { 
  LayoutDashboard, 
  Package, 
  QrCode, 
  Search, 
  Truck, 
  ShoppingCart, 
  FileText, 
  AlertCircle,
  Users,
  ClipboardList
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'materials', label: 'Nguyên liệu', icon: Package },
  { id: 'production_orders', label: 'Lệnh sản xuất', icon: ClipboardList },
  { id: 'production', label: 'Sản xuất', icon: QrCode },
  { id: 'inventory', label: 'Tồn kho', icon: Search },
  { id: 'shipping', label: 'Xuất kho', icon: Truck },
  { id: 'orders', label: 'Đơn hàng', icon: ShoppingCart },
  { id: 'reports', label: 'Báo cáo', icon: FileText },
  { id: 'drivers', label: 'Tài xế', icon: Truck },
  { id: 'finance', label: 'Tài chính', icon: AlertCircle },
];

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  staff: 'Nhân viên',
  driver: 'Tài xế',
  pending: 'Chờ duyệt',
};

export const STATUS_DATA = {
  pending: { label: 'Chờ duyệt', color: 'yellow' },
  approved: { label: 'Đã duyệt', color: 'blue' },
  ready_to_print: { label: 'Chờ in', color: 'orange' },
  shipping: { label: 'Đang giao', color: 'purple' },
  completed: { label: 'Hoàn thành', color: 'green' },
  rejected: { label: 'Đã hủy', color: 'red' },
};

export const PRODUCTION_ORDER_STATUS_DATA = {
  waiting_material: { label: 'Chờ nguyên liệu', color: 'yellow' },
  ready: { label: 'Sẵn sàng sản xuất', color: 'blue' },
  producing: { label: 'Đang sản xuất', color: 'orange' },
  completed: { label: 'Hoàn thành', color: 'green' },
  cancelled: { label: 'Hủy', color: 'red' },
};
