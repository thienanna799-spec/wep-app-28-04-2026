import { LayoutDashboard, Package, ClipboardList, QrCode, Search, Truck, ShoppingCart, FileText, AlertCircle, Users, Shield, UserCheck } from 'lucide-react';

export const SIDEBAR_CONFIG = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'customers', label: 'Khách hàng', icon: UserCheck, path: '/customers' },
  { id: 'materials', label: 'Nguyên liệu', icon: Package, path: '/materials' },
  { id: 'production_orders', label: 'Lệnh sản xuất', icon: ClipboardList, path: '/production-orders' },
  { id: 'production', label: 'Sản xuất', icon: QrCode, path: '/production' },
  { id: 'inventory', label: 'Tồn kho', icon: Search, path: '/inventory' },
  { id: 'orders', label: 'Chuẩn bị xuất', icon: ShoppingCart, path: '/orders' },
  { id: 'shipping', label: 'Xuất kho', icon: Truck, path: '/shipping' },
  { id: 'drivers', label: 'Tài xế', icon: Users, path: '/drivers' },
  { id: 'reports', label: 'Báo cáo', icon: FileText, path: '/reports' },
  { id: 'finance', label: 'Tài chính', icon: AlertCircle, path: '/finance' },
  { id: 'admin', label: 'Quản trị', icon: Shield, path: '/admin', roles: ['super_admin'] }
];
